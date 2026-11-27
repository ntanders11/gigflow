-- 045: lets a venue account be hidden from everyone except its own owner and
-- one named person. Used for Taylor's test venue ("*Test Venue*") so it never
-- shows up as a real StageReach venue (Discover's "On StageReach" badge, the
-- public /venues/profile/<id> page) for other artists or venues.
--
-- Altering an existing table, so no new grants are needed.
-- The update below hides only the test venue login's account (Taylor's own
-- artist account is the one person who can still see it).

alter table public.venue_profiles
  add column if not exists hidden boolean not null default false,
  add column if not exists visible_to_user_id uuid references public.profiles(id) on delete set null;

update public.venue_profiles
set hidden = true,
    visible_to_user_id = '5cabd6be-417c-43ac-b5fb-4c4521033758'
where user_id = '933c2755-ae75-4fd1-826d-f216ffe9660b';
