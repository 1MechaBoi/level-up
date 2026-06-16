import { getNextRank, getRankProgress } from '../lib/ranks';
import styles from './StatusHeader.module.css';

/**
 * StatusHeader — the hunter status panel.
 * Rank is the primary status symbol; level + XP are secondary (BLUEPRINT 5.3).
 */
export default function StatusHeader({ username, profile, level, rank, streak }) {
  const next = getNextRank(rank.rank);
  const rankProgress = getRankProgress(level.level);

  return (
    <header className={styles.header} style={{ '--rank-color': rank.color, '--rank-glow': rank.glow }}>
      <div className={styles.greetRow}>
        <div>
          <p className={styles.greeting}>Welcome back, Hunter</p>
          <h1 className={styles.name}>{username}</h1>
        </div>
        {streak >= 7 && (
          <div className={[styles.streakChip, streak >= 17 ? styles.streakBlue : ''].join(' ')}>
            <span>🔥</span>
            <span className={styles.streakNum}>{streak}</span>
          </div>
        )}
      </div>

      <div className={styles.statusCard}>
        <div
          className={styles.crest}
          style={rank.gradient ? { background: rank.gradient } : { background: rank.color }}
        >
          <span className={styles.crestLetter}>{rank.rank}</span>
        </div>

        <div className={styles.meta}>
          <div className={styles.rankName}>{rank.name}</div>
          <div className={styles.levelRow}>
            <span className={styles.levelLabel}>Level</span>
            <span className={styles.levelNum}>{level.level}</span>
          </div>
        </div>

        <div className={styles.xpBlock}>
          <span className={styles.xpTotal}>{profile.xp.toLocaleString()}</span>
          <span className={styles.xpUnit}>Total XP</span>
        </div>
      </div>

      {/* Level XP bar */}
      <div className={styles.barSection}>
        <div className={styles.barTrack}>
          <div
            className={styles.barFill}
            style={{ width: `${level.percent}%` }}
          />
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
    </header>
  );
}
