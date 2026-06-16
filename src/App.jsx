import { useState } from 'react';
import { useAuth } from './context/AuthContext';
import { useGameData } from './hooks/useGameData';
import Login from './pages/Login';
import Home from './pages/Home';
import Leaderboard from './pages/Leaderboard';
import Friends from './pages/Friends';
import Stats from './pages/Stats';
import Settings from './pages/Settings';
import styles from './App.module.css';

const TABS = [
  {
    id: 'home',
    label: 'Quest',
    icon: (active) => (
      <svg width="22" height="22" viewBox="0 0 24 24" fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 9.5L12 3l9 6.5V20a1 1 0 01-1 1H4a1 1 0 01-1-1V9.5z" />
        <path d="M9 21V12h6v9" />
      </svg>
    ),
  },
  {
    id: 'leaderboard',
    label: 'Ranks',
    icon: (active) => (
      <svg width="22" height="22" viewBox="0 0 24 24" fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 21V11M12 21V4M18 21v-7" />
      </svg>
    ),
  },
  {
    id: 'friends',
    label: 'Allies',
    icon: (active) => (
      <svg width="22" height="22" viewBox="0 0 24 24" fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="9" cy="8" r="3.2" />
        <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" />
        <path d="M16 5.5a3.2 3.2 0 010 6M18 20c0-2.6-1-4.6-2.5-5.6" />
      </svg>
    ),
  },
  {
    id: 'stats',
    label: 'Stats',
    icon: (active) => (
      <svg width="22" height="22" viewBox="0 0 24 24" fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2l2.39 4.84 5.34.78-3.87 3.77.91 5.32L12 14.98 7.23 17.5l.91-5.32L4.27 8.4l5.34-.78L12 2z" />
      </svg>
    ),
  },
  {
    id: 'settings',
    label: 'You',
    icon: (active) => (
      <svg width="22" height="22" viewBox="0 0 24 24" fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="8" r="4" />
        <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
      </svg>
    ),
  },
];

export default function App() {
  const { isAuthenticated, initializing } = useAuth();

  if (initializing) {
    return <Splash message="Initializing gate…" />;
  }

  if (!isAuthenticated) {
    return (
      <div className={styles.app}>
        <Login />
      </div>
    );
  }

  return <AuthedApp />;
}

function Splash({ message, error }) {
  return (
    <div className={styles.app}>
      <div className={styles.splash}>
        {error ? (
          <>
            <span className={styles.splashError}>{error}</span>
            <button className={styles.splashRetry} onClick={() => window.location.reload()}>
              Retry
            </button>
          </>
        ) : (
          <>
            <span className={styles.splashRing} />
            <span className={styles.splashText}>{message}</span>
          </>
        )}
      </div>
    </div>
  );
}

function AuthedApp() {
  const [tab, setTab] = useState('home');
  const game = useGameData();

  if (game.error) {
    return <Splash error={game.error} />;
  }

  if (game.loading || !game.profile) {
    return <Splash message="Syncing your stats…" />;
  }

  return (
    <div className={styles.app}>
      <main className={styles.main}>
        {tab === 'home' && <Home game={game} />}
        {tab === 'leaderboard' && <Leaderboard game={game} />}
        {tab === 'friends' && <Friends game={game} />}
        {tab === 'stats' && <Stats game={game} />}
        {tab === 'settings' && <Settings game={game} />}
      </main>

      <nav className={styles.nav}>
        {TABS.map((t) => {
          const active = t.id === tab;
          return (
            <button
              key={t.id}
              className={[styles.navBtn, active ? styles.active : ''].join(' ')}
              onClick={() => setTab(t.id)}
              aria-current={active ? 'page' : undefined}
              aria-label={t.label}
            >
              <span className={styles.navIcon}>{t.icon(active)}</span>
              <span className={styles.navLabel}>{t.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
