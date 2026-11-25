import "server-only";
import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "./config";
import { getSupabaseServer } from "./server";

/**
 * Guards paid AI endpoints: with cloud accounts on, only a signed-in user may call them,
 * so nobody outside the app can spend the OpenAI credits. Demo Mode (no Supabase) stays open.
 * Returns a 401 response to send back, or null when the caller is allowed.
 */
export async function requireUser(): Promise<NextResponse | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const sb = await getSupabaseServer();
    const { data, error } = await sb.auth.getUser();
    if (error || !data.user) return NextResponse.json({ error: "Please sign in" }, { status: 401 });
    return null;
  } catch {
    return NextResponse.json({ error: "Please sign in" }, { status: 401 });
  }
}
