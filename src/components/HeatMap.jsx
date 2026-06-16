import { monthGrid, monthLabel, todayKey } from '../lib/dates';
import styles from './HeatMap.module.css';

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

/** Score -> heat intensity class (0 = none). */
function heatLevel(score) {
  if (score == null) return 0;
  if (score >= 81) return 4;
  if (score >= 61) return 3;
  if (score >= 41) return 2;
  if (score >= 1) return 1;
  return 1; // logged but 0%
}

/**
 * Fire tier from streak length (BLUEPRINT 7.2.6):
 *   0-6   -> none
 *   7-16  -> standard orange
 *   17+   -> blue flames (hero reward)
 */
function fireTier(streak) {
  if (streak >= 17) return 'blue';
  if (streak >= 7) return 'standard';
  return 'none';
}

export default function HeatMap({ dailyScores = {}, streak = 0, today = new Date() }) {
  const weeks = monthGrid(today);
  const tier = fireTier(streak);
  const tKey = todayKey();
  const nowKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const todayCellKey = nowKey(today);

  return (
    <div className={[styles.card, tier !== 'none' ? styles[`fire_${tier}`] : ''].join(' ')}>
      <div className={styles.head}>
        <span className={styles.month}>{monthLabel(today)}</span>
        {tier !== 'none' && (
          <span className={[styles.streakTag, styles[`tag_${tier}`]].join(' ')}>
            {tier === 'blue' ? '🔥' : '🔥'} {streak}-day streak
          </span>
        )}
      </div>

      <div className={styles.weekdays}>
        {WEEKDAYS.map((d, i) => (
          <span key={i} className={styles.weekday}>{d}</span>
        ))}
      </div>

      <div className={styles.grid}>
        {weeks.flatMap((week, wi) =>
          week.map((key, di) => {
            if (!key) return <span key={`${wi}-${di}`} className={styles.pad} />;
            const score = dailyScores[key];
            const lvl = heatLevel(score);
            const isFuture = key > tKey;
            const isToday = key === todayCellKey;
            const dayNum = Number(key.slice(-2));
            return (
              <span
                key={key}
                className={[
                  styles.cell,
                  styles[`h${lvl}`],
                  isFuture ? styles.future : '',
                  isToday ? styles.today : '',
                ].join(' ')}
                title={score != null ? `${score}%` : ''}
              >
                {dayNum}
              </span>
            );
          })
        )}
      </div>

      {tier === 'blue' && (
        <div className={styles.embers} aria-hidden>
          {Array.from({ length: 9 }).map((_, i) => (
            <span key={i} className={styles.ember} style={{ '--i': i }} />
          ))}
        </div>
      )}
    </div>
  );
}
