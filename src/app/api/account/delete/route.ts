import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getSupabaseServer } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TABLES = ["daily_looks", "outfit_schedules", "outfit_items", "outfits", "clothes", "inspiration_boards", "favorites", "chat_history", "ai_recommendations", "notifications", "categories", "settings"];

/** Removes every file under `<userId>/` in a bucket (including nested folders like avatar/). */
async function removeFolder(sb: Awaited<ReturnType<typeof getSupabaseServer>>, bucket: string, prefix: string): Promise<void> {
  const { data } = await sb.storage.from(bucket).list(prefix, { limit: 1000 });
  if (!data?.length) return;
  const files = data.filter((f) => f.id).map((f) => `${prefix}/${f.name}`);
  const folders = data.filter((f) => !f.id).map((f) => `${prefix}/${f.name}`);
  if (files.length) await sb.storage.from(bucket).remove(files);
  for (const folder of folders) await removeFolder(sb, bucket, folder);
}

/**
 * "Delete my account": removes all of the signed-in person's photos, closet, looks, streak,
 * avatar and the account itself. Only ever acts on the caller's own account.
 */
export async function POST() {
  if (!isSupabaseConfigured) return NextResponse.json({ error: "Not available in Demo Mode" }, { status: 400 });
  const sb = await getSupabaseServer();
  const { data: auth } = await sb.auth.getUser();
  const user = auth.user;
  if (!user) return NextResponse.json({ error: "Please sign in" }, { status: 401 });

  // Their files (their own folders only — enforced by storage policies too).
  const admin = getSupabaseAdmin();
  const files = (admin ?? sb) as typeof sb;
  await removeFolder(files, "wardrobe", user.id);
  await removeFolder(files, "daily-looks", user.id);

  if (admin) {
    // Deleting the auth user cascades to every table row they own.
    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    await sb.auth.signOut();
    return NextResponse.json({ ok: true, deleted: "account" });
  }

  // Without the admin key: erase all their data; the empty login record stays until an admin removes it.
  for (const t of TABLES) await sb.from(t).delete().eq("user_id", user.id);
  await sb.from("profiles").delete().eq("id", user.id);
  await sb.auth.updateUser({ data: { traits: null, avatar: null, reminders: null } });
  await sb.auth.signOut();
  return NextResponse.json({ ok: true, deleted: "data" });
}
