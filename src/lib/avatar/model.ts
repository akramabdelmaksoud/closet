/**
 * The RR Closet avatar: a fully parametric "digital twin" the user builds to
 * look like herself — body measurements, skin, face, eyes, brows, nose, lips,
 * hair, hijab and finishing details. Rendered as SVG by <AvatarFigure />.
 */

export type BodyShape = "hourglass" | "pear" | "apple" | "rectangle" | "inverted-triangle";
export type FaceShape = "oval" | "round" | "square" | "heart" | "long" | "diamond";
export type EyeShape = "almond" | "round" | "hooded" | "monolid" | "upturned" | "downturned";
export type BrowShape = "straight" | "soft-arch" | "high-arch" | "rounded" | "s-shaped" | "feathered";
export type NoseShape = "button" | "straight" | "roman" | "wide" | "snub" | "aquiline";
export type LipShape = "full" | "heart" | "thin" | "wide" | "bow" | "round";
export type HairStyle =
  | "long-straight"
  | "long-wavy"
  | "curtain-bangs"
  | "curly"
  | "coily"
  | "afro"
  | "lob"
  | "bob"
  | "pixie"
  | "bun"
  | "ponytail"
  | "braids"
  | "half-up"
  | "crop"
  | "side-part"
  | "buzz"
  | "textured-top";
export type AvatarGender = "female" | "male";
export type FacialHair = "none" | "stubble" | "short-beard" | "full-beard" | "moustache";
export type HijabStyle = "classic" | "layered" | "loose" | "turban";
export type Undertone = "cool" | "neutral" | "warm" | "olive";
export type Glasses = "none" | "round" | "cat-eye" | "square" | "rimless";
export type BeautyMark = "none" | "left-cheek" | "right-cheek" | "above-lip" | "chin";
export type Posture = "relaxed" | "confident" | "elegant";

export interface AvatarConfig {
  id: string;
  name: string;
  isPrimary: boolean;
  /** Older saved avatars have no gender — they were all women. */
  gender?: AvatarGender;
  facialHair?: FacialHair;
  /** Reference photo of the real person, used by the AI photo try-on (viewable URL, resolved on load). */
  photoUrl?: string | null;
  /** Private storage path of that photo (never public). */
  photoPath?: string | null;
  createdAt: string;
  updatedAt?: string;

  // Body
  heightCm: number;
  weightKg: number;
  bodyShape: BodyShape;
  bustCm: number;
  waistCm: number;
  hipsCm: number;
  shoulderCm: number;
  /** 0.9 = shorter legs, 1.1 = longer legs */
  legRatio: number;
  /** 0 slim … 1 full — upper arms & calves */
  limbFullness: number;
  neckLength: number;
  posture: Posture;
  clothingSize: string;
  shoeSizeEU: number;

  // Skin
  skinTone: string;
  undertone: Undertone;

  // Face
  faceShape: FaceShape;
  faceWidth: number;
  jaw: number;
  chin: number;
  cheekbones: number;

  // Eyes
  eyeShape: EyeShape;
  eyeColor: string;
  eyeSize: number;
  eyeSpacing: number;
  lashes: number;
  eyeliner: boolean;

  // Brows
  browShape: BrowShape;
  browThickness: number;
  browColor: string;

  // Nose
  noseShape: NoseShape;
  noseWidth: number;
  noseLength: number;

  // Lips
  lipShape: LipShape;
  lipFullness: number;
  lipWidth: number;
  lipColor: string;

  // Hair
  hairStyle: HairStyle;
  hairColor: string;
  hairHighlight: string | null;

  // Hijab
  hijabOn: boolean;
  hijabStyle: HijabStyle;
  hijabColor: string;

  // Details
  blushColor: string;
  blushIntensity: number;
  freckles: number;
  beautyMark: BeautyMark;
  dimples: boolean;
  glasses: Glasses;
  glassesColor: string;
}

/* ------------------------------------------------------------------ */
/* Palettes                                                            */
/* ------------------------------------------------------------------ */

export const SKIN_TONES: { hex: string; label: string }[] = [
  { hex: "#FBE3D3", label: "Porcelain" },
  { hex: "#F6D5BE", label: "Ivory" },
  { hex: "#F1C9A5", label: "Light beige" },
  { hex: "#EBC29B", label: "Warm beige" },
  { hex: "#E0B48C", label: "Sand" },
  { hex: "#D9A77E", label: "Honey" },
  { hex: "#CB9A70", label: "Golden" },
  { hex: "#C08A63", label: "Caramel" },
  { hex: "#B07A52", label: "Tan" },
  { hex: "#A06A45", label: "Toffee" },
  { hex: "#8C5A3B", label: "Chestnut" },
  { hex: "#7A4B30", label: "Mocha" },
  { hex: "#673E28", label: "Espresso" },
  { hex: "#553220", label: "Cocoa" },
  { hex: "#45281A", label: "Ebony" },
  { hex: "#352015", label: "Deep ebony" },
];

export const EYE_COLORS: { hex: string; label: string }[] = [
  { hex: "#3B2416", label: "Dark brown" },
  { hex: "#5A3A22", label: "Brown" },
  { hex: "#7A5230", label: "Light brown" },
  { hex: "#8E6B2F", label: "Amber" },
  { hex: "#6E6A3A", label: "Hazel" },
  { hex: "#4F7A4C", label: "Green" },
  { hex: "#5E8A88", label: "Teal" },
  { hex: "#5B7FA6", label: "Blue" },
  { hex: "#8297A8", label: "Grey" },
  { hex: "#1E1612", label: "Black" },
];

export const HAIR_COLORS: { hex: string; label: string }[] = [
  { hex: "#141110", label: "Jet black" },
  { hex: "#2A1D17", label: "Soft black" },
  { hex: "#3D2A1E", label: "Dark brown" },
  { hex: "#5A3D29", label: "Brown" },
  { hex: "#7A5436", label: "Light brown" },
  { hex: "#9B6B43", label: "Caramel" },
  { hex: "#B8875A", label: "Honey" },
  { hex: "#D7B07A", label: "Golden blonde" },
  { hex: "#E8D3A6", label: "Platinum" },
  { hex: "#8A3A22", label: "Auburn" },
  { hex: "#B5512C", label: "Copper" },
  { hex: "#5E1E2A", label: "Burgundy" },
  { hex: "#A9A9AE", label: "Silver" },
];

export const LIP_COLORS: { hex: string; label: string }[] = [
  { hex: "#C98B83", label: "Natural" },
  { hex: "#B86E6A", label: "Rosewood" },
  { hex: "#D07A86", label: "Pink" },
  { hex: "#C4705A", label: "Terracotta" },
  { hex: "#A8564E", label: "Brick" },
  { hex: "#B4233A", label: "Red" },
  { hex: "#7A2433", label: "Berry" },
  { hex: "#5A2A2E", label: "Plum" },
  { hex: "#9A6A58", label: "Nude brown" },
];

export const BLUSH_COLORS = ["#E58F8A", "#E7A08D", "#D9776F", "#C96A5E", "#B45A55", "#E59AA8"];

export const HIJAB_COLORS = ["#B07A48", "#E7D7C3", "#8FA89A", "#141414", "#F4F0E8", "#22345A", "#C9A8B4", "#7B5136", "#5E1E2A", "#9FB7D1", "#4A5A3C", "#BFA6D9"];

/* ------------------------------------------------------------------ */
/* Options with labels (for the builder UI)                            */
/* ------------------------------------------------------------------ */

export const BODY_SHAPES: { key: BodyShape; label: string; blurb: string }[] = [
  { key: "hourglass", label: "Hourglass", blurb: "Bust and hips balanced, defined waist" },
  { key: "pear", label: "Pear", blurb: "Hips wider than shoulders" },
  { key: "apple", label: "Apple", blurb: "Fuller middle, slimmer legs" },
  { key: "rectangle", label: "Rectangle", blurb: "Straight, balanced lines" },
  { key: "inverted-triangle", label: "Inverted triangle", blurb: "Shoulders wider than hips" },
];

export const FACE_SHAPES: { key: FaceShape; label: string }[] = [
  { key: "oval", label: "Oval" },
  { key: "round", label: "Round" },
  { key: "square", label: "Square" },
  { key: "heart", label: "Heart" },
  { key: "long", label: "Long" },
  { key: "diamond", label: "Diamond" },
];

export const EYE_SHAPES: { key: EyeShape; label: string }[] = [
  { key: "almond", label: "Almond" },
  { key: "round", label: "Round" },
  { key: "hooded", label: "Hooded" },
  { key: "monolid", label: "Monolid" },
  { key: "upturned", label: "Upturned" },
  { key: "downturned", label: "Downturned" },
];

export const BROW_SHAPES: { key: BrowShape; label: string }[] = [
  { key: "soft-arch", label: "Soft arch" },
  { key: "high-arch", label: "High arch" },
  { key: "straight", label: "Straight" },
  { key: "rounded", label: "Rounded" },
  { key: "s-shaped", label: "S-shaped" },
  { key: "feathered", label: "Feathered" },
];

export const NOSE_SHAPES: { key: NoseShape; label: string }[] = [
  { key: "straight", label: "Straight" },
  { key: "button", label: "Button" },
  { key: "roman", label: "Roman" },
  { key: "wide", label: "Wide" },
  { key: "snub", label: "Snub" },
  { key: "aquiline", label: "Aquiline" },
];

export const LIP_SHAPES: { key: LipShape; label: string }[] = [
  { key: "full", label: "Full" },
  { key: "heart", label: "Heart" },
  { key: "bow", label: "Cupid's bow" },
  { key: "round", label: "Round" },
  { key: "wide", label: "Wide" },
  { key: "thin", label: "Thin" },
];

export const HAIR_STYLES: { key: HairStyle; label: string }[] = [
  { key: "long-straight", label: "Long straight" },
  { key: "long-wavy", label: "Long waves" },
  { key: "curtain-bangs", label: "Curtain bangs" },
  { key: "curly", label: "Curls" },
  { key: "coily", label: "Coils" },
  { key: "afro", label: "Afro" },
  { key: "lob", label: "Lob" },
  { key: "bob", label: "Bob" },
  { key: "pixie", label: "Pixie" },
  { key: "bun", label: "Bun" },
  { key: "ponytail", label: "Ponytail" },
  { key: "braids", label: "Braids" },
  { key: "half-up", label: "Half-up" },
  { key: "crop", label: "Short crop" },
  { key: "side-part", label: "Side part" },
  { key: "textured-top", label: "Textured top" },
  { key: "buzz", label: "Buzz cut" },
];

/** Hair styles offered first for each gender (all remain available). */
export const MEN_HAIR: HairStyle[] = ["crop", "side-part", "textured-top", "buzz", "curly", "coily", "afro", "lob", "ponytail", "bun", "braids"];

export const FACIAL_HAIR: { key: FacialHair; label: string }[] = [
  { key: "none", label: "Clean-shaven" },
  { key: "stubble", label: "Stubble" },
  { key: "moustache", label: "Moustache" },
  { key: "short-beard", label: "Short beard" },
  { key: "full-beard", label: "Full beard" },
];

export const HIJAB_STYLES: { key: HijabStyle; label: string; blurb: string }[] = [
  { key: "classic", label: "Classic wrap", blurb: "Neat drape to the chest" },
  { key: "layered", label: "Layered", blurb: "Soft double layer, a little longer" },
  { key: "loose", label: "Loose drape", blurb: "Flowing, to the waist" },
  { key: "turban", label: "Turban", blurb: "Wrapped high with a neck cover" },
];

export const SIZES = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL"];

/* ------------------------------------------------------------------ */
/* Measurements                                                        */
/* ------------------------------------------------------------------ */

const SHAPE_FACTORS: Record<BodyShape, { bust: number; waist: number; hips: number; shoulder: number }> = {
  hourglass: { bust: 1.03, waist: 0.9, hips: 1.03, shoulder: 1 },
  pear: { bust: 0.96, waist: 0.96, hips: 1.08, shoulder: 0.96 },
  apple: { bust: 1.05, waist: 1.14, hips: 0.98, shoulder: 1.01 },
  rectangle: { bust: 0.98, waist: 1.04, hips: 0.97, shoulder: 1 },
  "inverted-triangle": { bust: 1.05, waist: 1.0, hips: 0.94, shoulder: 1.08 },
};

/** Estimate body measurements from height, weight and body shape. */
export function estimateMeasurements(heightCm: number, weightKg: number, shape: BodyShape) {
  const bmi = weightKg / (heightCm / 100) ** 2;
  const f = (bmi / 21.5) ** 0.75;
  const k = SHAPE_FACTORS[shape];
  return {
    bustCm: Math.round(0.53 * heightCm * f * k.bust),
    waistCm: Math.round(0.42 * heightCm * f * k.waist),
    hipsCm: Math.round(0.585 * heightCm * f * k.hips),
    shoulderCm: Math.round(0.245 * heightCm * f ** 0.35 * k.shoulder),
  };
}

/** Rough women's size from bust/waist/hips (EU/US-style letter sizes). */
export function estimateSize(c: Pick<AvatarConfig, "bustCm" | "waistCm" | "hipsCm">): string {
  const hipsTable = [84, 88, 93, 98, 104, 110, 117, 124, 132];
  const idx = hipsTable.findIndex((h) => c.hipsCm <= h + 2);
  return SIZES[idx === -1 ? SIZES.length - 1 : idx];
}

/** Classify a body shape from measurements. */
export function classifyShape(c: Pick<AvatarConfig, "bustCm" | "waistCm" | "hipsCm" | "shoulderCm">): BodyShape {
  const { bustCm: b, waistCm: w, hipsCm: h } = c;
  if (w / Math.max(b, h) > 0.86 && b >= h) return "apple";
  if (h - b > 6) return "pear";
  if (b - h > 6) return "inverted-triangle";
  if (Math.min(b, h) - w >= 20) return "hourglass";
  return "rectangle";
}

/* ------------------------------------------------------------------ */
/* Defaults & preset models                                            */
/* ------------------------------------------------------------------ */

type Base = Omit<AvatarConfig, "id" | "name" | "isPrimary" | "createdAt">;

export const DEFAULT_AVATAR: Base = {
  photoUrl: null,
  heightCm: 165,
  weightKg: 60,
  bodyShape: "hourglass",
  ...estimateMeasurements(165, 60, "hourglass"),
  legRatio: 1,
  limbFullness: 0.4,
  neckLength: 0.5,
  posture: "elegant",
  clothingSize: "M",
  shoeSizeEU: 38,
  skinTone: "#D9A77E",
  undertone: "warm",
  faceShape: "oval",
  faceWidth: 0.5,
  jaw: 0.45,
  chin: 0.5,
  cheekbones: 0.55,
  eyeShape: "almond",
  eyeColor: "#5A3A22",
  eyeSize: 0.55,
  eyeSpacing: 0.5,
  lashes: 0.65,
  eyeliner: false,
  browShape: "soft-arch",
  browThickness: 0.55,
  browColor: "#2A1D17",
  noseShape: "straight",
  noseWidth: 0.45,
  noseLength: 0.5,
  lipShape: "full",
  lipFullness: 0.6,
  lipWidth: 0.5,
  lipColor: "#B86E6A",
  hairStyle: "long-wavy",
  hairColor: "#2A1D17",
  hairHighlight: null,
  hijabOn: true,
  hijabStyle: "classic",
  hijabColor: "#B07A48",
  blushColor: "#E58F8A",
  blushIntensity: 0.35,
  freckles: 0,
  beautyMark: "none",
  dimples: false,
  glasses: "none",
  glassesColor: "#1A1A1A",
};

const preset = (name: string, p: Partial<Base>): { name: string; config: Base } => {
  const merged = { ...DEFAULT_AVATAR, ...p };
  const m = p.bustCm ? {} : estimateMeasurements(merged.heightCm, merged.weightKg, merged.bodyShape);
  const full = { ...merged, ...m };
  return { name, config: { ...full, clothingSize: p.clothingSize ?? estimateSize(full) } };
};

/** Starter models — a diverse cast to begin from, then make your own. */
export const PRESET_MODELS = [
  preset("Layla", { skinTone: "#D9A77E", hijabColor: "#B07A48", hijabStyle: "classic", faceShape: "oval", eyeColor: "#5A3A22" }),
  preset("Amira", { skinTone: "#F1C9A5", heightCm: 158, weightKg: 54, bodyShape: "pear", hijabColor: "#C9A8B4", hijabStyle: "layered", faceShape: "round", eyeShape: "round", eyeColor: "#6E6A3A", lipColor: "#D07A86", undertone: "cool" }),
  preset("Nadia", { skinTone: "#8C5A3B", heightCm: 172, weightKg: 66, bodyShape: "rectangle", hijabColor: "#22345A", hijabStyle: "turban", faceShape: "long", eyeColor: "#3B2416", lipColor: "#7A2433", browShape: "straight", noseShape: "wide", lipFullness: 0.8 }),
  preset("Yasmin", { skinTone: "#FBE3D3", heightCm: 162, weightKg: 70, bodyShape: "apple", hijabColor: "#8FA89A", hijabStyle: "loose", faceShape: "heart", eyeColor: "#4F7A4C", hairColor: "#7A5436", freckles: 0.45, undertone: "cool", lipShape: "heart" }),
  preset("Zara", { skinTone: "#553220", heightCm: 168, weightKg: 62, bodyShape: "hourglass", hijabOn: false, hairStyle: "coily", hairColor: "#141110", eyeColor: "#1E1612", lipColor: "#5A2A2E", faceShape: "diamond", lipFullness: 0.85, noseShape: "wide" }),
  preset("Sofia", { skinTone: "#E0B48C", heightCm: 176, weightKg: 63, bodyShape: "inverted-triangle", hijabOn: false, hairStyle: "long-straight", hairColor: "#B8875A", hairHighlight: "#D7B07A", eyeColor: "#5B7FA6", faceShape: "square", browShape: "high-arch", undertone: "neutral" }),
  preset("Mei", { skinTone: "#F6D5BE", heightCm: 156, weightKg: 48, bodyShape: "rectangle", hijabOn: false, hairStyle: "bob", hairColor: "#141110", eyeShape: "monolid", eyeColor: "#3B2416", faceShape: "round", browShape: "straight", noseShape: "button", lipShape: "round" }),
  preset("Hana", { skinTone: "#A06A45", heightCm: 164, weightKg: 82, bodyShape: "pear", hijabColor: "#5E1E2A", hijabStyle: "classic", faceShape: "round", eyeColor: "#3B2416", lipColor: "#A8564E", dimples: true, glasses: "cat-eye" }),
];

export function newAvatar(name: string, base: Partial<Base> = {}, primary = false): AvatarConfig {
  return {
    ...DEFAULT_AVATAR,
    ...base,
    id: typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2),
    name,
    isPrimary: primary,
    createdAt: new Date().toISOString(),
  };
}

/** Fill any missing fields (older saved avatars) with defaults. */
export function normalizeAvatar(a: Partial<AvatarConfig> & { id: string }): AvatarConfig {
  return { ...DEFAULT_AVATAR, name: "Me", isPrimary: false, createdAt: new Date().toISOString(), ...a } as AvatarConfig;
}

const label = <K extends string>(list: { key: K; label: string }[], k: K) => list.find((x) => x.key === k)?.label.toLowerCase() ?? k;
const swatch = (list: { hex: string; label: string }[], hex: string) => {
  const exact = list.find((x) => x.hex.toLowerCase() === hex.toLowerCase());
  return exact ? exact.label.toLowerCase() : hex;
};

/** A natural-language description of the avatar, for the AI photo try-on. */
export function describeAvatar(a: AvatarConfig): string {
  const man = a.gender === "male";
  const parts = [
    `${man ? "a man" : "a woman"} about ${a.heightCm} cm tall, ${a.weightKg} kg, ${label(BODY_SHAPES, a.bodyShape)} body shape (bust ${a.bustCm} cm, waist ${a.waistCm} cm, hips ${a.hipsCm} cm), clothing size ${a.clothingSize}`,
    `${swatch(SKIN_TONES, a.skinTone)} skin with ${a.undertone} undertones`,
    `${label(FACE_SHAPES, a.faceShape)} face, ${label(EYE_SHAPES, a.eyeShape)} ${swatch(EYE_COLORS, a.eyeColor)} eyes, ${label(BROW_SHAPES, a.browShape)} brows, ${label(NOSE_SHAPES, a.noseShape)} nose, ${label(LIP_SHAPES, a.lipShape)} lips`,
    a.hijabOn
      ? `wearing a ${label(HIJAB_STYLES, a.hijabStyle)} hijab that fully covers her hair, ears and neck`
      : `${label(HAIR_STYLES, a.hairStyle)} ${swatch(HAIR_COLORS, a.hairColor)} hair`,
  ];
  if (man && a.facialHair && a.facialHair !== "none") parts.push(label(FACIAL_HAIR, a.facialHair));
  if (a.freckles > 0.2) parts.push("light freckles");
  if (a.glasses !== "none") parts.push(`${a.glasses} glasses`);
  return parts.join("; ");
}

/* ------------------------------------------------------------------ */
/* Starting from the person's own style profile                        */
/* ------------------------------------------------------------------ */

type TraitsLike = {
  gender: "female" | "male";
  modesty: "hijab" | "modest" | "standard";
  heightCm?: number | null;
  weightKg?: number | null;
  bodyShape: string;
  skinTone?: string | null;
  undertone: string;
};

/** Profile body shapes (incl. men's) → the avatar's body geometry. */
export function bodyShapeFromTraits(shape: string, gender: AvatarGender): BodyShape {
  const map: Record<string, BodyShape> = {
    hourglass: "hourglass", pear: "pear", apple: "apple", rectangle: "rectangle", "inverted-triangle": "inverted-triangle",
    trapezoid: "inverted-triangle", triangle: "pear", oval: "apple",
  };
  return map[shape] ?? (gender === "male" ? "rectangle" : "hourglass");
}

const SKIN_FROM_TRAIT: Record<string, string> = { fair: "#FBE3D3", light: "#F1C9A5", medium: "#D9A77E", tan: "#B07A52", deep: "#7A4B30", rich: "#45281A" };

/** A first avatar that already looks like the person, built from their sign-up answers. */
export function avatarFromTraits(name: string, t: TraitsLike | null | undefined, hijab: boolean): AvatarConfig {
  const gender: AvatarGender = t?.gender ?? "female";
  const heightCm = t?.heightCm ?? (gender === "male" ? 177 : 165);
  const weightKg = t?.weightKg ?? (gender === "male" ? 74 : 60);
  const bodyShape = bodyShapeFromTraits(t?.bodyShape ?? "unsure", gender);
  const m = estimateMeasurements(heightCm, weightKg, bodyShape);
  const male: Partial<Base> =
    gender === "male"
      ? { hairStyle: "crop", hijabOn: false, lipColor: "#B07F74", lipFullness: 0.45, lashes: 0.25, blushIntensity: 0.08, browThickness: 0.7, jaw: 0.65, shoeSizeEU: 43, shoulderCm: Math.round(m.shoulderCm * 1.12), bustCm: Math.round(m.bustCm * 1.02) }
      : {};
  const base: Partial<Base> = {
    heightCm,
    weightKg,
    bodyShape,
    ...m,
    skinTone: (t?.skinTone && SKIN_FROM_TRAIT[t.skinTone]) || DEFAULT_AVATAR.skinTone,
    undertone: t?.undertone === "warm" || t?.undertone === "cool" || t?.undertone === "neutral" ? t.undertone : "neutral",
    hijabOn: hijab,
    ...male,
  };
  const a = newAvatar(name || "Me", base, true);
  a.gender = gender;
  a.facialHair = "none";
  a.clothingSize = estimateSize(a);
  return a;
}
