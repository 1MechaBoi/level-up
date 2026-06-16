import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import styles from './Login.module.css';

export default function Login() {
  const { signIn, signUp, error, notice, clearError, loading } = useAuth();
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');

  const isSignup = mode === 'signup';

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      if (isSignup) await signUp(email, password, username);
      else await signIn(email, password);
    } catch {
      /* error surfaced via context */
    }
  }

  function switchMode() {
    clearError();
    setMode(isSignup ? 'signin' : 'signup');
  }

  return (
    <div className={styles.screen}>
      <div className={styles.gate} aria-hidden />

      <div className={styles.panel}>
        <div className={styles.brand}>
          <span className={styles.bracket}>[</span>
          <span className={styles.brandText}>LEVEL&nbsp;UP</span>
          <span className={styles.bracket}>]</span>
        </div>
        <p className={styles.tagline}>
          {isSignup ? 'Register as a Hunter' : 'The Gate is open. Enter, Hunter.'}
        </p>

        <form className={styles.form} onSubmit={handleSubmit}>
          {isSignup && (
            <label className={styles.field}>
              <span className={styles.label}>Hunter Name</span>
              <input
                className={styles.input}
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Choose your display name"
                required
                autoComplete="username"
              />
            </label>
          )}

          <label className={styles.field}>
            <span className={styles.label}>Email</span>
            <input
              className={styles.input}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              autoComplete="email"
            />
          </label>

          <label className={styles.field}>
            <span className={styles.label}>Password</span>
            <input
              className={styles.input}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isSignup ? 'At least 6 characters' : 'Enter your password'}
              required
              autoComplete={isSignup ? 'new-password' : 'current-password'}
            />
          </label>

          {error && <div className={styles.error}>{error}</div>}
          {notice && <div className={styles.notice}>{notice}</div>}

          <button className={styles.submit} type="submit" disabled={loading}>
            {loading ? '...' : isSignup ? 'Awaken' : 'Enter the Gate'}
          </button>
        </form>

        <button className={styles.switch} onClick={switchMode} type="button">
          {isSignup
            ? 'Already a Hunter? Sign in'
            : 'No account yet? Register'}
        </button>
      </div>
    </div>
  );
}
