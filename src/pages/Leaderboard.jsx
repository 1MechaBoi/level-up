import { getRankForLevel } from '../lib/ranks';
import styles from './Leaderboard.module.css';

/**
 * Leaderboard — ranks the hunter and their allies (BLUEPRINT Phase 3).
 * Rank crest is the primary status symbol; XP is the sort key and
 * secondary stat; current streak shows a 🔥 (blue flame 🔵 at 17+).
 * The signed-in hunter's row is highlighted.
 */
export default function Leaderboard({ game }) {
  const { leaderboard } = game;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <p className={styles.kicker}>Guild Rankings</p>
        <h1 className={styles.title}>Leaderboard</h1>
      </header>

      {leaderboard.length <= 1 ? (
        <p className={styles.empty}>
          Add allies on the Friends tab to see how you rank against your party.
        </p>
      ) : (
        <ol className={styles.board}>
          {leaderboard.map((row) => (
            <Row key={row.id} row={row} />
          ))}
        </ol>
      )}
    </div>
  );
}

function Row({ row }) {
  const r = getRankForLevel(row.level ?? 1);
  const streak = row.current_streak ?? 0;
  const top3 = row.position <= 3;
  return (
    <li
      className={[styles.row, row.isMe ? styles.me : '', top3 ? styles.top : ''].join(' ')}
      style={{ '--rank-color': r.color, '--rank-glow': r.glow }}
    >
      <span className={[styles.position, top3 ? styles.medal : ''].join(' ')}>
        {row.position}
      </span>
      <div
        className={styles.crest}
        style={r.gradient ? { background: r.gradient } : { background: r.color }}
      >
        <span className={styles.crestLetter}>{r.rank}</span>
      </div>
      <div className={styles.info}>
        <span className={styles.name}>
          {row.username}
          {row.isMe && <span className={styles.youTag}>YOU</span>}
        </span>
        <span className={styles.meta}>
          {r.name} · Lv {row.level ?? 1}
          {streak > 0 && (
            <span className={[styles.streak, streak >= 17 ? styles.streakBlue : ''].join(' ')}>
              {' · '}{streak}<span className={styles.flame}>🔥</span>
            </span>
          )}
        </span>
      </div>
      <span className={styles.xp}>{(row.xp ?? 0).toLocaleString()}<small> XP</small></span>
    </li>
  );
}
