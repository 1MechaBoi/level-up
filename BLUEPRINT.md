# LEVEL UP — Complete Project Blueprint

**Gamified Habit Tracker | React + Supabase | PWA | GitHub Pages**
**March 2026**
**Repo:** github.com/1MechaBoi/level-up

---

## 1. Project Overview

Level Up is a gamified habit-tracking mobile app designed to help a small friend group build better daily health and wellness habits. The app uses game mechanics — XP, levels, streaks, badges, and daily quests — applied to yes/no habit questions across four categories: Nutrition, Sleep, Fitness, and Personal (custom goals).

The app is distributed as a PWA (Progressive Web App) via a save-to-home-screen link. Users log in with individual accounts and compete on a shared leaderboard.

### 1.1 Target Users

Austin and a small friend group (estimated 5–15 users). The app is personal/social, not commercial.

### 1.2 Core Loop

Each morning, the user opens Level Up and answers a series of yes/no habit questions about the previous day (except sleep, which asks about last night). Answering earns XP, which accumulates toward levels. Consistency unlocks badges and builds streaks. The leaderboard shows where you stand among friends.

### 1.3 Key Design Principles

- Quick daily check-in: the whole flow should take under 60 seconds
- Gamification as motivation, not complexity — keep mechanics simple and rewarding
- Social accountability through leaderboard and friends list
- Mobile-first PWA — designed for phone screens, saved to home screen

---

## 2. Tech Stack & Infrastructure

### 2.1 Frontend

- **Framework:** React (Create React App or Vite)
- **Styling:** CSS Modules or Tailwind CSS
- **Hosting:** GitHub Pages (current prototype), with option to migrate to Netlify or Vercel for React build
- **PWA:** manifest.json + service worker for save-to-home-screen and offline support

### 2.2 Backend

- **Database & Auth:** Supabase (PostgreSQL + built-in auth)
- **Tier:** Free tier — sufficient for friend-group scale
- **Auth method:** Supabase Auth (email/password or magic link)

### 2.3 Development Environment

- **OS:** Windows PC
- **Browser:** Google Chrome
- **Tools:** Node.js, Git, Claude Code (CLI)
- **Repo:** github.com/1MechaBoi/level-up (should be set to private)

### 2.4 Security Notes

- The GitHub repo should be made private to prevent accidental API key exposure
- Supabase anon key is safe to include in client-side code (it's designed for this)
- Row Level Security (RLS) policies in Supabase are the real security layer — must be configured properly

---

## 3. Supabase Database Schema

Six tables form the data layer. All tables use UUID primary keys and reference auth.users for the user ID.

### 3.1 users (Profile Data)

| Column | Type | Nullable | Notes |
|--------|------|----------|-------|
| id | UUID (PK) | No | References auth.users |
| username | TEXT | No | Unique display name |
| avatar_url | TEXT | Yes | Profile picture URL |
| xp | INTEGER | No | Total XP, default 0 |
| level | INTEGER | No | Current level, default 1 |
| rank | TEXT | No | Current rank (E/D/C/B/A/S), default "E" |
| created_at | TIMESTAMPTZ | No | Account creation date |

### 3.2 daily_logs (Daily Check-in Records)

| Column | Type | Nullable | Notes |
|--------|------|----------|-------|
| id | UUID (PK) | No | Auto-generated |
| user_id | UUID (FK) | No | References users.id |
| log_date | DATE | No | The date being logged |
| answers | JSONB | No | Full question/answer data |
| score | FLOAT | No | Daily score percentage |
| xp_earned | INTEGER | No | XP awarded for this day |
| categories_hit | INTEGER | No | Count of categories with 1+ yes (0–4) |
| created_at | TIMESTAMPTZ | No | When the log was submitted |

*Unique constraint on (user_id, log_date) — one log per user per day.*

### 3.3 user_settings

| Column | Type | Nullable | Notes |
|--------|------|----------|-------|
| user_id | UUID (PK/FK) | No | References users.id |
| bedtime_target | TIME | Yes | Target bedtime |
| wakeup_target | TIME | Yes | Target wake-up time |
| personal_goal_1 | TEXT | Yes | Custom goal text |
| personal_goal_2 | TEXT | Yes | Custom goal text |
| personal_goal_3 | TEXT | Yes | Custom goal text |

### 3.4 badges

| Column | Type | Nullable | Notes |
|--------|------|----------|-------|
| id | UUID (PK) | No | Auto-generated |
| name | TEXT | No | Badge display name |
| description | TEXT | No | How to earn it |
| category | TEXT | No | streak/nutrition/sleep/fitness/special |
| rarity | TEXT | No | common/rare/epic/legendary |
| icon | TEXT | No | Emoji or icon reference |
| condition | JSONB | No | Unlock trigger logic |

### 3.5 user_badges

| Column | Type | Nullable | Notes |
|--------|------|----------|-------|
| id | UUID (PK) | No | Auto-generated |
| user_id | UUID (FK) | No | References users.id |
| badge_id | UUID (FK) | No | References badges.id |
| earned_at | TIMESTAMPTZ | No | When badge was unlocked |

### 3.6 friendships

| Column | Type | Nullable | Notes |
|--------|------|----------|-------|
| id | UUID (PK) | No | Auto-generated |
| user_id | UUID (FK) | No | Requester |
| friend_id | UUID (FK) | No | Recipient |
| status | TEXT | No | pending/accepted/rejected |
| created_at | TIMESTAMPTZ | No | Request date |

---

## 4. Habit Questions

**Important framing:** All questions except sleep are phrased as "yesterday" since the user answers each morning. Sleep questions ask about "last night."

### 4.1 Nutrition

- Did you drink enough water yesterday? (aim for 8+ glasses)
- Did you eat a serving of fruits or vegetables yesterday?
- Did you avoid excessive junk food / fast food yesterday?
- Did you eat a proper meal (not just snacking) yesterday?

### 4.2 Sleep

- Did you go to bed by your target bedtime last night? (user-configurable in Settings)
- Did you wake up by your target wake-up time? (user-configurable in Settings)
- Did you get 7+ hours of sleep last night?
- Did you avoid screens 30 minutes before bed last night?

### 4.3 Fitness

**Step count question uses four tiers (select one):**
- Under 5,000 steps (0 XP)
- 5,000 – 7,000 steps (base XP)
- 7,000 – 10,000 steps (bonus XP)
- 10,000+ steps (max XP)

**Additional yes/no questions:**
- Did you do any intentional exercise yesterday? (gym, run, walk, sport, etc.)
- Did you stretch or do mobility work yesterday?

### 4.4 Personal (Custom Goals)

Users configure up to 3 custom goals in Settings. These appear as yes/no questions:

- Did you complete [Personal Goal 1] yesterday?
- Did you complete [Personal Goal 2] yesterday?
- Did you complete [Personal Goal 3] yesterday?

*If a user has set fewer than 3 goals, only the configured goals appear.*

---

## 5. XP & Leveling System

### 5.1 XP Awards

- **Yes answer:** 10 XP per question
- **No answer:** 0 XP
- **Step tiers:** Under 5k = 0 XP, 5k–7k = 10 XP, 7k–10k = 15 XP, 10k+ = 25 XP
- **Streak bonus:** At 7+ day streak, daily XP is multiplied by 1.5x
- **Perfect day bonus:** 100% score = extra 20 XP

### 5.2 Level Thresholds

Leveling uses an increasing XP curve. Each level requires progressively more XP:

- Level 1 → 2: 100 XP
- Level 2 → 3: 250 XP
- Level 3 → 4: 500 XP
- Level 4 → 5: 800 XP
- Level 5+: continues scaling (formula: level × 200 XP per level)

*Level-up triggers a celebratory animation/popup on the home screen. Rank-ups get a much bigger animation (see 5.4).*

### 5.3 Rank System

Ranks follow the Solo Leveling naming convention (E through S). Each rank requires clearing a tier of levels. Early ranks come fast to hook new users; later ranks demand serious long-term commitment.

| Rank | Levels | Levels to Clear | Feel |
|------|--------|----------------|------|
| E-Rank | 1–5 | 5 | Everyone starts here, quick to move through |
| D-Rank | 6–15 | 10 | First real grind, proves you're committed |
| C-Rank | 16–30 | 15 | Solid mid-tier, takes consistent weeks |
| B-Rank | 31–50 | 20 | Serious dedication, probably 2–3 months in |
| A-Rank | 51–80 | 30 | Elite territory, most people won't reach this |
| S-Rank | 81+ | — | The summit. Solo Leveling energy. |

**Rank is the primary status symbol.** On the leaderboard and profile, rank displays prominently (e.g., "A-Rank") with level shown as secondary info underneath. This makes rank the thing people compare, not raw level numbers.

### 5.4 Level-Up vs Rank-Up Animations

**Level-up (minor celebration):**
- Quick popup: flash effect, XP counter ticks up, new level number displayed
- Auto-dismisses after ~2 seconds
- Doesn't interrupt the flow — feels good but keeps moving

**Rank-up (major celebration):**
- Full screen takeover — everything else pauses
- New rank letter slams into center of screen (e.g., giant "B" with rank title)
- Shockwave/ripple animation expanding outward
- Color shift matching the rank tier
- Holds for 3–4 seconds before dismissing
- Think legendary loot drop energy — this should feel like an event, not a notification

---

## 6. Badge System

30 badges across 5 categories with 4 rarity tiers. Badges unlock automatically when conditions are met and trigger a popup notification.

### 6.1 Rarity Tiers

- **Common** (grey border) — Easy to earn, early milestones
- **Rare** (blue border) — Requires moderate consistency
- **Epic** (purple border) — Significant achievement
- **Legendary** (gold border + glow) — Major long-term dedication

### 6.2 Streak Badges (6)

| Badge | Condition | Rarity | Description |
|-------|-----------|--------|-------------|
| First Spark | 3-day streak | Common | Your first streak — the fire is lit |
| Week Warrior | 7-day streak | Common | A full week of consistency |
| Fortnight Force | 14-day streak | Rare | Two weeks strong |
| Monthly Monster | 30-day streak | Epic | A full month without missing |
| Sixty Slayer | 60-day streak | Epic | Two months of relentless grind |
| Hundred Hero | 100-day streak | Legendary | Triple digits. Unstoppable. |

### 6.3 Nutrition Badges (6)

| Badge | Condition | Rarity | Description |
|-------|-----------|--------|-------------|
| Hydro Homie | 7 days water goal | Common | A week of staying hydrated |
| Green Machine | 7 days fruits/vegs | Common | Getting your greens in |
| Clean Eater | 14 days no junk food | Rare | Two weeks of clean eating |
| Meal Prepper | 21 days proper meals | Rare | Three weeks of real meals |
| Nutrition King | 30 days perfect nutrition | Epic | Flawless nutrition month |
| Iron Stomach | 60 days perfect nutrition | Legendary | Two months of nutritional mastery |

### 6.4 Sleep Badges (6)

| Badge | Condition | Rarity | Description |
|-------|-----------|--------|-------------|
| Early Bird | 7 days on-time wake-up | Common | A week of morning wins |
| Night Owl Tamed | 7 days on-time bedtime | Common | Conquered the late-night scroll |
| Dream Chaser | 14 days 7+ hours | Rare | Two weeks of quality rest |
| Screen Free | 14 days no screens | Rare | Phone down, eyes closed |
| Sleep Master | 30 days perfect sleep | Epic | A full month dialed in |
| Hibernator | 60 days perfect sleep | Legendary | Sleep schedule is elite |

### 6.5 Fitness Badges (6)

| Badge | Condition | Rarity | Description |
|-------|-----------|--------|-------------|
| First Steps | 7 days 5k+ steps | Common | Moving every day for a week |
| Gym Rat | 14 days exercise | Common | Two weeks hitting the gym |
| Step King | 7 days 10k+ steps | Rare | 10k every day for a week |
| Stretch Legend | 21 days stretching | Rare | Three weeks of mobility work |
| Iron Will | 30 days exercise | Epic | A full month of training |
| Marathon Mind | 60 days 10k+ steps | Legendary | 60 days of 10k — relentless |

### 6.6 Special Badges (6)

| Badge | Condition | Rarity | Description |
|-------|-----------|--------|-------------|
| Day One | First check-in ever | Common | Welcome to Level Up |
| Perfect Day | 100% score in one day | Common | Every single question nailed |
| Perfect Week | 100% score 7 days in a row | Rare | Flawless for a full week |
| Social Butterfly | Add 5 friends | Rare | Building the squad |
| Leaderboard Legend | Reach #1 on leaderboard | Epic | Top of the mountain |
| Ascended | Reach Level 25 | Legendary | You have ascended. GG. |

---

## 7. UI Screens & Components

### 7.1 Screen List

1. **Home** — Daily questions, scorecard, heat map
2. **Leaderboard** — Friends ranked by XP / level, with rank (E–S) as primary identifier
3. **My Stats** — Rank display (E–S) with level and XP progress, stats (total check-ins, current streak, longest streak), badge showcase organized by category (Streak, Nutrition, Sleep, Fitness, Special) with rarity borders. Earned badges show full color, unearned badges are greyed out/locked.
4. **Settings** — Sleep targets, custom goals, account
5. **Friends** — Friend list, add/remove, pending requests
6. **Login/Signup** — Supabase Auth flow

### 7.2 Home Screen — Detailed Spec

#### 7.2.1 Daily Questions (Pre-Answer State)

Questions are grouped by category (Nutrition, Sleep, Fitness, Personal). Each question is a card with yes/no buttons. Categories are collapsible sections.

#### 7.2.2 Disappearing Questions

When a user taps yes or no on a question, the question card animates out (fade + collapse, 300ms ease-out). Once all questions in a category are answered, that category section collapses. When all questions are answered, the entire question area is replaced by the post-answer content.

#### 7.2.3 Edit Answers Button

- A persistent "Edit Answers" button appears at the top of the post-answer view
- Tapping it brings back all questions with previously selected answers pre-filled
- User can change any answer, then tap "Done" to re-collapse and recalculate the scorecard
- Edit mode is available for the current day only — previous days are locked

#### 7.2.4 Animation Specs

- Question card fade + collapse: 300ms ease-out
- Scorecard reveal: 400ms ease-in after last question collapses
- Edit mode expand: 300ms ease-out (reverse of collapse)

#### 7.2.5 Daily Scorecard

**Score Ring (Primary Element)**
- Large circular progress ring, similar in style to a sleep score display
- Center displays the daily score as a percentage (e.g., 85%)
- Ring fills proportionally based on score
- Ring color: red (0–40%), orange (41–60%), yellow (61–80%), green (81–100%)

**Supporting Stats (Below Ring)**
- **XP Earned Today:** Total XP gained from today's answers
- **Current Streak:** Consecutive days with 3/4+ categories hit
- **Categories Hit:** X/4 categories with at least one "yes"
- **Motivational Line:** Dynamic text based on score tier

**Motivational Lines by Tier:**
- 100%: "Perfect day! You're a machine."
- 81–99%: "Crushing it. Keep that energy."
- 61–80%: "Solid effort. Tomorrow's another shot."
- 41–60%: "Room to grow. You showed up though."
- 0–40%: "Tough day. Reset and come back strong."

#### 7.2.6 Monthly Heat Map

**Layout:**
- Calendar-style grid: 7 columns (Sun–Sat), rows for each week of the current month
- Month/year label at top (e.g., "March 2026")
- Day cells color-coded by daily score: neutral for no data, light→saturated for low→high
- Future dates are dimmed/inactive
- Grid resets visually on the 1st of each month — fresh canvas every month

**Streak Fire Effects:**

Animated fire effects overlay the heat map based on the user's active streak. A day qualifies for the streak if the user hits 3 out of 4 categories (at least one "yes" in 3+ categories).

**Fire Tiers:**
- **No fire (0–6 days):** Standard heat map, no effects
- **Standard Fire (7–16 consecutive days):** Orange/red fire emoji or animated flame effect on the heat map. Subtle glow on active streak day cells.
- **Blue Flames (17+ consecutive days):** Solo Leveling-inspired blue/purple flame aesthetic. More intense animation. This is the premium visual reward — hard to earn, socially impressive on the leaderboard.

**Reset Behavior:**
- **Resets monthly:** The heat map grid. On the 1st, the calendar shows a fresh grid. Previous months' data is preserved in the database but not shown.
- **Does NOT reset monthly:** The streak counter and fire tier. If a user ends January at day 20 (blue flames) and keeps going into February, February 1st shows a mostly empty grid with blue flames still active because the streak is at day 21. Earned status is never stolen by an arbitrary calendar reset.

#### 7.2.7 Future Enhancement — Analytics Tab

In a later phase, a dedicated Analytics tab will expand on the scorecard with trend data. The score ring in that view will include an up/down arrow and a comparison line (e.g., "12% up from last week"). This is NOT part of the initial home screen build.

---

## 8. File Architecture (React)

```
level-up/
├── public/                  — manifest.json, service worker, favicon, icons
├── src/
│   ├── components/          — Reusable UI components
│   ├── pages/               — Home, Leaderboard, MyStats, Settings, Friends, Login
│   ├── hooks/               — Custom React hooks (useAuth, useDaily, etc.)
│   ├── lib/                 — Supabase client, helper functions, XP calculations
│   ├── context/             — React context providers (AuthContext, etc.)
│   ├── assets/              — Images, animations, badge icons
│   ├── styles/              — Global styles, CSS modules
│   ├── App.jsx              — Root component with routing
│   └── index.jsx            — Entry point
├── package.json
├── .env                     — Supabase URL + anon key (gitignored)
├── .gitignore
└── BLUEPRINT.md             — This document
```

---

## 9. PWA Configuration

Level Up is distributed as a PWA so friends can save it to their home screen without an app store.

### 9.1 manifest.json

- **name:** "Level Up"
- **short_name:** "Level Up"
- **start_url:** "/"
- **display:** "standalone"
- **theme_color:** Dark theme primary color
- **background_color:** Dark background
- **icons:** 192x192 and 512x512 PNG

### 9.2 Service Worker

Basic caching strategy for offline support. Cache the app shell (HTML, CSS, JS) on install. Network-first for API calls to Supabase. This ensures the app loads even with spotty connection.

---

## 10. Build Phases

### Phase 1: Core Daily Flow

**Goal:** A working app where you can log in, answer questions, and see your score.

1. Set up React project with routing
2. Configure Supabase project (database tables, RLS policies)
3. Implement Supabase Auth (signup/login/logout)
4. Build Home screen with daily questions
5. Implement disappearing question animation + edit button
6. Build daily scorecard with score ring
7. Build monthly heat map grid
8. Implement streak tracking logic
9. Add fire effect animations (standard + blue flames)
10. XP calculation, leveling, and rank assignment logic
11. Daily log storage

### Phase 2: My Stats & Badges

**Goal:** Users can see their progress and earn badges — all in one combined "My Stats" screen.

1. Build My Stats screen (rank display, level, XP bar, stats: total check-ins, current streak, longest streak)
2. Seed badge definitions in Supabase (30 badges across 5 categories)
3. Implement badge unlock logic (check conditions after each daily log)
4. Badge unlock popup animation
5. Badge showcase on My Stats screen (organized by category: Streak, Nutrition, Sleep, Fitness, Special; earned = full color with rarity border, unearned = greyed out/locked)
6. Build Settings screen (sleep targets, custom goals)

### Phase 3: Social Features

**Goal:** Friends list and leaderboard make it competitive.

1. Build Friends screen (add by username, pending requests)
2. Build Leaderboard screen (rank as primary identifier, XP as secondary)
3. Add streak fire indicators to leaderboard entries
4. Friend request notifications

### Phase 4: Polish & PWA

**Goal:** App feels complete and can be shared with friends.

1. Add manifest.json and service worker
2. Test save-to-home-screen on iOS and Android
3. Level-up celebration animation (minor)
4. Rank-up full screen takeover animation (major)
5. Loading states and error handling
5. Make GitHub repo private
6. Final testing with friend group
7. Share the PWA link
