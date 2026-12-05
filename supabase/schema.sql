-- Huurbaken — leads table
-- Run this once in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Leads are inserted only from the Next.js server route
-- (app/api/leads/route.ts) using the service-role key, which bypasses RLS.
-- RLS is enabled with NO public policies, so the anon/public key can
-- neither read nor write leads. Owners' personal data stays private.

create extension if not exists pgcrypto;

create table if not exists public.leads (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  name          text not null check (char_length(name) between 1 and 200),
  email         text check (email is null or char_length(email) <= 320),
  phone         text not null check (char_length(phone) between 3 and 50),
  property_type text check (property_type in ('home', 'building', 'fixer', 'mixed')),
  city          text not null check (char_length(city) between 1 and 200),
  monthly_rent  numeric(12, 2) check (monthly_rent is null or monthly_rent >= 0),
  units         text check (units is null or char_length(units) <= 200),
  message       text check (message is null or char_length(message) <= 4000),
  language      text not null default 'nl' check (language in ('nl', 'en')),
  source        text not null default 'lead_form'
                check (source in ('mini_form', 'lead_form')),
  status        text not null default 'new'
                check (status in ('new', 'contacted', 'valuation_sent', 'offer', 'closed', 'rejected'))
);

comment on table public.leads is
  'Huurbaken website leads: property owners requesting a valuation / callback.';
comment on column public.leads.monthly_rent is 'Total monthly rent in EUR, as entered by the owner.';
comment on column public.leads.units is 'Free-text tenants/units, e.g. "3 units, all rented".';
comment on column public.leads.source is 'mini_form = hero callback form, lead_form = full valuation form.';

create index if not exists leads_created_at_idx on public.leads (created_at desc);
create index if not exists leads_status_idx on public.leads (status);
create index if not exists leads_city_idx on public.leads (city);

alter table public.leads enable row level security;

-- Intentionally no policies: only the service role (server-side) can access.
-- If you later build an admin dashboard, add a policy for authenticated
-- staff only, e.g.:
-- create policy "staff can read leads" on public.leads
--   for select to authenticated using (true);
