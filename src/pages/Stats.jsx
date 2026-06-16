import { useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { getNextRank, getRankProgress } from '../lib/ranks';
import {
  RARITY_META, BADGE_CATEGORY_ORDER, BADGE_CATEGORY_META,
} from '../lib/badges';
import styles from './Stats.module.css';

/**
 * Stats — the "My Stats" screen (BLUEPRINT 7.3 / Phase 2).
 * Rank display + level/XP, lifetime stats, and the badge showcase
 * grouped by category. Earned badges are full color with a rarity
 * border; unearned badges are greyed out and locked.
 */
export default function Stats({ game }) {
  const { user } = useAuth();
  const {
    profile, level, rank, streak, longestStreak, totalCheckIns,
    badges, earnedIds,
  } = game;

  const next = getNextRank(rank.rank);
  const rankProgress = getRankProgress(level.level);
  const earnedCount = earnedIds.size;

  const grouped = useMemo(() => {
    const g = {};
    for (const cat of BADGE_CATEGORY_ORDER) g[cat] = [];
    for (const b of badges) {
      if (g[b.category]) g[b.category].push(b);
    }
    for (const cat of BADGE_CATEGORY_ORDER) {
      g[cat].sort(
        (a, b) => (RARITY_META[a.rarity]?.rank ?? 0) - (RARITY_META[b.rarity]?.rank ?? 0),
      );
    }
    return g;
  }, [badges]);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <p className={styles.kicker}>Hunter Profile</p>
        <h1 className={styles.name}>{user?.username ?? profile.username}</h1>
      </header>

      {/* Rank crest */}
      <div className={styles.rankCard} style={{ '--rank-color': rank.color, '--rank-glow': rank.glow }}>
        <div
          className={styles.crest}
          style={rank.gradient ? { background: rank.gradient } : { background: rank.color }}
        >
          <span className={styles.crestLetter}>{rank.rank}</span>
        </div>
        <div className={styles.rankInfo}>
          <span className={styles.rankName}>{rank.name}</span>
          <span className={styles.levelLine}>
            Level <strong>{level.level}</strong>
          </span>
          <span className={styles.xpTotal}>{profile.xp.toLocaleString()} XP</span>
        </div>
      </div>

      {/* Level XP bar */}
      <div className={styles.barSection}>
        <div className={styles.barTrack}>
          <div className={styles.barFill} style={{ width: `${level.percent}%` }} />
        </div>
        <div className={styles.barLabels}>
          <span>Lv {level.level}</span>
          <span className={styles.mono}>{level.xpIntoLevel} / {level.xpForLevel} XP</span>
        </div>
      </div>

      {/* Rank progression */}
      <div className={styles.rankProgress}>
        <span className={styles.rankCur} style={{ color: rank.color }}>{rank.rank}</span>
        <div className={styles.rankTrack}>
          <div className={styles.rankBarFill} style={{ width: `${rankProgress}%` }} />
        </div>
        {next
          ? <span className={styles.rankNext}>{next.rank}</span>
          : <span className={styles.rankNext} style={{ color: rank.color }}>MAX</span>}
      </div>

      {/* Lifetime stats */}
      <div className={styles.statGrid}>
        <Stat value={totalCheckIns} label="Check-ins" />
        <Stat value={streak} label="Streak" suffix={streak > 0 ? '🔥' : ''} />
        <Stat value={longestStreak} label="Longest" suffix={longestStreak > 0 ? '🔥' : ''} />
        <Stat value={`${earnedCount}/${badges.length}`} label="Badges" />
      </div>

      {/* Badge showcase */}
      <h2 className={styles.showcaseTitle}>Badges</h2>
      {BADGE_CATEGORY_ORDER.map((cat) => {
        const list = grouped[cat];
        if (!list?.length) return null;
        const meta = BADGE_CATEGORY_META[cat];
        const earnedInCat = list.filter((b) => earnedIds.has(b.id)).length;
        return (
          <section key={cat} className={styles.catSection}>
            <div className={styles.catHead}>
              <span className={styles.catIcon}>{meta.icon}</span>
              <span className={styles.catLabel}>{meta.label}</span>
              <span className={styles.catCount}>{earnedInCat}/{list.length}</span>
              <span className={styles.catLine} />
            </div>
            <div className={styles.badgeGrid}>
              {list.map((b) => (
                <BadgeTile key={b.id} badge={b} earned={earnedIds.has(b.id)} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function Stat({ value, label, suffix = '' }) {
  return (
    <div className={styles.statTile}>
      <span className={styles.statValue}>{value}{suffix}</span>
      <span className={styles.statLabel}>{label}</span>
    </div>
  );
}

function BadgeTile({ badge, earned }) {
  const meta = RARITY_META[badge.rarity] ?? RARITY_META.common;
  return (
    <div
      className={[styles.badge, earned ? styles.earned : styles.locked].join(' ')}
      style={earned ? { '--rarity-color': meta.color, '--rarity-glow': meta.glow } : undefined}
      title={`${badge.name} — ${badge.description}`}
    >
      <span className={styles.badgeIcon}>{earned ? badge.icon : '🔒'}</span>
      <span className={styles.badgeName}>{badge.name}</span>
      <span className={styles.badgeRarity}>{earned ? meta.label : 'Locked'}</span>
    </div>
  );
}
