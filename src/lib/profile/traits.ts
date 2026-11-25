/**
 * Personal style profile — chosen at sign-up, editable any time.
 * Drives the outfit engine, the AI stylist's instructions, inspiration, essentials and advice.
 */
import type { Profile, RecommendationContext } from "@/lib/types";

export type Gender = "female" | "male";
/** hijab = strict hijab check · modest = coverage rules without a hijab · standard = all styles. */
export type Modesty = "hijab" | "modest" | "standard";
export type AgeRange = "under-18" | "18-24" | "25-34" | "35-44" | "45-54" | "55+";
export type BodyShape = "hourglass" | "pear" | "apple" | "rectangle" | "inverted-triangle" | "triangle" | "oval" | "trapezoid" | "unsure";
export type SkinTone = "fair" | "light" | "medium" | "tan" | "deep" | "rich";
export type Undertone = "warm" | "cool" | "neutral" | "unsure";
export type FitPreference = "relaxed" | "regular" | "fitted";

export interface ProfileTraits {
  version: 1;
  gender: Gender;
  modesty: Modesty;
  ageRange: AgeRange;
  heightCm?: number | null;
  weightKg?: number | null;
  bodyShape: BodyShape;
  skinTone?: SkinTone | null;
  undertone: Undertone;
  fit: FitPreference;
}

export const AGE_RANGES: { key: AgeRange; label: string }[] = [
  { key: "under-18", label: "Under 18" },
  { key: "18-24", label: "18–24" },
  { key: "25-34", label: "25–34" },
  { key: "35-44", label: "35–44" },
  { key: "45-54", label: "45–54" },
  { key: "55+", label: "55+" },
];

export const BODY_SHAPES: Record<Gender, { key: BodyShape; label: string; hint: string }[]> = {
  female: [
    { key: "hourglass", label: "Hourglass", hint: "Shoulders and hips similar, defined waist" },
    { key: "pear", label: "Pear", hint: "Hips wider than shoulders" },
    { key: "apple", label: "Apple", hint: "Fuller middle, slimmer legs" },
    { key: "rectangle", label: "Rectangle", hint: "Shoulders, waist and hips fairly even" },
    { key: "inverted-triangle", label: "Inverted triangle", hint: "Shoulders wider than hips" },
    { key: "unsure", label: "Not sure", hint: "We'll keep it balanced" },
  ],
  male: [
    { key: "trapezoid", label: "Trapezoid", hint: "Broad shoulders, slightly narrower waist" },
    { key: "inverted-triangle", label: "Inverted triangle", hint: "Very broad shoulders, narrow waist" },
    { key: "rectangle", label: "Rectangle", hint: "Shoulders and waist similar" },
    { key: "triangle", label: "Triangle", hint: "Waist/hips wider than shoulders" },
    { key: "oval", label: "Oval", hint: "Fuller around the middle" },
    { key: "unsure", label: "Not sure", hint: "We'll keep it balanced" },
  ],
};

export const SKIN_TONES: { key: SkinTone; label: string; hex: string }[] = [
  { key: "fair", label: "Fair", hex: "#F6DCCB" },
  { key: "light", label: "Light", hex: "#EBC3A3" },
  { key: "medium", label: "Medium", hex: "#D19F7A" },
  { key: "tan", label: "Tan", hex: "#B07A52" },
  { key: "deep", label: "Deep", hex: "#7E5136" },
  { key: "rich", label: "Rich", hex: "#4E3222" },
];

export const UNDERTONES: { key: Undertone; label: string; hint: string }[] = [
  { key: "warm", label: "Warm", hint: "Veins look greenish · gold jewelry glows" },
  { key: "cool", label: "Cool", hint: "Veins look bluish/purple · silver suits you" },
  { key: "neutral", label: "Neutral", hint: "A mix of both · gold and silver both work" },
  { key: "unsure", label: "Not sure", hint: "We'll suggest universally flattering shades" },
];

export const FITS: { key: FitPreference; label: string; hint: string }[] = [
  { key: "relaxed", label: "Relaxed & flowy", hint: "Loose, easy, comfortable" },
  { key: "regular", label: "Regular", hint: "Skims the body, classic cuts" },
  { key: "fitted", label: "Tailored", hint: "Sharp, structured, close-fitting" },
];

export type Audience = "hijab" | "modest" | "women" | "men";

export function audienceOf(profile?: Pick<Profile, "traits" | "wearsHijab"> | null): Audience {
  const t = profile?.traits;
  if (!t) return profile?.wearsHijab === false ? "women" : "hijab";
  if (t.gender === "male") return "men";
  return t.modesty === "hijab" ? "hijab" : t.modesty === "modest" ? "modest" : "women";
}

/** Everything the outfit engine needs to personalise suggestions for this person. */
export function personalContext(profile?: Profile | null): Pick<RecommendationContext, "preferredStyles" | "modest" | "hijab" | "gender" | "traits"> {
  const audience = audienceOf(profile);
  return {
    preferredStyles: profile?.preferredStyles,
    modest: audience === "hijab" || audience === "modest",
    hijab: audience === "hijab",
    gender: audience === "men" ? "male" : "female",
    traits: profile?.traits ?? null,
  };
}

export type HeightBand = "petite" | "average" | "tall";
export function heightBand(t?: ProfileTraits | null): HeightBand | null {
  if (!t?.heightCm) return null;
  const [low, high] = t.gender === "male" ? [168, 184] : [158, 173];
  return t.heightCm < low ? "petite" : t.heightCm > high ? "tall" : "average";
}

/** Categories that are never suggested to men. */
export const WOMEN_ONLY_CATEGORIES = new Set(["dresses", "skirts", "heels", "hijabs", "abayas", "blouses", "leggings", "earrings"]);

/** A short, respectful description for the AI stylist (never judgmental about body or weight). */
export function describeForStylist(t?: ProfileTraits | null): string | null {
  if (!t) return null;
  const parts = [
    t.gender === "male" ? "man" : "woman",
    `age ${AGE_RANGES.find((a) => a.key === t.ageRange)?.label ?? t.ageRange}`,
    t.heightCm ? `${t.heightCm} cm tall (${heightBand(t)})` : null,
    t.weightKg ? `${t.weightKg} kg` : null,
    t.bodyShape !== "unsure" ? `${t.bodyShape.replace("-", " ")} body shape` : null,
    t.skinTone ? `${t.skinTone} skin tone` : null,
    t.undertone !== "unsure" ? `${t.undertone} undertone` : null,
    `prefers a ${t.fit} fit`,
    t.gender === "female" ? (t.modesty === "hijab" ? "wears hijab" : t.modesty === "modest" ? "dresses modestly without hijab" : "open to all styles") : null,
  ];
  return parts.filter(Boolean).join(", ");
}
