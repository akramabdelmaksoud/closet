"use client";

/**
 * <AvatarFigure /> — the user's digital twin, drawn as a parametric fashion illustration.
 * Proportions come from the avatar's measurements; wardrobe pieces are drawn as real garment
 * shapes (sleeve length, hem length, wide/skinny legs, open abayas & coats, hijab drapes…).
 * The figure is never shown undressed: missing layers fall back to soft studio basics.
 */
import React, { useId, useMemo } from "react";
import type { AvatarConfig } from "@/lib/avatar/model";
import { hexToHsl } from "@/lib/engine/color";
import type { ClothingItem, Pattern } from "@/lib/types";
import { garmentSpec, type GarmentSpec } from "./garments";

const W = 400;
const FLOOR = 742;
const SCALE = 640 / 180; // px per cm — taller avatars stand taller
const CX = W / 2;

type Pt = [number, number];

function shade(hex: string, amt: number) {
  const n = hex.replace("#", "");
  const v = parseInt(n.length === 3 ? n.split("").map((c) => c + c).join("") : n, 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(c + amt * 255)));
  const r = f((v >> 16) & 255), g = f((v >> 8) & 255), b = f(v & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}
const isLight = (hex: string) => hexToHsl(hex).l > 0.62;

const poly = (pts: Pt[]) => `M${pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" L")} Z`;
const mirror = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [2 * CX - x, y]);

interface Body {
  H: number;
  top: number;
  y: (f: number) => number;
  yNeck: number;
  yShoulder: number;
  yArmpit: number;
  yBust: number;
  yWaist: number;
  yHip: number;
  yCrotch: number;
  yKnee: number;
  yAnkle: number;
  neckW: number;
  headW: number;
  headH: number;
  headCy: number;
  /** Half-width of the torso/hips at a given y (above the crotch). */
  torso: (yy: number) => number;
  /** Outer / inner x offset (from centre) of the left leg at y. */
  legOuter: (yy: number) => number;
  legInner: (yy: number) => number;
  armT: number;
  shoulderX: number;
  wristY: number;
  wristX: number;
  male: boolean;
}

function lerpTable(table: [number, number][], yy: number) {
  if (yy <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i++) {
    const [y1, w1] = table[i];
    const [y0, w0] = table[i - 1];
    if (yy <= y1) {
      const t = (yy - y0) / (y1 - y0 || 1);
      const s = t * t * (3 - 2 * t); // smoothstep → soft curves
      return w0 + (w1 - w0) * s;
    }
  }
  return table[table.length - 1][1];
}

function buildBody(a: AvatarConfig): Body {
  const male = a.gender === "male";
  const H = a.heightCm * SCALE;
  const top = FLOOR - H;
  const y = (f: number) => top + f * H;
  const leg = Math.max(0.9, Math.min(1.1, a.legRatio || 1));
  const crotchF = 0.505 - (leg - 1) * 0.35;
  const neckLen = 0.018 + (a.neckLength ?? 0.5) * 0.014;
  const yNeck = y(0.128 + neckLen * 0.4);
  const yShoulder = y(0.142 + neckLen);
  const k = SCALE;
  const halfShoulder = a.shoulderCm * k * (male ? 0.5 : 0.46);
  const halfBust = a.bustCm * 0.33 * k * 0.5 * (male ? 0.98 : 1);
  const halfWaist = a.waistCm * 0.36 * k * 0.5;
  const halfHip = a.hipsCm * 0.37 * k * 0.5 * (male ? 0.92 : 1);
  const yArmpit = yShoulder + H * 0.035;
  const yBust = y(0.255);
  const yWaist = y(male ? 0.4 : 0.38);
  const yHip = y(0.478);
  const yCrotch = y(crotchF);
  const yAnkle = y(0.955);
  const yKnee = yCrotch + (yAnkle - yCrotch) * 0.48;
  const table: [number, number][] = [
    [yShoulder, halfShoulder * 0.96],
    [yArmpit, Math.max(halfBust * 1.02, halfShoulder * 0.86)],
    [yBust, halfBust],
    [yWaist, halfWaist],
    [yHip, halfHip],
    [yCrotch, halfHip * 0.97],
  ];
  const limb = 0.85 + (a.limbFullness ?? 0.4) * 0.5;
  const ankleOuter = halfHip * 0.36 + 6;
  const legOuter = (yy: number) =>
    yy <= yCrotch ? lerpTable(table, yy) : lerpTable([[yCrotch, halfHip * 0.97], [yKnee, halfHip * 0.52 * limb + 10], [yAnkle, ankleOuter]], yy);
  const legInner = (yy: number) =>
    lerpTable([[yCrotch, 3], [yKnee, Math.max(5, halfHip * 0.52 * limb + 10 - 34 * limb)], [yAnkle, Math.max(6, ankleOuter - 16)]], yy);
  const headH = H * 0.118;
  const headW = H * 0.043 * (0.9 + (a.faceWidth ?? 0.5) * 0.2) * (male ? 1.05 : 1);
  const armT = H * 0.028 * limb;
  const wristY = y(crotchF - 0.01);
  return {
    H, top, y, yNeck, yShoulder, yArmpit, yBust, yWaist, yHip, yCrotch, yKnee, yAnkle,
    neckW: headW * (male ? 0.62 : 0.5),
    headW, headH, headCy: top + headH * 0.55,
    torso: (yy) => lerpTable(table, yy),
    legOuter, legInner, armT,
    shoulderX: halfShoulder,
    wristY,
    wristX: halfHip + armT * 0.9 + (a.posture === "confident" ? 10 : a.posture === "elegant" ? 4 : 2),
    male,
  };
}

/** Left half outline of a torso garment from the shoulders to `hemY` (sampled for smooth curves). */
function sideSamples(b: Body, fromY: number, toY: number, ease: number, flare: number, drape = 0): Pt[] {
  const pts: Pt[] = [];
  const steps = Math.max(6, Math.round((toY - fromY) / 9));
  for (let i = 0; i <= steps; i++) {
    const yy = fromY + ((toY - fromY) * i) / steps;
    let body = yy <= b.yCrotch ? b.torso(yy) : Math.max(b.legOuter(yy), b.torso(b.yCrotch) * 0.9);
    // Fabric falls from the bust instead of hugging the waist (unless the piece is fitted).
    if (drape > 0 && yy > b.yBust) body += (Math.max(b.torso(b.yBust), body) - body) * drape;
    const below = Math.max(0, yy - b.yHip) / Math.max(1, b.yAnkle - b.yHip);
    pts.push([CX - body - ease - flare * below, yy]);
  }
  return pts;
}

function torsoGarment(b: Body, hemY: number, ease: number, flare: number, neckDepth: number, drape = 0.7): string {
  const left: Pt[] = [
    [CX - b.neckW - 3, b.yNeck + 2],
    [CX - b.shoulderX - ease * 0.6, b.yShoulder + 4],
    ...sideSamples(b, b.yArmpit, hemY, ease, flare, drape),
  ];
  const right = mirror(left).reverse();
  return poly([...left, ...right, [CX + b.neckW * 0.4, b.yNeck + 2 + neckDepth * 0.4], [CX, b.yNeck + 2 + neckDepth], [CX - b.neckW * 0.4, b.yNeck + 2 + neckDepth * 0.4]]);
}

function trousers(b: Body, s: GarmentSpec): string {
  const hemY = b.y(s.hem);
  const flareAt = (yy: number) => {
    const t = Math.max(0, (yy - b.yKnee) / Math.max(1, hemY - b.yKnee));
    return s.leg === "wide" ? 10 + 18 * Math.min(1, (yy - b.yCrotch) / (hemY - b.yCrotch)) : s.leg === "flare" ? 22 * t : s.leg === "skinny" ? -2 : 4;
  };
  const outer: Pt[] = [];
  const inner: Pt[] = [];
  const steps = 22;
  for (let i = 0; i <= steps; i++) {
    const yy = b.yWaist + ((hemY - b.yWaist) * i) / steps;
    const o = yy <= b.yCrotch ? b.torso(yy) + s.ease : b.legOuter(yy) + s.ease + flareAt(yy);
    outer.push([CX - o, yy]);
  }
  for (let i = 0; i <= steps; i++) {
    const yy = hemY - ((hemY - b.yCrotch) * i) / steps;
    const inn = Math.max(1, b.legInner(yy) - s.ease * 0.5 - (s.leg === "wide" ? flareAt(yy) * 0.55 : 0));
    inner.push([CX - inn, yy]);
  }
  const leftLeg = [...outer, ...inner];
  const rightLeg = mirror(leftLeg).reverse();
  return poly([...leftLeg, [CX, b.yCrotch - 2], ...rightLeg]);
}

function skirt(b: Body, topY: number, hemY: number, ease: number, flare: number): string {
  const left = sideSamples(b, topY, hemY, ease, flare);
  return poly([...left, ...mirror(left).reverse()]);
}

/** Sleeve (or bare arm) outline for the left arm from the shoulder down to `toF` (0–1 along the arm). */
function armPath(b: Body, ease: number, toF: number, cuff = 0): string {
  const sx = CX - b.shoulderX + 4, sy = b.yShoulder + 6;
  const ex = CX - b.wristX - 2, ey = b.wristY;
  const at = (f: number): Pt => [sx + (ex - sx) * f, sy + (ey - sy) * f];
  const t = b.armT + ease * 0.6;
  const [mx, my] = at(toF);
  const taper = (f: number) => t * (1 - f * 0.38);
  const pts: Pt[] = [
    [sx - t * 0.55, sy - 2],
    [at(0.45)[0] - taper(0.45) * 0.55, at(0.45)[1]],
    [mx - taper(toF) * 0.55 - cuff, my],
    [mx + taper(toF) * 0.5 + cuff, my + 2],
    [at(Math.min(toF, 0.45))[0] + taper(0.45) * 0.5, at(Math.min(toF, 0.45))[1] + 4],
    // Inner edge follows the arm itself up into the armpit (no fill between arm and body).
    [at(0.1)[0] + t * 0.5, at(0.1)[1] + 4],
    [sx + t * 0.45, sy + 2],
  ];
  return poly(pts);
}

const SLEEVE_TO: Record<GarmentSpec["sleeve"], number> = { long: 1, "three-quarter": 0.72, short: 0.36, none: 0 };

function PatternDef({ id, color, accent, pattern }: { id: string; color: string; accent?: string; pattern: Pattern }) {
  const ink = accent ?? (isLight(color) ? shade(color, -0.32) : shade(color, 0.28));
  switch (pattern) {
    case "striped":
      return <pattern id={id} width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill={color} /><rect width="10" height="3.5" fill={ink} opacity="0.85" /></pattern>;
    case "checked":
      return <pattern id={id} width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill={color} /><rect width="14" height="3" fill={ink} opacity="0.45" /><rect width="3" height="14" fill={ink} opacity="0.45" /></pattern>;
    case "floral":
      return (
        <pattern id={id} width="18" height="18" patternUnits="userSpaceOnUse">
          <rect width="18" height="18" fill={color} />
          {[[4, 5], [13, 12]].map(([x, yy], i) => (
            <g key={i} fill={ink} opacity="0.75"><circle cx={x} cy={yy - 2} r="1.6" /><circle cx={x + 2} cy={yy} r="1.6" /><circle cx={x} cy={yy + 2} r="1.6" /><circle cx={x - 2} cy={yy} r="1.6" /></g>
          ))}
        </pattern>
      );
    case "printed":
      return <pattern id={id} width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill={color} /><circle cx="3" cy="3" r="1.4" fill={ink} opacity="0.7" /><path d="M7 9 l3 -2" stroke={ink} strokeWidth="1.2" opacity="0.6" /></pattern>;
    case "textured":
      return <pattern id={id} width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill={color} /><path d="M0 6 L6 0" stroke={shade(color, -0.08)} strokeWidth="1.2" /></pattern>;
    default:
      return null;
  }
}

export interface AvatarFigureProps {
  avatar: AvatarConfig;
  /** Wardrobe pieces the avatar is wearing. */
  items?: Pick<ClothingItem, "id" | "name" | "category" | "tags" | "primaryColor" | "colors" | "pattern">[];
  view?: "full" | "portrait";
  className?: string;
  title?: string;
}

export function AvatarFigure({ avatar: a, items = [], view = "full", className, title }: AvatarFigureProps) {
  const uid = useId().replace(/:/g, "");
  const b = useMemo(() => buildBody(a), [a]);
  const specs = useMemo(() => items.map(garmentSpec), [items]);
  const pick = (k: GarmentSpec["kind"]) => specs.find((s) => s.kind === k);
  const dress = pick("dress");
  const top = pick("top");
  const bottom = specs.find((s) => s.kind === "trousers" || s.kind === "skirt" || s.kind === "shorts");
  const outer = pick("outer");
  const shoes = pick("shoes");
  const bag = pick("bag");
  const belt = pick("belt");
  const necklace = pick("necklace");
  const earrings = pick("earrings");
  const watch = pick("watch");
  const eyewear = pick("eyewear");
  const scarf = pick("scarf");
  const hijabItem = pick("hijab");
  const hijabOn = (a.hijabOn && a.gender !== "male") || !!hijabItem;
  const hijabColor = hijabItem?.color ?? a.hijabColor;

  // Studio basics so the avatar is always dressed (and always modest).
  const baseTop: GarmentSpec | undefined = !top && !dress ? { ...garmentSpec({ id: "base-top", name: "Base top", category: "shirts", tags: ["long sleeve"], primaryColor: "#E8ECEF", colors: [], pattern: "solid" }), neck: "crew", ease: 4 } : undefined;
  const baseBottom: GarmentSpec | undefined = !bottom && (!dress || dress.hem < 0.9) ? { ...garmentSpec({ id: "base-bottom", name: "Base trousers", category: "trousers", tags: ["wide-leg"], primaryColor: "#D7DCE2", colors: [], pattern: "solid" }) } : undefined;
  const shownTop = top ?? baseTop;
  const shownBottom = bottom ?? baseBottom;

  const fill = (s: GarmentSpec) => (s.pattern !== "solid" ? `url(#p-${uid}-${s.id})` : s.color);
  const stroke = (s: GarmentSpec) => shade(s.color, -0.18);
  const skin = a.skinTone;
  const skinShade = shade(skin, -0.09);
  const shadeId = `sh-${uid}`;

  const armCoverage = Math.max(
    dress ? SLEEVE_TO[dress.sleeve] : 0,
    shownTop ? SLEEVE_TO[shownTop.sleeve] : 0,
    outer ? 1 : 0,
  );

  const garmentPath = (s: GarmentSpec, d: string, extra?: React.ReactNode) => (
    <g key={s.id}>
      <path d={d} fill={fill(s)} stroke={stroke(s)} strokeWidth="1.2" strokeLinejoin="round" />
      <path d={d} fill={`url(#${shadeId})`} />
      {extra}
    </g>
  );

  // ---- Shoes
  const foot = (side: -1 | 1) => {
    const ax = CX + side * (b.legOuter(b.yAnkle) - 8);
    const len = 22 + (a.shoeSizeEU - 36) * 0.9;
    const s = shoes;
    const color = s?.color ?? (bottom || dress ? "#3A3D42" : "#C9CED6");
    const st = s?.shoe ?? "flat";
    const toe = ax + side * len * 0.55;
    const heel = st === "heel" ? 9 : 0;
    const sole = st === "sneaker" ? "#F5F5F2" : shade(color, -0.25);
    const body =
      st === "tall-boot" ? `M${ax - 10},${b.yKnee + 14} L${ax + 10},${b.yKnee + 14} L${ax + 9 + side * 4},${FLOOR - 6} L${toe},${FLOOR - 4} L${toe},${FLOOR} L${ax - 9},${FLOOR} Z`
        : st === "boot" ? `M${ax - 9},${b.yAnkle - 22} L${ax + 9},${b.yAnkle - 22} L${ax + 9 + side * 3},${FLOOR - 7} L${toe},${FLOOR - 4} L${toe},${FLOOR} L${ax - 9},${FLOOR} Z`
          : `M${ax - 8},${FLOOR - 9 - heel} Q${ax + side * 6},${FLOOR - 13 - heel} ${toe},${FLOOR - 4} L${toe},${FLOOR} L${ax - 8},${FLOOR} Z`;
    return (
      <g key={`foot${side}`}>
        {st === "sandal" && <path d={`M${ax - 7},${FLOOR - 8} Q${ax + side * 5},${FLOOR - 12} ${toe},${FLOOR - 3} L${toe},${FLOOR} L${ax - 7},${FLOOR} Z`} fill={skin} />}
        {st === "sandal" ? (
          <path d={`M${ax - 7},${FLOOR - 7} L${toe - side * 4},${FLOOR - 2} M${ax},${FLOOR - 10} L${ax + side * 8},${FLOOR - 2}`} stroke={color} strokeWidth="2.4" strokeLinecap="round" />
        ) : (
          <path d={body} fill={color} stroke={shade(color, -0.2)} strokeWidth="1" />
        )}
        <rect x={Math.min(ax - 9, toe)} y={FLOOR - 2.5} width={Math.abs(toe - (ax - 9)) + 1} height="3" rx="1.5" fill={sole} />
        {st === "heel" && <rect x={ax - 8 * side - (side > 0 ? 0 : 3)} y={FLOOR - heel} width="3" height={heel} fill={shade(color, -0.3)} />}
      </g>
    );
  };

  // ---- Face & head
  const hx = CX, hy = b.headCy, hw = b.headW, hh = b.headH * 0.5;
  const jaw = 0.75 + (a.jaw ?? 0.45) * 0.35;
  const facePath = (() => {
    const shapeK: Record<string, [number, number]> = { oval: [0.92, 0.62], round: [1, 0.78], square: [1, 0.9], heart: [0.98, 0.45], long: [0.86, 0.6], diamond: [0.9, 0.5] };
    const [wK, chinK] = shapeK[a.faceShape] ?? shapeK.oval;
    const w = hw * wK, chinW = w * chinK * jaw * 0.75;
    const top = hy - hh, bot = hy + hh;
    return `M${hx - w},${hy - hh * 0.1} C${hx - w},${top - hh * 0.05} ${hx + w},${top - hh * 0.05} ${hx + w},${hy - hh * 0.1} C${hx + w},${hy + hh * 0.5} ${hx + chinW},${bot - hh * 0.05} ${hx},${bot} C${hx - chinW},${bot - hh * 0.05} ${hx - w},${hy + hh * 0.5} ${hx - w},${hy - hh * 0.1} Z`;
  })();
  const eyeY = hy - hh * 0.02;
  const eyeDX = hw * (0.36 + (a.eyeSpacing ?? 0.5) * 0.12);
  const eyeR = hw * (0.1 + (a.eyeSize ?? 0.55) * 0.06);
  const eyeH = a.eyeShape === "round" ? eyeR * 0.9 : a.eyeShape === "monolid" || a.eyeShape === "hooded" ? eyeR * 0.5 : eyeR * 0.66;
  const tilt = a.eyeShape === "upturned" ? -1.5 : a.eyeShape === "downturned" ? 1.5 : 0;
  const browY = eyeY - eyeR * 1.7 - (a.browShape === "high-arch" ? 1 : 0);
  const browArch = a.browShape === "straight" ? 0 : a.browShape === "high-arch" ? 3.2 : a.browShape === "rounded" ? 2.4 : 1.8;
  const noseLen = hh * (0.32 + (a.noseLength ?? 0.5) * 0.12);
  const noseW = hw * (0.13 + (a.noseWidth ?? 0.45) * 0.1) * (a.noseShape === "wide" ? 1.3 : a.noseShape === "button" ? 0.85 : 1);
  const mouthY = hy + hh * 0.5;
  const lipW = hw * (0.28 + (a.lipWidth ?? 0.5) * 0.14) * (a.lipShape === "wide" ? 1.15 : a.lipShape === "round" ? 0.85 : 1);
  const lipF = 1.2 + (a.lipFullness ?? 0.6) * 2.2 * (a.lipShape === "thin" ? 0.6 : a.lipShape === "full" ? 1.15 : 1);

  const longHair = ["long-straight", "long-wavy", "curtain-bangs", "curly", "braids", "half-up"].includes(a.hairStyle);
  const hairBack = !hijabOn && (longHair || a.hairStyle === "afro" || a.hairStyle === "coily" || a.hairStyle === "lob");
  const hairLen = a.hairStyle === "lob" ? b.yShoulder + 6 : a.hairStyle === "afro" || a.hairStyle === "coily" ? hy + hh * 0.9 : b.yBust + 4;
  const hairVol = a.hairStyle === "afro" ? 1.65 : a.hairStyle === "coily" || a.hairStyle === "curly" ? 1.4 : a.hairStyle === "long-wavy" ? 1.22 : 1.12;

  const hijab = (() => {
    if (!hijabOn) return null;
    const c = hijabColor;
    const r = hw * 1.32;
    const drapeTo = a.hijabStyle === "loose" ? b.yWaist + 6 : a.hijabStyle === "layered" ? b.yBust + 22 : a.hijabStyle === "turban" ? b.yNeck + 6 : b.yBust + 6;
    const spread = a.hijabStyle === "loose" ? b.torso(b.yBust) + 6 : b.torso(b.yBust) * 0.92;
    const drape = `M${hx - r * 0.98},${hy} C${hx - r * 1.05},${b.yNeck} ${CX - spread},${b.yShoulder + 4} ${CX - spread + 4},${drapeTo - 10} Q${CX},${drapeTo + 14} ${CX + spread - 4},${drapeTo - 10} C${CX + spread},${b.yShoulder + 4} ${hx + r * 1.05},${b.yNeck} ${hx + r * 0.98},${hy} Z`;
    const cap = a.hijabStyle === "turban"
      ? `M${hx - r},${hy + hh * 0.15} C${hx - r * 1.1},${hy - hh * 1.5} ${hx + r * 1.1},${hy - hh * 1.5} ${hx + r},${hy + hh * 0.15} C${hx + r * 0.6},${hy - hh * 0.4} ${hx - r * 0.6},${hy - hh * 0.4} ${hx - r},${hy + hh * 0.15} Z`
      : `M${hx},${hy - hh - r * 0.32} C${hx + r * 1.12},${hy - hh - r * 0.3} ${hx + r * 1.08},${hy + hh * 0.6} ${hx + r * 0.75},${hy + hh * 1.05} L${hx - r * 0.75},${hy + hh * 1.05} C${hx - r * 1.08},${hy + hh * 0.6} ${hx - r * 1.12},${hy - hh - r * 0.3} ${hx},${hy - hh - r * 0.32} Z`;
    return { c, drape, cap, layered: a.hijabStyle === "layered" ? `M${CX - spread * 0.8},${b.yShoulder + 10} Q${CX},${b.yBust + 2} ${CX + spread * 0.8},${b.yShoulder + 10}` : null };
  })();

  // Face opening framed by the hijab.
  const faceOpening = `M${hx},${hy - hh * 0.92} C${hx + hw * 1.02},${hy - hh * 0.9} ${hx + hw * 1.0},${hy + hh * 0.75} ${hx},${hy + hh * 1.0} C${hx - hw * 1.0},${hy + hh * 0.75} ${hx - hw * 1.02},${hy - hh * 0.9} ${hx},${hy - hh * 0.92} Z`;

  const viewBox = view === "portrait" ? `${hx - hw * 3} ${b.top - hh * 0.6} ${hw * 6} ${hw * 6.6}` : `0 ${Math.min(b.top - 30, 60)} ${W} ${FLOOR + 14 - Math.min(b.top - 30, 60)}`;
  const neckline = (s?: GarmentSpec) => (s?.neck === "v" ? 18 : s?.neck === "scoop" ? 12 : s?.neck === "high" ? -6 : 4);

  return (
    <svg viewBox={viewBox} className={className} role="img" aria-label={title ?? `${a.name}'s avatar`} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id={shadeId} x1="0" x2="1">
          <stop offset="0" stopColor="#0E2A2F" stopOpacity="0.16" />
          <stop offset="0.35" stopColor="#0E2A2F" stopOpacity="0" />
          <stop offset="0.7" stopColor="#FFFFFF" stopOpacity="0.06" />
          <stop offset="1" stopColor="#0E2A2F" stopOpacity="0.14" />
        </linearGradient>
        <radialGradient id={`floor-${uid}`}>
          <stop offset="0" stopColor="#0E2A2F" stopOpacity="0.18" />
          <stop offset="1" stopColor="#0E2A2F" stopOpacity="0" />
        </radialGradient>
        {specs.map((s) => <PatternDef key={s.id} id={`p-${uid}-${s.id}`} color={s.color} accent={s.accent} pattern={s.pattern} />)}
      </defs>

      {view === "full" && <ellipse cx={CX} cy={FLOOR + 2} rx={b.torso(b.yHip) * 1.5} ry="8" fill={`url(#floor-${uid})`} />}

      {/* Hair behind the body */}
      {hairBack && (
        <path
          d={`M${hx - hw * hairVol},${hy - hh * 0.2} C${hx - hw * hairVol * 1.1},${hy + hh} ${hx - hw * hairVol},${hairLen - 10} ${hx - hw * 0.9},${hairLen} L${hx + hw * 0.9},${hairLen} C${hx + hw * hairVol},${hairLen - 10} ${hx + hw * hairVol * 1.1},${hy + hh} ${hx + hw * hairVol},${hy - hh * 0.2} Z`}
          fill={a.hairColor}
        />
      )}
      {hijab && a.hijabStyle === "loose" && <path d={hijab.drape} fill={shade(hijab.c, -0.08)} transform={`translate(0,4)`} />}

      {/* Body (skin) — almost entirely covered by clothes */}
      <path d={armPath(b, 0, 1)} fill={skin} />
      <path d={armPath(b, 0, 1)} fill={skin} transform={`matrix(-1 0 0 1 ${2 * CX} 0)`} />
      <circle cx={CX - b.wristX - 2} cy={b.wristY + 8} r={b.armT * 0.42} fill={skin} />
      <circle cx={CX + b.wristX + 2} cy={b.wristY + 8} r={b.armT * 0.42} fill={skin} />
      <path d={trousers(b, { ...garmentSpec({ id: "legs", name: "", category: "leggings", tags: [], primaryColor: skin, colors: [], pattern: "solid" }), ease: 0, hem: 0.99 })} fill={skin} />
      <rect x={CX - b.neckW} y={b.headCy + hh * 0.6} width={b.neckW * 2} height={b.yShoulder - b.headCy} fill={skinShade} rx="4" />

      {/* Feet & shoes */}
      {foot(-1)}
      {foot(1)}

      {/* Bottoms */}
      {shownBottom?.kind === "trousers" && garmentPath(shownBottom, trousers(b, shownBottom), shownBottom.pleats ? <path d={`M${CX - 16},${b.yWaist} L${CX - 18},${b.yKnee} M${CX + 16},${b.yWaist} L${CX + 18},${b.yKnee}`} stroke={stroke(shownBottom)} strokeWidth="1" opacity="0.6" /> : null)}
      {shownBottom?.kind === "shorts" && garmentPath(shownBottom, trousers(b, { ...shownBottom, leg: "straight" }))}
      {shownBottom?.kind === "skirt" && garmentPath(shownBottom, skirt(b, b.yWaist - 2, b.y(shownBottom.hem), shownBottom.ease, shownBottom.flare), shownBottom.pleats ? <path d={[-0.6, -0.2, 0.2, 0.6].map((f) => `M${CX + f * b.torso(b.yHip)},${b.yHip} L${CX + f * (b.torso(b.yHip) + shownBottom.flare)},${b.y(shownBottom.hem) - 3}`).join(" ")} stroke={stroke(shownBottom)} strokeWidth="1" opacity="0.6" /> : null)}

      {/* Top / dress */}
      {shownTop && (!dress) && garmentPath(shownTop, torsoGarment(b, b.y(shownTop.hem), shownTop.ease, 0, neckline(shownTop), shownTop.ease <= 2 ? 0.1 : shownTop.ease >= 8 ? 1 : 0.75),
        shownTop.neck === "collar" ? <path d={`M${CX - b.neckW - 3},${b.yNeck + 2} L${CX - 4},${b.yNeck + 14} L${CX - 2},${b.yNeck + 4} M${CX + b.neckW + 3},${b.yNeck + 2} L${CX + 4},${b.yNeck + 14} L${CX + 2},${b.yNeck + 4}`} fill={shade(shownTop.color, 0.05)} stroke={stroke(shownTop)} strokeWidth="1" /> : null)}
      {dress && garmentPath(dress, (() => {
        const left: Pt[] = [[CX - b.neckW - 3, b.yNeck + 2], [CX - b.shoulderX - dress.ease * 0.6, b.yShoulder + 4], ...sideSamples(b, b.yArmpit, b.yWaist, dress.ease, 0, dress.flare >= 30 ? 0.6 : 0.2), ...sideSamples(b, b.yWaist + 8, b.y(dress.hem), dress.ease + 2, dress.flare, dress.flare >= 30 ? 0.6 : 0.2)];
        const d = neckline(dress);
        return poly([...left, ...mirror(left).reverse(), [CX + b.neckW * 0.4, b.yNeck + 2 + d * 0.4], [CX, b.yNeck + 2 + d], [CX - b.neckW * 0.4, b.yNeck + 2 + d * 0.4]]);
      })())}

      {/* Belt */}
      {belt && <rect x={CX - b.torso(b.yWaist) - 6} y={b.yWaist - 4} width={(b.torso(b.yWaist) + 6) * 2} height="7" rx="2" fill={belt.color} stroke={shade(belt.color, -0.2)} />}
      {belt && <rect x={CX - 5} y={b.yWaist - 5} width="10" height="9" rx="1.5" fill="none" stroke="#C9A54A" strokeWidth="1.6" />}

      {/* Sleeves (top/dress) and bare forearms where sleeves stop */}
      {[-1, 1].map((side) => {
        const s = dress ?? shownTop;
        const f = s ? SLEEVE_TO[s.sleeve] : 0;
        if (!s || f === 0) return null;
        return (
          <g key={`sl${side}`} transform={side === 1 ? `matrix(-1 0 0 1 ${2 * CX} 0)` : undefined}>
            <path d={armPath(b, s.ease * 0.6, f, s.sleeve === "long" ? 1 : 2)} fill={fill(s)} stroke={stroke(s)} strokeWidth="1.1" />
            <path d={armPath(b, s.ease * 0.6, f, s.sleeve === "long" ? 1 : 2)} fill={`url(#${shadeId})`} />
          </g>
        );
      })}

      {/* Outer layer: open front shows the layers beneath */}
      {outer && (() => {
        const d = torsoGarment(b, b.y(outer.hem), outer.ease, outer.flare, 34, 1);
        const gap = outer.open ? 9 : 0;
        const clipId = `oc-${uid}`;
        return (
          <g key="outer">
            <clipPath id={clipId}>
              <path d={`M0,0 L${CX - gap},0 L${CX - gap},${b.yNeck + 4} L${CX - gap - 2},${FLOOR + 20} L0,${FLOOR + 20} Z M${W},0 L${CX + gap},0 L${CX + gap},${b.yNeck + 4} L${CX + gap + 2},${FLOOR + 20} L${W},${FLOOR + 20} Z`} />
            </clipPath>
            <g clipPath={outer.open ? `url(#${clipId})` : undefined}>
              <path d={d} fill={fill(outer)} stroke={stroke(outer)} strokeWidth="1.3" />
              <path d={d} fill={`url(#${shadeId})`} />
            </g>
            {outer.neck === "v" && (
              <path d={`M${CX - b.neckW - 2},${b.yNeck + 3} L${CX - gap - 14},${b.yBust + 10} L${CX - gap - 2},${b.yBust - 8} Z M${CX + b.neckW + 2},${b.yNeck + 3} L${CX + gap + 14},${b.yBust + 10} L${CX + gap + 2},${b.yBust - 8} Z`} fill={shade(outer.color, -0.06)} stroke={stroke(outer)} strokeWidth="1" />
            )}
            {[-1, 1].map((side) => (
              <g key={side} transform={side === 1 ? `matrix(-1 0 0 1 ${2 * CX} 0)` : undefined}>
                <path d={armPath(b, outer.ease * 0.7, 1, 2)} fill={fill(outer)} stroke={stroke(outer)} strokeWidth="1.2" />
                <path d={armPath(b, outer.ease * 0.7, 1, 2)} fill={`url(#${shadeId})`} />
              </g>
            ))}
          </g>
        );
      })()}

      {/* Hands */}
      {[-1, 1].map((side) => (
        <ellipse key={`h${side}`} cx={CX + side * (b.wristX + 2)} cy={b.wristY + 9} rx={b.armT * 0.36} ry={b.armT * 0.5} fill={skin} stroke={skinShade} strokeWidth="0.8" />
      ))}
      {watch && <rect x={CX - b.wristX - 2 - b.armT * 0.42} y={b.wristY - 3} width={b.armT * 0.84} height="5" rx="2" fill={watch.color} stroke="#8A6A2A" strokeWidth="0.8" />}

      {/* Bag */}
      {bag && (() => {
        const bx = CX + b.wristX + 2, by = b.wristY + 10;
        if (bag.bag === "clutch") return <rect x={bx - 12} y={by - 6} width="24" height="14" rx="3" fill={bag.color} stroke={shade(bag.color, -0.25)} />;
        if (bag.bag === "crossbody") return (
          <g>
            <path d={`M${CX - b.shoulderX * 0.7},${b.yShoulder + 4} L${CX + b.torso(b.yHip) - 4},${b.yHip - 6}`} stroke={shade(bag.color, -0.15)} strokeWidth="2.5" />
            <rect x={CX + b.torso(b.yHip) - 18} y={b.yHip - 10} width="30" height="22" rx="4" fill={bag.color} stroke={shade(bag.color, -0.25)} />
          </g>
        );
        return (
          <g>
            <path d={`M${bx - 10},${by + 2} Q${bx},${by - 18} ${bx + 10},${by + 2}`} fill="none" stroke={shade(bag.color, -0.2)} strokeWidth="2.4" />
            <path d={`M${bx - 20},${by + 2} L${bx + 20},${by + 2} L${bx + 24},${by + 40} L${bx - 24},${by + 40} Z`} fill={bag.color} stroke={shade(bag.color, -0.25)} />
          </g>
        );
      })()}

      {/* Scarf (no hijab) */}
      {scarf && !hijabOn && (
        <path d={`M${CX - b.neckW - 6},${b.yNeck} Q${CX},${b.yNeck + 14} ${CX + b.neckW + 6},${b.yNeck} L${CX + 8},${b.yBust + 10} L${CX - 4},${b.yBust + 14} Z`} fill={fill(scarf)} stroke={stroke(scarf)} />
      )}
      {necklace && !hijabOn && <path d={`M${CX - b.neckW - 2},${b.yNeck + 4} Q${CX},${b.yNeck + 26} ${CX + b.neckW + 2},${b.yNeck + 4}`} fill="none" stroke={necklace.color} strokeWidth="1.8" />}

      {/* Head */}
      {hijab && <path d={hijab.drape} fill={hijab.c} stroke={shade(hijab.c, -0.18)} strokeWidth="1.2" />}
      {hijab?.layered && <path d={hijab.layered} fill="none" stroke={shade(hijab.c, -0.18)} strokeWidth="1.2" />}
      {hijab && <path d={hijab.drape} fill={`url(#${shadeId})`} />}
      {hijab && <path d={hijab.cap} fill={hijab.c} stroke={shade(hijab.c, -0.18)} strokeWidth="1.2" />}
      {!hijab && <ellipse cx={hx + hw * 0.98} cy={eyeY + 2} rx={hw * 0.12} ry={hh * 0.18} fill={skin} />}
      {!hijab && <ellipse cx={hx - hw * 0.98} cy={eyeY + 2} rx={hw * 0.12} ry={hh * 0.18} fill={skin} />}
      {earrings && !hijab && [-1, 1].map((s) => <circle key={s} cx={hx + s * hw * 0.98} cy={eyeY + hh * 0.26} r="1.8" fill={earrings.color} stroke="#8A6A2A" strokeWidth="0.4" />)}
      <path d={hijab ? faceOpening : facePath} fill={skin} stroke={skinShade} strokeWidth="0.8" />

      {/* Hair (front) */}
      {!hijab && (() => {
        const c = a.hairColor;
        const crown = `M${hx - hw * 1.06},${hy - hh * 0.05} C${hx - hw * 1.12},${hy - hh * 1.35} ${hx + hw * 1.12},${hy - hh * 1.35} ${hx + hw * 1.06},${hy - hh * 0.05}`;
        const fringe =
          a.hairStyle === "curtain-bangs" ? ` Q${hx + hw * 0.4},${hy - hh * 0.75} ${hx},${hy - hh * 0.55} Q${hx - hw * 0.4},${hy - hh * 0.75} ${hx - hw * 1.06},${hy - hh * 0.05}`
            : a.hairStyle === "buzz" ? ` Q${hx},${hy - hh * 0.92} ${hx - hw * 1.06},${hy - hh * 0.05}`
              : a.hairStyle === "side-part" ? ` Q${hx + hw * 0.2},${hy - hh * 0.9} ${hx - hw * 0.35},${hy - hh * 0.95} Q${hx - hw * 0.9},${hy - hh * 0.7} ${hx - hw * 1.06},${hy - hh * 0.05}`
                : ` Q${hx + hw * 0.5},${hy - hh * 0.95} ${hx},${hy - hh * 0.82} Q${hx - hw * 0.6},${hy - hh * 0.95} ${hx - hw * 1.06},${hy - hh * 0.05}`;
        const vol = a.hairStyle === "afro" ? 1.5 : a.hairStyle === "coily" || a.hairStyle === "curly" ? 1.25 : a.hairStyle === "textured-top" ? 1.12 : 1;
        return (
          <g>
            {vol > 1 && <ellipse cx={hx} cy={hy - hh * 0.45} rx={hw * vol} ry={hh * (0.55 + (vol - 1) * 0.8)} fill={c} />}
            <path d={crown + fringe + " Z"} fill={a.hairStyle === "buzz" ? shade(c, 0.12) : c} opacity={a.hairStyle === "buzz" ? 0.85 : 1} />
            {a.hairStyle === "bun" && <circle cx={hx} cy={hy - hh * 1.15} r={hw * 0.42} fill={c} />}
            {a.hairStyle === "ponytail" && <path d={`M${hx + hw * 0.6},${hy - hh * 0.8} Q${hx + hw * 1.6},${hy} ${hx + hw * 1.1},${b.yShoulder + 20} Q${hx + hw * 0.95},${hy + hh * 0.2} ${hx + hw * 0.6},${hy - hh * 0.8}`} fill={c} />}
            {a.hairStyle === "braids" && [-1, 1].map((s) => <path key={s} d={`M${hx + s * hw * 0.95},${hy} L${hx + s * hw * 1.05},${b.yBust + 8}`} stroke={c} strokeWidth={hw * 0.28} strokeLinecap="round" strokeDasharray="4 2" />)}
            {a.hairHighlight && <path d={crown} fill="none" stroke={a.hairHighlight} strokeWidth="2.2" opacity="0.7" />}
          </g>
        );
      })()}

      {/* Facial features */}
      <g>
        {(a.blushIntensity ?? 0) > 0.02 && [-1, 1].map((s) => <ellipse key={`b${s}`} cx={hx + s * hw * 0.55} cy={eyeY + hh * 0.32} rx={hw * 0.22} ry={hh * 0.1} fill={a.blushColor} opacity={a.blushIntensity * 0.55} />)}
        {[-1, 1].map((s) => (
          <g key={`e${s}`} transform={`rotate(${tilt * s} ${hx + s * eyeDX} ${eyeY})`}>
            <ellipse cx={hx + s * eyeDX} cy={eyeY} rx={eyeR} ry={eyeH} fill="#FFFFFF" />
            <circle cx={hx + s * eyeDX} cy={eyeY} r={Math.min(eyeH, eyeR * 0.62)} fill={a.eyeColor} />
            <circle cx={hx + s * eyeDX} cy={eyeY} r={Math.min(eyeH, eyeR * 0.62) * 0.45} fill="#111" />
            <path d={`M${hx + s * eyeDX - eyeR},${eyeY} Q${hx + s * eyeDX},${eyeY - eyeH * 1.5} ${hx + s * eyeDX + eyeR},${eyeY}`} fill="none" stroke="#1E1612" strokeWidth={0.6 + (a.lashes ?? 0.5) * 0.9 + (a.eyeliner ? 0.6 : 0)} strokeLinecap="round" />
            {a.eyeliner && <path d={`M${hx + s * (eyeDX + eyeR)},${eyeY} l${s * 2.4},-1.6`} stroke="#1E1612" strokeWidth="0.9" strokeLinecap="round" />}
            <path d={`M${hx + s * (eyeDX - eyeR * 1.05)},${browY + 0.6} Q${hx + s * eyeDX},${browY - browArch} ${hx + s * (eyeDX + eyeR * 1.15)},${browY + (a.browShape === "s-shaped" ? -0.5 : 1)}`} fill="none" stroke={a.browColor} strokeWidth={0.9 + (a.browThickness ?? 0.55) * 1.8} strokeLinecap="round" opacity={a.browShape === "feathered" ? 0.75 : 1} />
          </g>
        ))}
        <path d={`M${hx - 0.4},${eyeY + eyeR * 0.6} ${a.noseShape === "roman" || a.noseShape === "aquiline" ? `Q${hx + noseW * 0.6},${eyeY + noseLen * 0.6}` : "L"} ${hx},${eyeY + noseLen} M${hx - noseW},${eyeY + noseLen + 0.5} Q${hx},${eyeY + noseLen + (a.noseShape === "snub" ? 1 : 2.2)} ${hx + noseW},${eyeY + noseLen + 0.5}`} fill="none" stroke={shade(skin, -0.22)} strokeWidth="0.8" strokeLinecap="round" />
        <path
          d={`M${hx - lipW},${mouthY} Q${hx - lipW * 0.45},${mouthY - lipF * (a.lipShape === "bow" || a.lipShape === "heart" ? 1.25 : 1)} ${hx},${mouthY - lipF * 0.55} Q${hx + lipW * 0.45},${mouthY - lipF * (a.lipShape === "bow" || a.lipShape === "heart" ? 1.25 : 1)} ${hx + lipW},${mouthY} Q${hx},${mouthY + lipF * 1.15} ${hx - lipW},${mouthY} Z`}
          fill={a.lipColor}
        />
        <path d={`M${hx - lipW},${mouthY} Q${hx},${mouthY + 0.8} ${hx + lipW},${mouthY}`} fill="none" stroke={shade(a.lipColor, -0.25)} strokeWidth="0.6" />
        {a.dimples && [-1, 1].map((s) => <path key={`d${s}`} d={`M${hx + s * (lipW + 2.4)},${mouthY - 1} q${s * 0.8},1.6 0,3`} fill="none" stroke={shade(skin, -0.2)} strokeWidth="0.6" />)}
        {(a.freckles ?? 0) > 0.05 && Array.from({ length: Math.round(a.freckles * 14) }).map((_, i) => <circle key={`f${i}`} cx={hx + ((i % 7) - 3) * hw * 0.11 + (i > 6 ? 1.2 : 0)} cy={eyeY + hh * 0.2 + (i > 6 ? 2.2 : 0)} r="0.55" fill={shade(skin, -0.28)} opacity="0.8" />)}
        {a.beautyMark !== "none" && (() => {
          const pos: Record<string, Pt> = { "left-cheek": [hx - hw * 0.5, eyeY + hh * 0.42], "right-cheek": [hx + hw * 0.5, eyeY + hh * 0.42], "above-lip": [hx + lipW * 0.7, mouthY - lipF - 2], chin: [hx + 1.5, mouthY + hh * 0.3] };
          const [mx, my] = pos[a.beautyMark] ?? pos["left-cheek"];
          return <circle cx={mx} cy={my} r="0.8" fill="#3B2416" />;
        })()}
        {b.male && a.facialHair && a.facialHair !== "none" && (() => {
          const c = a.hairColor;
          if (a.facialHair === "moustache") return <path d={`M${hx - lipW * 1.1},${mouthY - lipF * 0.7} Q${hx},${mouthY - lipF * 2.4} ${hx + lipW * 1.1},${mouthY - lipF * 0.7} Q${hx},${mouthY - lipF * 1.1} ${hx - lipW * 1.1},${mouthY - lipF * 0.7} Z`} fill={c} />;
          const full = a.facialHair === "full-beard" ? 1 : a.facialHair === "short-beard" ? 0.6 : 0.3;
          return (
            <path
              d={`M${hx - hw * 0.92},${eyeY + hh * 0.2} C${hx - hw * 0.95},${mouthY + hh * 0.5 * full} ${hx - hw * 0.4},${hy + hh * (1 + 0.25 * full)} ${hx},${hy + hh * (1.02 + 0.3 * full)} C${hx + hw * 0.4},${hy + hh * (1 + 0.25 * full)} ${hx + hw * 0.95},${mouthY + hh * 0.5 * full} ${hx + hw * 0.92},${eyeY + hh * 0.2} L${hx + lipW * 1.3},${mouthY - lipF * 1.2} L${hx - lipW * 1.3},${mouthY - lipF * 1.2} Z`}
              fill={c}
              opacity={a.facialHair === "stubble" ? 0.28 : 0.92}
            />
          );
        })()}
        {(a.glasses !== "none" || eyewear) && [-1, 1].map((s) => {
          const sun = !!eyewear;
          const gx = hx + s * eyeDX;
          const r = eyeR * 1.45;
          const shape = (sun ? "cat-eye" : a.glasses) === "square" ? <rect x={gx - r} y={eyeY - r * 0.75} width={r * 2} height={r * 1.5} rx="1.2" /> : (sun ? "cat-eye" : a.glasses) === "cat-eye" ? <path d={`M${gx - r},${eyeY - r * 0.5} Q${gx},${eyeY - r * 0.9} ${gx + r * 1.15},${eyeY - r * 0.85} Q${gx + r},${eyeY + r * 0.8} ${gx},${eyeY + r * 0.75} Q${gx - r},${eyeY + r * 0.6} ${gx - r},${eyeY - r * 0.5} Z`} /> : <circle cx={gx} cy={eyeY} r={r} />;
          return (
            <g key={`g${s}`} fill={sun ? shade(eyewear!.color, -0.2) : "none"} fillOpacity={sun ? 0.85 : 0} stroke={sun ? eyewear!.color : a.glassesColor} strokeWidth={a.glasses === "rimless" && !sun ? 0.4 : 1}>
              {shape}
            </g>
          );
        })}
      </g>
    </svg>
  );
}
