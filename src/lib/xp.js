/**
 * xp.js — Daily XP scoring (BLUEPRINT section 5.1)
 *
 *   Yes answer       : 10 XP
 *   No answer        : 0 XP
 *   Step tiers       : <5k = 0, 5k-7k = 10, 7k-10k = 15, 10k+ = 25
 *   Streak bonus     : at 7+ day streak, daily XP * 1.5
 *   Perfect day bonus: 100% score => +20 XP (applied after streak multiplier)
 */

export const YES_XP = 10;
export const PERFECT_DAY_BONUS = 20;
export const STREAK_THRESHOLD = 7;
export const STREAK_MULTIPLIER = 1.5;

export const STEP_TIERS = [
  { id: 'under5k', label: 'Under 5,000', sub: 'steps',        xp: 0,  hit: false },
  { id: '5k7k',    label: '5,000 – 7,000', sub: 'steps',      xp: 10, hit: true  },
  { id: '7k10k',   label: '7,000 – 10,000', sub: 'steps',     xp: 15, hit: true  },
  { id: '10kplus', label: '10,000+', sub: 'steps',            xp: 25, hit: true  },
];

export function stepTier(id) {
  return STEP_TIERS.find((t) => t.id === id) ?? null;
}

/**
 * XP for a single answer.
 * @param {object} question
 * @param {boolean|string} answer — boolean for yes/no, tier id for steps
 */
export function xpForAnswer(question, answer) {
  if (question.type === 'steps') {
    return stepTier(answer)?.xp ?? 0;
  }
  return answer === true ? YES_XP : 0;
}

/** Whether an answer counts as a "hit" (a yes) for score/category purposes. */
export function isHit(question, answer) {
  if (question.type === 'steps') return stepTier(answer)?.hit ?? false;
  return answer === true;
}

/**
 * Compute the full daily result from a set of answers.
 *
 * @param {Array} questions  full active question list
 * @param {Object} answers   map of questionId -> answer
 * @param {number} streak    current streak (in days), pre-today
 * @returns {{
 *   baseXp: number,
 *   streakApplied: boolean,
 *   perfect: boolean,
 *   xpEarned: number,
 *   score: number,            // 0-100 percent of questions hit
 *   hits: number,
 *   total: number,
 *   categoriesHit: number,    // categories with >=1 hit
 *   totalCategories: number
 * }}
 */
export function computeDailyResult(questions, answers, streak = 0) {
  let baseXp = 0;
  let hits = 0;
  const total = questions.length;
  const hitCategories = new Set();
  const allCategories = new Set();

  for (const q of questions) {
    allCategories.add(q.category);
    if (!(q.id in answers)) continue;
    const ans = answers[q.id];
    baseXp += xpForAnswer(q, ans);
    if (isHit(q, ans)) {
      hits += 1;
      hitCategories.add(q.category);
    }
  }

  const score = total > 0 ? Math.round((hits / total) * 100) : 0;
  const perfect = total > 0 && hits === total;

  const streakApplied = streak >= STREAK_THRESHOLD;
  let xpEarned = streakApplied ? Math.round(baseXp * STREAK_MULTIPLIER) : baseXp;
  if (perfect) xpEarned += PERFECT_DAY_BONUS;

  return {
    baseXp,
    streakApplied,
    perfect,
    xpEarned,
    score,
    hits,
    total,
    categoriesHit: hitCategories.size,
    totalCategories: allCategories.size,
  };
}

/** A day "counts" toward the streak if 3+ of 4 categories are hit. */
export const STREAK_CATEGORY_REQUIREMENT = 3;

export function dayQualifiesForStreak(categoriesHit) {
  return categoriesHit >= STREAK_CATEGORY_REQUIREMENT;
}
