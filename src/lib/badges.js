/**
 * badges.js — badge condition evaluation (BLUEPRINT section 6)
 *
 * Pure, deterministic: given the badge catalog and the user's current game
 * context, returns the set of badge names whose conditions are met. The
 * catalog's `condition` JSON drives evaluation (see supabase/seed_badges.sql).
 */

import { keyToDate } from './dates';

/** Rarity tiers — borders / glow for showcase + unlock popup (BLUEPRINT 6.1). */
export const RARITY_META = {
  common:    { label: 'Common',    color: '#94a3b8', glow: 'rgba(148,163,184,0.4)',  rank: 0 },
  rare:      { label: 'Rare',      color: '#60a5fa', glow: 'rgba(96,165,250,0.5)',   rank: 1 },
  epic:      { label: 'Epic',      color: '#a855f7', glow: 'rgba(168,85,247,0.55)',  rank: 2 },
  legendary: { label: 'Legendary', color: '#f59e0b', glow: 'rgba(245,158,11,0.6)',   rank: 3 },
};

/** Display order for the showcase (BLUEPRINT 7.3). */
export const BADGE_CATEGORY_ORDER = ['streak', 'nutrition', 'sleep', 'fitness', 'special'];

export const BADGE_CATEGORY_META = {
  streak:    { label: 'Streak',    icon: '🔥' },
  nutrition: { label: 'Nutrition', icon: '🍎' },
  sleep:     { label: 'Sleep',     icon: '🌙' },
  fitness:   { label: 'Fitness',   icon: '💪' },
  special:   { label: 'Special',   icon: '🏆' },
};

const STEP_HIT_TIERS = new Set(['5k7k', '7k10k', '10kplus']);

/** Per-day predicate for a habit key against a log's answers. */
function habitHit(answers, key) {
  if (!answers) return false;
  if (key === 'steps5k') return STEP_HIT_TIERS.has(answers.steps);
  if (key === 'steps10k') return answers.steps === '10kplus';
  return answers[key] === true;
}

const CATEGORY_KEYS = {
  Nutrition: ['water', 'produce', 'junk', 'meal'],
  Sleep: ['bedtime', 'wakeup', 'hours', 'screens'],
  Fitness: ['exercise', 'stretch'], // steps handled separately if ever needed
};

/** Per-day predicate: every question in a category was a hit. */
function categoryPerfect(answers, category) {
  const keys = CATEGORY_KEYS[category] ?? [];
  return keys.length > 0 && keys.every((k) => answers?.[k] === true);
}

/**
 * Longest run of CONSECUTIVE calendar days for which `predicate(log)` holds.
 * A gap in dates (missed/failed day) resets the run.
 */
function longestRun(logs, predicate) {
  const keys = Object.keys(logs).sort();
  let best = 0;
  let run = 0;
  let prevKey = null;
  for (const key of keys) {
    const ok = predicate(logs[key]);
    if (!ok) { run = 0; prevKey = null; continue; }
    if (prevKey) {
      const diff = Math.round((keyToDate(key) - keyToDate(prevKey)) / 86400000);
      run = diff === 1 ? run + 1 : 1;
    } else {
      run = 1;
    }
    if (run > best) best = run;
    prevKey = key;
  }
  return best;
}

/** Evaluate a single condition against the context. */
function conditionMet(cond, ctx) {
  switch (cond?.type) {
    case 'streak':
      return ctx.longestStreak >= cond.value;
    case 'habit':
      return longestRun(ctx.logs, (log) => habitHit(log.answers, cond.key)) >= cond.value;
    case 'category':
      return longestRun(ctx.logs, (log) => categoryPerfect(log.answers, cond.key)) >= cond.value;
    case 'checkins':
      return ctx.totalCheckIns >= cond.value;
    case 'perfect_day':
      return Object.values(ctx.logs).some((log) => log.score === 100);
    case 'perfect_streak':
      return longestRun(ctx.logs, (log) => log.score === 100) >= cond.value;
    case 'level':
      return ctx.level >= cond.value;
    case 'friends':
      return ctx.friendCount >= cond.value;
    case 'leaderboard_top':
      return ctx.leaderboardTop === true;
    default:
      return false;
  }
}

/**
 * Return the set of badge names (Set<string>) currently earned.
 * @param {Array} badges  catalog rows ({ name, condition, ... })
 * @param {object} ctx    { logs, longestStreak, totalCheckIns, level, friendCount, leaderboardTop }
 */
export function evaluateEarnedBadges(badges, ctx) {
  const earned = new Set();
  for (const b of badges) {
    if (conditionMet(b.condition, ctx)) earned.add(b.name);
  }
  return earned;
}
