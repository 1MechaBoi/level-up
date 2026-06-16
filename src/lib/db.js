/**
 * db.js — async data access layer over Supabase.
 * Replaces the localStorage store from the front-end-only phase.
 * Each function maps directly onto a table from schema.sql.
 */
import { supabase } from './supabase';

export const DEFAULT_SETTINGS = {
  bedtime_target: '22:30',
  wakeup_target: '07:00',
  personal_goal_1: '',
  personal_goal_2: '',
  personal_goal_3: '',
};

/** Trim seconds off a Postgres TIME ('22:30:00' -> '22:30'). */
function trimTime(t) {
  return typeof t === 'string' ? t.slice(0, 5) : t;
}

/* ── Profile (users table) ───────────────────────────────── */

const PROFILE_COLS = 'id, username, avatar_url, xp, level, rank, current_streak, created_at';

export async function fetchProfile(userId) {
  const { data, error } = await supabase
    .from('users')
    .select(PROFILE_COLS)
    .eq('id', userId)
    .single();
  if (error) throw error;
  return data;
}

export async function updateProfile(userId, patch) {
  const { data, error } = await supabase
    .from('users')
    .update(patch)
    .eq('id', userId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

/* ── Settings (user_settings table) ──────────────────────── */

export async function fetchSettings(userId) {
  const { data, error } = await supabase
    .from('user_settings')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return { ...DEFAULT_SETTINGS };
  return {
    bedtime_target: trimTime(data.bedtime_target) ?? DEFAULT_SETTINGS.bedtime_target,
    wakeup_target: trimTime(data.wakeup_target) ?? DEFAULT_SETTINGS.wakeup_target,
    personal_goal_1: data.personal_goal_1 ?? '',
    personal_goal_2: data.personal_goal_2 ?? '',
    personal_goal_3: data.personal_goal_3 ?? '',
  };
}

export async function saveSettings(userId, settings) {
  const row = {
    user_id: userId,
    bedtime_target: settings.bedtime_target || null,
    wakeup_target: settings.wakeup_target || null,
    personal_goal_1: settings.personal_goal_1?.trim() || null,
    personal_goal_2: settings.personal_goal_2?.trim() || null,
    personal_goal_3: settings.personal_goal_3?.trim() || null,
  };
  const { error } = await supabase
    .from('user_settings')
    .upsert(row, { onConflict: 'user_id' });
  if (error) throw error;
}

/* ── Daily logs (daily_logs table) ───────────────────────── */

/** All logs for a user, returned as { 'YYYY-MM-DD': logRow }. */
export async function fetchLogs(userId) {
  const { data, error } = await supabase
    .from('daily_logs')
    .select('*')
    .eq('user_id', userId)
    .order('log_date', { ascending: true });
  if (error) throw error;
  const map = {};
  for (const row of data) map[row.log_date] = row;
  return map;
}

/** Upsert one day's log (unique per user per day). */
export async function upsertLog(userId, log) {
  const row = {
    user_id: userId,
    log_date: log.log_date,
    answers: log.answers,
    score: log.score,
    xp_earned: log.xp_earned,
    categories_hit: log.categories_hit,
  };
  const { data, error } = await supabase
    .from('daily_logs')
    .upsert(row, { onConflict: 'user_id,log_date' })
    .select()
    .single();
  if (error) throw error;
  return data;
}

/* ── Badges (badges + user_badges tables) ────────────────── */

/** Full badge catalog (30 rows). */
export async function fetchBadges() {
  const { data, error } = await supabase
    .from('badges')
    .select('id, name, description, category, rarity, icon, condition');
  if (error) throw error;
  return data;
}

/** Badge ids this user has already earned, as { badge_id, earned_at }. */
export async function fetchUserBadges(userId) {
  const { data, error } = await supabase
    .from('user_badges')
    .select('badge_id, earned_at')
    .eq('user_id', userId);
  if (error) throw error;
  return data;
}

/** Insert newly-earned badges; ignores any already present. Returns inserted rows. */
export async function awardBadges(userId, badgeIds) {
  if (!badgeIds.length) return [];
  const rows = badgeIds.map((badge_id) => ({ user_id: userId, badge_id }));
  const { data, error } = await supabase
    .from('user_badges')
    .upsert(rows, { onConflict: 'user_id,badge_id', ignoreDuplicates: true })
    .select('badge_id, earned_at');
  if (error) throw error;
  return data ?? [];
}

/* ── Social: friendships + leaderboard (friendships, users) ── */

/** Look up a single user by exact username (case-insensitive). null if none. */
export async function searchUserByUsername(username) {
  const { data, error } = await supabase
    .from('users')
    .select(PROFILE_COLS)
    .ilike('username', username.trim())
    .maybeSingle();
  if (error) throw error;
  return data;
}

/** Every friendship row the current user is part of (either direction). */
export async function fetchFriendships(userId) {
  const { data, error } = await supabase
    .from('friendships')
    .select('id, user_id, friend_id, status, created_at')
    .or(`user_id.eq.${userId},friend_id.eq.${userId}`);
  if (error) throw error;
  return data;
}

/** Public profile rows for a set of user ids (leaderboard / friend list). */
export async function fetchUsersByIds(ids) {
  if (!ids.length) return [];
  const { data, error } = await supabase
    .from('users')
    .select(PROFILE_COLS)
    .in('id', ids);
  if (error) throw error;
  return data;
}

/** Send a pending friend request from -> to. Returns the new row. */
export async function sendFriendRequest(fromId, toId) {
  const { data, error } = await supabase
    .from('friendships')
    .insert({ user_id: fromId, friend_id: toId, status: 'pending' })
    .select('id, user_id, friend_id, status, created_at')
    .single();
  if (error) throw error;
  return data;
}

/** Accept or reject an incoming request. Returns the updated row. */
export async function respondToFriendRequest(friendshipId, status) {
  const { data, error } = await supabase
    .from('friendships')
    .update({ status })
    .eq('id', friendshipId)
    .select('id, user_id, friend_id, status, created_at')
    .single();
  if (error) throw error;
  return data;
}

/** Remove a friendship (or cancel a request) by id. */
export async function removeFriendship(friendshipId) {
  const { error } = await supabase
    .from('friendships')
    .delete()
    .eq('id', friendshipId);
  if (error) throw error;
}
