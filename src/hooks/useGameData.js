import { useState, useCallback, useMemo, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  fetchProfile, updateProfile,
  fetchSettings, saveSettings,
  fetchLogs, upsertLog,
  fetchBadges, fetchUserBadges, awardBadges,
  searchUserByUsername, fetchFriendships, fetchUsersByIds,
  sendFriendRequest, respondToFriendRequest, removeFriendship,
  DEFAULT_SETTINGS,
} from '../lib/db';
import { todayKey, calcStreak, formatTime } from '../lib/dates';
import { buildQuestions } from '../lib/questions';
import { computeDailyResult, dayQualifiesForStreak } from '../lib/xp';
import { getLevelData } from '../lib/levels';
import { getRankForLevel } from '../lib/ranks';
import { evaluateEarnedBadges } from '../lib/badges';

/**
 * useGameData — single source of truth for the signed-in user's game state,
 * backed by Supabase. Loads profile, settings and logs, derives level/rank/
 * streak, and exposes submitDay()/updateSettings() that persist remotely.
 */
export function useGameData() {
  const { user } = useAuth();
  const userId = user?.id;

  const [profile, setProfile] = useState(null);
  const [settings, setSettings] = useState({ ...DEFAULT_SETTINGS });
  const [logs, setLogs] = useState({});
  const [badges, setBadges] = useState([]);
  const [earnedIds, setEarnedIds] = useState(() => new Set());
  const [friendships, setFriendships] = useState([]);
  const [friendProfiles, setFriendProfiles] = useState({}); // id -> profile row
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Initial load whenever the user changes.
  useEffect(() => {
    if (!userId) return;
    let active = true;
    setLoading(true);
    setError(null);

    Promise.all([
      fetchProfile(userId), fetchSettings(userId), fetchLogs(userId),
      fetchBadges(), fetchUserBadges(userId), fetchFriendships(userId),
    ])
      .then(async ([p, s, l, catalog, owned, fships]) => {
        if (!active) return;
        setProfile(p);
        setSettings(s);
        setLogs(l);
        setBadges(catalog);
        setEarnedIds(new Set(owned.map((b) => b.badge_id)));
        setFriendships(fships);

        // Load the public profiles of everyone we're connected to.
        const otherIds = fships.map((f) => (f.user_id === userId ? f.friend_id : f.user_id));
        const profiles = await fetchUsersByIds([...new Set(otherIds)]);
        if (!active) return;
        const map = {};
        for (const row of profiles) map[row.id] = row;
        setFriendProfiles(map);
      })
      .catch((e) => {
        if (active) setError(e.message ?? 'Failed to load your data.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [userId]);

  const today = todayKey();
  const todayLog = logs[today] ?? null;

  const questions = useMemo(
    () => buildQuestions(settings, formatTime),
    [settings],
  );

  const qualifyingDays = useMemo(() => {
    const set = new Set();
    for (const [date, log] of Object.entries(logs)) {
      if (dayQualifiesForStreak(log.categories_hit ?? 0)) set.add(date);
    }
    return set;
  }, [logs]);

  const streak = useMemo(() => calcStreak(qualifyingDays), [qualifyingDays]);

  const priorStreak = useMemo(() => {
    const set = new Set(qualifyingDays);
    set.delete(today);
    return calcStreak(set);
  }, [qualifyingDays, today]);

  const longestStreak = useMemo(() => computeLongest(qualifyingDays), [qualifyingDays]);

  const level = useMemo(() => getLevelData(profile?.xp ?? 0), [profile?.xp]);
  const rank = useMemo(() => getRankForLevel(level.level), [level.level]);

  const dailyScores = useMemo(() => {
    const map = {};
    for (const [date, log] of Object.entries(logs)) map[date] = log.score;
    return map;
  }, [logs]);

  const totalCheckIns = Object.keys(logs).length;

  /* ── Social derivations ─────────────────────────────────────
   * friendships rows are bi-directional; classify each relative to me.
   * - accepted   → confirmed friend (either direction)
   * - incoming   → pending request where I'm the friend_id (they asked me)
   * - outgoing   → pending request where I'm the user_id (I asked them)
   */
  const social = useMemo(() => {
    const accepted = [];
    const incoming = [];
    const outgoing = [];
    for (const f of friendships) {
      const otherId = f.user_id === userId ? f.friend_id : f.user_id;
      const other = friendProfiles[otherId];
      const entry = { friendship: f, profile: other };
      if (f.status === 'accepted') accepted.push(entry);
      else if (f.status === 'pending') {
        if (f.friend_id === userId) incoming.push(entry);
        else outgoing.push(entry);
      }
    }
    return { accepted, incoming, outgoing };
  }, [friendships, friendProfiles, userId]);

  const friendCount = social.accepted.length;

  /** Leaderboard: me + accepted friends, sorted by XP desc then streak desc. */
  const leaderboard = useMemo(() => {
    const rows = [];
    if (profile) {
      rows.push({
        id: profile.id,
        username: profile.username,
        xp: profile.xp,
        level: profile.level,
        rank: profile.rank,
        current_streak: streak,
        isMe: true,
      });
    }
    for (const { profile: p } of social.accepted) {
      if (!p) continue;
      rows.push({
        id: p.id,
        username: p.username,
        xp: p.xp,
        level: p.level,
        rank: p.rank,
        current_streak: p.current_streak ?? 0,
        isMe: false,
      });
    }
    rows.sort((a, b) => (b.xp - a.xp) || (b.current_streak - a.current_streak));
    return rows.map((r, i) => ({ ...r, position: i + 1 }));
  }, [profile, social.accepted, streak]);

  /**
   * Persist today's answers and award XP. Idempotent: re-submitting replaces
   * the prior award rather than stacking it.
   */
  const submitDay = useCallback(async (answers) => {
    const result = computeDailyResult(questions, answers, priorStreak);

    const prevXp = profile?.xp ?? 0;
    const prevLevel = getLevelData(prevXp).level;
    const prevRank = getRankForLevel(prevLevel).rank;

    // Remove any XP already counted for today before adding the new amount.
    const existing = logs[today];
    const baseXp = prevXp - (existing?.xp_earned ?? 0);
    const newXp = Math.max(0, baseXp + result.xpEarned);
    const newLevelData = getLevelData(newXp);
    const newRankData = getRankForLevel(newLevelData.level);

    const savedLog = await upsertLog(userId, {
      log_date: today,
      answers,
      score: result.score,
      xp_earned: result.xpEarned,
      categories_hit: result.categoriesHit,
    });

    // Recompute streak including today's freshly-saved log so we can
    // denormalize it onto the profile for the leaderboard.
    const nextLogs = { ...logs, [today]: savedLog };
    const qualifying = new Set();
    for (const [date, log] of Object.entries(nextLogs)) {
      if (dayQualifiesForStreak(log.categories_hit ?? 0)) qualifying.add(date);
    }
    const newStreak = calcStreak(qualifying);

    const savedProfile = await updateProfile(userId, {
      xp: newXp,
      level: newLevelData.level,
      rank: newRankData.rank,
      current_streak: newStreak,
    });

    setLogs((prev) => ({ ...prev, [today]: savedLog }));
    setProfile(savedProfile);

    // ── Badge check: evaluate against post-submit state, award any new ones.
    const maxFriendXp = social.accepted.reduce(
      (max, { profile: p }) => Math.max(max, p?.xp ?? 0), 0,
    );
    const ctx = {
      logs: nextLogs,
      longestStreak: computeLongest(qualifying),
      totalCheckIns: Object.keys(nextLogs).length,
      level: newLevelData.level,
      friendCount: social.accepted.length,
      leaderboardTop: social.accepted.length > 0 && newXp >= maxFriendXp,
    };

    const earnedNames = evaluateEarnedBadges(badges, ctx);
    const newlyEarned = badges.filter(
      (b) => earnedNames.has(b.name) && !earnedIds.has(b.id),
    );

    let newBadges = [];
    if (newlyEarned.length) {
      await awardBadges(userId, newlyEarned.map((b) => b.id));
      newBadges = newlyEarned;
      setEarnedIds((prev) => {
        const next = new Set(prev);
        for (const b of newlyEarned) next.add(b.id);
        return next;
      });
    }

    return {
      result,
      prevLevel,
      newLevel: newLevelData.level,
      prevRank,
      newRank: newRankData.rank,
      newBadges,
    };
  }, [questions, priorStreak, profile, logs, today, userId, badges, earnedIds, social.accepted]);

  const updateSettings = useCallback(async (next) => {
    const merged = { ...settings, ...next };
    await saveSettings(userId, merged);
    setSettings(merged);
  }, [settings, userId]);

  /* ── Friend actions ─────────────────────────────────────────
   * Each persists to Supabase then updates local friendship +
   * profile caches so the UI reflects the change immediately.
   */
  const addFriend = useCallback(async (username) => {
    const name = username.trim();
    if (!name) throw new Error('Enter a username.');
    const target = await searchUserByUsername(name);
    if (!target) throw new Error('No hunter found with that name.');
    if (target.id === userId) throw new Error("That's you, hunter.");
    if (friendships.some(
      (f) => f.user_id === target.id || f.friend_id === target.id,
    )) {
      throw new Error('You already have a connection with that hunter.');
    }
    const row = await sendFriendRequest(userId, target.id);
    setFriendships((prev) => [...prev, row]);
    setFriendProfiles((prev) => ({ ...prev, [target.id]: target }));
    return target;
  }, [userId, friendships]);

  const acceptRequest = useCallback(async (friendshipId) => {
    const row = await respondToFriendRequest(friendshipId, 'accepted');
    setFriendships((prev) => prev.map((f) => (f.id === friendshipId ? row : f)));
  }, []);

  const declineRequest = useCallback(async (friendshipId) => {
    await removeFriendship(friendshipId);
    setFriendships((prev) => prev.filter((f) => f.id !== friendshipId));
  }, []);

  const removeFriend = useCallback(async (friendshipId) => {
    await removeFriendship(friendshipId);
    setFriendships((prev) => prev.filter((f) => f.id !== friendshipId));
  }, []);

  return {
    loading, error,
    profile, settings, questions,
    todayLog, logs, dailyScores,
    streak, priorStreak, longestStreak, totalCheckIns,
    level, rank,
    badges, earnedIds,
    friends: social.accepted,
    incomingRequests: social.incoming,
    outgoingRequests: social.outgoing,
    friendCount, leaderboard,
    submitDay, updateSettings,
    addFriend, acceptRequest, declineRequest, removeFriend,
  };
}

/** Longest run of consecutive qualifying days, anywhere in history. */
function computeLongest(qualifyingDays) {
  const keys = [...qualifyingDays].sort();
  if (keys.length === 0) return 0;
  let longest = 1;
  let run = 1;
  for (let i = 1; i < keys.length; i++) {
    const prev = new Date(keys[i - 1] + 'T12:00:00');
    const cur = new Date(keys[i] + 'T12:00:00');
    const diff = Math.round((cur - prev) / 86400000);
    run = diff === 1 ? run + 1 : 1;
    if (run > longest) longest = run;
  }
  return longest;
}
