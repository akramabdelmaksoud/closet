import Link from "next/link";
import { Logo, Orbs } from "@/components/fx/effects";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <Orbs />
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-[#0B5E55] via-[#0A6F7A] to-[#1A4FCC] p-12 text-white lg:flex lg:flex-col">
        <div className="absolute -right-24 -top-24 size-96 rounded-full bg-aqua/30 blur-3xl" aria-hidden />
        <div className="absolute -bottom-32 left-10 size-96 rounded-full bg-royal/40 blur-3xl" aria-hidden />
        <Link href="/" className="relative z-10 inline-flex items-center gap-2.5" aria-label="RR Closet home">
          <span className="grid size-10 place-items-center rounded-full bg-white/15 ring-1 ring-white/30">
            <span className="font-display text-lg font-bold italic">RR</span>
          </span>
          <span className="font-display text-2xl font-semibold">RR <span className="italic text-aqua">Closet</span></span>
        </Link>
        <div className="relative z-10 mt-auto">
          <div className="mb-10 grid max-w-md grid-cols-3 gap-3" aria-hidden>
            {["hq-hero", "hj-1", "hq-lc", "hq-cc", "hj-3", "hq-pc"].map((k, i) => (
              <div key={k} className="aspect-[4/5] overflow-hidden rounded-3xl ring-1 ring-white/25" style={{ animation: `float ${16 + i * 2}s ease-in-out infinite`, animationDelay: `${-i * 2}s` }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/images/inspo/${k}.jpg`} alt="" className="h-full w-full object-cover object-[50%_25%]" />
              </div>
            ))}
          </div>
          <p className="font-display text-5xl font-semibold leading-tight text-white">Your style,<br /><span className="italic text-aqua">every trend.</span></p>
          <p className="mt-4 max-w-md text-white/75">Your personal AI stylist — hijab-first and made for everyone. Your wardrobe and looks scored for color, season, occasion and weather, styled the way you choose.</p>
        </div>
      </aside>
      <main id="main" className="flex flex-col px-5 py-8 sm:px-10">
        <Link href="/" className="lg:hidden" aria-label="RR Closet home"><Logo /></Link>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">{children}</div>
      </main>
    </div>
  );
}
