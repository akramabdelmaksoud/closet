import { LuxuryLoader } from "@/components/fx/effects";

export default function Loading() {
  return (
    <div className="grid min-h-[60dvh] place-items-center">
      <LuxuryLoader label="Opening your closet" />
    </div>
  );
}
