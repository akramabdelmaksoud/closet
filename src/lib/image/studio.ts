/**
 * "Studio" cleanup — turns a casual photo of a piece into a clean, catalogue-style
 * shot. Runs fully on-device:
 *   1. estimates the backdrop from the border and removes it with an edge-aware flood fill
 *   2. feathers the cut-out, crops to the garment and centres it
 *   3. places it on a soft pearl studio backdrop with a contact shadow
 *   4. gently lifts brightness / contrast / saturation
 * When the background is too busy to remove safely, the photo is still cropped,
 * framed and enhanced instead.
 */
import { PAID_AI } from "@/lib/ai/flags";
import { loadImage } from "./analyze";

export interface StudioResult {
  dataUrl: string;
  blob: Blob;
  removedBackground: boolean;
}

const OUT_W = 1000;
const OUT_H = 1250;

export async function studioClean(src: string): Promise<StudioResult> {
  const img = await loadImage(src);
  const scale = Math.min(1, 720 / Math.max(img.width, img.height));
  const W = Math.max(8, Math.round(img.width * scale));
  const H = Math.max(8, Math.round(img.height * scale));

  const work = document.createElement("canvas");
  work.width = W;
  work.height = H;
  const wctx = work.getContext("2d", { willReadFrequently: true })!;
  wctx.drawImage(img, 0, 0, W, H);
  const frame = wctx.getImageData(0, 0, W, H);
  const d = frame.data;
  const N = W * H;

  // --- 1. Backdrop estimate from the border ---------------------------------
  const border: number[] = [];
  for (let x = 0; x < W; x++) border.push(x, (H - 1) * W + x);
  for (let y = 0; y < H; y++) border.push(y * W, y * W + W - 1);
  const med = (arr: number[]) => arr.sort((a, b) => a - b)[arr.length >> 1];
  const bg = [0, 1, 2].map((c) => med(border.map((i) => d[i * 4 + c])));
  const bdist = border.map((i) => Math.hypot(d[i * 4] - bg[0], d[i * 4 + 1] - bg[1], d[i * 4 + 2] - bg[2]));
  const borderNoise = bdist.reduce((s, v) => s + v, 0) / bdist.length;
  const plainBackdrop = borderNoise < 28;

  // Luminance gradient — strong edges act as barriers for the fill.
  const lum = new Float32Array(N);
  for (let i = 0; i < N; i++) lum[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
  const grad = new Float32Array(N);
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      grad[i] = Math.abs(lum[i + 1] - lum[i - 1]) + Math.abs(lum[i + W] - lum[i - W]);
    }
  }

  // --- 2. Edge-aware flood fill from the border ------------------------------
  const isBg = new Uint8Array(N);
  let bgCount = 0;
  if (plainBackdrop) {
    const tol = 34 + borderNoise * 1.4;
    const stack: number[] = [];
    const tryPush = (i: number) => {
      if (isBg[i]) return;
      const dist = Math.hypot(d[i * 4] - bg[0], d[i * 4 + 1] - bg[1], d[i * 4 + 2] - bg[2]);
      if (dist < tol && grad[i] < 42) {
        isBg[i] = 1;
        bgCount++;
        stack.push(i);
      }
    };
    for (const i of border) tryPush(i);
    while (stack.length) {
      const i = stack.pop()!;
      const x = i % W;
      if (x > 0) tryPush(i - 1);
      if (x < W - 1) tryPush(i + 1);
      if (i >= W) tryPush(i - W);
      if (i < N - W) tryPush(i + W);
    }
  }
  const coverage = 1 - bgCount / N;
  const removed = plainBackdrop && coverage > 0.05 && coverage < 0.96;

  // --- 3. Feathered alpha + bounding box -------------------------------------
  let alpha = new Float32Array(N);
  for (let i = 0; i < N; i++) alpha[i] = removed ? (isBg[i] ? 0 : 1) : 1;
  if (removed) {
    for (let pass = 0; pass < 2; pass++) alpha = boxBlur(alpha, W, H, 1);
  }
  let minX = W, minY = H, maxX = 0, maxY = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (alpha[y * W + x] > 0.5) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX <= minX || maxY <= minY) { minX = 0; minY = 0; maxX = W - 1; maxY = H - 1; }

  // Apply alpha to a full-resolution cut-out.
  const cut = document.createElement("canvas");
  const fullScale = Math.min(1, 1600 / Math.max(img.width, img.height));
  cut.width = Math.round(img.width * fullScale);
  cut.height = Math.round(img.height * fullScale);
  const cctx = cut.getContext("2d", { willReadFrequently: true })!;
  cctx.drawImage(img, 0, 0, cut.width, cut.height);
  if (removed) {
    const full = cctx.getImageData(0, 0, cut.width, cut.height);
    const fx = W / cut.width, fy = H / cut.height;
    for (let y = 0; y < cut.height; y++) {
      const sy = Math.min(H - 1, Math.floor(y * fy));
      for (let x = 0; x < cut.width; x++) {
        const a = alpha[sy * W + Math.min(W - 1, Math.floor(x * fx))];
        full.data[(y * cut.width + x) * 4 + 3] = Math.round(a * 255);
      }
    }
    cctx.putImageData(full, 0, 0);
  }
  steamFabric(cctx, cut.width, cut.height);
  const k = cut.width / W;
  const sx = minX * k, sy = minY * k, sw = (maxX - minX + 1) * k, sh = (maxY - minY + 1) * k;

  // --- 4. Compose on the studio backdrop -------------------------------------
  const out = document.createElement("canvas");
  out.width = OUT_W;
  out.height = OUT_H;
  const o = out.getContext("2d")!;
  const g = o.createLinearGradient(0, 0, 0, OUT_H);
  g.addColorStop(0, "#FFFFFF");
  g.addColorStop(0.65, "#F6F9F9");
  g.addColorStop(1, "#EDF3F3");
  o.fillStyle = g;
  o.fillRect(0, 0, OUT_W, OUT_H);
  const glow = o.createRadialGradient(OUT_W / 2, OUT_H * 0.42, 40, OUT_W / 2, OUT_H * 0.42, OUT_W * 0.75);
  glow.addColorStop(0, "rgba(223,248,255,0.55)");
  glow.addColorStop(1, "rgba(223,248,255,0)");
  o.fillStyle = glow;
  o.fillRect(0, 0, OUT_W, OUT_H);

  const fit = removed ? 0.8 : 0.9;
  const s = Math.min((OUT_W * fit) / sw, (OUT_H * fit) / sh);
  const dw = sw * s, dh = sh * s;
  const dx = (OUT_W - dw) / 2, dy = (OUT_H - dh) / 2 - (removed ? OUT_H * 0.02 : 0);

  if (removed) {
    // Contact shadow under the garment.
    const sh2 = o.createRadialGradient(OUT_W / 2, dy + dh + 6, 4, OUT_W / 2, dy + dh + 6, dw * 0.55);
    sh2.addColorStop(0, "rgba(14,42,47,0.18)");
    sh2.addColorStop(1, "rgba(14,42,47,0)");
    o.save();
    o.scale(1, 0.18);
    o.fillStyle = sh2;
    o.fillRect(0, (dy + dh - 40) / 0.18, OUT_W, 120 / 0.18);
    o.restore();
    o.shadowColor = "rgba(14,42,47,0.16)";
    o.shadowBlur = 36;
    o.shadowOffsetY = 16;
  } else {
    // Busy background: present the photo as a framed print.
    o.save();
    roundRect(o, dx, dy, dw, dh, 28);
    o.shadowColor = "rgba(14,42,47,0.18)";
    o.shadowBlur = 40;
    o.shadowOffsetY = 18;
    o.fillStyle = "#fff";
    o.fill();
    o.restore();
    o.save();
    roundRect(o, dx, dy, dw, dh, 28);
    o.clip();
  }
  o.filter = "brightness(1.04) contrast(1.06) saturate(1.07)";
  o.drawImage(cut, sx, sy, sw, sh, dx, dy, dw, dh);
  o.filter = "none";
  if (!removed) o.restore();

  const blob: Blob = await new Promise((res) => out.toBlob((b) => res(b!), "image/jpeg", 0.9));
  return { dataUrl: out.toDataURL("image/jpeg", 0.9), blob, removedBackground: removed };
}

/**
 * Free, on-device "steam": smooths soft creases and wrinkle shadows (low-contrast gradients)
 * while keeping seams, outlines and prints (high-contrast edges) crisp. Edge-preserving blend of
 * the photo with a blurred copy, weighted by local contrast.
 */
export function steamFabric(ctx: CanvasRenderingContext2D, w: number, h: number, strength = 0.85) {
  const radius = Math.max(3, Math.round(Math.max(w, h) / 220));
  const blurCanvas = document.createElement("canvas");
  blurCanvas.width = w;
  blurCanvas.height = h;
  const bctx = blurCanvas.getContext("2d", { willReadFrequently: true })!;
  bctx.filter = `blur(${radius}px)`;
  bctx.drawImage(ctx.canvas, 0, 0);
  const src = ctx.getImageData(0, 0, w, h);
  const blur = bctx.getImageData(0, 0, w, h).data;
  const d = src.data;
  const lum = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) lum[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
  const threshold = 26;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (d[i * 4 + 3] < 8) continue;
      // Sobel-ish local contrast.
      const gx = lum[i + 1] - lum[i - 1] + 0.5 * (lum[i - w + 1] - lum[i - w - 1] + lum[i + w + 1] - lum[i + w - 1]);
      const gy = lum[i + w] - lum[i - w] + 0.5 * (lum[i + w - 1] - lum[i - w - 1] + lum[i + w + 1] - lum[i - w + 1]);
      const g = Math.hypot(gx, gy) / 2;
      const k = Math.max(0, 1 - g / threshold);
      const wgt = k * k * strength;
      if (wgt <= 0.01) continue;
      const o = i * 4;
      d[o] += (blur[o] - d[o]) * wgt;
      d[o + 1] += (blur[o + 1] - d[o + 1]) * wgt;
      d[o + 2] += (blur[o + 2] - d[o + 2]) * wgt;
    }
  }
  ctx.putImageData(src, 0, 0);
}

function boxBlur(src: Float32Array, W: number, H: number, r: number) {
  const tmp = new Float32Array(src.length);
  const out = new Float32Array(src.length);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let s = 0, n = 0;
      for (let k = -r; k <= r; k++) {
        const xx = x + k;
        if (xx >= 0 && xx < W) { s += src[y * W + xx]; n++; }
      }
      tmp[y * W + x] = s / n;
    }
  }
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let s = 0, n = 0;
      for (let k = -r; k <= r; k++) {
        const yy = y + k;
        if (yy >= 0 && yy < H) { s += tmp[yy * W + x]; n++; }
      }
      out[y * W + x] = s / n;
    }
  }
  return out;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export type PressFailure = "no-key" | "quota" | "rate-limit" | "timeout" | "rejected" | "error" | "offline";

/** Human message for each reason AI ironing didn't happen. */
export const PRESS_FAILURE_COPY: Record<PressFailure, string> = {
  "no-key": "Steamed and studio-framed on your phone — free.",
  quota: "AI ironing is paused: the OpenAI account has run out of credits. The photo was cleaned and framed, but not ironed.",
  "rate-limit": "AI ironing is busy right now — try “Iron with AI” again in a minute.",
  timeout: "AI ironing took too long — try “Iron with AI” again.",
  rejected: "The AI couldn't edit this photo. Try a photo of just the piece, laid flat or on a hanger.",
  error: "AI ironing failed this time — try “Iron with AI” again.",
  offline: "You're offline — AI ironing needs a connection.",
};

/** AI "press & style" via the server (OpenAI image edit). */
export async function aiPressAndStyle(dataUrl: string, hint?: string, slot?: string): Promise<{ image: string | null; reason?: PressFailure }> {
  if (!PAID_AI) return { image: null, reason: "no-key" };
  try {
    const res = await fetch("/api/stylist/enhance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image: dataUrl, hint, slot }),
    });
    if (!res.ok) return { image: null, reason: res.status === 504 ? "timeout" : "error" };
    const json = (await res.json()) as { available: boolean; image?: string | null; reason?: PressFailure };
    return json.image ? { image: json.image } : { image: null, reason: json.reason ?? (json.available ? "error" : "no-key") };
  } catch {
    return { image: null, reason: typeof navigator !== "undefined" && !navigator.onLine ? "offline" : "error" };
  }
}

/**
 * Frames an AI-ironed photo for the app: fits it into the 4:5 card on a backdrop that matches the
 * photo's own studio background. No background removal — the AI already delivers a clean studio shot,
 * and cutting out white-on-white would eat into light garments.
 */
export async function studioFrame(src: string): Promise<StudioResult> {
  const img = await loadImage(src);
  const probe = document.createElement("canvas");
  probe.width = 64;
  probe.height = 64;
  const p = probe.getContext("2d", { willReadFrequently: true })!;
  p.drawImage(img, 0, 0, 64, 64);
  const px = p.getImageData(0, 0, 64, 64).data;
  const edge: number[][] = [];
  for (let i = 0; i < 64; i++) for (const [x, y] of [[i, 0], [i, 63], [0, i], [63, i]]) edge.push([px[(y * 64 + x) * 4], px[(y * 64 + x) * 4 + 1], px[(y * 64 + x) * 4 + 2]]);
  const med = (c: number) => edge.map((e) => e[c]).sort((a, b) => a - b)[edge.length >> 1];
  const bg = `rgb(${med(0)},${med(1)},${med(2)})`;

  const out = document.createElement("canvas");
  out.width = OUT_W;
  out.height = OUT_H;
  const o = out.getContext("2d")!;
  o.fillStyle = bg;
  o.fillRect(0, 0, OUT_W, OUT_H);
  const s = Math.min(OUT_W / img.width, OUT_H / img.height);
  const dw = img.width * s, dh = img.height * s;
  o.imageSmoothingQuality = "high";
  o.drawImage(img, (OUT_W - dw) / 2, (OUT_H - dh) / 2, dw, dh);
  const blob: Blob = await new Promise((res) => out.toBlob((b) => res(b!), "image/jpeg", 0.92));
  return { dataUrl: out.toDataURL("image/jpeg", 0.92), blob, removedBackground: false };
}

/** Loads any image URL (e.g. a saved piece's photo) as a JPEG data URL for re-ironing. */
export async function urlToDataUrl(url: string): Promise<string> {
  if (url.startsWith("data:")) return url;
  const blob = await fetch(url, { mode: "cors" }).then((r) => {
    if (!r.ok) throw new Error("Couldn't load photo");
    return r.blob();
  });
  return await new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(String(fr.result));
    fr.onerror = rej;
    fr.readAsDataURL(blob);
  });
}

/**
 * The full pipeline used everywhere a photo is saved: AI iron → frame; or, if the AI can't run,
 * the on-device studio clean-up plus the reason, so the UI can tell her.
 */
export async function pressPhoto(dataUrl: string, hint?: string, slot?: string): Promise<StudioResult & { mode: "ai" | "studio"; reason?: PressFailure }> {
  const ai = await aiPressAndStyle(dataUrl, hint, slot);
  if (ai.image) return { ...(await studioFrame(ai.image)), mode: "ai" };
  return { ...(await studioClean(dataUrl)), mode: "studio", reason: ai.reason };
}
