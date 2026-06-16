import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

/**
 * AuthContext — real Supabase email/password auth.
 * Mirrors the previous mock API (user, signIn, signUp, signOut) so the rest
 * of the app is unchanged.
 */
const AuthContext = createContext(null);

function toUser(session) {
  const u = session?.user;
  if (!u) return null;
  return {
    id: u.id,
    email: u.email,
    username: u.user_metadata?.username ?? 'Hunter',
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  // Load any existing session and subscribe to auth changes.
  useEffect(() => {
    if (!isSupabaseConfigured) {
      setInitializing(false);
      return;
    }
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setUser(toUser(data.session));
      setInitializing(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(toUser(session));
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const signUp = useCallback(async (email, password, username) => {
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      if (password.length < 6) throw new Error('Password must be at least 6 characters.');
      const { data, error: err } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { username } },
      });
      if (err) throw err;
      // If email confirmation is ON, there's no session yet.
      if (!data.session) {
        setNotice('Check your email to confirm your account, then sign in.');
      }
    } catch (e) {
      setError(e.message);
      throw e;
    } finally {
      setLoading(false);
    }
  }, []);

  const signIn = useCallback(async (email, password) => {
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const { error: err } = await supabase.auth.signInWithPassword({ email, password });
      if (err) throw err;
    } catch (e) {
      setError(e.message);
      throw e;
    } finally {
      setLoading(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const value = {
    user,
    isAuthenticated: !!user,
    initializing,
    loading,
    error,
    notice,
    configured: isSupabaseConfigured,
    clearError: () => { setError(null); setNotice(null); },
    signIn,
    signUp,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
