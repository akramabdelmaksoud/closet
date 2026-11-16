/**
 * On-device image analysis (browser only): compression, dominant color
 * extraction (k-means in RGB) and a pattern heuristic based on
 * directional luminance variance.
 */
import type { Pattern } from "@/lib/types";
import { colorDistance, rgbToHex } from "@/lib/engine/color";

export async function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export function fileToDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

/** Downscale + re-encode to keep uploads and local storage light. */
export async function compressImage(file: File, maxSize = 1100, quality = 0.84): Promise<{ dataUrl: string; blob: Blob }> {
  const src = await fileToDataUrl(file);
  const img = await loadImage(src);
  const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const blob: Blob = await new Promise((res) => canvas.toBlob((b) => res(b!), "image/jpeg", quality));
  return { dataUrl: canvas.toDataURL("image/jpeg", quality), blob };
}

export interface ImageAnalysis {
  colors: string[];
  primaryColor: string;
  pattern: Pattern;
  confidence: number;
}

type RGB = [number, number, number];

function kmeans(pixels: RGB[], k: number, iterations = 10): { center: RGB; size: number }[] {
  if (!pixels.length) return [];
  const centers: RGB[] = [];
  // k-means++ style seeding for stable clusters
  centers.push(pixels[Math.floor(pixels.length / 2)]);
  while (centers.length < k) {
    let far = pixels[0], farD = -1;
    for (let i = 0; i < pixels.length; i += 7) {
      const p = pixels[i];
      const d = Math.min(...centers.map((c) => (c[0] - p[0]) ** 2 + (c[1] - p[1]) ** 2 + (c[2] - p[2]) ** 2));
      if (d > farD) { farD = d; far = p; }
    }
    centers.push(far);
  }
  const assign = new Array(pixels.length).fill(0);
  for (let it = 0; it < iterations; it++) {
    for (let i = 0; i < pixels.length; i++) {
      let best = 0, bestD = Infinity;
      for (let c = 0; c < centers.length; c++) {
        const p = pixels[i], q = centers[c];
        const d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2;
        if (d < bestD) { bestD = d; best = c; }
      }
      assign[i] = best;
    }
    const sums = centers.map(() => [0, 0, 0, 0]);
    for (let i = 0; i < pixels.length; i++) {
      const s = sums[assign[i]];
      s[0] += pixels[i][0]; s[1] += pixels[i][1]; s[2] += pixels[i][2]; s[3]++;
    }
    for (let c = 0; c < centers.length; c++) {
      if (sums[c][3]) centers[c] = [sums[c][0] / sums[c][3], sums[c][1] / sums[c][3], sums[c][2] / sums[c][3]];
    }
  }
  const sizes = centers.map(() => 0);
  for (const a of assign) sizes[a]++;
  return centers.map((center, i) => ({ center, size: sizes[i] })).sort((a, b) => b.size - a.size);
}

export async function analyzeImage(src: string): Promise<ImageAnalysis> {
  const img = await loadImage(src);
  const N = 72;
  const canvas = document.createElement("canvas");
  canvas.width = N;
  canvas.height = N;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, N, N);
  const { data } = ctx.getImageData(0, 0, N, N);
  const px = (x: number, y: number): RGB => {
    const o = (y * N + x) * 4;
    return [data[o], data[o + 1], data[o + 2]];
  };

  // Estimate the backdrop from the border and drop pixels close to it.
  const border: RGB[] = [];
  for (let i = 0; i < N; i++) border.push(px(i, 0), px(i, N - 1), px(0, i), px(N - 1, i));
  const bg = kmeans(border, 1, 4)[0]?.center ?? [255, 255, 255];
  const bgHex = rgbToHex(...bg);

  const subject: RGB[] = [];
  const lum: number[][] = [];
  for (let y = 0; y < N; y++) {
    lum.push([]);
    for (let x = 0; x < N; x++) {
      const o = (y * N + x) * 4;
      const p: RGB = [data[o], data[o + 1], data[o + 2]];
      lum[y].push(0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2]);
      if (data[o + 3] < 128) continue;
      if (colorDistance(rgbToHex(...p), bgHex) < 60) continue;
      subject.push(p);
    }
  }
  const pool = subject.length > N * N * 0.08 ? subject : border.concat(subject);
  const clusters = kmeans(pool, 5).filter((c) => c.size / pool.length > 0.04);

  // Merge near-duplicates.
  const colors: string[] = [];
  for (const c of clusters) {
    const hex = rgbToHex(...c.center);
    if (!colors.some((h) => colorDistance(h, hex) < 70)) colors.push(hex);
  }

  // Pattern heuristic on the central crop.
  const lo = Math.floor(N * 0.3), hi = Math.floor(N * 0.7);
  let gx = 0, gy = 0, count = 0;
  for (let y = lo; y < hi; y++) {
    for (let x = lo; x < hi; x++) {
      gx += Math.abs(lum[y][x + 1] - lum[y][x]);
      gy += Math.abs(lum[y + 1][x] - lum[y][x]);
      count++;
    }
  }
  gx /= count; gy /= count;
  const energy = gx + gy;
  const ratio = Math.max(gx, gy) / Math.max(0.001, Math.min(gx, gy));
  const significant = clusters.filter((c) => c.size / pool.length > 0.1).length;
  let pattern: Pattern = "solid";
  if (energy > 26) {
    if (ratio > 1.9) pattern = "striped";
    else if (significant >= 4) pattern = "floral";
    else if (significant >= 3) pattern = "printed";
    else pattern = "checked";
  } else if (energy > 11) {
    pattern = ratio > 2.2 ? "striped" : "textured";
  }

  const primaryColor = colors[0] ?? "#C9CED6";
  return {
    colors: colors.slice(0, 4),
    primaryColor,
    pattern,
    confidence: Math.min(0.95, 0.55 + (subject.length / (N * N)) * 0.5),
  };
}
