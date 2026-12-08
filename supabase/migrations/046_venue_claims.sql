-- 046: venue claims. A venue account now has to be verified before artists'
-- pipeline entries get linked to it. Existing accounts count as verified.

alter table public.venue_profiles
  add column if not exists verified_at timestamptz;

update public.venue_profiles
set verified_at = now()
where verified_at is null;

create table if not exists public.venue_claims (
  id uuid primary key default gen_random_uuid(),
  venue_profile_id uuid not null references public.venue_profiles(id) on delete cascade,
  claimed_name text not null,
  claimed_city text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  method text check (method in ('domain', 'manual')),
  decision_token text not null unique,
  created_at timestamptz not null default now(),
  decided_at timestamptz
);

create unique index if not exists venue_claims_one_pending_per_profile
  on public.venue_claims (venue_profile_id)
  where status = 'pending';

alter table public.venue_claims enable row level security;

grant select on public.venue_claims to anon;
grant select, insert, update, delete on public.venue_claims to authenticated;
grant select, insert, update, delete on public.venue_claims to service_role;
