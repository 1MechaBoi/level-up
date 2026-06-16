import { useState } from 'react';
import { getRankForLevel } from '../lib/ranks';
import styles from './Friends.module.css';

/**
 * Friends — the hunter guild screen (BLUEPRINT Phase 3 / Social).
 * Add allies by username, respond to incoming requests, see pending
 * outgoing requests, and manage confirmed friends. Each ally shows
 * their rank crest, level and streak 🔥.
 */
export default function Friends({ game }) {
  const {
    friends, incomingRequests, outgoingRequests,
    addFriend, acceptRequest, declineRequest, removeFriend,
  } = game;

  const [username, setUsername] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function onAdd(e) {
    e.preventDefault();
    if (busy) return;
    setError('');
    setNotice('');
    setBusy(true);
    try {
      const target = await addFriend(username);
      setNotice(`Request sent to ${target.username}.`);
      setUsername('');
    } catch (err) {
      setError(err.message ?? 'Could not send request.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <p className={styles.kicker}>Hunter Guild</p>
        <h1 className={styles.title}>Allies</h1>
      </header>

      {/* Add ally */}
      <form className={styles.addForm} onSubmit={onAdd}>
        <input
          className={styles.input}
          type="text"
          placeholder="Add by username"
          value={username}
          onChange={(e) => { setUsername(e.target.value); setError(''); setNotice(''); }}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck="false"
        />
        <button className={styles.addBtn} type="submit" disabled={busy || !username.trim()}>
          {busy ? '…' : 'Send'}
        </button>
      </form>
      {error && <div className={styles.error}>{error}</div>}
      {notice && <div className={styles.notice}>{notice}</div>}

      {/* Incoming requests */}
      {incomingRequests.length > 0 && (
        <section className={styles.section}>
          <SectionHead label="Requests" count={incomingRequests.length} />
          <div className={styles.list}>
            {incomingRequests.map(({ friendship, profile }) => (
              <HunterRow key={friendship.id} profile={profile}>
                <button
                  className={styles.accept}
                  onClick={() => acceptRequest(friendship.id)}
                  aria-label="Accept"
                >
                  Accept
                </button>
                <button
                  className={styles.decline}
                  onClick={() => declineRequest(friendship.id)}
                  aria-label="Decline"
                >
                  ✕
                </button>
              </HunterRow>
            ))}
          </div>
        </section>
      )}

      {/* Confirmed friends */}
      <section className={styles.section}>
        <SectionHead label="Party" count={friends.length} />
        {friends.length === 0 ? (
          <p className={styles.empty}>No allies yet. Add a hunter by username above.</p>
        ) : (
          <div className={styles.list}>
            {friends.map(({ friendship, profile }) => (
              <HunterRow key={friendship.id} profile={profile} showStreak>
                <button
                  className={styles.decline}
                  onClick={() => removeFriend(friendship.id)}
                  aria-label="Remove ally"
                >
                  ✕
                </button>
              </HunterRow>
            ))}
          </div>
        )}
      </section>

      {/* Outgoing requests */}
      {outgoingRequests.length > 0 && (
        <section className={styles.section}>
          <SectionHead label="Pending" count={outgoingRequests.length} />
          <div className={styles.list}>
            {outgoingRequests.map(({ friendship, profile }) => (
              <HunterRow key={friendship.id} profile={profile}>
                <span className={styles.pendingTag}>Sent</span>
                <button
                  className={styles.decline}
                  onClick={() => declineRequest(friendship.id)}
                  aria-label="Cancel request"
                >
                  ✕
                </button>
              </HunterRow>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function SectionHead({ label, count }) {
  return (
    <div className={styles.sectionHead}>
      <span className={styles.sectionLabel}>{label}</span>
      <span className={styles.sectionCount}>{count}</span>
      <span className={styles.sectionLine} />
    </div>
  );
}

function HunterRow({ profile, children, showStreak = false }) {
  if (!profile) return null;
  const r = getRankForLevel(profile.level ?? 1);
  const streak = profile.current_streak ?? 0;
  return (
    <div className={styles.row}>
      <div
        className={styles.crest}
        style={r.gradient ? { background: r.gradient, '--rank-glow': r.glow }
          : { background: r.color, '--rank-glow': r.glow }}
      >
        <span className={styles.crestLetter}>{r.rank}</span>
      </div>
      <div className={styles.rowInfo}>
        <span className={styles.rowName}>{profile.username}</span>
        <span className={styles.rowMeta}>
          Lv {profile.level ?? 1}
          {showStreak && streak > 0 && (
            <span className={[styles.streak, streak >= 17 ? styles.streakBlue : ''].join(' ')}>
              · {streak}<span className={styles.flame}>🔥</span>
            </span>
          )}
        </span>
      </div>
      <div className={styles.rowActions}>{children}</div>
    </div>
  );
}
