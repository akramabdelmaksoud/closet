/**
 * Outfit rating — shared by the API route (AI) and the on-device fallback.
 * Ratings are honest but kind: a look that isn't bad gets a small, encouraging lift.
 */

export type Verdict = "stunning" | "great" | "almost" | "elevate";

export interface LookRating {
  score: number;
  verdict: Verdict;
  headline: string;
  strengths: string[];
  tweaks: { tip: string; why?: string }[];
  /** Gentle note when the look doesn't meet the person's hijab/modesty rules. */
  coverageNote?: string | null;
  engine: "ai" | "on-device";
}

/** "Try to raise the rate a little if it's not bad" — encouraging, never inflated into nonsense. */
export function kindScore(raw: number): number {
  const r = Math.max(0, Math.min(100, raw));
  if (r >= 50) return Math.min(97, Math.round(r + (100 - r) * 0.18));
  return Math.round(r + 6);
}

export function verdictFor(score: number): Verdict {
  return score >= 86 ? "stunning" : score >= 74 ? "great" : score >= 60 ? "almost" : "elevate";
}

export const VERDICT_COPY: Record<Verdict, { label: string; line: string }> = {
  stunning: { label: "Stunning", line: "This is a showstopper — wear it with confidence." },
  great: { label: "Looking great", line: "A really good look. One tiny touch would make it sing." },
  almost: { label: "Almost there", line: "Lovely foundation — a small tweak takes it to the next level." },
  elevate: { label: "Let's elevate it", line: "Great start! A couple of easy swaps will make this shine." },
};
