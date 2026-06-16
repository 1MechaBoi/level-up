/**
 * questions.js — daily quest definitions (BLUEPRINT section 4)
 *
 * All questions ask about "yesterday" except Sleep, which asks "last night".
 * Sleep bedtime/wakeup text is templated with the user's targets.
 * Personal questions are generated from the user's configured goals.
 */

export const CATEGORY_ORDER = ['Nutrition', 'Sleep', 'Fitness', 'Personal'];

export const CATEGORY_META = {
  Nutrition: { label: 'Nutrition', icon: '🍎', color: '#22c55e' },
  Sleep:     { label: 'Sleep',     icon: '🌙', color: '#60a5fa' },
  Fitness:   { label: 'Fitness',   icon: '💪', color: '#f97316' },
  Personal:  { label: 'Personal',  icon: '🎯', color: '#a855f7' },
};

const BASE_QUESTIONS = [
  // ── Nutrition ──
  { id: 'water',   category: 'Nutrition', type: 'yesno', icon: '💧', text: 'Did you drink enough water yesterday?', hint: 'Aim for 8+ glasses' },
  { id: 'produce', category: 'Nutrition', type: 'yesno', icon: '🥗', text: 'Did you eat a serving of fruits or vegetables yesterday?' },
  { id: 'junk',    category: 'Nutrition', type: 'yesno', icon: '🍔', text: 'Did you avoid excessive junk / fast food yesterday?' },
  { id: 'meal',    category: 'Nutrition', type: 'yesno', icon: '🍽️', text: 'Did you eat a proper meal (not just snacking) yesterday?' },

  // ── Sleep (asks about last night) ──
  { id: 'bedtime', category: 'Sleep', type: 'yesno', icon: '🛏️', text: 'Did you go to bed by {bedtime} last night?' },
  { id: 'wakeup',  category: 'Sleep', type: 'yesno', icon: '⏰', text: 'Did you wake up by {wakeup}?' },
  { id: 'hours',   category: 'Sleep', type: 'yesno', icon: '😴', text: 'Did you get 7+ hours of sleep last night?' },
  { id: 'screens', category: 'Sleep', type: 'yesno', icon: '📵', text: 'Did you avoid screens 30 min before bed last night?' },

  // ── Fitness ──
  { id: 'steps',    category: 'Fitness', type: 'steps', icon: '👟', text: 'How many steps did you take yesterday?' },
  { id: 'exercise', category: 'Fitness', type: 'yesno', icon: '🏋️', text: 'Did you do any intentional exercise yesterday?', hint: 'Gym, run, walk, sport, etc.' },
  { id: 'stretch',  category: 'Fitness', type: 'yesno', icon: '🧘', text: 'Did you stretch or do mobility work yesterday?' },
];

/**
 * Build the active question list for a user.
 * @param {object} settings — bedtime_target, wakeup_target, personal_goal_1..3
 * @param {(t: string) => string} fmtTime — formats 'HH:MM' to display
 */
export function buildQuestions(settings = {}, fmtTime = (t) => t) {
  const bedtime = fmtTime(settings.bedtime_target) || 'your target bedtime';
  const wakeup = fmtTime(settings.wakeup_target) || 'your target wake-up time';

  const base = BASE_QUESTIONS.map((q) => ({
    ...q,
    text: q.text.replace('{bedtime}', bedtime).replace('{wakeup}', wakeup),
  }));

  const personal = [1, 2, 3]
    .map((n) => settings[`personal_goal_${n}`])
    .filter((g) => g && g.trim())
    .map((goal, i) => ({
      id: `personal_${i + 1}`,
      category: 'Personal',
      type: 'yesno',
      icon: '🎯',
      text: `Did you complete "${goal.trim()}" yesterday?`,
    }));

  return [...base, ...personal];
}

/** Motivational line by score tier (BLUEPRINT 7.2.5). */
export function motivationalLine(score) {
  if (score === 100) return "Perfect day! You're a machine.";
  if (score >= 81) return 'Crushing it. Keep that energy.';
  if (score >= 61) return "Solid effort. Tomorrow's another shot.";
  if (score >= 41) return 'Room to grow. You showed up though.';
  return 'Tough day. Reset and come back strong.';
}
