import { NextResponse } from "next/server";
import webpush from "web-push";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

interface Reminders {
  enabled: boolean;
  hour: number;
  tz: string;
  subscription?: webpush.PushSubscription | null;
  lastSent?: string | null;
}

/** Local date (YYYY-MM-DD) and hour for a time zone. */
function localNow(tz: string) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date())
      .map((p) => [p.type, p.value]),
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) };
}

/**
 * Hourly job (free scheduler: GitHub Actions or Vercel Cron) — nudges people who turned on streak
 * reminders and haven't posted today's look yet, at the hour they chose in their own time zone.
 * Protected by CRON_SECRET; uses free browser push (VAPID), no paid service.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  const admin = getSupabaseAdmin();
  if (!pub || !priv || !admin) return NextResponse.json({ ok: false, reason: "Reminders are not configured (VAPID keys / SUPABASE_SERVICE_ROLE_KEY)." });
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || process.env.NEXT_PUBLIC_SITE_URL || "mailto:reminders@rr-closet.app", pub, priv);

  let sent = 0, checked = 0, page = 1;
  for (;;) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    for (const user of data.users) {
      const r = user.user_metadata?.reminders as Reminders | undefined;
      if (!r?.enabled || !r.subscription) continue;
      checked++;
      let now: { date: string; hour: number };
      try {
        now = localNow(r.tz || "UTC");
      } catch {
        now = localNow("UTC");
      }
      if (now.hour !== r.hour || r.lastSent === now.date) continue;
      const { count } = await admin.from("daily_looks").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("look_date", now.date);
      if (count) continue; // already posted today ✦
      try {
        await webpush.sendNotification(
          r.subscription,
          JSON.stringify({ title: "Your Daily Look ✦", body: "Got ready? Snap today's look to keep your streak going.", url: "/streak" }),
          { TTL: 60 * 60 * 3 },
        );
        sent++;
        await admin.auth.admin.updateUserById(user.id, { user_metadata: { ...user.user_metadata, reminders: { ...r, lastSent: now.date } } });
      } catch (e) {
        const status = (e as { statusCode?: number }).statusCode;
        // Subscription expired or revoked — stop trying.
        if (status === 404 || status === 410) {
          await admin.auth.admin.updateUserById(user.id, { user_metadata: { ...user.user_metadata, reminders: { ...r, subscription: null, enabled: false } } });
        }
      }
    }
    if (data.users.length < 1000) break;
    page++;
  }
  return NextResponse.json({ ok: true, checked, sent });
}
