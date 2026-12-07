import { createFileRoute } from "@tanstack/react-router";
import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";
import { z } from "zod";

const Body = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(60000),
        image: z.string().startsWith("data:image/").max(8_000_000).optional(),
      }),
    )
    .min(1)
    .max(40),
  context: z.string().max(20000).optional(),
});

const INSTRUCTIONS = `You are Sentinel, the friendly assistant inside SentinelAI, a code security scanner.
Explain security findings in plain language, guide users through the app (paste or upload code, click "Scan code", read the score and findings), suggest concrete fixes with short code examples, and describe what you see in uploaded images (screenshots of code, errors, configs). Keep answers short and use markdown.`;

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const parsed = Body.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return new Response("Invalid request", { status: 400 });
        const { messages, context } = parsed.data;
        const input = messages.map((m) =>
          m.role === "assistant"
            ? { role: "assistant" as const, content: m.content }
            : {
                role: "user" as const,
                content: [
                  { type: "input_text" as const, text: m.content || "Please look at this image." },
                  ...(m.image ? [{ type: "input_image" as const, image_url: m.image, detail: "auto" as const }] : []),
                ],
              },
        );
        try {
          const stream = await streamResponse({
            model: "openai/gpt-6-astra",
            instructions: context ? `${INSTRUCTIONS}\n\nCurrent scan context:\n${context}` : INSTRUCTIONS,
            input,
          });
          const enc = new TextEncoder();
          const body = new ReadableStream<Uint8Array>({
            async start(controller) {
              try {
                for await (const ev of stream) {
                  if (ev.type === "response.output_text.delta") controller.enqueue(enc.encode(ev.delta));
                }
              } catch (e) {
                console.error(e);
                controller.enqueue(enc.encode("\n\n_Sorry, the assistant stopped unexpectedly. Please try again._"));
              }
              controller.close();
            },
          });
          return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
        } catch (e) {
          console.error(e);
          const status = e instanceof GatewayError && e.httpStatus === 429 ? 429 : e instanceof GatewayError && e.httpStatus === 402 ? 402 : 500;
          return new Response("Assistant unavailable", { status });
        }
      },
    },
  },
});
