-- ════════════════════════════════════════════════════════════
--  Level Up — Badge catalog seed (BLUEPRINT section 6)
--  30 badges · 5 categories · 4 rarity tiers.
--  Safe to re-run: upserts by unique badge name.
--
--  condition JSON shapes (consumed by src/lib/badges.js):
--    {"type":"streak","value":N}              current streak >= N
--    {"type":"habit","key":"water","value":N} N consecutive days that habit was a hit
--    {"type":"category","key":"Nutrition","value":N}  N consecutive perfect-category days
--    {"type":"checkins","value":N}            total logged days >= N
--    {"type":"perfect_day"}                   any day scored 100%
--    {"type":"perfect_streak","value":N}      N consecutive 100% days
--    {"type":"level","value":N}               level >= N
--    {"type":"friends","value":N}             accepted friends >= N      (Stage 3)
--    {"type":"leaderboard_top"}               reached #1 on leaderboard  (Stage 3)
--
--  Habit keys map to daily_logs.answers: water, produce, junk, meal,
--  bedtime, wakeup, hours, screens, exercise, stretch,
--  plus synthetic steps5k (>=5k tier) and steps10k (10k+ tier).
-- ════════════════════════════════════════════════════════════

-- Ensure name is unique so the upsert below is idempotent.
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'badges_name_key'
  ) then
    alter table public.badges add constraint badges_name_key unique (name);
  end if;
end $$;

insert into public.badges (name, description, category, rarity, icon, condition) values
  -- ── Streak (6) ─────────────────────────────────────────────
  ('First Spark',      'Your first streak — the fire is lit',   'streak',    'common',    '✨', '{"type":"streak","value":3}'),
  ('Week Warrior',     'A full week of consistency',            'streak',    'common',    '🗓️', '{"type":"streak","value":7}'),
  ('Fortnight Force',  'Two weeks strong',                      'streak',    'rare',      '🔥', '{"type":"streak","value":14}'),
  ('Monthly Monster',  'A full month without missing',          'streak',    'epic',      '👹', '{"type":"streak","value":30}'),
  ('Sixty Slayer',     'Two months of relentless grind',        'streak',    'epic',      '⚔️', '{"type":"streak","value":60}'),
  ('Hundred Hero',     'Triple digits. Unstoppable.',           'streak',    'legendary', '💯', '{"type":"streak","value":100}'),

  -- ── Nutrition (6) ──────────────────────────────────────────
  ('Hydro Homie',      'A week of staying hydrated',            'nutrition', 'common',    '💧', '{"type":"habit","key":"water","value":7}'),
  ('Green Machine',    'Getting your greens in',                'nutrition', 'common',    '🥦', '{"type":"habit","key":"produce","value":7}'),
  ('Clean Eater',      'Two weeks of clean eating',             'nutrition', 'rare',      '🥗', '{"type":"habit","key":"junk","value":14}'),
  ('Meal Prepper',     'Three weeks of real meals',             'nutrition', 'rare',      '🍱', '{"type":"habit","key":"meal","value":21}'),
  ('Nutrition King',   'Flawless nutrition month',              'nutrition', 'epic',      '👑', '{"type":"category","key":"Nutrition","value":30}'),
  ('Iron Stomach',     'Two months of nutritional mastery',     'nutrition', 'legendary', '🛡️', '{"type":"category","key":"Nutrition","value":60}'),

  -- ── Sleep (6) ──────────────────────────────────────────────
  ('Early Bird',       'A week of morning wins',                'sleep',     'common',    '🐦', '{"type":"habit","key":"wakeup","value":7}'),
  ('Night Owl Tamed',  'Conquered the late-night scroll',       'sleep',     'common',    '🦉', '{"type":"habit","key":"bedtime","value":7}'),
  ('Dream Chaser',     'Two weeks of quality rest',             'sleep',     'rare',      '💤', '{"type":"habit","key":"hours","value":14}'),
  ('Screen Free',      'Phone down, eyes closed',               'sleep',     'rare',      '📵', '{"type":"habit","key":"screens","value":14}'),
  ('Sleep Master',     'A full month dialed in',                'sleep',     'epic',      '🌙', '{"type":"category","key":"Sleep","value":30}'),
  ('Hibernator',       'Sleep schedule is elite',               'sleep',     'legendary', '🐻', '{"type":"category","key":"Sleep","value":60}'),

  -- ── Fitness (6) ────────────────────────────────────────────
  ('First Steps',      'Moving every day for a week',           'fitness',   'common',    '👟', '{"type":"habit","key":"steps5k","value":7}'),
  ('Gym Rat',          'Two weeks hitting the gym',             'fitness',   'common',    '🏋️', '{"type":"habit","key":"exercise","value":14}'),
  ('Step King',        '10k every day for a week',              'fitness',   'rare',      '👣', '{"type":"habit","key":"steps10k","value":7}'),
  ('Stretch Legend',   'Three weeks of mobility work',          'fitness',   'rare',      '🧘', '{"type":"habit","key":"stretch","value":21}'),
  ('Iron Will',        'A full month of training',              'fitness',   'epic',      '💪', '{"type":"habit","key":"exercise","value":30}'),
  ('Marathon Mind',    '60 days of 10k — relentless',           'fitness',   'legendary', '🏃', '{"type":"habit","key":"steps10k","value":60}'),

  -- ── Special (6) ────────────────────────────────────────────
  ('Day One',            'Welcome to Level Up',                 'special',   'common',    '🌅', '{"type":"checkins","value":1}'),
  ('Perfect Day',        'Every single question nailed',        'special',   'common',    '⭐', '{"type":"perfect_day"}'),
  ('Perfect Week',       'Flawless for a full week',            'special',   'rare',      '🌟', '{"type":"perfect_streak","value":7}'),
  ('Social Butterfly',   'Building the squad',                  'special',   'rare',      '🦋', '{"type":"friends","value":5}'),
  ('Leaderboard Legend', 'Top of the mountain',                 'special',   'epic',      '🏆', '{"type":"leaderboard_top"}'),
  ('Ascended',           'You have ascended. GG.',              'special',   'legendary', '🚀', '{"type":"level","value":25}')
on conflict (name) do update set
  description = excluded.description,
  category    = excluded.category,
  rarity      = excluded.rarity,
  icon        = excluded.icon,
  condition   = excluded.condition;
