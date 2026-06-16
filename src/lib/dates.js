/**
 * dates.js — local-date helpers (no UTC drift; uses the device's local day).
 */

/** 'YYYY-MM-DD' for a Date in LOCAL time. */
export function dateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function todayKey() {
  return dateKey(new Date());
}

/** Parse a 'YYYY-MM-DD' key into a local Date (noon, to dodge DST edges). */
export function keyToDate(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

/** Shift a key by N days (negative = past). */
export function shiftKey(key, days) {
  const d = keyToDate(key);
  d.setDate(d.getDate() + days);
  return dateKey(d);
}

export function yesterdayKey(key = todayKey()) {
  return shiftKey(key, -1);
}

/**
 * Calculate current streak from a set of qualifying date keys.
 * Counts back from today (or yesterday if today not yet logged).
 * @param {Set<string>|string[]} qualifyingDays
 */
export function calcStreak(qualifyingDays) {
  const set = qualifyingDays instanceof Set ? qualifyingDays : new Set(qualifyingDays);
  if (set.size === 0) return 0;

  const today = todayKey();
  // Anchor: start at today if logged, else yesterday (grace for "not yet today").
  let cursor = set.has(today) ? today : yesterdayKey(today);
  if (!set.has(cursor)) return 0;

  let streak = 0;
  while (set.has(cursor)) {
    streak += 1;
    cursor = shiftKey(cursor, -1);
  }
  return streak;
}

/** Build the calendar grid for the month containing `date`.
 *  Returns weeks (arrays of 7), each cell is a key string or null (padding). */
export function monthGrid(date = new Date()) {
  const year = date.getFullYear();
  const month = date.getMonth();
  const first = new Date(year, month, 1);
  const startDow = first.getDay(); // 0 = Sun
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells = [];
  for (let i = 0; i < startDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(dateKey(new Date(year, month, d)));
  while (cells.length % 7 !== 0) cells.push(null);

  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

export function monthLabel(date = new Date()) {
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

/** Convert 'HH:MM' (24h) into a 12h display like '10:30 PM'. */
export function formatTime(hhmm) {
  if (!hhmm) return '';
  const [h, m] = hhmm.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}
