"use client";

/**
 * Whole-app Arabic: when the language is Arabic, interface text is swapped for its Arabic
 * translation (src/lib/i18n/ar.ts) and the layout runs right-to-left. Works on every screen
 * without per-component changes: it translates rendered text and labels, keeps up as React
 * re-renders, and restores the English exactly when switching back. People's own content
 * (piece names, notes) isn't in the dictionary, so it's left as written.
 */
import { useEffect } from "react";
import { AR } from "@/lib/i18n/ar";
import { useLang } from "@/lib/store/prefs";

const ATTRS = ["placeholder", "aria-label", "title", "alt"] as const;
const SKIP = new Set(["SCRIPT", "STYLE", "TEXTAREA", "CODE", "PRE", "NOSCRIPT"]);

/** Dynamic phrases with numbers. */
const PATTERNS: [RegExp, string][] = [
  [/^(\d+) pieces, catalogued with care\.$/, "$1 قطعة، مرتبة بعناية."],
  [/^(\d+)× worn$/, "ارتُديت $1 مرة"],
  [/^Step (\d+) of (\d+)$/, "الخطوة $1 من $2"],
  [/^(\d+) more days? to your (\d+)-day milestone$/, "$1 يوم حتى هدف $2 يومًا"],
  [/^(\d+)-day streak ✦$/, "سلسلة $1 يوم ✦"],
  [/^Works in (\d+)\+? new looks?$/, "تناسب $1 إطلالة جديدة"],
  [/^(\d+) days?$/, "$1 يوم"],
  [/^(\d+) pieces?$/, "$1 قطعة"],
  [/^(\d+) looks?$/, "$1 إطلالة"],
  [/^Snap today's look to keep your (\d+)-day streak going\.$/, "التقطي إطلالة اليوم لتستمر سلسلتك من $1 يوم."],
  [/^Post today's look before midnight to keep your (\d+)-day streak\.$/, "انشري إطلالة اليوم قبل منتصف الليل لتستمر سلسلتك من $1 يوم."],
  [/^(\d+) cm · size (\w+)$/, "$1 سم · مقاس $2"],
];

function translate(text: string): string | null {
  const t = text.trim();
  if (!t || !/[A-Za-z]/.test(t)) return null;
  const direct = AR[t] ?? AR[t.replace(/[.!…:]+$/, "")];
  if (direct) return text.replace(t, direct);
  for (const [re, out] of PATTERNS) if (re.test(t)) return text.replace(t, t.replace(re, out));
  // "Label · 12" / "Hijabi Edit · Dinner" — translate each known segment.
  if (t.includes(" · ")) {
    const parts = t.split(" · ");
    const done = parts.map((p) => AR[p] ?? (/^[\d\s.,%×/+-]+$/.test(p) ? p : null));
    if (done.some((p, i) => p !== parts[i]) && done.every((p) => p !== null)) return text.replace(t, done.join(" · "));
  }
  return null;
}

const textOrig = new WeakMap<Text, string>();
const textSet = new WeakMap<Text, string>();
const attrOrig = new WeakMap<Element, Map<string, string>>();
const attrSet = new WeakMap<Element, Map<string, string>>();

function skipNode(el: Element | null): boolean {
  for (let n = el; n; n = n.parentElement) {
    if (SKIP.has(n.tagName) || (n as HTMLElement).dataset?.noTranslate !== undefined || (n as HTMLElement).isContentEditable) return true;
  }
  return false;
}

function translateText(node: Text, ar: boolean) {
  const cur = node.nodeValue ?? "";
  // React changed the text since we last touched it → that's the new English original.
  if (textSet.get(node) !== cur) textOrig.set(node, cur);
  const orig = textOrig.get(node) ?? cur;
  const next = ar ? translate(orig) ?? orig : orig;
  if (next !== cur) {
    node.nodeValue = next;
  }
  textSet.set(node, next);
}

function translateAttrs(el: Element, ar: boolean) {
  for (const a of ATTRS) {
    const cur = el.getAttribute(a);
    if (cur == null) continue;
    const origs = attrOrig.get(el) ?? new Map<string, string>();
    const sets = attrSet.get(el) ?? new Map<string, string>();
    if (sets.get(a) !== cur) origs.set(a, cur);
    const orig = origs.get(a) ?? cur;
    const next = ar ? translate(orig) ?? orig : orig;
    if (next !== cur) el.setAttribute(a, next);
    sets.set(a, next);
    attrOrig.set(el, origs);
    attrSet.set(el, sets);
  }
}

function walk(root: Node, ar: boolean) {
  if (root.nodeType === Node.TEXT_NODE) {
    if (!skipNode(root.parentElement)) translateText(root as Text, ar);
    return;
  }
  if (!(root instanceof Element) || skipNode(root)) return;
  translateAttrs(root, ar);
  root.querySelectorAll("[placeholder],[aria-label],[title],[alt]").forEach((el) => !skipNode(el) && translateAttrs(el, ar));
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = tw.nextNode(); n; n = tw.nextNode()) if (!skipNode(n.parentElement)) translateText(n as Text, ar);
}

export function Translator() {
  const [lang] = useLang();
  useEffect(() => {
    const ar = lang === "ar";
    let mo: MutationObserver | null = null;
    let cancelled = false;
    const start = () => {
      if (cancelled) return;
      walk(document.body, ar);
      document.documentElement.classList.add("i18n-ready");
      if (!ar) return;
      mo = new MutationObserver((records) => {
        for (const r of records) {
          if (r.type === "characterData") translateText(r.target as Text, true);
          else if (r.type === "attributes") translateAttrs(r.target as Element, true);
          else r.addedNodes.forEach((n) => walk(n, true));
        }
      });
      mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: [...ATTRS] });
    };
    // Translate only after React has finished hydrating the whole page (including streamed
    // sections), otherwise React would see different text than the server sent.
    const ready = () => window.setTimeout(start, 250);
    if (document.readyState === "complete") ready();
    else window.addEventListener("load", ready, { once: true });
    return () => {
      cancelled = true;
      window.removeEventListener("load", ready);
      mo?.disconnect();
    };
  }, [lang]);
  return null;
}
