'use client';

import type { SupabaseClient } from '@supabase/supabase-js';
import { getSharedSupabase } from '@/lib/supabase';

export function getBrowserSupabase(): SupabaseClient | null {
  return getSharedSupabase();
}
