import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import styles from './Settings.module.css';

export default function Settings({ game }) {
  const { user, signOut } = useAuth();
  const { settings, updateSettings } = game;

  const [form, setForm] = useState(settings);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);

  useEffect(() => setForm(settings), [settings]);

  function set(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
    setSaved(false);
  }

  async function save() {
    setSaving(true);
    setSaveError(null);
    try {
      await updateSettings(form);
      setSaved(true);
      setTimeout(() => setSaved(false), 1800);
    } catch (e) {
      setSaveError(e.message ?? 'Could not save settings.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Settings</h1>
        <p className={styles.sub}>{user?.email}</p>
      </header>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Sleep Targets</h2>
        <p className={styles.sectionHint}>Used by your nightly Sleep quests.</p>
        <div className={styles.row}>
          <label className={styles.field}>
            <span className={styles.label}>Target Bedtime</span>
            <input
              className={styles.input}
              type="time"
              value={form.bedtime_target}
              onChange={(e) => set('bedtime_target', e.target.value)}
            />
          </label>
          <label className={styles.field}>
            <span className={styles.label}>Target Wake-up</span>
            <input
              className={styles.input}
              type="time"
              value={form.wakeup_target}
              onChange={(e) => set('wakeup_target', e.target.value)}
            />
          </label>
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Personal Goals</h2>
        <p className={styles.sectionHint}>Up to 3 custom daily quests. Leave blank to skip.</p>
        {[1, 2, 3].map((n) => (
          <label key={n} className={styles.field}>
            <span className={styles.label}>Goal {n}</span>
            <input
              className={styles.input}
              type="text"
              maxLength={60}
              placeholder={`e.g. ${['Read 20 pages', 'Meditate 10 min', 'No phone after 10pm'][n - 1]}`}
              value={form[`personal_goal_${n}`] ?? ''}
              onChange={(e) => set(`personal_goal_${n}`, e.target.value)}
            />
          </label>
        ))}
      </section>

      {saveError && <div className={styles.saveError}>{saveError}</div>}

      <button className={styles.save} onClick={save} disabled={saving}>
        {saving ? 'Saving…' : saved ? '✓ Saved' : 'Save Changes'}
      </button>

      <button className={styles.signout} onClick={signOut}>
        Sign Out
      </button>
    </div>
  );
}
