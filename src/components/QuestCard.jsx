import { CATEGORY_META } from '../lib/questions';
import { STEP_TIERS } from '../lib/xp';
import styles from './QuestCard.module.css';

/**
 * QuestCard — a single daily quest.
 * Yes/No quests show two skill-activation buttons; step quests show four tiers.
 *
 * @param {object} props.question
 * @param {boolean|string|undefined} props.answer
 * @param {(id: string, value: boolean|string) => void} props.onAnswer
 * @param {boolean} props.dismissing — playing the collapse-out animation
 * @param {boolean} props.active     — the next unanswered quest (pulse)
 * @param {boolean} props.editing    — edit mode keeps the card visible
 */
export default function QuestCard({ question, answer, onAnswer, dismissing, active, editing }) {
  const meta = CATEGORY_META[question.category];
  const isSteps = question.type === 'steps';

  return (
    <div
      className={[
        styles.card,
        dismissing ? styles.dismissing : '',
        active ? styles.active : '',
      ].join(' ')}
      style={{ '--cat-color': meta.color }}
    >
      <div className={styles.head}>
        <span className={styles.icon}>{question.icon}</span>
        <div className={styles.textWrap}>
          <p className={styles.text}>{question.text}</p>
          {question.hint && <p className={styles.hint}>{question.hint}</p>}
        </div>
      </div>

      {isSteps ? (
        <div className={styles.tiers}>
          {STEP_TIERS.map((tier) => (
            <button
              key={tier.id}
              type="button"
              className={[styles.tier, answer === tier.id ? styles.tierSel : ''].join(' ')}
              onClick={() => onAnswer(question.id, tier.id)}
            >
              <span className={styles.tierLabel}>{tier.label}</span>
              <span className={styles.tierXp}>+{tier.xp} XP</span>
            </button>
          ))}
        </div>
      ) : (
        <div className={styles.choices}>
          <button
            type="button"
            className={[styles.choice, styles.no, answer === false ? styles.noSel : ''].join(' ')}
            onClick={() => onAnswer(question.id, false)}
          >
            No
          </button>
          <button
            type="button"
            className={[styles.choice, styles.yes, answer === true ? styles.yesSel : ''].join(' ')}
            onClick={() => onAnswer(question.id, true)}
          >
            Yes
          </button>
        </div>
      )}
    </div>
  );
}
