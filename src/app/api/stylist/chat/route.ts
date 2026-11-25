import { NextResponse } from "next/server";
import { requireUser } from "@/lib/supabase/api-auth";
import { chatRequestSchema, composeFallback, systemPrompt } from "@/lib/ai/stylist";
import { CHAT_MODEL, getOpenAI, isOpenAIConfigured } from "@/lib/ai/openai";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const encoder = new TextEncoder();

function streamText(text: string) {
  // Stream the fallback in natural-feeling chunks so the UI behaves identically.
  const tokens = text.match(/\S+\s*/g) ?? [text];
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      for (const t of tokens) {
        controller.enqueue(encoder.encode(t));
        await new Promise((r) => setTimeout(r, 14));
      }
      controller.close();
    },
  });
}

export async function POST(req: Request) {
  const denied = await requireUser();
  if (denied) return denied;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = chatRequestSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid request", issues: parsed.error.flatten() }, { status: 400 });

  const { messages, context } = parsed.data;
  const lastUser = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";
  const headers = { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Stylist-Engine": "rr-engine" };

  if (!isOpenAIConfigured()) {
    return new Response(streamText(composeFallback(context, lastUser)), { headers });
  }

  try {
    const completion = await getOpenAI().chat.completions.create({
      model: CHAT_MODEL,
      stream: true,
      temperature: 0.75,
      max_tokens: 420,
      messages: [{ role: "system", content: systemPrompt(context) }, ...messages.slice(-12)],
    });
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        try {
          for await (const chunk of completion) {
            const delta = chunk.choices[0]?.delta?.content;
            if (delta) controller.enqueue(encoder.encode(delta));
          }
        } catch {
          controller.enqueue(encoder.encode("\n\n(I lost the thread for a moment — please ask again.)"));
        } finally {
          controller.close();
        }
      },
    });
    return new Response(stream, { headers: { ...headers, "X-Stylist-Engine": "openai" } });
  } catch (err) {
    console.error("[stylist/chat] OpenAI error, falling back", err);
    return new Response(streamText(composeFallback(context, lastUser)), { headers });
  }
}
