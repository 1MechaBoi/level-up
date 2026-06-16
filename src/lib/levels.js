/**
 * levels.js — XP curve & leveling (BLUEPRINT section 5.2)
 *
 * Level 1 -> 2: 100 XP
 * Level 2 -> 3: 250 XP
 * Level 3 -> 4: 500 XP
 * Level 4 -> 5: 800 XP
 * Level 5+    : (level * 200) XP to clear that level
 *
 * "level * 200" is the cost to advance FROM that level to the next.
 */

/** XP cost to advance FROM `level` to `level + 1`. */
export function levelStepCost(level) {
  switch (level) {
    case 1: return 100;
    case 2: return 250;
    case 3: return 500;
    case 4: return 800;
    default: return level * 200; // level 5 -> 6 = 1000, etc.
  }
}

/** Cumulative XP required to REACH a given level (level 1 = 0). */
export function cumulativeXpForLevel(level) {
  let total = 0;
  for (let l = 1; l < level; l++) total += levelStepCost(l);
  return total;
}

/**
 * Derive level progress data from a total XP amount.
 * @param {number} totalXp
 * @returns {{
 *   level: number,
 *   xpIntoLevel: number,
 *   xpForLevel: number,
 *   xpToNext: number,
 *   percent: number,
 *   totalXp: number
 * }}
 */
export function getLevelData(totalXp = 0) {
  const xp = Math.max(0, Math.floor(totalXp));
  let level = 1;
  let consumed = 0;

  // Walk up levels while we can afford the next step.
  // Cap the walk so a runaway value can't loop forever.
  while (level < 999) {
    const step = levelStepCost(level);
    if (xp - consumed >= step) {
      consumed += step;
      level += 1;
    } else {
      break;
    }
  }

  const xpIntoLevel = xp - consumed;
  const xpForLevel = levelStepCost(level);
  const xpToNext = xpForLevel - xpIntoLevel;
  const percent = Math.min(100, (xpIntoLevel / xpForLevel) * 100);

  return { level, xpIntoLevel, xpForLevel, xpToNext, percent, totalXp: xp };
}
