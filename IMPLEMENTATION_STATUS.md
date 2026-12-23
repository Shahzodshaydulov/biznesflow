# BiznesFlow status

## Written (NOT yet run or tested)
- `supabase/migrations/0001_init.sql`: tables, RLS, cross-tenant foreign keys, booking overlap constraint, employee limit, organization creation
- `.env.example`

## Assumptions
- 14-day trial; employee limits 3 / 10 / unlimited (owner not counted)
- One service price and duration per service record

## Next, in order
1. Apply migration (`supabase db reset`); test tenant isolation and overlaps
2. Next.js foundation, Supabase clients, auth pages, onboarding
3. CRM and services
4. Calendar, atomic booking function, public booking with rate limiting
5. Invitations, employee schedules
6. Finance, dashboard, analytics
7. Billing, Click, Payme, Telegram, email
8. Super-admin, Vitest/Playwright, README and deployment

## Known gaps in the schema
- Working hours and past-date rules belong in the booking function (not written)
- Services, customers and other limits per plan are not enforced yet

## 2-bosqich
Next.js poydevori, register/login/onboarding/dashboard yozildi. Haqiqiy Supabase bilan sinalmagan.
