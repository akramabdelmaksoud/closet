"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Camera, Database, LogOut, MapPin, RotateCcw, Sparkles, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { StreakCard } from "@/components/streak/streak-card";
import { AvatarFigure } from "@/components/avatar/avatar-figure";
import { useMyAvatar } from "@/components/avatar/controls";
import { useLang, useTheme } from "@/lib/store/prefs";
import { ReminderToggle } from "@/components/streak/reminder-toggle";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Switch } from "@/components/ui/field";
import { Badge, Card, Chip } from "@/components/ui/misc";
import { STYLE_TYPES } from "@/lib/constants/styles";
import { getRepo } from "@/lib/data/repo";
import { compressImage } from "@/lib/image/analyze";
import { useDailyLooks, useProfile, useRepoMode, useResetAll, useSeedDemo, useSettings, useUpdateProfile, useUpdateSettings } from "@/lib/hooks/queries";
import { getSupabaseBrowser } from "@/lib/supabase/client";
import type { StyleType } from "@/lib/types";
import { AGE_RANGES, BODY_SHAPES, FITS, SKIN_TONES, audienceOf } from "@/lib/profile/traits";

export default function ProfilePage() {
  const router = useRouter();
  const { data: profile } = useProfile();
  const { data: settings } = useSettings();
  const { data: mode } = useRepoMode();
  const { data: looks = [] } = useDailyLooks();
  const updateProfile = useUpdateProfile();
  const updateSettings = useUpdateSettings();
  const seed = useSeedDemo();
  const reset = useResetAll();
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [deleting, setDeleting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!profile) return;
    setName(profile.displayName);
    setCity(profile.city ?? "");
    setCurrency(profile.currency);
  }, [profile]);

  if (!profile || !settings) return null;
  const toggleStyle = (s: StyleType) =>
    updateProfile.mutate({ preferredStyles: profile.preferredStyles.includes(s) ? profile.preferredStyles.filter((x) => x !== s) : [...profile.preferredStyles, s] });

  const signOut = async () => {
    if (mode === "supabase") {
      await getSupabaseBrowser().auth.signOut();
      router.replace("/login");
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center gap-5">
        <button type="button" onClick={() => fileRef.current?.click()} className="group relative size-24 overflow-hidden rounded-full bg-aqua-gradient shadow-glow ring-4 ring-white" aria-label="Change profile photo">
          {profile.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profile.avatarUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="grid h-full place-items-center font-display text-3xl font-bold text-emerald-ink">{(profile.displayName || "RR").slice(0, 2).toUpperCase()}</span>
          )}
          <span className="absolute inset-0 grid place-items-center bg-ink/40 opacity-0 transition group-hover:opacity-100"><Camera className="size-6 text-white" /></span>
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="sr-only"
          aria-label="Upload profile photo"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            const { dataUrl, blob } = await compressImage(f, 400, 0.85);
            const url = await (await getRepo()).uploadImage(dataUrl, blob);
            updateProfile.mutate({ avatarUrl: url }, { onSuccess: () => toast.success("Photo updated") });
          }}
        />
        <div>
          <p className="eyebrow">Profile</p>
          <h1 className="text-4xl font-semibold">{profile.displayName || "Your profile"}</h1>
          <div className="mt-1 flex items-center gap-2 text-sm text-ink-muted">
            {profile.email && <span>{profile.email}</span>}
            <Badge tone={mode === "supabase" ? "emerald" : "royal"}>{mode === "supabase" ? "Cloud sync" : "Demo Mode · on-device"}</Badge>
          </div>
        </div>
      </header>

      <AvatarCard />

      <section className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
        <StreakCard />
        <div className="glass rounded-4xl p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-semibold">My daily looks</h2>
            <Link href="/streak" className="text-sm font-semibold text-emerald-deep hover:underline">See all</Link>
          </div>
          {looks.length ? (
            <div className="mt-4 grid grid-cols-4 gap-2">
              {looks.slice(0, 8).map((l) => (
                <Link key={l.id} href="/streak" className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-ink/5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={l.imageUrl} alt={`Look from ${l.date}`} loading="lazy" decoding="async" className="h-full w-full object-cover" />
                </Link>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-sm text-ink-muted">Every day you snap your look, it&apos;s saved here on your profile.</p>
          )}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="text-2xl font-semibold">Personal details</h2>
          <form
            className="mt-4 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              updateProfile.mutate(
                { displayName: name.trim(), city: city.trim() || null, currency, ...(city.trim() !== (profile.city ?? "") ? { latitude: null, longitude: null } : {}) },
                { onSuccess: () => toast.success("Profile saved") },
              );
            }}
          >
            <Field label="Display name" htmlFor="p-name"><Input id="p-name" value={name} onChange={(e) => setName(e.target.value)} /></Field>
            <Field label="City (for weather)" htmlFor="p-city" hint="Leave empty to use your device location.">
              <div className="relative">
                <MapPin className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-ink-muted" />
                <Input id="p-city" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Paris" className="pl-10" />
              </div>
            </Field>
            <Field label="Currency" htmlFor="p-cur">
              <Select id="p-cur" value={currency} onChange={(e) => setCurrency(e.target.value)}>
                {["USD", "EUR", "GBP", "AED", "SAR", "EGP", "CAD", "AUD", "JPY", "CHF"].map((c) => <option key={c}>{c}</option>)}
              </Select>
            </Field>
            <Button type="submit" loading={updateProfile.isPending}>Save details</Button>
          </form>
        </Card>

        <Card>
          <h2 className="text-2xl font-semibold">Style DNA</h2>
          <p className="mt-1 text-sm text-ink-muted">Your stylist weighs these when composing looks.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {STYLE_TYPES.map((s) => <Chip key={s.key} active={profile.preferredStyles.includes(s.key)} onClick={() => toggleStyle(s.key)} title={s.description}>{s.label}</Chip>)}
          </div>
          <h2 className="mt-8 text-2xl font-semibold">Preferences</h2>
          <div className="mt-4 space-y-4">
            <DisplayPrefs />
            <ReminderToggle />
            <Row label="Temperature unit">
              <div className="inline-flex rounded-full bg-white/70 p-1">
                {(["c", "f"] as const).map((u) => (
                  <button key={u} type="button" onClick={() => updateSettings.mutate({ temperatureUnit: u })} aria-pressed={settings.temperatureUnit === u} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${settings.temperatureUnit === u ? "bg-ink text-white" : "text-ink-soft"}`}>°{u.toUpperCase()}</button>
                ))}
              </div>
            </Row>
            <Row label="Hemisphere">
              <Select aria-label="Hemisphere" value={settings.hemisphere} onChange={(e) => updateSettings.mutate({ hemisphere: e.target.value as "north" | "south" })} className="h-10 w-36">
                <option value="north">Northern</option>
                <option value="south">Southern</option>
              </Select>
            </Row>
            <Row label="Notifications"><Switch label="Notifications" checked={settings.notifications} onChange={(v) => updateSettings.mutate({ notifications: v })} /></Row>
            <StyleProfileSummary />
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <h2 className="text-2xl font-semibold">Your data</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="outline" loading={seed.isPending} onClick={() => seed.mutate(undefined, { onSuccess: () => toast.success("Sample closet added", { description: "Curated pieces and ready-made looks were added." }) })}>
              <Sparkles /> Add sample closet
            </Button>
            <Button
              variant="outline"
              onClick={async () => {
                const repo = await getRepo();
                const data = { profile, settings, items: await repo.listItems(), outfits: await repo.listOutfits(), schedules: await repo.listSchedules(), boards: await repo.listBoards() };
                const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
                const a = document.createElement("a");
                a.href = url;
                a.download = `rr-closet-export-${new Date().toISOString().slice(0, 10)}.json`;
                a.click();
                URL.revokeObjectURL(url);
              }}
            >
              <Database /> Export JSON
            </Button>
            <Button variant="ghost" className="text-[#B42335]" loading={reset.isPending} onClick={() => confirm("Erase your entire closet, looks and boards? This cannot be undone.") && reset.mutate(undefined, { onSuccess: () => toast.success("Closet cleared") })}>
              <RotateCcw /> Erase closet
            </Button>
            {mode === "supabase" && <Button variant="ink" onClick={signOut}><LogOut /> Sign out</Button>}
          </div>
          {mode === "supabase" && (
            <div className="mt-6 rounded-3xl border border-[#B42335]/20 p-4">
              <p className="text-sm font-semibold text-ink">Delete my account</p>
              <p className="mt-1 text-xs text-ink-muted">Permanently removes your account, closet, photos, looks, streak and avatar. This can't be undone.</p>
              <Button
                variant="danger"
                size="sm"
                className="mt-3"
                loading={deleting}
                onClick={async () => {
                  if (prompt('Type DELETE to permanently delete your account') !== "DELETE") return;
                  setDeleting(true);
                  const res = await fetch("/api/account/delete", { method: "POST" }).then((r) => r.json()).catch(() => null);
                  setDeleting(false);
                  if (!res?.ok) return toast.error("Couldn't delete your account", { description: res?.error ?? "Please try again." });
                  toast.success(res.deleted === "account" ? "Your account was deleted" : "Your data was deleted");
                  router.replace("/");
                }}
              >
                <Trash2 /> Delete my account
              </Button>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

/** Theme and language — saved on this device and applied instantly. */
function DisplayPrefs() {
  const [theme, setTheme] = useTheme();
  const [lang, setLang] = useLang();
  const pill = (on: boolean) => `rounded-full px-3 py-1.5 text-xs font-semibold ${on ? "bg-ink text-white" : "text-ink-soft"}`;
  return (
    <>
      <Row label="Appearance">
        <div className="inline-flex rounded-full bg-white/70 p-1">
          {([["light", "Light"], ["dark", "Dark"], ["system", "Auto"]] as const).map(([k, label]) => (
            <button key={k} type="button" onClick={() => setTheme(k)} aria-pressed={theme === k} className={pill(theme === k)}>{label}</button>
          ))}
        </div>
      </Row>
      <Row label="Language">
        <div className="inline-flex rounded-full bg-white/70 p-1">
          <button type="button" onClick={() => setLang("en")} aria-pressed={lang === "en"} className={pill(lang === "en")}>English</button>
          <button type="button" onClick={() => setLang("ar")} aria-pressed={lang === "ar"} className={pill(lang === "ar")} lang="ar">العربية</button>
        </div>
      </Row>
    </>
  );
}

/** The user's avatar, with quick links to edit it and try outfits on. */
function AvatarCard() {
  const { avatar, isNew } = useMyAvatar();
  if (!avatar) return null;
  return (
    <section className="glass flex items-center gap-4 rounded-4xl p-4 sm:p-5">
      <AvatarFigure avatar={avatar} view="portrait" className="size-20 shrink-0 rounded-3xl bg-white/60" />
      <div className="min-w-0 flex-1">
        <p className="eyebrow">My avatar</p>
        <p className="font-display text-2xl font-semibold leading-tight">{isNew ? "Create your digital twin" : `${avatar.heightCm} cm · size ${avatar.clothingSize}`}</p>
        <p className="text-sm text-ink-muted">Try any outfit on before you get dressed.</p>
      </div>
      <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
        <Button size="sm" asChild><Link href="/try-on">Try on</Link></Button>
        <Button size="sm" variant="outline" asChild><Link href="/avatar">{isNew ? "Create" : "Edit"}</Link></Button>
      </div>
    </section>
  );
}

/** The personal style profile chosen at sign-up — every suggestion is tailored to it. */
function StyleProfileSummary() {
  const { data: profile } = useProfile();
  const t = profile?.traits;
  const audience = audienceOf(profile);
  const rows: [string, string][] = t
    ? [
        ["Styling", t.gender === "male" ? "Menswear" : t.modesty === "hijab" ? "Hijab ✦" : t.modesty === "modest" ? "Modest" : "All styles"],
        ["Age", AGE_RANGES.find((a) => a.key === t.ageRange)?.label ?? "—"],
        ["Height", t.heightCm ? `${t.heightCm} cm` : "—"],
        ["Body shape", BODY_SHAPES[t.gender].find((b) => b.key === t.bodyShape)?.label ?? "—"],
        ["Skin", [SKIN_TONES.find((x) => x.key === t.skinTone)?.label, t.undertone !== "unsure" ? `${t.undertone} undertone` : null].filter(Boolean).join(" · ") || "—"],
        ["Fit", FITS.find((f) => f.key === t.fit)?.label ?? "—"],
      ]
    : [];
  return (
    <div className="rounded-3xl bg-white/60 p-4">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-semibold text-ink-soft">Your style profile</span>
        <Link href="/onboarding?edit=1" className="text-sm font-semibold text-emerald-deep hover:underline">Edit</Link>
      </div>
      {rows.length > 0 && (
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-2">
              <dt className="text-ink-muted">{k}</dt>
              <dd className="truncate font-semibold text-ink-soft">{v.charAt(0).toUpperCase() + v.slice(1)}</dd>
            </div>
          ))}
        </dl>
      )}
      <p className="mt-2 text-xs text-ink-muted">
        {audience === "hijab"
          ? "Every look, AI tip and inspiration is hijab-checked: long sleeves, loose fits and full-length hems."
          : audience === "modest"
            ? "Every look and AI tip is modesty-checked: long sleeves, loose fits, longer hems."
            : "Looks, tips and inspiration are tailored to your shape, coloring and style."}{" "}
        Private to you.
      </p>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-sm font-semibold text-ink-soft">{label}</span>
      {children}
    </div>
  );
}
