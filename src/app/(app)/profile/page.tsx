"use client";

import { useRouter } from "next/navigation";
import { Camera, Database, LogOut, MapPin, RotateCcw, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Switch } from "@/components/ui/field";
import { Badge, Card, Chip } from "@/components/ui/misc";
import { STYLE_TYPES } from "@/lib/constants/styles";
import { getRepo } from "@/lib/data/repo";
import { compressImage } from "@/lib/image/analyze";
import { useProfile, useRepoMode, useResetAll, useSeedDemo, useSettings, useUpdateProfile, useUpdateSettings } from "@/lib/hooks/queries";
import { getSupabaseBrowser } from "@/lib/supabase/client";
import type { StyleType } from "@/lib/types";

export default function ProfilePage() {
  const router = useRouter();
  const { data: profile } = useProfile();
  const { data: settings } = useSettings();
  const { data: mode } = useRepoMode();
  const updateProfile = useUpdateProfile();
  const updateSettings = useUpdateSettings();
  const seed = useSeedDemo();
  const reset = useResetAll();
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [currency, setCurrency] = useState("USD");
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
            <div className="rounded-3xl bg-white/60 p-4">
              <Row label="Hijab styling">
                <Switch
                  label="Hijab styling"
                  checked={!!profile.wearsHijab}
                  onChange={(v) =>
                    updateProfile.mutate(
                      { wearsHijab: v, ...(v && !profile.preferredStyles.includes("modest") ? { preferredStyles: [...profile.preferredStyles, "modest"] } : {}) },
                      { onSuccess: () => toast.success(v ? "Hijab styling on" : "Hijab styling off", { description: v ? "Looks, inspiration and your stylist now default to hijab-friendly styling." : "Showing the full range of styles." }) },
                    )
                  }
                />
              </Row>
              <p className="mt-1.5 text-xs text-ink-muted">Hijab-friendly looks and the Hijabi Edit come first. You can still switch to “All styles” anywhere.</p>
            </div>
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
        </Card>
      </div>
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
