"use client";

import { useId } from "react";
import { shade } from "@/lib/engine/color";
import type { Pattern } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Editorial SVG garment illustrations, tinted with the item's real colors.
 * Used whenever a piece has no photo so the closet always looks curated.
 */
const SHAPES: Record<string, string> = {
  tee: "M34 14 L22 18 L8 34 L18 44 L26 38 L26 104 L74 104 L74 38 L82 44 L92 34 L78 18 L66 14 C62 22 38 22 34 14 Z",
  shirt: "M36 12 L22 18 L10 50 L20 54 L26 40 L26 106 L74 106 L74 40 L80 54 L90 50 L78 18 L64 12 L50 24 Z",
  knit: "M34 14 L20 20 L8 92 L20 94 L28 44 L27 104 L73 104 L72 44 L80 94 L92 92 L80 20 L66 14 C62 22 38 22 34 14 Z",
  hoodie: "M36 16 C36 4 64 4 64 16 L80 22 L92 92 L80 94 L72 46 L73 104 L27 104 L28 46 L20 94 L8 92 L20 22 Z",
  tank: "M38 10 L36 26 C30 32 28 38 28 46 L28 104 L72 104 L72 46 C72 38 70 32 64 26 L62 10 L56 10 C54 22 46 22 44 10 Z",
  blazer: "M36 10 L18 18 L8 96 L20 98 L26 48 L26 108 L74 108 L74 48 L80 98 L92 96 L82 18 L64 10 L50 52 Z",
  coat: "M36 6 L18 14 L8 98 L20 100 L26 50 L24 116 L76 116 L74 50 L80 100 L92 98 L82 14 L64 6 L50 46 Z",
  pants: "M28 8 L72 8 L78 112 L56 112 L50 40 L44 112 L22 112 Z",
  leggings: "M32 8 L68 8 L66 112 L54 112 L50 40 L46 112 L34 112 Z",
  skirt: "M32 18 L68 18 L84 96 C62 104 38 104 16 96 Z",
  shorts: "M26 24 L74 24 L80 82 L56 84 L50 52 L44 84 L20 82 Z",
  dress: "M38 6 L36 24 C32 30 30 36 32 44 L14 112 C36 120 64 120 86 112 L68 44 C70 36 68 30 64 24 L62 6 L56 6 C54 18 46 18 44 6 Z",
  sneaker: "M10 74 L14 50 C24 50 30 46 36 40 L52 44 C62 54 76 60 90 64 L92 76 C92 82 88 84 82 84 L14 84 C10 84 9 80 10 74 Z",
  heel: "M14 52 C14 46 20 44 24 50 C34 64 50 74 72 76 L88 78 C92 79 92 84 88 85 L72 86 L70 104 L64 104 L64 86 C44 84 28 76 18 66 Z",
  boot: "M30 10 L58 10 L58 60 C70 64 84 68 90 74 L90 86 L22 86 L24 70 Z",
  flat: "M10 72 C10 62 22 58 36 60 C50 62 70 60 84 64 C92 66 94 74 88 80 C70 86 30 86 16 82 C12 80 10 77 10 72 Z",
  sandal: "M12 80 C12 74 20 72 30 74 L86 76 C92 76 92 84 86 84 L18 86 C14 86 12 84 12 80 Z M30 74 L42 54 L50 54 L44 75 M60 75 L66 58 L74 58 L72 76",
  bag: "M18 46 L82 46 L88 106 L12 106 Z M34 46 C34 22 66 22 66 46 L60 46 C60 30 40 30 40 46 Z",
  watch: "M40 8 L60 8 L60 36 L40 36 Z M40 84 L60 84 L60 112 L40 112 Z M50 34 A26 26 0 1 1 49.9 34 Z",
  necklace: "M20 14 C20 60 80 60 80 14 L76 14 C76 52 24 52 24 14 Z M44 56 L56 56 L50 74 Z",
  ring: "M50 30 A30 30 0 1 1 49.9 30 Z M50 42 A18 18 0 1 0 50.1 42 Z M42 20 L58 20 L54 32 L46 32 Z",
  earrings: "M28 14 A5 5 0 1 1 27.9 14 Z M26 22 L30 22 L30 40 L26 40 Z M28 56 A12 16 0 1 1 27.9 56 Z M72 14 A5 5 0 1 1 71.9 14 Z M70 22 L74 22 L74 40 L70 40 Z M72 56 A12 16 0 1 1 71.9 56 Z",
  bracelet: "M50 28 A34 34 0 1 1 49.9 28 Z M50 38 A24 24 0 1 0 50.1 38 Z",
  belt: "M6 52 L94 52 L94 68 L6 68 Z M30 46 L50 46 L50 74 L30 74 Z",
  scarf: "M24 10 L76 10 L72 40 C70 56 60 64 58 112 L44 112 C46 70 34 62 30 44 Z",
  sunglasses: "M8 46 L46 46 C46 64 40 72 28 72 C14 72 8 62 8 46 Z M54 46 L92 46 C92 62 86 72 72 72 C60 72 54 64 54 46 Z M44 48 L56 48 L56 52 L44 52 Z",
  perfume: "M42 14 L58 14 L58 30 L42 30 Z M24 36 L76 36 C80 36 82 40 82 44 L82 104 C82 108 78 112 74 112 L26 112 C22 112 18 108 18 104 L18 44 C18 40 20 36 24 36 Z",
  socks: "M34 10 L62 10 L62 70 L84 84 C90 90 86 104 76 102 L40 90 C34 88 32 82 34 76 Z",
  hijab: "M50 8 C30 8 20 24 20 44 C20 60 24 72 18 92 C30 104 70 104 82 92 C76 72 80 60 80 44 C80 24 70 8 50 8 Z M50 26 C40 26 34 36 34 48 C34 62 40 70 50 70 C60 70 66 62 66 48 C66 36 60 26 50 26 Z",
  generic: "M24 20 L76 20 L84 104 L16 104 Z",
};

const CATEGORY_SHAPE: Record<string, keyof typeof SHAPES> = {
  shirts: "shirt",
  "t-shirts": "tee",
  blouses: "shirt",
  sweaters: "knit",
  hoodies: "hoodie",
  "tank-tops": "tank",
  blazers: "blazer",
  jackets: "blazer",
  coats: "coat",
  abayas: "coat",
  hijabs: "hijab",
  cardigans: "knit",
  jeans: "pants",
  trousers: "pants",
  leggings: "leggings",
  skirts: "skirt",
  shorts: "shorts",
  dresses: "dress",
  sneakers: "sneaker",
  heels: "heel",
  boots: "boot",
  flats: "flat",
  sandals: "sandal",
  bags: "bag",
  watches: "watch",
  jewelry: "necklace",
  necklaces: "necklace",
  rings: "ring",
  earrings: "earrings",
  bracelets: "bracelet",
  belts: "belt",
  scarves: "scarf",
  sunglasses: "sunglasses",
  perfumes: "perfume",
  socks: "socks",
  sleepwear: "tee",
  sportswear: "tank",
  swimwear: "tank",
};

export function GarmentArt({
  category,
  color,
  accent,
  pattern = "solid",
  className,
  backdrop = true,
}: {
  category: string;
  color: string;
  accent?: string;
  pattern?: Pattern;
  className?: string;
  backdrop?: boolean;
}) {
  const id = useId().replace(/:/g, "");
  const shape = SHAPES[CATEGORY_SHAPE[category] ?? "generic"];
  const light = shade(color, 0.28);
  const dark = shade(color, -0.22);
  const acc = accent ?? shade(color, -0.45);
  const outline = shade(color, -0.35);

  return (
    <svg viewBox="0 0 100 120" className={cn("h-full w-full", className)} role="img" aria-hidden>
      <defs>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={light} />
          <stop offset="55%" stopColor={color} />
          <stop offset="100%" stopColor={dark} />
        </linearGradient>
        <radialGradient id={`bg${id}`} cx="50%" cy="40%" r="70%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#EAF7F6" />
        </radialGradient>
        <pattern id={`p${id}`} width="10" height="10" patternUnits="userSpaceOnUse">
          {pattern === "striped" && <rect width="10" height="3.2" fill={acc} opacity="0.75" />}
          {pattern === "checked" && (
            <>
              <rect width="5" height="10" fill={acc} opacity="0.28" />
              <rect width="10" height="5" fill={acc} opacity="0.28" />
            </>
          )}
          {pattern === "floral" && (
            <>
              <circle cx="3" cy="3" r="1.8" fill={acc} opacity="0.85" />
              <circle cx="8" cy="7.5" r="1.3" fill={shade(acc, 0.35)} opacity="0.85" />
            </>
          )}
          {pattern === "printed" && <path d="M0 8 Q 2.5 2 5 8 T 10 8" stroke={acc} strokeWidth="1.1" fill="none" opacity="0.7" />}
          {pattern === "textured" && <path d="M0 10 L10 0" stroke={shade(color, -0.12)} strokeWidth="0.9" opacity="0.55" />}
        </pattern>
        <filter id={`s${id}`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#0E2A2F" floodOpacity="0.18" />
        </filter>
      </defs>
      {backdrop && <rect width="100" height="120" fill={`url(#bg${id})`} />}
      <g filter={`url(#s${id})`}>
        <path d={shape} fill={`url(#g${id})`} fillRule="evenodd" stroke={outline} strokeOpacity="0.35" strokeWidth="0.8" strokeLinejoin="round" />
        {pattern !== "solid" && <path d={shape} fill={`url(#p${id})`} fillRule="evenodd" />}
        <path d={shape} fill="none" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="0.6" transform="translate(-0.6,-0.6)" />
      </g>
    </svg>
  );
}
