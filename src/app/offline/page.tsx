import { Logo, Orbs } from "@/components/fx/effects";

export const metadata = { title: "Offline" };

export default function Offline() {
  return (
    <main id="main" className="grid min-h-dvh place-items-center px-6 text-center">
      <Orbs />
      <div>
        <Logo className="justify-center" />
        <h1 className="mt-8 text-5xl font-semibold">You&apos;re offline</h1>
        <p className="mt-3 text-ink-muted">Your closet is safe. Reconnect to sync and consult your stylist.</p>
      </div>
    </main>
  );
}
