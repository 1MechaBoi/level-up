/**
 * supabase.js — Supabase client.
 *
 * URL + publishable (anon) key come from .env (gitignored):
 *   VITE_SUPABASE_URL
 *   VITE_SUPABASE_ANON_KEY
 *
 * The anon/publishable key is safe to ship in client code — Row Level
 * Security is the real protection layer (see schema.sql).
 */
import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(url && anonKey);

if (!isSupabaseConfigured) {
  // Surface a clear message instead of a cryptic createClient throw.
  console.error(
    '[Level Up] Missing Supabase env vars. Add VITE_SUPABASE_URL and ' +
    'VITE_SUPABASE_ANON_KEY to .env and restart the dev server.',
  );
}

export const supabase = isSupabaseConfigured
  ? createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
