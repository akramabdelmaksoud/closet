import "server-only";
import OpenAI from "openai";

let client: OpenAI | null = null;

export const isOpenAIConfigured = () => Boolean(process.env.OPENAI_API_KEY);

export function getOpenAI(): OpenAI {
  // Fail fast: a stuck call must never freeze the UI (no silent multi-retry stalls).
  if (!client) client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY, timeout: 25_000, maxRetries: 1 });
  return client;
}

export const CHAT_MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";
export const VISION_MODEL = process.env.OPENAI_VISION_MODEL || "gpt-4o-mini";
