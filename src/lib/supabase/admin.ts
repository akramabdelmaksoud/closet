import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "./config";

/**
 * Server-only admin client (service role). Used only for jobs that must act across users
 * (sending streak reminders) or on a whole account (deleting it). Never exposed to the browser.
 * Returns null when SUPABASE_SERVICE_ROLE_KEY isn't configured.
 */
export function getSupabaseAdmin(): SupabaseClient | null {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!SUPABASE_URL || !key) return null;
  return createClient(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
