-- table_grants
revoke truncate, references, trigger on all tables in schema public from anon, authenticated;
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant select on subscription_plans to anon, authenticated;
grant select on profiles, organizations, organization_members, invitations, business_settings, working_hours, services, employee_services, customers, appointments, appointment_services, expenses, payments, subscriptions, subscription_transactions, notifications, audit_logs to authenticated;
grant insert, update, delete on invitations, working_hours, services, employee_services, customers, appointments, appointment_services, expenses to authenticated;
grant insert, update on profiles to authenticated;
grant update on business_settings to authenticated;
grant insert on payments to authenticated;
grant update (name, slug, category, phone, address) on organizations to authenticated;
grant insert (organization_id, full_name, role, active), update (full_name, role, active) on organization_members to authenticated;;

-- book_appointment
create function public.book_appointment(p_org uuid, p_customer uuid, p_employee uuid, p_service uuid, p_start timestamptz)
returns uuid language plpgsql security invoker set search_path=public as $$
declare s services; a uuid;
begin
  if p_start < now() then raise exception 'O‘tgan vaqtga yozib bo‘lmaydi'; end if;
  select * into s from services where id=p_service and organization_id=p_org and active;
  if not found then raise exception 'Xizmat topilmadi'; end if;
  if not exists(select 1 from organization_members where id=p_employee and organization_id=p_org and active) then raise exception 'Xodim topilmadi'; end if;
  insert into appointments(organization_id,customer_id,employee_id,starts_at,ends_at,price_uzs)
    values(p_org,p_customer,p_employee,p_start,p_start+make_interval(mins=>s.duration_min),s.price_uzs) returning id into a;
  insert into appointment_services(organization_id,appointment_id,service_id,price_uzs,duration_min) values(p_org,a,s.id,s.price_uzs,s.duration_min);
  return a;
end $$;
revoke execute on function public.book_appointment from public, anon;
grant execute on function public.book_appointment to authenticated;;

-- hours_public_booking
create function public.check_hours() returns trigger language plpgsql security definer set search_path=public as $$
declare s timestamp := new.starts_at at time zone 'Asia/Tashkent'; e timestamp := new.ends_at at time zone 'Asia/Tashkent';
begin
  if exists(select 1 from working_hours where organization_id=new.organization_id and member_id is null)
     and not exists(select 1 from working_hours where organization_id=new.organization_id and member_id is null
       and weekday=extract(dow from s) and s::date=e::date and s::time>=opens and e::time<=closes)
  then raise exception 'Bu vaqt ish vaqtidan tashqarida'; end if;
  return new;
end $$;
create trigger check_hours before insert or update of starts_at, ends_at on appointments for each row execute function check_hours();

create function public.free_slots(p_slug text, p_service uuid, p_employee uuid, p_date date)
returns table(slot time, member uuid) language sql stable security definer set search_path=public as $$
  select t::time, m.id from organizations o
  join subscriptions sub on sub.organization_id=o.id and sub.status in ('trialing','active') and sub.period_end>now()
  join services s on s.organization_id=o.id and s.id=p_service and s.active
  join working_hours w on w.organization_id=o.id and w.member_id is null and w.weekday=extract(dow from p_date)
  join organization_members m on m.organization_id=o.id and m.active and m.role<>'receptionist' and (p_employee is null or m.id=p_employee)
  cross join lateral generate_series(p_date+w.opens, p_date+w.closes-make_interval(mins=>s.duration_min), interval '30 minutes') t
  where o.slug=p_slug and o.status='active' and p_date <= current_date+60 and t at time zone 'Asia/Tashkent' > now()
    and not exists(select 1 from appointments a where a.employee_id=m.id and a.status in ('pending','confirmed','completed')
      and tstzrange(a.starts_at,a.ends_at) && tstzrange(t at time zone 'Asia/Tashkent', (t+make_interval(mins=>s.duration_min)) at time zone 'Asia/Tashkent'))
$$;

create function public.public_business(p_slug text) returns json language sql stable security definer set search_path=public as $$
  select json_build_object('name', o.name,
    'services', coalesce((select json_agg(json_build_object('id',id,'name',name,'price',price_uzs) order by name) from services where organization_id=o.id and active),'[]'),
    'staff', coalesce((select json_agg(json_build_object('id',id,'name',full_name)) from organization_members where organization_id=o.id and active and role<>'receptionist'),'[]'))
  from organizations o where o.slug=p_slug and o.status='active'
$$;

create function public.public_slots(p_slug text, p_service uuid, p_employee uuid, p_date date) returns setof text
language sql stable security definer set search_path=public as
$$ select distinct to_char(slot,'HH24:MI') from free_slots(p_slug,p_service,p_employee,p_date) order by 1 $$;

create function public.public_book(p_slug text, p_service uuid, p_employee uuid, p_date date, p_time time, p_name text, p_phone text)
returns void language plpgsql security definer set search_path=public as $$
declare o uuid; m uuid; c uuid; s services; a uuid; st timestamptz := (p_date+p_time) at time zone 'Asia/Tashkent';
begin
  if length(trim(p_name)) not between 2 and 100 or p_phone !~ '^\+998[0-9]{9}$' then raise exception 'Ism yoki telefon noto‘g‘ri'; end if;
  select id into o from organizations where slug=p_slug and status='active';
  perform pg_advisory_xact_lock(hashtext(o::text));
  select member into m from free_slots(p_slug,p_service,p_employee,p_date) where slot=p_time limit 1;
  if m is null then raise exception 'Bu vaqt band. Boshqasini tanlang'; end if;
  if (select count(*) from appointments where organization_id=o and notes like 'Onlayn:%' and created_at>now()-interval '1 hour')>=20
     or (select count(*) from appointments x join customers y on y.id=x.customer_id where y.organization_id=o and y.phone=p_phone and x.starts_at>now() and x.status in ('pending','confirmed'))>=3
  then raise exception 'Yozuvlar soni cheklangan. Biznesga qo‘ng‘iroq qiling'; end if;
  insert into customers(organization_id,full_name,phone) values(o,trim(p_name),p_phone) on conflict (organization_id,phone) do nothing;
  select id into c from customers where organization_id=o and phone=p_phone;
  select * into s from services where id=p_service;
  insert into appointments(organization_id,customer_id,employee_id,starts_at,ends_at,price_uzs,notes)
    values(o,c,m,st,st+make_interval(mins=>s.duration_min),s.price_uzs,'Onlayn: '||trim(p_name)) returning id into a;
  insert into appointment_services(organization_id,appointment_id,service_id,price_uzs,duration_min) values(o,a,s.id,s.price_uzs,s.duration_min);
end $$;

revoke execute on function public.check_hours, public.free_slots, public.public_business, public.public_slots, public.public_book from public, anon, authenticated;
grant execute on function public.public_business, public.public_slots, public.public_book to anon, authenticated;;

-- finance
create function public.check_payment() returns trigger language plpgsql security definer set search_path=public as $$
declare price bigint; st appt_status;
begin
  if new.appointment_id is null then return new; end if;
  select price_uzs, status into price, st from appointments where id=new.appointment_id and organization_id=new.organization_id for update;
  if st in ('cancelled','no_show') then raise exception 'Bekor qilingan yozuvga to‘lov qabul qilinmaydi'; end if;
  if new.amount_uzs + coalesce((select sum(amount_uzs) from payments where appointment_id=new.appointment_id),0) > price
    then raise exception 'To‘lov xizmat narxidan oshib ketadi'; end if;
  return new;
end $$;
create trigger check_payment before insert on payments for each row execute function check_payment();

create function public.stats(p_org uuid, p_from date, p_to date) returns json language sql stable security invoker set search_path=public as $$
  with r as (select p_from::timestamp at time zone 'Asia/Tashkent' a, (p_to+1)::timestamp at time zone 'Asia/Tashkent' b),
  ap as (select x.* from appointments x, r where organization_id=p_org and starts_at>=a and starts_at<b)
  select json_build_object(
    'revenue', (select coalesce(sum(amount_uzs),0) from payments, r where organization_id=p_org and paid_at>=a and paid_at<b),
    'expenses', (select coalesce(sum(amount_uzs),0) from expenses where organization_id=p_org and spent_on between p_from and p_to),
    'total', (select count(*) from ap), 'completed', (select count(*) from ap where status='completed'),
    'cancelled', (select count(*) from ap where status='cancelled'),
    'customers', (select count(*) from customers, r where organization_id=p_org and created_at>=a and created_at<b),
    'top', (select coalesce(json_agg(t),'[]') from (select s.name, count(*) as count from ap join appointment_services x on x.appointment_id=ap.id join services s on s.id=x.service_id where ap.status<>'cancelled' group by s.id, s.name order by 2 desc limit 5) t))
$$;
revoke execute on function public.check_payment, public.stats from public, anon, authenticated;
grant execute on function public.stats to authenticated;;

-- daily_stats
create function public.daily_stats(p_org uuid, p_from date, p_to date)
returns table(day date, revenue bigint, expenses bigint) language sql stable security invoker set search_path=public as $$
  select d::date,
    (select coalesce(sum(amount_uzs),0)::bigint from payments where organization_id=p_org and (paid_at at time zone 'Asia/Tashkent')::date=d::date),
    (select coalesce(sum(amount_uzs),0)::bigint from expenses where organization_id=p_org and spent_on=d::date)
  from generate_series(greatest(p_from, p_to-365), p_to, interval '1 day') d order by 1
$$;
revoke execute on function public.daily_stats from public, anon;
grant execute on function public.daily_stats to authenticated;;

-- features
create table public.branches(id uuid primary key default gen_random_uuid(), organization_id uuid not null references organizations on delete cascade,
  name text not null, address text, created_at timestamptz not null default now(), unique(organization_id,id));
create table public.staff_adjustments(id uuid primary key default gen_random_uuid(), organization_id uuid not null references organizations on delete cascade,
  member_id uuid not null, amount_uzs bigint not null check (amount_uzs<>0), reason text not null, created_at timestamptz not null default now(),
  foreign key (organization_id,member_id) references organization_members(organization_id,id));
alter table organization_members add branch_id uuid, add foreign key (organization_id,branch_id) references branches(organization_id,id);
alter table appointments add branch_id uuid, add foreign key (organization_id,branch_id) references branches(organization_id,id);
alter table business_settings add loyalty_visits int not null default 5 check (loyalty_visits>0), add loyalty_percent int not null default 0 check (loyalty_percent between 0 and 90);
alter table branches enable row level security; alter table staff_adjustments enable row level security;
create policy b_read on branches for select to authenticated using (has_role(organization_id,'owner','manager','receptionist','employee'));
create policy b_write on branches for all to authenticated using (has_role(organization_id,'owner','manager')) with check (has_role(organization_id,'owner','manager'));
create policy adj on staff_adjustments for all to authenticated using (has_role(organization_id,'owner','manager')) with check (has_role(organization_id,'owner','manager'));
revoke all on branches, staff_adjustments from anon, authenticated;
grant select, insert, delete on branches, staff_adjustments to authenticated;
grant all on branches, staff_adjustments to service_role;
grant update (branch_id) on organization_members to authenticated;

create function public.apply_extras() returns trigger language plpgsql security definer set search_path=public as $$
declare v int; p int;
begin
  select branch_id into new.branch_id from organization_members where id=new.employee_id and organization_id=new.organization_id;
  select loyalty_visits, loyalty_percent into v,p from business_settings where organization_id=new.organization_id;
  if p>0 and (select count(*) from appointments where customer_id=new.customer_id and organization_id=new.organization_id and status='completed')>=v
    then new.price_uzs := new.price_uzs*(100-p)/100; end if;
  return new;
end $$;
create trigger apply_extras before insert on appointments for each row execute function apply_extras();

create function public.staff_report(p_org uuid, p_from date, p_to date)
returns table(id uuid, name text, branch text, done bigint, sales bigint, adjust bigint) language sql stable security invoker set search_path=public as $$
  select m.id, m.full_name, b.name,
    (select count(*) from appointments a where a.employee_id=m.id and a.status='completed' and (a.starts_at at time zone 'Asia/Tashkent')::date between p_from and p_to),
    (select coalesce(sum(price_uzs),0)::bigint from appointments a where a.employee_id=m.id and a.status='completed' and (a.starts_at at time zone 'Asia/Tashkent')::date between p_from and p_to),
    (select coalesce(sum(amount_uzs),0)::bigint from staff_adjustments s where s.member_id=m.id and (s.created_at at time zone 'Asia/Tashkent')::date between p_from and p_to)
  from organization_members m left join branches b on b.id=m.branch_id where m.organization_id=p_org and m.active order by 5 desc, 4 desc
$$;
create function public.customer_report(p_org uuid)
returns table(id uuid, name text, visits bigint, spent bigint, last_visit timestamptz) language sql stable security invoker set search_path=public as $$
  select c.id, c.full_name, count(a.id), coalesce(sum(a.price_uzs),0)::bigint, max(a.starts_at)
  from customers c left join appointments a on a.customer_id=c.id and a.status='completed' where c.organization_id=p_org group by c.id order by 4 desc limit 1000
$$;
create function public.ai_allow(p_org uuid) returns boolean language plpgsql security definer set search_path=public as $$
begin
  if not has_role(p_org,'owner','manager') then return false; end if;
  perform pg_advisory_xact_lock(hashtext('ai'||p_org::text));
  if (select count(*) from audit_logs where organization_id=p_org and action='ai' and created_at>now()-interval '1 day')>=30 then return false; end if;
  insert into audit_logs(organization_id,actor_id,action) values(p_org,auth.uid(),'ai');
  return true;
end $$;
revoke execute on function public.apply_extras, public.staff_report, public.customer_report, public.ai_allow from public, anon, authenticated;
grant execute on function public.staff_report, public.customer_report, public.ai_allow to authenticated;;

-- telegram
create extension if not exists pg_net;
create extension if not exists pg_cron;
alter table telegram_integrations alter column bot_token_encrypted drop not null;

create function public.tg_send(p_org uuid, p_text text) returns void language plpgsql security definer set search_path=public as $$
declare tok text; chat text;
begin
  select decrypted_secret into tok from vault.decrypted_secrets where name='telegram_bot_token';
  select chat_id into chat from telegram_integrations where organization_id=p_org;
  if tok is null or chat is null then return; end if;
  perform net.http_post(url:='https://api.telegram.org/bot'||tok||'/sendMessage', body:=jsonb_build_object('chat_id',chat,'text',p_text));
exception when others then raise warning 'telegram xatosi';
end $$;

create function public.tg_appointment() returns trigger language plpgsql security definer set search_path=public as $$
declare head text;
begin
  if tg_op='INSERT' then head:='🆕 Yangi yozuv';
  elsif new.status='cancelled' and old.status<>'cancelled' then head:='❌ Yozuv bekor qilindi';
  else return new; end if;
  perform tg_send(new.organization_id, head||E'\n'||to_char(new.starts_at at time zone 'Asia/Tashkent','DD.MM.YYYY HH24:MI')
    ||E'\nMijoz: '||(select full_name||', '||phone from customers where id=new.customer_id)
    ||E'\nUsta: '||(select full_name from organization_members where id=new.employee_id));
  return new;
end $$;
create trigger tg_appointment after insert or update of status on appointments for each row execute function tg_appointment();

create function public.set_telegram(p_org uuid, p_chat text) returns void language plpgsql security definer set search_path=public as $$
begin
  if not has_role(p_org,'owner') or p_chat !~ '^-?[0-9]{5,20}$' then raise exception 'ruxsat yo‘q'; end if;
  insert into telegram_integrations(organization_id,chat_id) values(p_org,p_chat)
    on conflict (organization_id) do update set chat_id=excluded.chat_id;
  perform tg_send(p_org,'✅ BiznesFlow ulandi');
end $$;

create function public.tg_daily() returns void language sql security definer set search_path=public as $$
  select tg_send(t.organization_id, '📊 Bugungi hisobot'||E'\nTushum: '||
    (select coalesce(sum(amount_uzs),0) from payments p where p.organization_id=t.organization_id and (paid_at at time zone 'Asia/Tashkent')::date=(now() at time zone 'Asia/Tashkent')::date)
    ||' so‘m'||E'\nYozuvlar: '||
    (select count(*) from appointments a where a.organization_id=t.organization_id and status<>'cancelled' and (starts_at at time zone 'Asia/Tashkent')::date=(now() at time zone 'Asia/Tashkent')::date))
  from telegram_integrations t
$$;
revoke execute on function public.tg_send, public.tg_appointment, public.set_telegram, public.tg_daily from public, anon, authenticated;
grant execute on function public.set_telegram to authenticated;
select cron.schedule('tg-daily','0 16 * * *','select public.tg_daily()');;

-- telegram_bot_interactive
create table public.tg_sessions(chat_id text primary key, slug text not null, service uuid, day date, at time, updated_at timestamptz default now());
alter table tg_sessions enable row level security;
revoke all on tg_sessions from anon, authenticated;
select vault.create_secret(replace(gen_random_uuid()::text,'-',''),'telegram_webhook_secret');

create function public.tg_api(p_method text, p_body jsonb) returns bigint language sql security definer set search_path=public as $$
  select net.http_post(url:='https://api.telegram.org/bot'||decrypted_secret||'/'||p_method, body:=p_body) from vault.decrypted_secrets where name='telegram_bot_token'
$$;
create function public.tg_report(p_org uuid, p_from date, p_to date, p_title text) returns text language sql stable security definer set search_path=public as $$
  with r as (select (select coalesce(sum(amount_uzs),0) from payments where organization_id=p_org and (paid_at at time zone 'Asia/Tashkent')::date between p_from and p_to) a,
    (select coalesce(sum(amount_uzs),0) from expenses where organization_id=p_org and spent_on between p_from and p_to) b,
    (select count(*) from appointments where organization_id=p_org and status<>'cancelled' and (starts_at at time zone 'Asia/Tashkent')::date between p_from and p_to) c)
  select p_title||' — '||(select name from organizations where id=p_org)||E'\n💰 Tushum: '||a||E' so‘m\n💸 Xarajat: '||b||E' so‘m\n📈 Foyda: '||(a-b)||E' so‘m\n📋 Yozuvlar: '||c from r
$$;
create or replace function public.tg_daily() returns void language sql security definer set search_path=public as $$
  select tg_send(organization_id, tg_report(organization_id,(now() at time zone 'Asia/Tashkent')::date,(now() at time zone 'Asia/Tashkent')::date,'📊 Bugungi hisobot')) from telegram_integrations
$$;
create function public.tg_weekly() returns void language sql security definer set search_path=public as $$
  select tg_send(organization_id, tg_report(organization_id,(now() at time zone 'Asia/Tashkent')::date-6,(now() at time zone 'Asia/Tashkent')::date,'📅 Haftalik hisobot')) from telegram_integrations
$$;
create function public.tg_monthly() returns void language sql security definer set search_path=public as $$
  select tg_send(organization_id, tg_report(organization_id,(date_trunc('month',now() at time zone 'Asia/Tashkent')-interval '1 month')::date,date_trunc('month',now() at time zone 'Asia/Tashkent')::date-1,'🗓 O‘tgan oy hisoboti')) from telegram_integrations
$$;
create function public.tg_money() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if tg_table_name='payments' then perform tg_send(new.organization_id,'✅ To‘lov qabul qilindi: '||new.amount_uzs||' so‘m');
  else perform tg_send(new.organization_id,'💸 Xarajat: '||new.title||' — '||new.amount_uzs||' so‘m'); end if;
  return new;
end $$;
create trigger tg_money after insert on payments for each row execute function tg_money();
create trigger tg_money after insert on expenses for each row execute function tg_money();

create function public.tg_webhook(json) returns void language plpgsql security definer set search_path=public as $$
declare u jsonb := $1::jsonb; cb jsonb := u->'callback_query'; msg jsonb := coalesce(u->'message', u->'callback_query'->'message');
  chat text := msg->'chat'->>'id'; txt text := coalesce(u->'message'->>'text',''); data text := coalesce(cb->>'data','');
  s tg_sessions; kb jsonb; ph text; nm text; today date := (now() at time zone 'Asia/Tashkent')::date; d_from date; o record; owner boolean; reply text;
begin
  if (current_setting('request.headers',true)::json->>'x-telegram-bot-api-secret-token') is distinct from
     (select decrypted_secret from vault.decrypted_secrets where name='telegram_webhook_secret') then raise exception 'forbidden'; end if;
  if chat is null or msg->'chat'->>'type' <> 'private' then return; end if;
  if cb is not null then perform tg_api('answerCallbackQuery', jsonb_build_object('callback_query_id',cb->>'id')); end if;
  begin
    owner := exists(select 1 from telegram_integrations where chat_id=chat);
    if txt like '/start %' then
      if public_business(substr(txt,8)) is null then reply := 'Biznes topilmadi.';
      else
        insert into tg_sessions(chat_id,slug) values(chat,substr(txt,8)) on conflict (chat_id) do update set slug=excluded.slug, service=null, day=null, at=null;
        select jsonb_agg(jsonb_build_array(jsonb_build_object('text',x->>'name'||' — '||(x->>'price')||' so‘m','callback_data','s:'||(x->>'id'))))
          into kb from json_array_elements(public_business(substr(txt,8))->'services') j, lateral (select j::jsonb x) q;
        reply := case when kb is null then 'Hozircha xizmatlar yo‘q.' else (public_business(substr(txt,8))->>'name')||E'\nXizmatni tanlang:' end;
        kb := jsonb_build_object('inline_keyboard',kb);
      end if;
    elsif data like 's:%' then
      update tg_sessions set service=substr(data,3)::uuid where chat_id=chat returning * into s;
      select jsonb_agg(jsonb_build_array(jsonb_build_object('text',to_char(d,'DD.MM'),'callback_data','d:'||d::date))) into kb
        from generate_series(today, today+13, interval '1 day') d where exists(select 1 from public_slots(s.slug,s.service,null,d::date));
      reply := case when kb is null then 'Bo‘sh kun topilmadi.' else 'Kunni tanlang:' end; kb := jsonb_build_object('inline_keyboard',kb);
    elsif data like 'd:%' then
      update tg_sessions set day=substr(data,3)::date where chat_id=chat returning * into s;
      select jsonb_agg(row) into kb from (select jsonb_agg(jsonb_build_object('text',t,'callback_data','t:'||t) order by t) row
        from (select t, (row_number() over (order by t)-1)/4 g from public_slots(s.slug,s.service,null,s.day) t) a group by g order by g) b;
      reply := case when kb is null then 'Bu kunda bo‘sh vaqt qolmadi.' else 'Vaqtni tanlang:' end; kb := jsonb_build_object('inline_keyboard',kb);
    elsif data like 't:%' then
      update tg_sessions set at=substr(data,3)::time where chat_id=chat;
      reply := 'Tasdiqlash uchun pastdagi tugma orqali telefon raqamingizni yuboring.';
      kb := '{"keyboard":[[{"text":"📱 Raqamni yuborish","request_contact":true}]],"resize_keyboard":true,"one_time_keyboard":true}';
    elsif u->'message'->'contact' is not null then
      select * into s from tg_sessions where chat_id=chat and at is not null;
      if not found or u->'message'->'contact'->>'user_id' is distinct from u->'message'->'from'->>'id' then reply := 'Havola orqali qaytadan boshlang va o‘z raqamingizni yuboring.';
      else
        ph := '+'||regexp_replace(u->'message'->'contact'->>'phone_number','\D','','g');
        nm := rpad(left(coalesce(u->'message'->'from'->>'first_name','Mijoz'),90),2,'.');
        perform public_book(s.slug,s.service,null,s.day,s.at,nm,ph);
        delete from tg_sessions where chat_id=chat;
        reply := '✅ Yozildingiz: '||to_char(s.day,'DD.MM')||' soat '||to_char(s.at,'HH24:MI'); kb := '{"remove_keyboard":true}';
      end if;
    elsif owner and txt in ('📊 Bugun','📅 Hafta','🗓 Oy') then
      d_from := case txt when '📊 Bugun' then today when '📅 Hafta' then today-6 else date_trunc('month',today)::date end;
      select string_agg(tg_report(organization_id,d_from,today,txt),E'\n\n') into reply from telegram_integrations where chat_id=chat;
    elsif owner and txt='📋 Yozuvlar' then
      select string_agg(to_char(a.starts_at at time zone 'Asia/Tashkent','HH24:MI')||' '||c.full_name||' ('||m.full_name||')',E'\n' order by a.starts_at) into reply
        from appointments a join customers c on c.id=a.customer_id join organization_members m on m.id=a.employee_id
        where a.organization_id in (select organization_id from telegram_integrations where chat_id=chat) and a.status in ('pending','confirmed') and (a.starts_at at time zone 'Asia/Tashkent')::date=today;
      reply := coalesce('Bugungi yozuvlar:'||E'\n'||left(reply,3500),'Bugun yozuv yo‘q.');
    elsif owner then
      reply := 'Kerakli hisobotni tanlang:'; kb := '{"keyboard":[["📊 Bugun","📅 Hafta"],["🗓 Oy","📋 Yozuvlar"]],"resize_keyboard":true}';
    else reply := 'Yozilish uchun salon yuborgan havolani oching.';
    end if;
  exception when others then
    reply := case when sqlstate='P0001' then sqlerrm else 'Xatolik yuz berdi. Havola orqali qaytadan boshlang.' end; kb := null;
  end;
  perform tg_api('sendMessage', jsonb_strip_nulls(jsonb_build_object('chat_id',chat,'text',reply,'reply_markup',kb)));
end $$;

revoke execute on function public.tg_api, public.tg_report, public.tg_daily, public.tg_weekly, public.tg_monthly, public.tg_money, public.tg_webhook from public, anon, authenticated;
grant execute on function public.tg_webhook to anon;
select cron.schedule('tg-weekly','5 16 * * 0','select public.tg_weekly()');
select cron.schedule('tg-monthly','0 4 1 * *','select public.tg_monthly()');
select public.tg_api('setWebhook', jsonb_build_object('url','https://drqmkwceoqkofxeqadts.supabase.co/rest/v1/rpc/tg_webhook?apikey=sb_publishable_wfyd2HdBbpl926PyZw90SA_Z6HW4y2X',
  'secret_token',(select decrypted_secret from vault.decrypted_secrets where name='telegram_webhook_secret'),'allowed_updates',jsonb_build_array('message','callback_query'),'drop_pending_updates',true));
select public.tg_api('getMe','{}'::jsonb);
notify pgrst, 'reload schema';;

-- location_categories_bot_search
alter table organizations add region text, add district text, add categories text[] not null default '{}';
grant update (region,district,categories) on organizations to authenticated;
alter table tg_sessions alter column slug drop not null, add region text, add district text;
alter function tg_webhook(json) rename to tg_book;
revoke execute on function public.tg_book from public, anon, authenticated;

create function public.tg_listed() returns setof organizations language sql stable security definer set search_path=public as $$
  select o.* from organizations o where status='active' and region is not null
    and exists(select 1 from subscriptions s where s.organization_id=o.id and s.status in ('trialing','active') and s.period_end>now())
    and exists(select 1 from services x where x.organization_id=o.id and x.active)
    and exists(select 1 from working_hours w where w.organization_id=o.id)
$$;

create function public.tg_webhook(json) returns void language plpgsql security definer set search_path=public as $$
declare u jsonb := $1::jsonb; cb jsonb := u->'callback_query'; msg jsonb := coalesce(u->'message', u->'callback_query'->'message');
  chat text := msg->'chat'->>'id'; txt text := coalesce(u->'message'->>'text',''); data text := coalesce(cb->>'data','');
  s tg_sessions; kb jsonb; reply text;
begin
  if (current_setting('request.headers',true)::json->>'x-telegram-bot-api-secret-token') is distinct from
     (select decrypted_secret from vault.decrypted_secrets where name='telegram_webhook_secret') then raise exception 'forbidden'; end if;
  if chat is null or msg->'chat'->>'type' <> 'private' then return; end if;
  if data like 'b:%' then
    perform tg_book(json_build_object('message',jsonb_build_object('chat',msg->'chat','text','/start '||substr(data,3))));
    perform tg_api('answerCallbackQuery', jsonb_build_object('callback_query_id',cb->>'id')); return;
  end if;
  if not (txt in ('/qidirish','🔎 Qidirish') or (txt='/start' and not exists(select 1 from telegram_integrations where chat_id=chat)) or data ~ '^[rqk]:') then
    perform tg_book($1); return;
  end if;
  if cb is not null then perform tg_api('answerCallbackQuery', jsonb_build_object('callback_query_id',cb->>'id')); end if;
  if data like 'r:%' then
    update tg_sessions set region=substr(data,3) where chat_id=chat returning * into s;
    select jsonb_agg(jsonb_build_array(jsonb_build_object('text',district,'callback_data','q:'||district))) into kb
      from (select distinct district from tg_listed() where region=s.region order by 1) a;
    reply := 'Tuman yoki shaharni tanlang:';
  elsif data like 'q:%' then
    update tg_sessions set district=substr(data,3) where chat_id=chat returning * into s;
    select jsonb_agg(jsonb_build_array(jsonb_build_object('text',c,'callback_data','k:'||c))) into kb
      from (select distinct unnest(categories) c from tg_listed() where region=s.region and district=s.district order by 1) a;
    reply := 'Qanday xizmat kerak?';
  elsif data like 'k:%' then
    select * into s from tg_sessions where chat_id=chat;
    select jsonb_agg(jsonb_build_array(jsonb_build_object('text',name,'callback_data','b:'||slug))) into kb
      from (select name, slug from tg_listed() where region=s.region and district=s.district and substr(data,3)=any(categories) order by name limit 30) a;
    reply := 'Biznesni tanlang:';
  else
    insert into tg_sessions(chat_id) values(chat) on conflict (chat_id) do update set slug=null, service=null, day=null, at=null;
    select jsonb_agg(jsonb_build_array(jsonb_build_object('text',region,'callback_data','r:'||region))) into kb
      from (select distinct region from tg_listed() order by 1) a;
    reply := 'Hududingizni tanlang:';
  end if;
  if kb is null then reply := 'Hozircha mos biznes topilmadi. /qidirish orqali qaytadan urinib ko‘ring.'; end if;
  perform tg_api('sendMessage', jsonb_strip_nulls(jsonb_build_object('chat_id',chat,'text',reply,'reply_markup',case when kb is not null then jsonb_build_object('inline_keyboard',kb) end)));
end $$;
revoke execute on function public.tg_listed, public.tg_webhook from public, anon, authenticated;
grant execute on function public.tg_webhook to anon;
select public.tg_api('setMyCommands', '{"commands":[{"command":"start","description":"Boshlash"},{"command":"qidirish","description":"Xizmat qidirish"}]}'::jsonb);
notify pgrst, 'reload schema';;

-- bot_all_places
create table public.tg_places(ord serial, region text, district text);
alter table tg_places enable row level security;
revoke all on tg_places from anon, authenticated;
insert into tg_places(region,district)
select split_part(l,':',1), d from regexp_split_to_table($p$Toshkent shahri:Bektemir,Chilonzor,Mirobod,Mirzo Ulug‘bek,Olmazor,Sergeli,Shayxontohur,Uchtepa,Yakkasaroy,Yashnobod,Yunusobod,Yangihayot
Toshkent viloyati:Nurafshon,Angren,Bekobod,Bo‘ka,Bo‘stonliq,Chinoz,Chirchiq,Ohangaron,Olmaliq,Oqqo‘rg‘on,O‘rta Chirchiq,Parkent,Piskent,Qibray,Quyi Chirchiq,Yangiyo‘l,Yuqori Chirchiq,Zangiota
Andijon:Andijon,Asaka,Baliqchi,Bo‘z,Buloqboshi,Izboskan,Jalaquduq,Marhamat,Oltinko‘l,Paxtaobod,Qo‘rg‘ontepa,Shahrixon,Ulug‘nor,Xo‘jaobod,Xonobod
Buxoro:Buxoro,Kogon,G‘ijduvon,Jondor,Olot,Peshku,Qorako‘l,Qorovulbozor,Romitan,Shofirkon,Vobkent
Farg‘ona:Farg‘ona,Qo‘qon,Marg‘ilon,Quvasoy,Beshariq,Bog‘dod,Buvayda,Dang‘ara,Furqat,Oltiariq,Qo‘shtepa,Quva,Rishton,So‘x,Toshloq,Uchko‘prik,Yozyovon
Jizzax:Jizzax,Arnasoy,Baxmal,Do‘stlik,Forish,G‘allaorol,Mirzacho‘l,Paxtakor,Yangiobod,Zafarobod,Zarbdor,Zomin
Xorazm:Urganch,Xiva,Bog‘ot,Gurlan,Hazorasp,Qo‘shko‘pir,Shovot,Tuproqqal’a,Xonqa,Yangiariq,Yangibozor
Namangan:Namangan,Chortoq,Chust,Kosonsoy,Mingbuloq,Norin,Pop,To‘raqo‘rg‘on,Uchqo‘rg‘on,Uychi,Yangiqo‘rg‘on
Navoiy:Navoiy,Zarafshon,Karmana,Konimex,Navbahor,Nurota,Qiziltepa,Tomdi,Uchquduq,Xatirchi
Qashqadaryo:Qarshi,Shahrisabz,Chiroqchi,Dehqonobod,G‘uzor,Kasbi,Kitob,Koson,Mirishkor,Muborak,Nishon,Qamashi,Yakkabog‘
Qoraqalpog‘iston:Nukus,Amudaryo,Beruniy,Chimboy,Ellikqal’a,Kegeyli,Mo‘ynoq,Qonliko‘l,Qo‘ng‘irot,Qorao‘zak,Shumanay,Taxtako‘pir,To‘rtko‘l,Xo‘jayli
Samarqand:Samarqand,Kattaqo‘rg‘on,Bulung‘ur,Ishtixon,Jomboy,Narpay,Nurobod,Oqdaryo,Pastdarg‘om,Paxtachi,Payariq,Qo‘shrabot,Toyloq,Urgut
Sirdaryo:Guliston,Yangiyer,Shirin,Boyovut,Mirzaobod,Oqoltin,Sardoba,Sayxunobod,Sirdaryo,Xovos
Surxondaryo:Termiz,Angor,Bandixon,Boysun,Denov,Jarqo‘rg‘on,Muzrabot,Oltinsoy,Qiziriq,Qumqo‘rg‘on,Sariosiyo,Sherobod,Sho‘rchi,Uzun$p$, E'\r?\n') with ordinality x(l,n), regexp_split_to_table(split_part(l,':',2), ',') with ordinality y(d,m) order by n, m;

do $$ declare src text := pg_get_functiondef('public.tg_webhook(json)'::regprocedure); a text; b text; c text;
begin
  a := replace(src, 'select distinct district from tg_listed() where region=s.region order by 1', 'select district from tg_places where region=s.region order by ord');
  b := replace(a, 'select distinct region from tg_listed() order by 1', 'select region from tg_places group by region order by min(ord)');
  c := replace(b, 'Hozircha mos biznes topilmadi.', 'Tanlangan hududda hozircha hech qanday biznes yo‘q.');
  if a=src or b=a or c=b then raise exception 'almashtirilmadi'; end if;
  execute c;
end $$;;

-- bot_confirmations
create table public.tg_bookings(appointment_id uuid primary key references appointments on delete cascade, chat_id text not null);
alter table tg_bookings enable row level security;
revoke all on tg_bookings from anon, authenticated;

create or replace function public.tg_appointment() returns trigger language plpgsql security definer set search_path=public as $$
declare head text; owner_chat text; client text; org_name text; at_text text := to_char(new.starts_at at time zone 'Asia/Tashkent','DD.MM.YYYY HH24:MI');
begin
  if tg_op='UPDATE' then
    if new.status=old.status then return new; end if;
    select chat_id into client from tg_bookings where appointment_id=new.id;
    select name into org_name from organizations where id=new.organization_id;
    if client is not null and new.status in ('confirmed','cancelled') then
      perform tg_api('sendMessage', jsonb_build_object('chat_id',client,'text', case when new.status='confirmed'
        then '✅ Yozuvingiz tasdiqlandi!'||E'\n'||org_name||E'\n🕒 '||at_text||E'\nVaqtida keling, sizni kutamiz.'
        else '❌ Yozuvingiz bekor qilindi.'||E'\n'||org_name||E'\n🕒 '||at_text end));
    end if;
    if new.status<>'cancelled' then return new; end if;
    head:='❌ Yozuv bekor qilindi';
  else head:='🆕 Yangi yozuv'; end if;
  select chat_id into owner_chat from telegram_integrations where organization_id=new.organization_id;
  if owner_chat is null then return new; end if;
  perform tg_api('sendMessage', jsonb_strip_nulls(jsonb_build_object('chat_id',owner_chat,'text', head||E'\n'||at_text
    ||E'\nMijoz: '||(select full_name||', '||phone from customers where id=new.customer_id)
    ||E'\nUsta: '||(select full_name from organization_members where id=new.employee_id),
    'reply_markup', case when tg_op='INSERT' and new.status='pending' then jsonb_build_object('inline_keyboard', jsonb_build_array(jsonb_build_array(
      jsonb_build_object('text','✅ Tasdiqlash','callback_data','ok:'||new.id), jsonb_build_object('text','❌ Bekor qilish','callback_data','no:'||new.id)))) end)));
  return new;
exception when others then raise warning 'telegram xatosi'; return new;
end $$;

create function public.tg_decide(p_chat text, p_data text, p_callback text) returns void language plpgsql security definer set search_path=public as $$
declare n int;
begin
  update appointments set status=(case when p_data like 'ok:%' then 'confirmed' else 'cancelled' end)::appt_status
    where id=substr(p_data,4)::uuid and status='pending'
    and organization_id in (select organization_id from telegram_integrations where chat_id=p_chat);
  get diagnostics n = row_count;
  perform tg_api('answerCallbackQuery', jsonb_build_object('callback_query_id',p_callback,'show_alert',true,'text',
    case when n=0 then 'Bu yozuv allaqachon ko‘rib chiqilgan.' when p_data like 'ok:%' then 'Tasdiqlandi ✅' else 'Bekor qilindi' end));
end $$;
revoke execute on function public.tg_decide from public, anon, authenticated;

do $$ declare src text; out text;
begin
  src := pg_get_functiondef('public.tg_webhook(json)'::regprocedure);
  out := replace(src, 'if data like ''b:%'' then', 'if data ~ ''^(ok|no):'' then perform tg_decide(chat,data,cb->>''id''); return; end if;'||E'\n  if data like ''b:%'' then');
  if out=src then raise exception 'webhook almashtirilmadi'; end if;
  execute out;
  src := pg_get_functiondef('public.tg_book(json)'::regprocedure);
  out := replace(src, 'delete from tg_sessions where chat_id=chat;', 'insert into tg_bookings(appointment_id,chat_id) select a.id, chat from appointments a join organizations g on g.id=a.organization_id join customers k on k.id=a.customer_id where g.slug=s.slug and k.phone=ph and a.starts_at=(s.day+s.at) at time zone ''Asia/Tashkent'' and a.status=''pending'' on conflict do nothing;'||E'\n        delete from tg_sessions where chat_id=chat;');
  if out=src then raise exception 'book almashtirilmadi'; end if;
  execute out;
end $$;;

-- completed_at
alter table appointments add completed_at timestamptz;
update appointments set completed_at=updated_at where status='completed';
create function public.mark_completed() returns trigger language plpgsql set search_path=public as $$
begin
  if new.status='completed' and old.status<>'completed' then new.completed_at:=now(); end if;
  return new;
end $$;
revoke execute on function public.mark_completed from public, anon, authenticated;
create trigger mark_completed before update of status on appointments for each row execute function mark_completed();

do $$ declare src text; out text;
begin
  src := pg_get_functiondef('public.stats(uuid,date,date)'::regprocedure);
  out := replace(src, $a$(select count(*) from ap where status='completed')$a$, $b$(select count(*) from appointments x, r where organization_id=p_org and status='completed' and completed_at>=a and completed_at<b)$b$);
  if out=src then raise exception 'stats almashtirilmadi'; end if;
  execute out;
  src := pg_get_functiondef('public.staff_report(uuid,date,date)'::regprocedure);
  out := replace(src, $a$(a.starts_at at time zone 'Asia/Tashkent')::date$a$, $b$(a.completed_at at time zone 'Asia/Tashkent')::date$b$);
  if out=src then raise exception 'hisobot almashtirilmadi'; end if;
  execute out;
end $$;;

-- stats_consistent
do $$ declare src text := pg_get_functiondef('public.stats(uuid,date,date)'::regprocedure); one text; two text;
begin
  -- bitta to‘plam: bajarilgan = bajarilgan kuni, qolganlari = yozilgan yoki bo‘lib o‘tgan kun
  one := replace(src, 'and starts_at>=a and starts_at<b)', 'and (case when status=''completed'' then completed_at else least(created_at,starts_at) end)>=a and (case when status=''completed'' then completed_at else least(created_at,starts_at) end)<b)');
  two := replace(one, $a$(select count(*) from appointments x, r where organization_id=p_org and status='completed' and completed_at>=a and completed_at<b)$a$, $b$(select count(*) from ap where status='completed')$b$);
  if one=src or two=one then raise exception 'almashtirilmadi'; end if;
  execute two;
end $$;;

-- staff_invites
create table public.staff_invites(token uuid primary key default gen_random_uuid(), member_id uuid not null references organization_members on delete cascade, expires_at timestamptz not null default now()+interval '3 days');
alter table staff_invites enable row level security;
revoke all on staff_invites from anon, authenticated;

create function public.create_invite(p_member uuid) returns uuid language plpgsql security definer set search_path=public as $$
declare t uuid;
begin
  if not exists(select 1 from organization_members m where m.id=p_member and m.user_id is null and m.active and m.role<>'owner' and has_role(m.organization_id,'owner')) then raise exception 'ruxsat yo‘q'; end if;
  delete from staff_invites where member_id=p_member;
  insert into staff_invites(member_id) values(p_member) returning token into t;
  return t;
end $$;
create function public.accept_invite(p_token uuid) returns void language plpgsql security definer set search_path=public as $$
declare m uuid;
begin
  if auth.uid() is null or exists(select 1 from organization_members where user_id=auth.uid()) then raise exception 'Bu akkaunt allaqachon biznesga bog‘langan'; end if;
  delete from staff_invites where token=p_token and expires_at>now() returning member_id into m;
  update organization_members set user_id=auth.uid() where id=m and user_id is null and active;
  if not found then raise exception 'Taklif eskirgan yoki ishlatilgan'; end if;
end $$;
revoke execute on function public.create_invite, public.accept_invite from public, anon, authenticated;
grant execute on function public.create_invite, public.accept_invite to authenticated;

create policy own_customers on customers for select to authenticated using (exists(
  select 1 from appointments a join organization_members m on m.id=a.employee_id where a.customer_id=customers.id and m.user_id=auth.uid() and m.active));

do $$ declare src text := pg_get_functiondef('public.tg_book(json)'::regprocedure);
begin
  execute replace(src, $a$rpad(left(coalesce(u->'message'->'from'->>'first_name','Mijoz'),90),2,'.')$a$, $b$left(case when length(trim(u->'message'->'from'->>'first_name'))>=2 then trim(u->'message'->'from'->>'first_name') else 'Mijoz' end,90)$b$);
end $$;

update subscriptions set period_end=now()+interval '90 days' where status='trialing';;