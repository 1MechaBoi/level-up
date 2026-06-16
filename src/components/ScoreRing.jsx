import { motivationalLine } from '../lib/questions';
import styles from './ScoreRing.module.css';

function ringColor(score) {
  if (score >= 81) return 'var(--score-max)';
  if (score >= 61) return 'var(--score-high)';
  if (score >= 41) return 'var(--score-mid)';
  return 'var(--score-low)';
}

/**
 * ScoreRing — the daily scorecard (BLUEPRINT 7.2.5).
 * Large circular progress ring + supporting stats.
 */
export default function ScoreRing({
  score, xpEarned, streak, categoriesHit, totalCategories, perfect, streakApplied, onEdit,
}) {
  const R = 80;
  const STROKE = 12;
  const circ = 2 * Math.PI * R;
  const offset = circ - (Math.min(100, Math.max(0, score)) / 100) * circ;
  const color = ringColor(score);

  return (
    <div className={styles.card}>
      <div className={styles.topRow}>
        <span className={styles.title}>Daily Report</span>
        {onEdit && (
          <button className={styles.edit} type="button" onClick={onEdit}>
            Edit Answers
          </button>
        )}
      </div>

      <div className={styles.ringWrap} style={{ '--ring-color': color }}>
        <svg
          className={styles.ring}
          width="184"
          height="184"
          viewBox="0 0 184 184"
          style={{ '--ring-circ': circ, '--ring-offset': offset }}
        >
          <circle cx="92" cy="92" r={R} className={styles.track} strokeWidth={STROKE} fill="none" />
          <circle
            cx="92" cy="92" r={R}
            className={styles.fill}
            stroke={color}
            strokeWidth={STROKE}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={circ}
            transform="rotate(-90 92 92)"
          />
        </svg>
        <div className={styles.center}>
          <span className={styles.score} style={{ color }}>{score}</span>
          <span className={styles.pct} style={{ color }}>%</span>
        </div>
        {perfect && <div className={styles.perfectBadge}>PERFECT</div>}
      </div>

      <p className={styles.message}>{motivationalLine(score)}</p>

      <div className={styles.stats}>
        <div className={styles.stat}>
          <span className={styles.statValue}>+{xpEarned}</span>
          <span className={styles.statLabel}>XP Earned</span>
          {streakApplied && <span className={styles.bonusTag}>1.5×</span>}
        </div>
        <div className={styles.stat}>
          <span className={styles.statValue}>{streak}🔥</span>
          <span className={styles.statLabel}>Streak</span>
        </div>
        <div className={styles.stat}>
          <span className={styles.statValue}>{categoriesHit}/{totalCategories}</span>
          <span className={styles.statLabel}>Categories</span>
        </div>
      </div>
    </div>
  );
}
