/**
 * Hijab check — the single source of truth for what RR Closet may suggest.
 *
 * Every outfit the engine, the AI stylist, the planner or inspiration proposes
 * is passed through these rules. A piece is either:
 *   • ok          — modest on its own (long sleeves, loose, full length)
 *   • needs cover — fine only with a covering layer (e.g. a tee under a cardigan)
 *   • blocked     — never suggested (shorts, mini, sleeveless, sheer, slip, crop…)
 */
import { getCategory } from "@/lib/constants/categories";
import type { ClothingItem } from "@/lib/types";

type Piece = Pick<ClothingItem, "category" | "name" | "tags"> & { notes?: string | null; styles?: ClothingItem["styles"] };

/** Categories that are never shown in a hijab look. */
const BLOCKED_CATEGORIES = new Set(["shorts", "swimwear", "tank-tops"]);

/** Short-sleeved by nature: wearable only under a long-sleeve layer. */
const ARMS_CATEGORIES = new Set(["t-shirts"]);

/** Fitted on the legs: wearable only under a dress or abaya. */
const LEGS_CATEGORIES = new Set(["leggings"]);

const BLOCK_WORDS =
  /\b(mini|micro|sleeveless|strapless|backless|open[- ]back|halter|crop(ped)?|sheer|see[- ]?through|mesh|lace[- ]?up front|bodycon|slip(?![- ]?on)|cami(sole)?|spaghetti|tube|off[- ]?(the[- ]?)?shoulders?|one[- ]?shoulder|cold[- ]?shoulder|low[- ]?cut|plunge|plunging|deep[- ]?v|cut[- ]?out|bikini|bralette|bra|corset|hot[- ]?pants|shorts?(?![- ]?sleeve)|above[- ]?(the[- ]?)?knee|knee[- ]?length|thigh|slit|split[- ]?hem|skin[- ]?tight|body[- ]?con)\b/;
const ARMS_WORDS = /\b(short[- ]?sleeved?|cap[- ]?sleeves?|puff[- ]?sleeves?|elbow[- ]?sleeves?|three[- ]?quarter|3\/4[- ]?sleeves?|tee|t[- ]?shirt)\b/;
const LEGS_WORDS = /\b(skinny|leggings?|jeggings?|tight|fitted pants)\b/;
const LONG_WORDS = /\b(maxi|floor[- ]?length|ankle[- ]?length|full[- ]?length|long[- ]?sleeved?|long|modest|loose|abaya|jilbab|kaftan|wide[- ]?leg)\b/;

export type CoverNeed = "arms" | "legs";

export interface HijabVerdict {
  /** false = never suggest this piece. */
  ok: boolean;
  /** Coverage that another piece must provide before this one can be worn. */
  needs: CoverNeed[];
  reason?: string;
}

function textOf(p: Piece) {
  return [p.name, ...(p.tags ?? []), p.notes ?? ""].join(" ").toLowerCase();
}

/** Garment slots where coverage rules apply (shoes, bags and jewelry are always fine). */
const CLOTHING_SLOTS = new Set(["top", "bottom", "dress", "outer"]);

export function hijabCheck(p: Piece): HijabVerdict {
  const slot = getCategory(p.category).slot;
  if (BLOCKED_CATEGORIES.has(p.category)) return { ok: false, needs: [], reason: `${getCategory(p.category).label} aren't hijab-friendly` };
  if (!CLOTHING_SLOTS.has(slot)) return { ok: true, needs: [] };

  const text = textOf(p);
  // Outer layers only fail when they are see-through — a cropped jacket over a long top is fine.
  if (slot === "outer") {
    return /\b(sheer|see[- ]?through|mesh)\b/.test(text) ? { ok: false, needs: [], reason: "Sheer layer" } : { ok: true, needs: [] };
  }
  const blocked = text.match(BLOCK_WORDS);
  if (blocked) return { ok: false, needs: [], reason: `Not hijab-friendly (${blocked[0]})` };

  const needs: CoverNeed[] = [];
  const long = LONG_WORDS.test(text) || p.styles?.includes("modest");
  if (slot === "top" && (ARMS_CATEGORIES.has(p.category) || ARMS_WORDS.test(text)) && !/\blong[- ]?sleeved?\b/.test(text)) needs.push("arms");
  // Dresses must state long sleeves (or be tagged modest/maxi) — otherwise they go under a layer.
  if (slot === "dress" && !long) needs.push("arms");
  if (slot === "bottom" && (LEGS_CATEGORIES.has(p.category) || LEGS_WORDS.test(text))) needs.push("legs");
  return { ok: true, needs };
}

export function isHijabFriendly(p: Piece) {
  return hijabCheck(p).ok;
}

/** Can this layer cover the arms / legs of the pieces under it? */
export function covers(layer: Piece, need: CoverNeed): boolean {
  const def = getCategory(layer.category);
  if (need === "arms") return (def.slot === "outer" || (def.slot === "dress" && !hijabCheck(layer).needs.length)) && hijabCheck(layer).ok;
  // Legs: only a dress or an abaya / jilbab covers fitted bottoms (an open cardigan or coat doesn't).
  return hijabCheck(layer).ok && (def.slot === "dress" || layer.category === "abayas" || (def.slot === "outer" && /\b(abaya|jilbab|kaftan)\b/.test(textOf(layer))));
}

export interface OutfitHijabVerdict {
  ok: boolean;
  problems: string[];
  /** Coverage the outfit is still missing. */
  unmet: CoverNeed[];
}

/** Checks a whole look: every piece allowed, and every "needs cover" piece covered. */
export function outfitHijabCheck(items: Piece[]): OutfitHijabVerdict {
  const problems: string[] = [];
  const unmet = new Set<CoverNeed>();
  for (const i of items) {
    const v = hijabCheck(i);
    if (!v.ok) {
      problems.push(`${i.name} isn't hijab-friendly`);
      continue;
    }
    for (const need of v.needs) {
      if (!items.some((other) => other !== i && covers(other, need))) unmet.add(need);
    }
  }
  if (unmet.has("arms")) problems.push("Add a long-sleeve layer to cover the arms");
  if (unmet.has("legs")) problems.push("Add a dress or abaya over fitted bottoms");
  return { ok: problems.length === 0, problems, unmet: [...unmet] };
}
