-- ============================================================
-- LEVEL UP — Supabase schema (BLUEPRINT section 3)
-- Run this in the Supabase Dashboard → SQL Editor → New query.
-- Safe to re-run: uses IF NOT EXISTS / CREATE OR REPLACE / DROP POLICY guards.
-- ============================================================

-- ── 3.1 users (profile data) ─────────────────────────────────
create table if not exists public.users (
  id          uuid primary key references auth.users (id) on delete cascade,
  username    text not null unique,
  avatar_url  text,
  xp          integer not null default 0,
  level       integer not null default 1,
  rank        text    not null default 'E',
  created_at  timestamptz not null default now()
);

-- ── 3.2 daily_logs ───────────────────────────────────────────
create table if not exists public.daily_logs (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.users (id) on delete cascade,
  log_date        date not null,
  answers         jsonb not null default '{}'::jsonb,
  score           real not null default 0,
  xp_earned       integer not null default 0,
  categories_hit  integer not null default 0,
  created_at      timestamptz not null default now(),
  unique (user_id, log_date)
);
create index if not exists daily_logs_user_idx on public.daily_logs (user_id, log_date desc);

-- ── 3.3 user_settings ────────────────────────────────────────
create table if not exists public.user_settings (
  user_id          uuid primary key references public.users (id) on delete cascade,
  bedtime_target   time,
  wakeup_target    time,
  personal_goal_1  text,
  personal_goal_2  text,
  personal_goal_3  text
);

-- ── 3.4 badges (catalog) ─────────────────────────────────────
create table if not exists public.badges (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  description  text not null,
  category     text not null,           -- streak/nutrition/sleep/fitness/special
  rarity       text not null,           -- common/rare/epic/legendary
  icon         text not null,
  condition    jsonb not null default '{}'::jsonb
);

-- ── 3.5 user_badges ──────────────────────────────────────────
create table if not exists public.user_badges (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.users (id) on delete cascade,
  badge_id   uuid not null references public.badges (id) on delete cascade,
  earned_at  timestamptz not null default now(),
  unique (user_id, badge_id)
);

-- ── 3.6 friendships ──────────────────────────────────────────
create table if not exists public.friendships (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.users (id) on delete cascade,
  friend_id   uuid not null references public.users (id) on delete cascade,
  status      text not null default 'pending',  -- pending/accepted/rejected
  created_at  timestamptz not null default now(),
  unique (user_id, friend_id)
);

-- ============================================================
-- Auto-provision profile + settings on signup
-- ============================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, username, created_at)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'username', ''), 'Hunter_' || left(new.id::text, 6)),
    now()
  )
  on conflict (id) do nothing;

  insert into public.user_settings (user_id, bedtime_target, wakeup_target)
  values (new.id, '22:30', '07:00')
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- Row Level Security
-- ============================================================
alter table public.users         enable row level security;
alter table public.daily_logs    enable row level security;
alter table public.user_settings enable row level security;
alter table public.badges        enable row level security;
alter table public.user_badges   enable row level security;
alter table public.friendships   enable row level security;

-- users: everyone signed in can read (leaderboard); you may write only your row.
drop policy if exists users_select on public.users;
create policy users_select on public.users
  for select to authenticated using (true);

drop policy if exists users_insert_self on public.users;
create policy users_insert_self on public.users
  for insert to authenticated with check (auth.uid() = id);

drop policy if exists users_update_self on public.users;
create policy users_update_self on public.users
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- daily_logs: full control over your own rows only.
drop policy if exists logs_all_self on public.daily_logs;
create policy logs_all_self on public.daily_logs
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- user_settings: your own row only.
drop policy if exists settings_all_self on public.user_settings;
create policy settings_all_self on public.user_settings
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- badges: read-only catalog for everyone signed in.
drop policy if exists badges_select on public.badges;
create policy badges_select on public.badges
  for select to authenticated using (true);

-- user_badges: read all (to show others' showcases), write only your own.
drop policy if exists user_badges_select on public.user_badges;
create policy user_badges_select on public.user_badges
  for select to authenticated using (true);

drop policy if exists user_badges_insert_self on public.user_badges;
create policy user_badges_insert_self on public.user_badges
  for insert to authenticated with check (auth.uid() = user_id);

-- friendships: see/manage rows you are part of.
drop policy if exists friendships_select on public.friendships;
create policy friendships_select on public.friendships
  for select to authenticated using (auth.uid() = user_id or auth.uid() = friend_id);

drop policy if exists friendships_insert_self on public.friendships;
create policy friendships_insert_self on public.friendships
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists friendships_update_involved on public.friendships;
create policy friendships_update_involved on public.friendships
  for update to authenticated
  using (auth.uid() = user_id or auth.uid() = friend_id)
  with check (auth.uid() = user_id or auth.uid() = friend_id);
