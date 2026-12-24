-- Supabase SQL Editor'da ishga tushiring. Hech narsa saqlanmaydi.
begin;
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated"}',true);
set local role authenticated;
select (select count(*) from organizations) as organizations, (select count(*) from customers) as customers,
  (select count(*) from appointments) as appointments, (select count(*) from payments) as payments;  -- hammasi 0 bo‘lishi shart
rollback;
