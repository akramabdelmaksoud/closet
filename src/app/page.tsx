import Link from "next/link";
import { ArrowRight, CalendarDays, CloudSun, Crown, DoorOpen, Flame, Gem, Heart, LineChart, Palette, PersonStanding, ScanFace, Sparkles, UserRound } from "lucide-react";
import { CursorGlow, Logo, Orbs, Reveal } from "@/components/fx/effects";
import { GarmentArt } from "@/components/garment/garment-art";
import { HeroLook } from "@/components/landing/hero-look";
import { Button } from "@/components/ui/button";

const FEATURES = [
  { icon: Sparkles, title: "RR AI Stylist", body: "A private consultant that composes looks from what you already own — for work, dinner, travel or the weekend." },
  { icon: UserRound, title: "Styled for you", body: "Tell us who you are — hijabi, modest, open to every trend, or menswear — plus your shape, height and coloring. Every suggestion follows your rules." },
  { icon: PersonStanding, title: "Virtual try-on", body: "Build an avatar that looks like you, then try any outfit on before you get dressed." },
  { icon: Crown, title: "Hijab Studio", body: "Hijab of the day, a shade matcher for every piece, six drape styles and fabric advice for today's weather." },
  { icon: ScanFace, title: "Rate my look", body: "Snap your outfit and get a kind score, what's working and a few small tweaks." },
  { icon: Flame, title: "Daily Look streak", body: "One photo a day after getting ready — build a streak and a private gallery of your style." },
  { icon: Palette, title: "Color Harmony Engine", body: "Every look is scored for color, season, occasion, style and weather — with the reasons why." },
  { icon: CloudSun, title: "Weather-aware", body: "Live forecasts translate into layers, shoes and accessories — before you open the wardrobe." },
  { icon: DoorOpen, title: "Virtual Closet", body: "Hanging rails, shoe shelves, bag displays and jewelry drawers — your dressing room, reimagined." },
  { icon: CalendarDays, title: "Outfit Planner", body: "Schedule a week of looks. Mornings become a ritual instead of a rush." },
  { icon: Heart, title: "Wishlist", body: "Save what's missing, see how many new looks each piece unlocks, and shop it in one tap." },
  { icon: LineChart, title: "Closet Intelligence", body: "Cost per wear, most-loved pieces, laundry, missing essentials, color and seasonal gaps." },
];

export default function Landing() {
  return (
    <div className="relative overflow-x-hidden">
      <Orbs />
      <CursorGlow />
      <header className="fixed inset-x-0 top-4 z-40 px-4">
        <nav className="glass mx-auto flex max-w-6xl items-center justify-between rounded-full py-2 pl-3 pr-2" aria-label="Main">
          <Logo />
          <div className="flex items-center gap-1">
            <Button asChild variant="ghost" size="sm"><Link href="/login">Sign in</Link></Button>
            <Button asChild size="sm"><Link href="/signup">Get started</Link></Button>
          </div>
        </nav>
      </header>

      <main id="main">
        <section className="mx-auto grid min-h-[100dvh] max-w-6xl items-center gap-12 px-5 pb-16 pt-32 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <p className="eyebrow">Your personal AI stylist — hijab-first, made for everyone</p>
            <h1 className="mt-5 text-6xl font-semibold leading-[0.95] sm:text-7xl lg:text-8xl">
              Your style.<br />
              <span className="text-lux italic">Every trend.</span>
            </h1>
            <p className="mt-6 max-w-lg text-lg text-ink-muted">
              Quiet luxury, glam nights, street style, poetcore — styled for you. Hijabi, modest, open to every trend, or menswear: RR Closet learns who you are, knows your wardrobe, the forecast and your calendar, and dresses you beautifully. Free..
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg"><Link href="/signup">Create my closet <ArrowRight /></Link></Button>
              <Button asChild size="lg" variant="glass"><Link href="/home">Explore the demo</Link></Button>
            </div>
            <dl className="mt-12 grid max-w-md grid-cols-3 gap-4">
              {[["4", "style profiles"], ["12", "style signatures"], ["2", "languages"]].map(([n, l]) => (
                <div key={l}>
                  <dt className="font-display text-4xl font-semibold text-ink">{n}</dt>
                  <dd className="text-xs text-ink-muted">{l}</dd>
                </div>
              ))}
            </dl>
          </div>
          <HeroLook />
        </section>

        <section className="mx-auto max-w-6xl px-5 py-20">
          <Reveal>
            <p className="eyebrow text-center">Everything your wardrobe deserves</p>
            <h2 className="mx-auto mt-3 max-w-3xl text-center text-5xl font-semibold leading-tight sm:text-6xl">A fashion house <span className="italic text-emerald-deep">in your pocket</span></h2>
          </Reveal>
          <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f, i) => (
              <Reveal key={f.title} delay={(i % 4) * 0.06}>
                <article className="glass group h-full rounded-4xl p-6 transition duration-500 hover:-translate-y-1.5 hover:shadow-lift">
                  <span className="grid size-12 place-items-center rounded-2xl bg-aqua-gradient text-emerald-ink transition group-hover:scale-110 group-hover:shadow-glow"><f.icon className="size-5" /></span>
                  <h3 className="mt-5 text-2xl font-semibold">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">{f.body}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-20">
          <Reveal>
            <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-[#0B5E55] via-[#0A6F7A] to-[#1A4FCC] p-10 text-white shadow-lift sm:p-16">
              <div className="absolute -right-20 -top-20 size-80 rounded-full bg-aqua/30 blur-3xl" aria-hidden />
              <div className="relative grid items-center gap-10 lg:grid-cols-2">
                <div>
                  <p className="text-[0.7rem] font-semibold uppercase tracking-[0.28em] text-aqua">How it works</p>
                  <ol className="mt-6 space-y-6">
                    {[
                      ["Tell us about you", "Hijab, modest, all styles or menswear — plus your shape and coloring."],
                      ["Catalogue", "Photograph pieces — colors and pattern are detected and the photo is studio-framed."],
                      ["Compose", "Your stylist generates scored outfits for any occasion and forecast."],
                      ["Wear & learn", "Log wears; RR learns your favorites and finds what's missing."],
                    ].map(([t, b], i) => (
                      <li key={t} className="flex gap-4">
                        <span className="font-display text-4xl italic text-aqua">0{i + 1}</span>
                        <div>
                          <p className="font-display text-2xl font-semibold text-white">{t}</p>
                          <p className="text-white/75">{b}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
                <div className="grid grid-cols-3 gap-3" aria-hidden>
                  {[["blazers", "#1C2A4A"], ["shirts", "#FAFAFA"], ["trousers", "#EFE6D2"], ["flats", "#5A3A26"], ["bags", "#B98B55"], ["watches", "#C9A54A"]].map(([c, col]) => (
                    <div key={c} className="aspect-square rounded-3xl bg-white/10 p-3 backdrop-blur"><GarmentArt category={c} color={col} backdrop={false} /></div>
                  ))}
                </div>
              </div>
            </div>
          </Reveal>
        </section>

        <section className="mx-auto max-w-3xl px-5 py-24 text-center">
          <Reveal>
            <Gem className="mx-auto size-8 text-emerald-deep" />
            <h2 className="mt-5 text-5xl font-semibold leading-tight sm:text-6xl">Your style is your <span className="text-lux italic">signature</span>.</h2>
            <p className="mx-auto mt-4 max-w-xl text-ink-muted">Made first for the girl who wears her hijab with pride — and for everyone who wants to look and feel their best. Modest when you choose it, every trend when you want it.</p>
            <div className="mt-8 flex justify-center gap-3">
              <Button asChild size="lg"><Link href="/signup">Start free <ArrowRight /></Link></Button>
            </div>
          </Reveal>
        </section>
      </main>

      <footer className="border-t border-ink/5 py-10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 text-sm text-ink-muted">
          <Logo />
          <p>© {new Date().getFullYear()} RR Closet. Crafted with care.</p>
        </div>
      </footer>
    </div>
  );
}
