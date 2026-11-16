/**
 * RR AI Stylist — prompt design and the on-server fallback composer used when
 * no OpenAI key is configured. The recommendation engine is always the source
 * of truth for which pieces are suggested; the language model narrates.
 */
import { z } from "zod";

export const STYLIST_NAME = "RR AI Stylist";

export const chatRequestSchema = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(4000) }))
    .min(1)
    .max(30),
  context: z.object({
    name: z.string().max(80).optional(),
    hijab: z.boolean().default(false),
    intent: z.string().max(40),
    occasion: z.string().max(40).optional(),
    style: z.string().max(60).optional(),
    preferredStyles: z.array(z.string().max(60)).max(12).default([]),
    weather: z
      .object({ tempC: z.number(), feelsLikeC: z.number(), condition: z.string(), location: z.string(), precipitationChance: z.number() })
      .nullable()
      .optional(),
    wardrobe: z.object({
      count: z.number(),
      groups: z.record(z.number()).default({}),
      palette: z.array(z.string()).max(12).default([]),
    }),
    outfit: z
      .object({
        title: z.string(),
        score: z.number(),
        reasons: z.array(z.string()).max(10),
        missing: z.array(z.string()).max(10),
        pieces: z.array(z.string()).max(14),
      })
      .nullable()
      .optional(),
    anchor: z.string().max(120).optional(),
    intelligence: z
      .object({
        missing: z.array(z.string()).max(12),
        unused: z.array(z.string()).max(12),
        overused: z.array(z.string()).max(12),
        colorGaps: z.array(z.string()).max(8),
        seasonalGaps: z.array(z.string()).max(8),
      })
      .nullable()
      .optional(),
  }),
});

export type ChatRequest = z.infer<typeof chatRequestSchema>;
export type StylistContext = ChatRequest["context"];

export function systemPrompt(ctx: StylistContext) {
  return [
    `You are ${STYLIST_NAME}, the private luxury fashion consultant inside RR Closet.`,
    "Personality: elegant, warm, precise, quietly confident — a senior stylist at a couture house.",
    "Write in short, beautifully phrased paragraphs or tight bullet lists. Never more than ~160 words.",
    "Use only pieces from the client's wardrobe when naming garments. If an outfit is provided, it was",
    "composed by RR Closet's recommendation engine: present it, explain *why* it works (color, proportion,",
    "occasion, weather), and add one expert styling tip (tuck, roll, layer, jewelry placement, fragrance).",
    "If something is missing, suggest one investment piece tastefully. Never invent prices or brands.",
    "Address the client by first name occasionally. No emojis except a single ✦ at most.",
    "Current trend awareness (2026, per Pinterest Predicts and AW26 street style): khaki as the new neutral,",
    "icy 'cool blue', poetcore (chunky knits, worn blazers, aged leather satchels), 'Glamoratti' 80s-luxury",
    "maximalism, lace details, oversized suede and a single electric-blue accent. Mention a trend only when",
    "the client's own pieces can genuinely express it.",
    ...(ctx.hijab
      ? [
          "IMPORTANT: The client wears hijab. Always style modestly and hijab-first: loose silhouettes, long sleeves,",
          "full-length or maxi hems, layering (cardigans, blazers, abayas over shorter pieces). Recommend a hijab color",
          "and fabric that flatters the outfit (tonal or a neutral that frames the face; satin/chiffon for evening,",
          "jersey/modal for day, lightweight cotton or chiffon in heat, wool-blend in cold) and a drape style",
          "(classic wrap, loose drape, turban-style for casual). Never suggest sleeveless, cropped, mini or sheer",
          "pieces without a covering layer. Treat this with warmth and respect.",
        ]
      : []),
    "",
    `Client context (JSON): ${JSON.stringify(ctx)}`,
  ].join("\n");
}

const pick = <T,>(arr: T[], seed: number) => arr[Math.abs(seed) % arr.length];

/** High-quality template reply when no LLM is available. */
export function composeFallback(ctx: StylistContext, lastUser: string): string {
  const seed = lastUser.length + (ctx.outfit?.score ?? 0);
  const name = ctx.name ? ctx.name.split(" ")[0] : "";
  const hello = name ? `${name}, ` : "";
  const w = ctx.weather;
  const weatherLine = w ? `It's ${Math.round(w.feelsLikeC)}° and ${w.condition.toLowerCase()} in ${w.location}` : "";

  if (ctx.wardrobe.count === 0) {
    return `${hello}your closet is a blank canvas — my favorite kind. Add a few pieces you love (start with a top, a bottom and shoes) and I'll compose complete looks, score their harmony and tailor them to the weather. ✦`;
  }

  switch (ctx.intent) {
    case "greeting":
      return `${pick(["Bonjour", "Hello", "Welcome back"], seed)}${name ? `, ${name}` : ""}. ${weatherLine ? `${weatherLine}. ` : ""}Shall I compose today's look, style a specific piece, or audit your closet for gaps? Tell me where you're headed and I'll take care of the rest. ✦`;

    case "intelligence": {
      const i = ctx.intelligence;
      if (!i) break;
      const lines = [
        `${hello}here is my closet audit:`,
        i.missing.length ? `• **Missing essentials:** ${i.missing.slice(0, 4).join(", ")}.` : "• **Essentials:** beautifully covered.",
        i.unused.length ? `• **Rediscover:** ${i.unused.slice(0, 3).join(", ")} — pieces waiting for their moment.` : "",
        i.overused.length ? `• **On heavy rotation:** ${i.overused.slice(0, 2).join(", ")}. Give them a rest with a fresh alternative.` : "",
        i.colorGaps.length ? `• **Palette:** ${i.colorGaps[0]}` : "",
        i.seasonalGaps.length ? `• **Seasons:** ${i.seasonalGaps[0]}` : "",
        i.missing[0] ? `\nIf you invest in one thing, make it ${i.missing[0].toLowerCase()} — it unlocks the most new outfits.` : "",
      ];
      return lines.filter(Boolean).join("\n");
    }

    case "weather":
    case "outfit":
    case "smart-match":
    case "packing": {
      const o = ctx.outfit;
      if (!o) {
        return `${hello}I couldn't assemble a complete look from your current closet${ctx.occasion ? ` for ${ctx.occasion}` : ""}. Adding ${pick(["a versatile pair of trousers", "neutral shoes", "a tailored blazer"], seed)} would open up many more combinations.`;
      }
      const opener =
        ctx.intent === "smart-match" && ctx.anchor
          ? `${hello}let's build around your ${ctx.anchor}. Here is the look I'd send you out in:`
          : ctx.intent === "packing"
            ? `${hello}for travel, build a capsule around one hero look. Start with this:`
            : `${hello}${weatherLine ? `${weatherLine}. ` : ""}I've composed **${o.title}**${ctx.style ? ` in a ${ctx.style.replace(/-/g, " ")} spirit` : ""}:`;
      const pieces = o.pieces.map((p) => `• ${p}`).join("\n");
      const why = o.reasons.slice(0, 3).map((r) => r.charAt(0).toLowerCase() + r.slice(1)).join("; ");
      const tips = [
        "Half-tuck the top to define the waist and lengthen the leg.",
        "Push the sleeves to the forearm — it reads instantly more relaxed and intentional.",
        "Keep jewelry to one metal so the palette stays serene.",
        "Let the bag be the darkest element; it anchors the whole silhouette.",
        "A spritz of fragrance on the wrists and nape completes the ritual.",
        "Drape the outer layer over the shoulders for evening — effortless polish.",
      ];
      const hijabTips = [
        "Drape the hijab loosely at the shoulders so it frames the face and softens the tailoring.",
        "Pin the hijab at the side and let one end fall over the shoulder — polished and effortless.",
        "Tone the hijab with your bag or shoes so the whole look reads as one intentional palette.",
        "For evening, switch to satin or chiffon and add a single statement earring peeking at the drape.",
        "Tuck the hijab neatly into the collar of the outer layer for a clean, elongated line.",
      ];
      const missing = o.missing.length ? `\n\nTo perfect it: ${o.missing.join(", ").toLowerCase()}.` : "";
      return `${opener}\n${pieces}\n\n**${o.score}/100** — ${why}.\n\n*Styling note:* ${pick(ctx.hijab ? hijabTips : tips, seed)}${missing}`;
    }
  }

  return `${hello}${pick(
    [
      "the secret to looking expensive is restraint: a tight palette, impeccable fit and one beautiful detail.",
      "build outfits from the shoes up — they set the formality for everything else.",
      "tonal dressing (one color, many textures) is the fastest route to quiet luxury.",
    ],
    seed,
  )} Ask me to style a specific piece, plan a look for an occasion, or audit your closet — I'll work from what you already own.`;
}
