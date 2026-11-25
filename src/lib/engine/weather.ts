import type { WeatherSnapshot } from "@/lib/types";

/** WMO weather interpretation codes (used by Open-Meteo). */
export function describeWeatherCode(code: number): string {
  if (code === 0) return "Clear sky";
  if (code === 1) return "Mainly clear";
  if (code === 2) return "Partly cloudy";
  if (code === 3) return "Overcast";
  if (code === 45 || code === 48) return "Foggy";
  if (code >= 51 && code <= 57) return "Drizzle";
  if (code >= 61 && code <= 67) return "Rain";
  if (code >= 71 && code <= 77) return "Snow";
  if (code >= 80 && code <= 82) return "Rain showers";
  if (code === 85 || code === 86) return "Snow showers";
  if (code >= 95) return "Thunderstorm";
  return "Fair";
}

export type WeatherMood = "sun" | "cloud" | "rain" | "snow" | "storm" | "fog" | "night";

export function weatherMood(w: Pick<WeatherSnapshot, "code" | "isDay">): WeatherMood {
  const c = w.code;
  if (c >= 95) return "storm";
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) return "snow";
  if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82)) return "rain";
  if (c === 45 || c === 48) return "fog";
  if (!w.isDay) return "night";
  if (c <= 1) return "sun";
  return "cloud";
}

export interface LayerAdvice {
  layers: string[];
  shoes: string[];
  accessories: string[];
  headline: string;
}

/** Translates the forecast into concrete dressing guidance. */
/** Wording swaps so advice speaks to the person's own wardrobe. */
const MEN_SWAPS: Record<string, string> = {
  "Loose long-sleeve blouse or maxi dress": "Breathable shirt or polo",
  "Light open abaya or kimono for air-conditioning": "Light overshirt for air-conditioning",
  "Loose long sleeves in linen or silk": "Linen shirt and light trousers",
  "Light-colored, breathable maxi lengths": "Light-colored, breathable fabrics",
  "Long trench, wool blazer or abaya": "Trench, wool blazer or bomber",
  "Ballet flats": "Loafers",
  "Espadrilles or open flats": "Espadrilles",
  "Loafers or flats": "Loafers or derbies",
  "Low-block heels": "Suede desert boots",
  "Delicate gold jewelry": "A classic watch",
};
const OPEN_SWAPS: Record<string, string> = {
  "Light open abaya or kimono for air-conditioning": "Light shirt or kimono for air-conditioning",
  "Long trench, wool blazer or abaya": "Trench, wool blazer or leather jacket",
};

export function dressingAdvice(w: WeatherSnapshot, opts: { hijab?: boolean; gender?: "female" | "male"; modest?: boolean } = {}): LayerAdvice {
  const advice = baseAdvice(w);
  const swaps = opts.gender === "male" ? MEN_SWAPS : opts.modest || opts.hijab ? null : OPEN_SWAPS;
  if (swaps) for (const k of ["layers", "shoes", "accessories"] as const) advice[k] = advice[k].map((x) => swaps[x] ?? x);
  if (opts.hijab) {
    const t = w.feelsLikeC;
    advice.accessories.unshift(
      t >= 24 ? "Breathable chiffon or cotton hijab" : t >= 12 ? "Jersey or modal hijab" : "Wool-blend or thermal-lined hijab",
    );
    if (t >= 24) advice.layers.unshift("Loose long sleeves in linen or cotton");
    if (w.windKph >= 25) advice.accessories.push("Extra pin or underscarf to secure the hijab");
  }
  return advice;
}

function baseAdvice(w: WeatherSnapshot): LayerAdvice {
  const t = w.feelsLikeC;
  const rainy = w.precipitationChance >= 50 || w.precipitationMm > 0.5;
  const snowy = weatherMood(w) === "snow";
  const swing = w.highC - w.lowC;
  const layers: string[] = [];
  const shoes: string[] = [];
  const accessories: string[] = [];
  let headline: string;

  if (t >= 27) {
    headline = "Heat-wave elegance: breathe and float.";
    layers.push("Loose long sleeves in linen or silk", "Light-colored, breathable maxi lengths");
    shoes.push("Leather sandals", "Espadrilles or open flats");
  } else if (t >= 21) {
    headline = "Warm and easy — one beautiful layer.";
    layers.push("Loose long-sleeve blouse or maxi dress", "Light open abaya or kimono for air-conditioning");
    shoes.push("Ballet flats", "Clean white sneakers", "Sandals");
  } else if (t >= 15) {
    headline = "Mild — the perfect weather for a blazer.";
    layers.push("Shirt or fine knit", "Blazer, cardigan or light jacket");
    shoes.push("Loafers or flats", "Sneakers", "Low-block heels");
  } else if (t >= 8) {
    headline = "Crisp — layer for warmth and texture.";
    layers.push("Knit over a long-sleeve shirt", "Long trench, wool blazer or abaya");
    shoes.push("Ankle boots", "Loafers with socks", "Leather sneakers");
  } else if (t >= 0) {
    headline = "Cold — structured warmth in tonal layers.";
    layers.push("Thermal base layer", "Chunky knit or cashmere", "Wool or puffer coat");
    shoes.push("Leather boots", "Lined loafers");
    accessories.push("Wool scarf", "Leather gloves");
  } else {
    headline = "Freezing — prioritize warmth, keep the silhouette long.";
    layers.push("Thermal base layer", "Heavy knit", "Long insulated coat");
    shoes.push("Insulated waterproof boots");
    accessories.push("Cashmere scarf", "Beanie or earmuffs", "Gloves");
  }

  if (rainy) {
    layers.push("Water-resistant outer layer");
    shoes.splice(0, shoes.length, ...(t >= 18 ? ["Rubber-sole loafers", "Leather sneakers"] : ["Waterproof leather boots", "Rain boots"]));
    accessories.push("Compact umbrella", "Avoid suede and silk today");
  }
  if (snowy) accessories.push("Grip-sole footwear");
  if (w.isDay && w.uvIndex >= 4) accessories.push("Sunglasses", "SPF for your face and hands");
  if (w.windKph >= 30) accessories.push("Skip wide-brim hats today", "Wind-proof layer");
  if (swing >= 9) layers.push(`Temperature swings ${Math.round(swing)}° today — choose a removable layer`);
  if (!accessories.length) accessories.push("Delicate gold jewelry", "Structured everyday bag");

  return { headline, layers, shoes, accessories };
}
