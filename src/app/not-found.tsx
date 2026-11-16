import Link from "next/link";
import { Logo, Orbs } from "@/components/fx/effects";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main id="main" className="grid min-h-dvh place-items-center px-6 text-center">
      <Orbs />
      <div>
        <Logo className="justify-center" />
        <p className="eyebrow mt-10">404</p>
        <h1 className="mt-2 text-6xl font-semibold">This look is <span className="text-lux italic">out of season</span></h1>
        <p className="mt-3 text-ink-muted">The page you&apos;re looking for has been moved or never existed.</p>
        <Button asChild className="mt-8"><Link href="/home">Return to your closet</Link></Button>
      </div>
    </main>
  );
}
