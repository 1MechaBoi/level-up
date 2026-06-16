import { useEffect } from 'react';
import { getRankForLevel } from '../lib/ranks';
import { RARITY_META } from '../lib/badges';
import styles from './Celebration.module.css';

/**
 * LevelUpToast — minor celebration (BLUEPRINT 5.4).
 * Quick flash + number slam, auto-dismisses ~2s.
 */
export function LevelUpToast({ level, onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2000);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <div className={styles.levelToast} role="status">
      <div className={styles.flash} />
      <div className={styles.levelInner}>
        <span className={styles.levelKicker}>Level Up</span>
        <span className={styles.levelNum}>{level}</span>
      </div>
    </div>
  );
}

/**
 * RankUpOverlay — major celebration (BLUEPRINT 5.4).
 * Full-screen takeover: rank letter slams in, shockwave ripple,
 * color flood matching the rank tier. Holds 3-4s.
 */
export function RankUpOverlay({ rank, onDone }) {
  const data = getRankForLevel(rankToLevel(rank));

  useEffect(() => {
    const t = setTimeout(onDone, 3600);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <div
      className={styles.rankOverlay}
      style={{ '--rank-color': data.color, '--rank-glow': data.glow }}
      role="alertdialog"
      aria-label={`Rank up to ${data.name}`}
      onClick={onDone}
    >
      <div
        className={styles.flood}
        style={data.gradient ? { background: data.gradient } : { background: data.color }}
      />
      <div className={styles.shockwave} />
      <div className={styles.shockwave2} />

      <div className={styles.rankContent}>
        <span className={styles.rankKicker}>Rank Up</span>
        <span
          className={styles.rankLetter}
          style={data.gradient
            ? { backgroundImage: data.gradient, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }
            : { color: data.color }}
        >
          {data.rank}
        </span>
        <span className={styles.rankName}>{data.name}</span>
        <span className={styles.rankSub}>You have ascended, Hunter.</span>
      </div>
    </div>
  );
}

/** Cheap reverse-lookup so the overlay can pull rank colors by letter. */
function rankToLevel(rankLetter) {
  const map = { E: 1, D: 6, C: 16, B: 31, A: 51, S: 81 };
  return map[rankLetter] ?? 1;
}

/**
 * BadgeUnlockToast — badge earned popup (BLUEPRINT 6 / Phase 2.4).
 * Rarity-colored crest slides in; auto-dismisses ~2.6s.
 */
export function BadgeUnlockToast({ badge, onDone }) {
  const meta = RARITY_META[badge.rarity] ?? RARITY_META.common;

  useEffect(() => {
    const t = setTimeout(onDone, 2600);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <div
      className={styles.badgeToast}
      style={{ '--rarity-color': meta.color, '--rarity-glow': meta.glow }}
      role="status"
      onClick={onDone}
    >
      <div className={styles.badgeCrest}>
        <span className={styles.badgeIcon}>{badge.icon}</span>
      </div>
      <div className={styles.badgeMeta}>
        <span className={styles.badgeKicker}>Badge Unlocked · {meta.label}</span>
        <span className={styles.badgeName}>{badge.name}</span>
        <span className={styles.badgeDesc}>{badge.description}</span>
      </div>
    </div>
  );
}
