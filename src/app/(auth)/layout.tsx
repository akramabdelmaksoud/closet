import Link from "next/link";
import { Logo, Orbs } from "@/components/fx/effects";
import { GarmentArt } from "@/components/garment/garment-art";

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
            {[
              ["coats", "#C9A27A"],
              ["blouses", "#14B88F"],
              ["trousers", "#F1EADB"],
              ["bags", "#B98B55"],
              ["heels", "#D9B8A0"],
              ["necklaces", "#D1AE52"],
            ].map(([c, col], i) => (
              <div key={c} className="aspect-square rounded-3xl bg-white/10 p-3 backdrop-blur" style={{ animation: `float ${14 + i * 2}s ease-in-out infinite`, animationDelay: `${-i * 2}s` }}>
                <GarmentArt category={c} color={col} backdrop={false} />
              </div>
            ))}
          </div>
          <p className="font-display text-5xl font-semibold leading-tight text-white">Your wardrobe,<br /><span className="italic text-aqua">intelligently styled.</span></p>
          <p className="mt-4 max-w-md text-white/75">Catalogue every piece, and let RR AI compose looks scored for color harmony, season, occasion and the weather outside.</p>
        </div>
      </aside>
      <main id="main" className="flex flex-col px-5 py-8 sm:px-10">
        <Link href="/" className="lg:hidden" aria-label="RR Closet home"><Logo /></Link>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">{children}</div>
      </main>
    </div>
  );
}
