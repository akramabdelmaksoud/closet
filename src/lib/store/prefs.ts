"use client";

/**
 * Per-device display preferences: theme (light / dark / follow the phone) and language
 * (English / Arabic, right-to-left). Applied before first paint by the script in app/layout.tsx.
 */
import { useCallback, useEffect, useState } from "react";

export type Theme = "system" | "light" | "dark";
export type Lang = "en" | "ar";

const read = <T extends string>(key: string, fallback: T): T => {
  try {
    return (localStorage.getItem(key) as T) || fallback;
  } catch {
    return fallback;
  }
};
const write = (key: string, v: string) => {
  try {
    localStorage.setItem(key, v);
  } catch {
    // private mode — the choice simply won't persist
  }
};

export function applyTheme(t: Theme) {
  const dark = t === "dark" || (t === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#0A1215" : "#F3FBF9");
}

export function applyLang(l: Lang) {
  document.documentElement.lang = l;
  document.documentElement.dir = l === "ar" ? "rtl" : "ltr";
  window.dispatchEvent(new CustomEvent("rr-lang", { detail: l }));
}

export function useTheme(): [Theme, (t: Theme) => void] {
  const [theme, setTheme] = useState<Theme>("system");
  useEffect(() => {
    setTheme(read<Theme>("rr-theme", "system"));
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => read<Theme>("rr-theme", "system") === "system" && applyTheme("system");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  const set = useCallback((t: Theme) => {
    write("rr-theme", t);
    setTheme(t);
    applyTheme(t);
  }, []);
  return [theme, set];
}

export function useLang(): [Lang, (l: Lang) => void] {
  const [lang, setLang] = useState<Lang>("en");
  useEffect(() => {
    setLang(read<Lang>("rr-lang", "en"));
    const on = (e: Event) => setLang((e as CustomEvent<Lang>).detail);
    window.addEventListener("rr-lang", on);
    return () => window.removeEventListener("rr-lang", on);
  }, []);
  const set = useCallback((l: Lang) => {
    write("rr-lang", l);
    setLang(l);
    applyLang(l);
  }, []);
  return [lang, set];
}
