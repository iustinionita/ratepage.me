-- Tabel pentru lista de așteptare a creatorilor.
-- Rulează în Supabase SQL Editor (sau ca migrare).

create table if not exists public.creator_waitlist (
  id           uuid primary key default gen_random_uuid(),
  created_at   timestamptz not null default now(),
  email        text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$' and length(email) <= 254),
  handle       text not null check (length(handle) between 1 and 60),
  platform     text not null check (platform in ('Instagram','TikTok','YouTube','Other')),
  audience     text not null check (length(audience) <= 40),
  requests     text not null check (requests in ('des','uneori','inca_nu')),
  ref_code     text not null check (length(ref_code) <= 12),
  referred_by  text check (length(referred_by) <= 12),
  utm_source   text check (length(utm_source) <= 80),
  utm_medium   text check (length(utm_medium) <= 80),
  utm_campaign text check (length(utm_campaign) <= 80),
  consent      boolean not null check (consent = true)
);

create unique index if not exists creator_waitlist_email_uq on public.creator_waitlist (lower(email));
create unique index if not exists creator_waitlist_ref_uq   on public.creator_waitlist (ref_code);

alter table public.creator_waitlist enable row level security;

-- Vizitatorii (anon) pot DOAR să insereze. Nu pot citi, modifica sau șterge nimic.
drop policy if exists "anon can insert waitlist" on public.creator_waitlist;
create policy "anon can insert waitlist"
  on public.creator_waitlist for insert
  to anon
  with check (true);

revoke all on public.creator_waitlist from anon;
grant insert on public.creator_waitlist to anon;
