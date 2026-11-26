/**
 * RR Closet is free by default: no paid AI is ever called unless you opt in with
 * NEXT_PUBLIC_ENABLE_PAID_AI=true (and an OPENAI_API_KEY with credits).
 * Without it, recognition, photo steaming, outfit rating and the stylist all run for free —
 * on the phone or with the app's own rules engine.
 */
export const PAID_AI = process.env.NEXT_PUBLIC_ENABLE_PAID_AI === "true";
