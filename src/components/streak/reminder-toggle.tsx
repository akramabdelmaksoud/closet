"use client";

import { BellRing } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Select, Switch } from "@/components/ui/field";
import { useProfile, useRepoMode, useUpdateProfile } from "@/lib/hooks/queries";
import { uiLocale } from "@/lib/utils";

const VAPID = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

function urlBase64ToUint8Array(base64: string) {
  const pad = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

const fmtHour = (h: number) => new Date(2026, 0, 1, h).toLocaleTimeString(uiLocale(), { hour: "numeric" });

/**
 * "Remind me to post my Daily Look" — a real phone notification at the hour she picks,
 * only on days she hasn't posted yet. Free web push; on iPhone it works once RR Closet is
 * added to the Home Screen (iOS 16.4+).
 */
export function ReminderToggle({ className }: { className?: string }) {
  const { data: profile } = useProfile();
  const { data: mode } = useRepoMode();
  const update = useUpdateProfile();
  const [supported, setSupported] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const r = profile?.reminders;
  const hour = r?.hour ?? 20;

  useEffect(() => {
    setSupported("serviceWorker" in navigator && "PushManager" in window && "Notification" in window && !!VAPID);
  }, []);

  const enable = async (h: number) => {
    setBusy(true);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        toast.error("Notifications are blocked", { description: "Allow notifications for RR Closet in your phone or browser settings." });
        return;
      }
      const reg = (await navigator.serviceWorker.getRegistration()) ?? (await navigator.serviceWorker.register("/sw.js"));
      await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(VAPID!) }));
      const json = sub.toJSON() as { endpoint: string; keys?: { p256dh: string; auth: string } };
      await update.mutateAsync({ reminders: { enabled: true, hour: h, tz: Intl.DateTimeFormat().resolvedOptions().timeZone, subscription: { endpoint: json.endpoint, keys: json.keys }, lastSent: r?.lastSent ?? null } });
      toast.success("Reminders on", { description: `I'll nudge you at ${fmtHour(h)} on days you haven't posted.` });
    } catch {
      toast.error("Couldn't turn on reminders", { description: "On iPhone, add RR Closet to your Home Screen first, then try again." });
    } finally {
      setBusy(false);
    }
  };

  const disable = async () => {
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      await (await reg?.pushManager.getSubscription())?.unsubscribe();
      await update.mutateAsync({ reminders: { enabled: false, hour, tz: r?.tz ?? "UTC", subscription: null, lastSent: r?.lastSent ?? null } });
      toast.success("Reminders off");
    } finally {
      setBusy(false);
    }
  };

  if (supported === null) return null;
  return (
    <div className={className}>
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-white/60 px-3.5 py-3">
        <span className="flex min-w-0 items-center gap-2.5">
          <BellRing className="size-4 shrink-0 text-emerald-deep" />
          <span className="text-xs">
            <span className="block font-semibold text-ink">Daily reminder</span>
            <span className="block text-ink-muted">
              {mode === "local" ? "Sign in with an account to get phone reminders." : !supported ? "Not supported on this browser — on iPhone, add RR Closet to your Home Screen." : "A nudge on days you haven't posted your look."}
            </span>
          </span>
        </span>
        <div className="flex shrink-0 items-center gap-2">
          {r?.enabled && (
            <Select aria-label="Reminder time" value={hour} onChange={(e) => enable(Number(e.target.value))} className="h-9 w-24 rounded-full text-xs" disabled={busy}>
              {Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{fmtHour(h)}</option>)}
            </Select>
          )}
          {supported && mode !== "local" && <Switch label="Daily reminder" checked={!!r?.enabled} onChange={(v) => (busy ? undefined : v ? enable(hour) : disable())} />}
        </div>
      </div>
    </div>
  );
}
