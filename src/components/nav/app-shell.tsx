"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "framer-motion";
import { BarChart3, Bell, CalendarDays, Crown, DoorOpen, Flame, Grid2x2, Heart, Home, LayoutGrid, PersonStanding, Plus, ScanFace, Shirt, Sparkles, UserRound, WandSparkles, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { CursorGlow, Logo, Orbs } from "@/components/fx/effects";
import { ItemFormDialog } from "@/components/garment/item-form-dialog";
import { useMarkNotificationsRead, useNotifications, useProfile } from "@/lib/hooks/queries";
import { useUi } from "@/lib/store/ui";
import { cn, relativeDays } from "@/lib/utils";

const NAV = [
  { href: "/home", label: "Home", icon: Home },
  { href: "/streak", label: "Daily Look", icon: Flame },
  { href: "/rate", label: "Rate", icon: ScanFace },
  { href: "/try-on", label: "Try-on", icon: PersonStanding },
  { href: "/wishlist", label: "Wishlist", icon: Heart },
  { href: "/hijab", label: "Hijab Studio", icon: Crown, hijabOnly: true },
  { href: "/wardrobe", label: "Wardrobe", icon: Shirt },
  { href: "/closet", label: "Closet", icon: DoorOpen },
  { href: "/stylist", label: "AI Stylist", icon: Sparkles },
  { href: "/outfits", label: "Looks", icon: LayoutGrid },
  { href: "/planner", label: "Planner", icon: CalendarDays },
  { href: "/inspo", label: "Inspo", icon: Grid2x2 },
  { href: "/insights", label: "Insights", icon: BarChart3 },
];

const DOCK = [
  { href: "/home", label: "Home", icon: Home },
  { href: "/hijab", label: "Hijab", icon: Crown, hijabOnly: true },
  { href: "/rate", label: "Rate", icon: ScanFace, othersOnly: true },
  { href: "/stylist", label: "Stylist", icon: WandSparkles, hero: true },
  { href: "/wardrobe", label: "Wardrobe", icon: Shirt },
];

const isActive = (path: string, href: string) => path === href || path.startsWith(`${href}/`);

/** Shown in the desktop bar; everything else lives in its "More" menu. */
const DESKTOP_MAIN = ["/home", "/hijab", "/wardrobe", "/stylist", "/try-on", "/outfits", "/planner", "/inspo"];

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { data: profile } = useProfile();
  const openAdd = useUi((s) => s.openAddItem);
  const [moreOpen, setMoreOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setHidden(y > prev && y > 140);
  });

  // First visit — or an account from before personal profiles — goes through the (non-destructive) style questions.
  useEffect(() => {
    if (profile && (!profile.onboarded || !profile.traits) && path !== "/onboarding") router.replace("/onboarding");
  }, [profile, path, router]);
  const hijabUser = !!profile?.wearsHijab;
  const nav = NAV.filter((n) => !("hijabOnly" in n && n.hijabOnly) || hijabUser);
  const dock = DOCK.filter((n) => (!("hijabOnly" in n && n.hijabOnly) || hijabUser) && (!("othersOnly" in n && n.othersOnly) || !hijabUser));

  useEffect(() => setMoreOpen(false), [path]);

  const initials = (profile?.displayName || "RR").split(" ").map((s) => s[0]).join("").slice(0, 2).toUpperCase();

  if (path === "/onboarding") {
    return (
      <>
        <Orbs />
        <CursorGlow />
        <main id="main">{children}</main>
      </>
    );
  }

  return (
    <>
      <Orbs />
      <CursorGlow />

      {/* Desktop floating navigation */}
      <motion.header
        animate={{ y: hidden ? -96 : 0, opacity: hidden ? 0 : 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 32 }}
        className="fixed inset-x-0 top-4 z-40 hidden px-4 lg:block"
      >
        <nav aria-label="Primary" className="glass mx-auto flex max-w-6xl items-center gap-2 rounded-full py-2 pl-3 pr-2">
          <Link href="/home" className="mr-2 rounded-full" aria-label="RR Closet home">
            <Logo />
          </Link>
          <ul className="flex flex-1 items-center justify-center gap-0.5">
            {nav.filter((n) => DESKTOP_MAIN.includes(n.href)).map((n) => {
              const active = isActive(path, n.href);
              return (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    aria-current={active ? "page" : undefined}
                    className={cn("relative flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-2 text-[0.8rem] font-semibold transition-colors xl:px-3.5", active ? "text-white" : "text-ink-soft hover:text-ink")}
                  >
                    {active && <motion.span layoutId="nav-pill" className="absolute inset-0 -z-10 rounded-full bg-ink shadow-lift" transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
                    <n.icon className="size-3.5" aria-hidden />
                    {n.label}
                  </Link>
                </li>
              );
            })}
            <li>
              <DesktopMore items={nav.filter((n) => !DESKTOP_MAIN.includes(n.href))} path={path} />
            </li>
          </ul>
          <NotificationBell />
          <button type="button" onClick={openAdd} className="grid size-10 place-items-center rounded-full bg-lux-gradient text-white shadow-glow transition hover:scale-105" aria-label="Add a piece">
            <Plus className="size-4" />
          </button>
          <Link href="/profile" className="grid size-10 place-items-center overflow-hidden rounded-full bg-aqua-gradient text-xs font-bold text-emerald-ink ring-2 ring-white" aria-label="Profile">
            {profile?.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profile.avatarUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              initials
            )}
          </Link>
        </nav>
      </motion.header>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-40 px-4 pt-[max(env(safe-area-inset-top),0.75rem)] lg:hidden">
        <div className="glass flex items-center justify-between rounded-full py-1.5 pl-2 pr-1.5">
          <Link href="/home" aria-label="RR Closet home"><Logo /></Link>
          <div className="flex items-center gap-1">
            <NotificationBell />
            <Link href="/profile" className="grid size-9 place-items-center overflow-hidden rounded-full bg-aqua-gradient text-[0.7rem] font-bold text-emerald-ink" aria-label="Profile">
              {profile?.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={profile.avatarUrl} alt="" className="h-full w-full object-cover" />
              ) : initials}
            </Link>
          </div>
        </div>
      </header>

      <main id="main" className="relative z-[2] mx-auto w-full max-w-6xl px-4 pb-36 pt-6 lg:pb-16 lg:pt-28">
        {children}
      </main>

      {/* Mobile dock */}
      <nav aria-label="Primary" className="safe-bottom fixed inset-x-0 bottom-0 z-40 px-4 lg:hidden">
        <ul className="glass-strong mx-auto flex max-w-md items-center justify-between rounded-[1.75rem] px-2 py-2">
          {dock.map((n) => {
            const active = isActive(path, n.href);
            if (n.hero) {
              return (
                <li key={n.href}>
                  <Link href={n.href} aria-current={active ? "page" : undefined} aria-label={n.label} className="-mt-8 grid size-16 place-items-center rounded-full bg-lux-gradient text-white shadow-glow ring-4 ring-white/90 transition active:scale-95">
                    <n.icon className="size-6" />
                  </Link>
                </li>
              );
            }
            return (
              <li key={n.href}>
                <Link href={n.href} aria-current={active ? "page" : undefined} className={cn("relative flex w-16 flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[0.62rem] font-semibold", active ? "text-emerald-ink" : "text-ink-muted")}>
                  {active && <motion.span layoutId="dock-pill" className="absolute inset-0 -z-10 rounded-2xl bg-aqua/40" />}
                  <n.icon className="size-5" aria-hidden />
                  {n.label}
                </Link>
              </li>
            );
          })}
          <li>
            <button type="button" onClick={() => setMoreOpen(true)} className="flex w-16 flex-col items-center gap-0.5 py-1.5 text-[0.62rem] font-semibold text-ink-muted" aria-haspopup="dialog" aria-expanded={moreOpen}>
              <Grid2x2 className="size-5" aria-hidden />
              More
            </button>
          </li>
        </ul>
      </nav>

      <AnimatePresence>
        {moreOpen && (
          <>
            <motion.div className="fixed inset-0 z-50 bg-ink/25 backdrop-blur-md lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMoreOpen(false)} />
            <motion.div
              role="dialog"
              aria-label="More"
              className="glass-strong safe-bottom fixed inset-x-3 bottom-3 z-50 rounded-[2rem] p-5 lg:hidden"
              initial={{ y: "110%" }}
              animate={{ y: 0 }}
              exit={{ y: "110%" }}
              transition={{ type: "spring", stiffness: 320, damping: 34 }}
            >
              <div className="mb-4 flex items-center justify-between">
                <p className="font-display text-2xl font-semibold">Explore</p>
                <button type="button" onClick={() => setMoreOpen(false)} className="grid size-9 place-items-center rounded-full bg-white" aria-label="Close"><X className="size-4" /></button>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {[...nav.filter((n) => !dock.some((d) => d.href === n.href)), { href: "/profile", label: "Profile", icon: UserRound }].map((n, i) => (
                  <motion.div key={n.href} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                    <Link href={n.href} className="flex flex-col items-center gap-2 rounded-3xl bg-white/70 p-4 text-xs font-semibold text-ink-soft">
                      <span className="grid size-11 place-items-center rounded-2xl bg-aqua-gradient text-emerald-ink"><n.icon className="size-5" /></span>
                      {n.label}
                    </Link>
                  </motion.div>
                ))}
                <motion.button type="button" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.24 }} onClick={() => { setMoreOpen(false); openAdd(); }} className="flex flex-col items-center gap-2 rounded-3xl bg-ink p-4 text-xs font-semibold text-white">
                  <span className="grid size-11 place-items-center rounded-2xl bg-lux-gradient"><Plus className="size-5" /></span>
                  Add piece
                </motion.button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <ItemFormDialog />
    </>
  );
}

function DesktopMore({ items, path }: { items: { href: string; label: string; icon: React.ComponentType<{ className?: string }> }[]; path: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const active = items.some((n) => isActive(path, n.href));
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  if (!items.length) return null;
  return (
    <div className="relative" ref={ref}>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-haspopup="menu" className={cn("flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-2 text-[0.8rem] font-semibold transition-colors xl:px-3.5", active ? "bg-ink text-white" : "text-ink-soft hover:text-ink")}>
        <Grid2x2 className="size-3.5" aria-hidden /> More
      </button>
      <AnimatePresence>
        {open && (
          <motion.ul role="menu" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="glass-strong absolute right-0 top-12 z-50 w-52 rounded-3xl p-2">
            {items.map((n) => (
              <li key={n.href} role="none">
                <Link role="menuitem" href={n.href} aria-current={isActive(path, n.href) ? "page" : undefined} className={cn("flex items-center gap-2.5 rounded-2xl px-3 py-2.5 text-sm font-semibold", isActive(path, n.href) ? "bg-ink text-white" : "text-ink-soft hover:bg-white")}>
                  <n.icon className="size-4" /> {n.label}
                </Link>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

function NotificationBell() {
  const { data = [] } = useNotifications();
  const markRead = useMarkNotificationsRead();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const unread = data.filter((n) => !n.readAt).length;

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          if (unread) markRead.mutate();
        }}
        className="relative grid size-10 place-items-center rounded-full text-ink-soft transition hover:bg-white/80 hover:text-ink"
        aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
        aria-expanded={open}
      >
        <Bell className="size-4" />
        {unread > 0 && <span className="absolute right-2 top-2 size-2 rounded-full bg-emerald ring-2 ring-white" />}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            className="glass-strong absolute right-0 top-12 z-50 w-[min(86vw,340px)] origin-top-right rounded-3xl p-2"
          >
            <p className="px-3 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-ink-muted">Notifications</p>
            {data.length === 0 && <p className="px-3 pb-3 text-sm text-ink-muted">You&apos;re all caught up.</p>}
            <ul className="max-h-80 overflow-y-auto">
              {data.slice(0, 12).map((n) => (
                <li key={n.id}>
                  <Link href={n.href ?? "/home"} onClick={() => setOpen(false)} className="block rounded-2xl px-3 py-2.5 transition hover:bg-white">
                    <p className="text-sm font-semibold text-ink">{n.title}</p>
                    {n.body && <p className="text-xs text-ink-muted">{n.body}</p>}
                    <p className="mt-0.5 text-[0.65rem] text-ink-muted">{relativeDays(n.createdAt)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
