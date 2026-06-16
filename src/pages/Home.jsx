import { useState, useMemo, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { CATEGORY_ORDER, CATEGORY_META } from '../lib/questions';
import { computeDailyResult } from '../lib/xp';
import { todayKey } from '../lib/dates';
import QuestCard from '../components/QuestCard';
import ScoreRing from '../components/ScoreRing';
import HeatMap from '../components/HeatMap';
import StatusHeader from '../components/StatusHeader';
import { LevelUpToast, RankUpOverlay, BadgeUnlockToast } from '../components/Celebration';
import styles from './Home.module.css';

const DISMISS_MS = 320;

export default function Home({ game }) {
  const { user } = useAuth();
  const {
    profile, questions, todayLog, dailyScores,
    streak, priorStreak, level, rank, submitDay,
  } = game;

  // mode: 'quest' (answering) | 'report' (scorecard) | 'edit'
  const [mode, setMode] = useState(todayLog ? 'report' : 'quest');
  const [answers, setAnswers] = useState(todayLog?.answers ?? {});
  const [dismissingId, setDismissingId] = useState(null);
  const [levelUp, setLevelUp] = useState(null);
  const [rankUp, setRankUp] = useState(null);
  const [badgeQueue, setBadgeQueue] = useState([]);
  const [saveError, setSaveError] = useState(null);
  const dismissTimer = useRef(null);

  // If a log already exists for today (e.g. after reload), reflect it.
  useEffect(() => {
    if (todayLog) {
      setAnswers(todayLog.answers);
      setMode((m) => (m === 'edit' ? m : 'report'));
    }
  }, [todayLog]);

  useEffect(() => () => clearTimeout(dismissTimer.current), []);

  const answeredCount = Object.keys(answers).length;
  const total = questions.length;

  // Live (uncommitted) result while answering/editing.
  const liveResult = useMemo(
    () => computeDailyResult(questions, answers, priorStreak),
    [questions, answers, priorStreak],
  );

  // Committed result for the report view.
  const reportResult = useMemo(() => {
    if (!todayLog) return liveResult;
    return computeDailyResult(questions, todayLog.answers, priorStreak);
  }, [todayLog, questions, priorStreak, liveResult]);

  const firstUnansweredId = useMemo(() => {
    const q = questions.find((q) => !(q.id in answers));
    return q?.id ?? null;
  }, [questions, answers]);

  const grouped = useMemo(() => {
    const g = {};
    for (const cat of CATEGORY_ORDER) {
      const qs = questions.filter((q) => q.category === cat);
      if (qs.length) g[cat] = qs;
    }
    return g;
  }, [questions]);

  function handleAnswer(id, value) {
    const next = { ...answers, [id]: value };

    if (mode === 'quest') {
      // Play the dismiss animation, then commit the answer to state.
      setDismissingId(id);
      clearTimeout(dismissTimer.current);
      dismissTimer.current = setTimeout(() => {
        setAnswers(next);
        setDismissingId(null);
        if (Object.keys(next).length >= total) finalize(next);
      }, DISMISS_MS);
    } else {
      // Edit mode: update immediately, no dismiss.
      setAnswers(next);
    }
  }

  async function finalize(finalAnswers) {
    setMode('report');
    try {
      const outcome = await submitDay(finalAnswers);
      // Queue celebrations: rank-up takes precedence and shows after level-up.
      if (outcome.newLevel > outcome.prevLevel) setLevelUp(outcome.newLevel);
      if (outcome.newRank !== outcome.prevRank) setRankUp(outcome.newRank);
      if (outcome.newBadges?.length) setBadgeQueue((q) => [...q, ...outcome.newBadges]);
    } catch (e) {
      setSaveError(e.message ?? 'Could not save your quest. Check your connection.');
    }
  }

  function handleDone() {
    finalize(answers);
  }

  const heatScores = useMemo(() => {
    const map = { ...dailyScores };
    if (mode === 'report' && todayLog) map[todayKey()] = reportResult.score;
    return map;
  }, [dailyScores, mode, todayLog, reportResult.score]);

  const isAnswering = mode === 'quest' || mode === 'edit';

  return (
    <div className={styles.page}>
      <StatusHeader
        username={user?.username ?? profile.username}
        profile={profile}
        level={level}
        rank={rank}
        streak={streak}
      />

      <div className={styles.body}>
        {isAnswering && (
          <>
            <div className={styles.questHead}>
              <div>
                <h2 className={styles.questTitle}>
                  {mode === 'edit' ? 'Edit Your Answers' : "Today's Quest"}
                </h2>
                <p className={styles.questSub}>
                  {mode === 'edit'
                    ? 'Adjust anything, then lock it in.'
                    : 'Log yesterday. Earn your XP.'}
                </p>
              </div>
              {mode === 'edit' && (
                <button className={styles.doneBtn} onClick={handleDone}>Done</button>
              )}
            </div>

            <div className={styles.progress}>
              <div className={styles.progressTrack}>
                <div
                  className={styles.progressFill}
                  style={{ width: `${(answeredCount / total) * 100}%` }}
                />
              </div>
              <span className={styles.progressText}>{answeredCount}/{total}</span>
            </div>

            <div className={styles.quests}>
              {CATEGORY_ORDER.map((cat) => {
                const qs = grouped[cat];
                if (!qs) return null;
                // In quest mode, hide cards that are fully answered (and not mid-dismiss).
                const visible = mode === 'edit'
                  ? qs
                  : qs.filter((q) => !(q.id in answers) || q.id === dismissingId);
                if (visible.length === 0) return null;
                const meta = CATEGORY_META[cat];

                return (
                  <div key={cat} className={styles.catGroup}>
                    <div className={styles.catDivider}>
                      <span className={styles.catIcon}>{meta.icon}</span>
                      <span className={styles.catName} style={{ color: meta.color }}>{meta.label}</span>
                      <span className={styles.catLine} />
                    </div>
                    {visible.map((q) => (
                      <QuestCard
                        key={q.id}
                        question={q}
                        answer={answers[q.id]}
                        onAnswer={handleAnswer}
                        dismissing={mode === 'quest' && q.id === dismissingId}
                        active={mode === 'quest' && q.id === firstUnansweredId}
                        editing={mode === 'edit'}
                      />
                    ))}
                  </div>
                );
              })}
            </div>
          </>
        )}

        {mode === 'report' && (
          <div className={styles.report}>
            {saveError && <div className={styles.saveError}>{saveError}</div>}
            <ScoreRing
              score={reportResult.score}
              xpEarned={reportResult.xpEarned}
              streak={streak}
              categoriesHit={reportResult.categoriesHit}
              totalCategories={reportResult.totalCategories}
              perfect={reportResult.perfect}
              streakApplied={reportResult.streakApplied}
              onEdit={() => setMode('edit')}
            />
            <HeatMap dailyScores={heatScores} streak={streak} today={new Date()} />
          </div>
        )}
      </div>

      {levelUp && <LevelUpToast level={levelUp} onDone={() => setLevelUp(null)} />}
      {rankUp && <RankUpOverlay rank={rankUp} onDone={() => setRankUp(null)} />}
      {!levelUp && !rankUp && badgeQueue.length > 0 && (
        <BadgeUnlockToast
          badge={badgeQueue[0]}
          onDone={() => setBadgeQueue((q) => q.slice(1))}
        />
      )}
    </div>
  );
}
