"use client";

import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, Eraser, MessageCircle, Sparkles, Target, Wand2 } from "lucide-react";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { AiThinking, LuxuryLoader } from "@/components/fx/effects";
import { ItemCard } from "@/components/garment/item-card";
import { GeneratedOutfitCard } from "@/components/outfit/generated-outfit-card";
import { Button } from "@/components/ui/button";
import { Chip, EmptyState } from "@/components/ui/misc";
import { getCategory } from "@/lib/constants/categories";
import { OCCASIONS, STYLE_LABEL, STYLE_TYPES } from "@/lib/constants/styles";
import { parseIntent } from "@/lib/ai/intent";
import { closetSummary } from "@/lib/engine/intelligence";
import { describeItem } from "@/lib/engine/analytics";
import { generateOutfits, smartMatch } from "@/lib/engine/recommend";
import { logRecommendation, useAddChat, useChat, useClearChat, useItems, useProfile, useSettings, useWeather } from "@/lib/hooks/queries";
import type { ChatMessage, ClothingItem, GeneratedOutfit, Occasion, StyleType } from "@/lib/types";
import { cn, uid } from "@/lib/utils";

type Tab = "chat" | "match" | "looks";

export default function StylistPage() {
  return (
    <Suspense fallback={<div className="grid min-h-[50dvh] place-items-center"><LuxuryLoader /></div>}>
      <Stylist />
    </Suspense>
  );
}

function Stylist() {
  const params = useSearchParams();
  const anchorParam = params.get("anchor");
  const [tab, setTab] = useState<Tab>(anchorParam ? "match" : "chat");
  const { data: items = [], isLoading } = useItems();

  return (
    <div>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">RR AI Stylist</p>
          <h1 className="mt-1 text-5xl font-semibold">Your private <span className="text-lux italic">stylist</span></h1>
          <p className="mt-1 max-w-xl text-ink-muted">Elegant advice, composed from the pieces you already own — scored for color, season, occasion and weather.</p>
        </div>
      </header>
      <div className="mt-6 inline-flex rounded-full bg-white/70 p-1 shadow-pearl backdrop-blur" role="tablist">
        {([
          ["chat", "Consult", MessageCircle],
          ["match", "Smart Match", Target],
          ["looks", "Looks Studio", Wand2],
        ] as const).map(([k, label, Icon]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("relative flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-colors", tab === k ? "text-white" : "text-ink-soft")}>
            {tab === k && <motion.span layoutId="stylist-tab" className="absolute inset-0 -z-10 rounded-full bg-ink" />}
            <Icon className="size-4" /> {label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {isLoading ? (
          <div className="grid min-h-[40dvh] place-items-center"><LuxuryLoader /></div>
        ) : !items.length ? (
          <EmptyState icon={<Sparkles className="size-7" />} title="Your stylist needs a closet" body="Add a few pieces and I'll start composing looks for you." />
        ) : (
          <AnimatePresence mode="wait">
            <motion.div key={tab} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}>
              {tab === "chat" && <ChatPanel items={items} />}
              {tab === "match" && <SmartMatchPanel items={items} initialAnchor={anchorParam} />}
              {tab === "looks" && <LooksStudio items={items} />}
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}

const SUGGESTIONS = [
  "What should I wear to work today?",
  "Style me for a dinner date — quiet luxury",
  "Build a weekend look around my trench",
  "What essentials am I missing?",
  "Pack a chic travel look",
];

const HIJAB_SUGGESTIONS = [
  "Which hijab goes with my navy blazer?",
  "Style me for a wedding — elegant and modest",
  "A quiet-luxury work look with my caramel hijab",
  "Make poetcore work with my hijab",
  "What essentials am I missing?",
];

function ChatPanel({ items }: { items: ClothingItem[] }) {
  const { data: history = [] } = useChat();
  const addChat = useAddChat();
  const clear = useClearChat();
  const { data: profile } = useProfile();
  const { data: weather } = useWeather();
  const { data: settings } = useSettings();
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState<{ text: string; outfit: GeneratedOutfit | null } | null>(null);
  const [thinking, setThinking] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }), [history.length, streaming?.text, thinking]);

  const send = async (text: string) => {
    const content = text.trim();
    if (!content || thinking || streaming) return;
    setInput("");
    const userMsg: ChatMessage = { id: uid(), role: "user", content, createdAt: new Date().toISOString() };
    addChat.mutate(userMsg);
    setThinking(true);

    const parsed = parseIntent(content, items);
    const occasion: Occasion = parsed.occasion ?? (parsed.intent === "packing" ? "travel" : "everyday");
    let outfit: GeneratedOutfit | null = null;
    if (["outfit", "smart-match", "weather", "packing"].includes(parsed.intent)) {
      const ctx = { occasion, style: parsed.style ?? null, preferredStyles: profile?.preferredStyles, modest: !!profile?.wearsHijab, weather, hemisphere: settings?.hemisphere };
      [outfit] = parsed.anchor ? smartMatch(items, parsed.anchor.id, ctx, 1) : generateOutfits(items, ctx, { count: 1, variety: 0.35 });
      outfit = outfit ?? null;
      if (outfit) void logRecommendation({ kind: "chat", context: { occasion, style: parsed.style }, itemIds: outfit.itemIds, score: outfit.score, reasons: outfit.reasons });
    }
    const summary = parsed.intent === "intelligence" ? closetSummary(items) : null;
    const groups: Record<string, number> = {};
    for (const i of items) groups[i.group] = (groups[i.group] ?? 0) + 1;

    const context = {
      name: profile?.displayName || undefined,
      hijab: !!profile?.wearsHijab,
      intent: parsed.intent,
      occasion,
      style: parsed.style ? STYLE_LABEL[parsed.style] : undefined,
      preferredStyles: (profile?.preferredStyles ?? []).map((s) => STYLE_LABEL[s]),
      weather: weather ? { tempC: weather.tempC, feelsLikeC: weather.feelsLikeC, condition: weather.condition, location: weather.location, precipitationChance: weather.precipitationChance } : null,
      wardrobe: { count: items.length, groups, palette: Array.from(new Set(items.map((i) => describeItem(i).split(" ")[0]))).slice(0, 12) },
      outfit: outfit
        ? { title: outfit.title, score: outfit.score, reasons: outfit.reasons, missing: outfit.missing, pieces: outfit.itemIds.map((id) => items.find((i) => i.id === id)).filter((x): x is ClothingItem => !!x).map((i) => `${i.name}${i.brand ? ` (${i.brand})` : ""}`) }
        : null,
      anchor: parsed.anchor?.name,
      intelligence: summary
        ? {
            missing: summary.missing.map((m) => m.label),
            unused: summary.unused.slice(0, 6).map((i) => i.name),
            overused: summary.overused.slice(0, 6).map((i) => i.name),
            colorGaps: summary.colorGaps.map((g) => g.suggestion),
            seasonalGaps: summary.seasonal.filter((s) => s.gap).map((s) => `${s.season}: ${s.gap}`),
          }
        : null,
    };

    try {
      const res = await fetch("/api/stylist/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: [...history, userMsg].slice(-12).map(({ role, content }) => ({ role, content })), context }),
      });
      if (!res.ok || !res.body) throw new Error("stylist unavailable");
      setThinking(false);
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let acc = "";
      setStreaming({ text: "", outfit });
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += dec.decode(value, { stream: true });
        setStreaming({ text: acc, outfit });
      }
      addChat.mutate({ id: uid(), role: "assistant", content: acc, outfit, createdAt: new Date().toISOString() });
    } catch {
      addChat.mutate({ id: uid(), role: "assistant", content: "Forgive me — I couldn't reach the atelier just now. Please try again in a moment.", createdAt: new Date().toISOString() });
    } finally {
      setThinking(false);
      setStreaming(null);
    }
  };

  return (
    <div className="glass flex min-h-[70dvh] flex-col rounded-4xl">
      <div className="flex items-center justify-between border-b border-ink/5 px-5 py-4">
        <div className="flex items-center gap-3">
          <AiThinking compact />
          <div>
            <p className="font-display text-xl font-semibold leading-none">RR AI Stylist</p>
            <p className="text-xs text-ink-muted">Luxury consultant · knows your {items.length} pieces</p>
          </div>
        </div>
        {history.length > 0 && (
          <Button variant="ghost" size="sm" onClick={() => clear.mutate()}><Eraser /> Clear</Button>
        )}
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto px-4 py-6 sm:px-6" aria-live="polite">
        {history.length === 0 && !streaming && !thinking && (
          <div className="mx-auto max-w-lg py-8 text-center">
            <p className="font-display text-3xl font-semibold">Bonjour{profile?.displayName ? `, ${profile.displayName.split(" ")[0]}` : ""}.</p>
            <p className="mt-2 text-ink-muted">Tell me where you&apos;re going, a piece you want to wear, or ask me to audit your closet.</p>
          </div>
        )}
        {history.map((m) => <Bubble key={m.id} message={m} items={items} />)}
        {thinking && (
          <div className="flex">
            <div className="rounded-3xl rounded-bl-md bg-white/80 px-4 py-3 shadow-pearl"><AiThinking /></div>
          </div>
        )}
        {streaming && <Bubble message={{ id: "stream", role: "assistant", content: streaming.text, createdAt: "", outfit: streaming.outfit }} items={items} streaming />}
        <div ref={endRef} />
      </div>

      <div className="border-t border-ink/5 p-3 sm:p-4">
        <div className="mb-3 flex gap-2 overflow-x-auto scrollbar-none">
          {(profile?.wearsHijab ? HIJAB_SUGGESTIONS : SUGGESTIONS).map((s) => (
            <Chip key={s} onClick={() => send(s)} disabled={thinking || !!streaming}>{s}</Chip>
          ))}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); void send(input); }} className="flex items-end gap-2">
          <label className="flex-1">
            <span className="sr-only">Message your stylist</span>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(input); } }}
              rows={1}
              placeholder="Ask RR AI — “What goes with my navy blazer?”"
              className="max-h-40 min-h-12 w-full resize-none rounded-3xl border border-ink/10 bg-white/85 px-5 py-3.5 text-[0.95rem] outline-none focus:border-emerald focus:ring-4 focus:ring-aqua/40"
            />
          </label>
          <Button type="submit" size="icon" aria-label="Send" disabled={!input.trim() || thinking || !!streaming}><ArrowUp /></Button>
        </form>
      </div>
    </div>
  );
}

function renderRich(text: string) {
  // Minimal, safe markdown: **bold**, *italic*, line breaks.
  return text.split("\n").map((line, i) => (
    <span key={i} className="block min-h-[0.5em]">
      {line.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).map((part, j) =>
        part.startsWith("**") && part.endsWith("**") ? <strong key={j} className="font-semibold text-ink">{part.slice(2, -2)}</strong>
          : part.startsWith("*") && part.endsWith("*") && part.length > 2 ? <em key={j} className="font-display text-[1.05em]">{part.slice(1, -1)}</em>
            : <span key={j}>{part}</span>,
      )}
    </span>
  ));
}

function Bubble({ message, items, streaming }: { message: ChatMessage; items: ClothingItem[]; streaming?: boolean }) {
  const mine = message.role === "user";
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={cn("flex flex-col", mine ? "items-end" : "items-start")}>
      <div className={cn("max-w-[88%] rounded-3xl px-4 py-3 text-[0.92rem] leading-relaxed sm:max-w-[75%]", mine ? "rounded-br-md bg-ink text-white" : "rounded-bl-md bg-white/85 text-ink-soft shadow-pearl")}>
        {mine ? message.content : renderRich(message.content)}
        {streaming && <motion.span className="ml-0.5 inline-block h-4 w-1.5 translate-y-0.5 rounded-full bg-emerald" animate={{ opacity: [1, 0.2, 1] }} transition={{ repeat: Infinity, duration: 0.8 }} />}
      </div>
      {message.outfit && !streaming && <GeneratedOutfitCard outfit={message.outfit} items={items} compact className="mt-3 w-full max-w-xl" />}
    </motion.div>
  );
}

const ANCHOR_SLOTS = ["outer", "top", "shoes", "bottom", "dress", "bag", "hijab"];

/** Defaults to the profile's hijab setting but can be flipped per session to see every style. */
function useModestToggle(): [boolean, (v: boolean) => void] {
  const { data: profile } = useProfile();
  const [override, setOverride] = useState<boolean | null>(null);
  return [override ?? !!profile?.wearsHijab, setOverride];
}

function ModestToggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      <span className="eyebrow">Styling</span>
      <Chip active={value} onClick={() => onChange(true)}>Hijab-friendly</Chip>
      <Chip active={!value} onClick={() => onChange(false)}>All styles</Chip>
    </div>
  );
}

function SmartMatchPanel({ items, initialAnchor }: { items: ClothingItem[]; initialAnchor: string | null }) {
  const { data: profile } = useProfile();
  const { data: weather } = useWeather();
  const { data: settings } = useSettings();
  const candidates = items.filter((i) => ANCHOR_SLOTS.includes(getCategory(i.category).slot));
  const [anchor, setAnchor] = useState<string | null>(initialAnchor && items.some((i) => i.id === initialAnchor) ? initialAnchor : null);
  const [occasion, setOccasion] = useState<Occasion>("everyday");
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<GeneratedOutfit[]>([]);
  const [modest, setModest] = useModestToggle();

  useEffect(() => {
    if (!anchor) return;
    setBusy(true);
    const t = setTimeout(() => {
      const r = smartMatch(items, anchor, { occasion, preferredStyles: profile?.preferredStyles, modest, weather, hemisphere: settings?.hemisphere }, 3);
      setResults(r);
      setBusy(false);
      if (r[0]) void logRecommendation({ kind: "smart-match", context: { anchor, occasion }, itemIds: r[0].itemIds, score: r[0].score, reasons: r[0].reasons });
    }, 700);
    return () => clearTimeout(t);
  }, [anchor, occasion, items, profile?.preferredStyles, modest, weather, settings?.hemisphere]);

  return (
    <div className="space-y-6">
      <div className="glass rounded-4xl p-5">
        <p className="eyebrow">Step 1</p>
        <h2 className="mt-1 text-2xl font-semibold">Choose a jacket, top, shoes — any hero piece</h2>
        <div className="mt-4 flex gap-3 overflow-x-auto pb-2 scrollbar-none">
          {candidates.map((i, idx) => (
            <div key={i.id} className="w-28 shrink-0">
              <ItemCard item={i} index={idx} compact selected={anchor === i.id} onSelect={() => setAnchor(i.id)} />
            </div>
          ))}
        </div>
        <p className="eyebrow mt-4">Step 2 · Occasion</p>
        <div className="mt-2 flex gap-2 overflow-x-auto scrollbar-none">
          {OCCASIONS.map((o) => <Chip key={o.key} active={occasion === o.key} onClick={() => setOccasion(o.key)}>{o.label}</Chip>)}
        </div>
        <ModestToggle value={modest} onChange={setModest} />
      </div>
      {!anchor ? (
        <EmptyState icon={<Target className="size-7" />} title="Select a piece to begin" body="RR AI will build the full outfit around it — accessories, matching bag, jewelry and color coordination." />
      ) : busy ? (
        <div className="glass grid h-80 place-items-center rounded-4xl"><AiThinking /></div>
      ) : results.length ? (
        <div className="space-y-5">{results.map((r) => <GeneratedOutfitCard key={r.id} outfit={r} items={items} />)}</div>
      ) : (
        <EmptyState title="Not enough to build around this yet" body="Add complementary pieces (bottoms, shoes) to unlock smart matches." />
      )}
    </div>
  );
}

function LooksStudio({ items }: { items: ClothingItem[] }) {
  const { data: profile } = useProfile();
  const { data: weather } = useWeather();
  const { data: settings } = useSettings();
  const [occasion, setOccasion] = useState<Occasion>("weekend");
  const [style, setStyle] = useState<StyleType | null>(null);
  const [seed, setSeed] = useState(0);
  const [busy, setBusy] = useState(true);
  const [modest, setModest] = useModestToggle();
  const results = useMemo(
    () => generateOutfits(items, { occasion, style, preferredStyles: profile?.preferredStyles, modest, weather, hemisphere: settings?.hemisphere }, { count: 4, variety: seed ? 0.8 : 0 }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items, occasion, style, seed, modest, profile?.preferredStyles, weather, settings?.hemisphere],
  );
  useEffect(() => {
    setBusy(true);
    const t = setTimeout(() => setBusy(false), 650);
    return () => clearTimeout(t);
  }, [occasion, style, seed, modest]);

  return (
    <div className="space-y-6">
      <div className="glass rounded-4xl p-5">
        <p className="eyebrow">Occasion</p>
        <div className="mt-2 flex gap-2 overflow-x-auto scrollbar-none">
          {OCCASIONS.map((o) => <Chip key={o.key} active={occasion === o.key} onClick={() => setOccasion(o.key)}><span aria-hidden>{o.emoji}</span> {o.label}</Chip>)}
        </div>
        <p className="eyebrow mt-4">Style direction</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Chip active={!style} onClick={() => setStyle(null)}>My style</Chip>
          {STYLE_TYPES.map((s) => <Chip key={s.key} active={style === s.key} onClick={() => setStyle(s.key)} title={s.description}>{s.label}</Chip>)}
        </div>
        <ModestToggle value={modest} onChange={setModest} />
        <Button className="mt-5" onClick={() => setSeed((s) => s + 1)}><Sparkles /> Generate new looks</Button>
      </div>
      {busy ? (
        <div className="grid gap-5 lg:grid-cols-2">{[0, 1].map((i) => <div key={i} className="glass grid h-96 place-items-center rounded-4xl"><AiThinking /></div>)}</div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">{results.map((r) => <GeneratedOutfitCard key={r.id + seed} outfit={r} items={items} compact />)}</div>
      )}
    </div>
  );
}
