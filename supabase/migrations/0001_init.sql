create extension if not exists btree_gist;
create type member_role as enum ('owner','manager','receptionist','employee');
create type appt_status as enum ('pending','confirmed','completed','cancelled','no_show');
create type pay_method as enum ('cash','card','online','other');

create table profiles(id uuid primary key references auth.users on delete cascade, full_name text, phone text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
-- Platform admins: no client policies, granted only via SQL / service role.
create table platform_admins(user_id uuid primary key references auth.users on delete cascade);
create table organizations(id uuid primary key default gen_random_uuid(), name text not null,
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,50}$'), category text, phone text, address text,
  status text not null default 'active' check (status in ('active','suspended')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table subscription_plans(id text primary key, name text not null, price_uzs bigint not null, max_employees int);
insert into subscription_plans values ('starter','Starter',99000,3),('business','Business',199000,10),('pro','Pro',399000,null);

do $$ declare t record; begin
  for t in select * from (values
  ('organization_members', $c$user_id uuid references auth.users, full_name text not null, role member_role not null default 'employee', active boolean not null default true, unique(organization_id,user_id)$c$),
  ('invitations', $c$email text not null, role member_role not null check (role<>'owner'), token_hash text not null unique, expires_at timestamptz not null, accepted_at timestamptz$c$),
  ('business_settings', $c$timezone text not null default 'Asia/Tashkent', reminder_minutes int not null default 120, unique(organization_id)$c$),
  ('working_hours', $c$member_id uuid, weekday int not null check (weekday between 0 and 6), opens time not null, closes time not null check (closes>opens), foreign key (organization_id,member_id) references organization_members(organization_id,id)$c$),
  ('services', $c$name text not null, description text, category text, price_uzs bigint not null check (price_uzs>=0), duration_min int not null check (duration_min>0), active boolean not null default true$c$),
  ('employee_services', $c$member_id uuid not null, service_id uuid not null, unique(member_id,service_id), foreign key (organization_id,member_id) references organization_members(organization_id,id), foreign key (organization_id,service_id) references services(organization_id,id)$c$),
  ('customers', $c$full_name text not null, phone text not null, email text, birthday date, notes text, tags text[] not null default '{}', unique(organization_id,phone)$c$),
  ('appointments', $c$customer_id uuid not null, employee_id uuid not null, starts_at timestamptz not null, ends_at timestamptz not null check (ends_at>starts_at), price_uzs bigint not null check (price_uzs>=0), status appt_status not null default 'pending', notes text,
    foreign key (organization_id,customer_id) references customers(organization_id,id), foreign key (organization_id,employee_id) references organization_members(organization_id,id),
    exclude using gist (employee_id with =, tstzrange(starts_at,ends_at) with &&) where (status in ('pending','confirmed','completed'))$c$),
  ('appointment_services', $c$appointment_id uuid not null, service_id uuid not null, price_uzs bigint not null, duration_min int not null, foreign key (organization_id,appointment_id) references appointments(organization_id,id) on delete cascade, foreign key (organization_id,service_id) references services(organization_id,id)$c$),
  ('expenses', $c$title text not null, amount_uzs bigint not null check (amount_uzs>0), spent_on date not null default current_date$c$),
  ('payments', $c$appointment_id uuid, amount_uzs bigint not null check (amount_uzs>0), method pay_method not null, paid_at timestamptz not null default now(), foreign key (organization_id,appointment_id) references appointments(organization_id,id)$c$),
  ('subscriptions', $c$plan_id text not null references subscription_plans, status text not null check (status in ('trialing','active','past_due','cancelled','expired')), period_end timestamptz not null, unique(organization_id)$c$),
  ('subscription_transactions', $c$plan_id text not null references subscription_plans, provider text not null check (provider in ('click','payme')), provider_txn_id text, amount_uzs bigint not null, state text not null default 'pending' check (state in ('pending','paid','failed','cancelled')), unique(provider,provider_txn_id)$c$),
  ('telegram_integrations', $c$bot_token_encrypted text not null, chat_id text, unique(organization_id)$c$),
  ('notifications', $c$user_id uuid not null references auth.users, title text not null, body text, read_at timestamptz$c$),
  ('audit_logs', $c$actor_id uuid, action text not null, details jsonb$c$)
  ) v(name, cols) loop
    execute format('create table %I(id uuid primary key default gen_random_uuid(), organization_id uuid not null references organizations on delete cascade, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), %s, unique(organization_id,id))', t.name, t.cols);
    execute format('create index on %I(organization_id, created_at)', t.name);
  end loop;
end $$;
create index on organization_members(user_id);
create index on appointments(organization_id, starts_at);

create function has_role(org uuid, variadic roles text[]) returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from organization_members m join organizations o on o.id=m.organization_id
   where m.organization_id=org and m.user_id=auth.uid() and m.active and o.status='active' and m.role::text=any(roles)) $$;

create function touch() returns trigger language plpgsql as $$ begin new.updated_at=now(); return new; end $$;
do $$ declare t text; begin
  for t in select table_name from information_schema.columns where table_schema='public' and column_name='updated_at' loop
    execute format('create trigger touch before update on %I for each row execute function touch()', t);
  end loop;
  for t in select tablename from pg_tables where schemaname='public' loop
    execute format('alter table %I enable row level security', t);
  end loop;
end $$;

-- policy helper: table, command, roles
do $$ declare p record; cond text; begin
  for p in select * from (values
    ('organization_members','select','owner,manager,receptionist,employee'),('organization_members','insert','owner'),('organization_members','update','owner'),
    ('invitations','all','owner'),
    ('business_settings','select','owner,manager,receptionist,employee'),('business_settings','update','owner,manager'),
    ('working_hours','select','owner,manager,receptionist,employee'),('working_hours','all','owner,manager'),
    ('services','select','owner,manager,receptionist,employee'),('services','all','owner,manager'),
    ('employee_services','select','owner,manager,receptionist,employee'),('employee_services','all','owner,manager'),
    ('customers','all','owner,manager,receptionist'),('appointments','all','owner,manager,receptionist'),('appointment_services','all','owner,manager,receptionist'),
    ('expenses','all','owner,manager'),
    ('payments','select','owner,manager,receptionist'),('payments','insert','owner,manager,receptionist'),
    ('subscriptions','select','owner'),('subscription_transactions','select','owner'),('audit_logs','select','owner')
  ) v(tbl,cmd,roles) loop
    cond := format('has_role(organization_id, variadic string_to_array(%L, '',''))', p.roles);
    -- owner rows can never be created or changed from the client
    if p.tbl='organization_members' and p.cmd<>'select' then cond := cond || ' and role <> ''owner'''; end if;
    execute format('create policy %I on %I for %s to authenticated %s', p.tbl||'_'||p.cmd, p.tbl, p.cmd,
      case p.cmd when 'select' then format('using (%s)',cond) when 'insert' then format('with check (%s)',cond)
      else format('using (%s) with check (%s)',cond,cond) end);
  end loop;
end $$;

create policy own_appts on appointments for select to authenticated using (exists(select 1 from organization_members m where m.id=employee_id and m.user_id=auth.uid() and m.active) and has_role(organization_id,'employee'));
create policy plans_read on subscription_plans for select using (true);
create policy own_profile on profiles for all to authenticated using (id=auth.uid()) with check (id=auth.uid());
create policy own_notes on notifications for select to authenticated using (user_id=auth.uid() and has_role(organization_id,'owner','manager','receptionist','employee'));
create policy org_read on organizations for select to authenticated using (has_role(id,'owner','manager','receptionist','employee'));
create policy org_edit on organizations for update to authenticated using (has_role(id,'owner')) with check (has_role(id,'owner'));

-- column limits: owners cannot unsuspend themselves or attach arbitrary users
revoke insert, update on organizations, organization_members from anon, authenticated;
grant update (name,slug,category,phone,address) on organizations to authenticated;
grant insert (organization_id,full_name,role,active), update (full_name,role,active) on organization_members to authenticated;

create function enforce_employee_limit() returns trigger language plpgsql security definer set search_path=public as $$
declare lim int;
begin
  if not new.active or new.role='owner' then return new; end if;
  perform 1 from organizations where id=new.organization_id for update;
  select p.max_employees into lim from subscriptions s join subscription_plans p on p.id=s.plan_id
    where s.organization_id=new.organization_id and s.status in ('trialing','active') and s.period_end>now();
  if not found then raise exception 'Obuna faol emas'; end if;
  if lim is not null and (select count(*) from organization_members where organization_id=new.organization_id and active and role<>'owner' and id<>new.id)>=lim
    then raise exception 'Tarif bo‘yicha xodimlar limiti tugadi'; end if;
  return new;
end $$;
create trigger employee_limit before insert or update on organization_members for each row execute function enforce_employee_limit();

create function create_organization(p_name text, p_slug text, p_owner text) returns uuid language plpgsql security definer set search_path=public as $$
declare org uuid;
begin
  if auth.uid() is null then raise exception 'unauthorized'; end if;
  insert into organizations(name,slug) values(p_name,p_slug) returning id into org;
  insert into organization_members(organization_id,user_id,full_name,role) values(org,auth.uid(),p_owner,'owner');
  insert into business_settings(organization_id) values(org);
  insert into subscriptions(organization_id,plan_id,status,period_end) values(org,'starter','trialing',now()+interval '14 days');
  return org;
end $$;
revoke execute on function create_organization from public, anon;
grant execute on function create_organization to authenticated;

create function new_user() returns trigger language plpgsql security definer set search_path=public as
$$ begin insert into profiles(id,full_name) values(new.id,new.raw_user_meta_data->>'full_name'); return new; end $$;
create trigger on_signup after insert on auth.users for each row execute function new_user();
