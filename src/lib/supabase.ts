import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || 'https://placeholder.supabase.co';
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || 'placeholder-anon-key';

const globalForSupabase = globalThis as typeof globalThis & {
  __ecocycleSupabase?: SupabaseClient;
};

export const supabase: SupabaseClient =
  globalForSupabase.__ecocycleSupabase ??
  (globalForSupabase.__ecocycleSupabase = createClient(url, anonKey));

export function getSharedSupabase(): SupabaseClient | null {
  const realUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const realKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!realUrl || !realKey || realUrl.includes('placeholder')) return null;
  return supabase;
}
