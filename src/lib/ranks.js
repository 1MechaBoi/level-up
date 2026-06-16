/**
 * ranks.js — Rank tiers (BLUEPRINT section 5.3)
 *
 * Ranks are LEVEL-based, not XP-based:
 *   E-Rank: levels 1-5
 *   D-Rank: levels 6-15
 *   C-Rank: levels 16-30
 *   B-Rank: levels 31-50
 *   A-Rank: levels 51-80
 *   S-Rank: levels 81+
 *
 * Rank is the primary status symbol; level is secondary.
 */

export const RANKS = [
  { rank: 'E', name: 'E-Rank', minLevel: 1,  maxLevel: 5,        color: '#94a3b8', glow: 'rgba(148,163,184,0.45)' },
  { rank: 'D', name: 'D-Rank', minLevel: 6,  maxLevel: 15,       color: '#60a5fa', glow: 'rgba(96,165,250,0.5)'  },
  { rank: 'C', name: 'C-Rank', minLevel: 16, maxLevel: 30,       color: '#10b981', glow: 'rgba(16,185,129,0.5)'  },
  { rank: 'B', name: 'B-Rank', minLevel: 31, maxLevel: 50,       color: '#a855f7', glow: 'rgba(168,85,247,0.55)' },
  { rank: 'A', name: 'A-Rank', minLevel: 51, maxLevel: 80,       color: '#f59e0b', glow: 'rgba(245,158,11,0.55)' },
  { rank: 'S', name: 'S-Rank', minLevel: 81, maxLevel: Infinity, color: '#ef4444', glow: 'rgba(239,68,68,0.6)',
    gradient: 'linear-gradient(135deg, #ef4444 0%, #f59e0b 100%)' },
];

/** Resolve rank metadata for a given level. */
export function getRankForLevel(level = 1) {
  const lvl = Math.max(1, Math.floor(level));
  for (const r of RANKS) {
    if (lvl >= r.minLevel && lvl <= r.maxLevel) return r;
  }
  return RANKS[RANKS.length - 1];
}

/** The rank above the given one (null if already S). */
export function getNextRank(rank) {
  const idx = RANKS.findIndex((r) => r.rank === rank);
  return idx >= 0 && idx < RANKS.length - 1 ? RANKS[idx + 1] : null;
}

/**
 * Progress (0-100) through the current rank's level band,
 * based on whole levels cleared within the band.
 */
export function getRankProgress(level) {
  const r = getRankForLevel(level);
  if (r.maxLevel === Infinity) return 100;
  const span = r.maxLevel - r.minLevel + 1;
  const cleared = Math.min(level - r.minLevel, span);
  return Math.round((cleared / span) * 100);
}
