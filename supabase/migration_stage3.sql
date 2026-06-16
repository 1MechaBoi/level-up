-- ════════════════════════════════════════════════════════════
--  Level Up — Stage 3 (Social) migration
--  Run in Supabase Dashboard → SQL Editor. Safe to re-run.
--
--  Adds a denormalized current_streak to users so the leaderboard
--  can show each hunter's streak 🔥 without reading their private
--  daily_logs (which are RLS-restricted to the owner). The value is
--  kept in sync by the app whenever a day is submitted.
-- ════════════════════════════════════════════════════════════

alter table public.users
  add column if not exists current_streak integer not null default 0;

-- Helpful for username search when adding friends.
create index if not exists users_username_lower_idx
  on public.users (lower(username));
