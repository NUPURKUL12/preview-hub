import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const Input = z.object({ image: z.string().startsWith("data:image/").max(8_000_000), name: z.string().max(300) });

export interface ImageFinding {
  title: string;
  severity: "critical" | "high" | "medium" | "low";
  snippet: string;
  fix: string;
}

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["findings"],
  properties: {
    findings: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["title", "severity", "snippet", "fix"],
        properties: {
          title: { type: "string" },
          severity: { type: "string", enum: ["critical", "high", "medium", "low"] },
          snippet: { type: "string" },
          fix: { type: "string" },
        },
      },
    },
  },
} as const;

export const scanImage = createServerFn({ method: "POST" })
  .inputValidator((d) => Input.parse(d))
  .handler(async ({ data }): Promise<{ findings: ImageFinding[]; error?: string }> => {
    const { streamResponse } = await import("@lovable.dev/ai-gateway");
    try {
      const stream = await streamResponse({
        model: "openai/gpt-6-astra",
        instructions:
          "You are a security code reviewer. Read any code, config, terminal output or credentials visible in the image and report security problems: leaked secrets/keys/passwords, injection risks, unsafe functions, weak crypto, insecure URLs, disabled TLS, exposed personal data. snippet = the exact visible text involved (short). fix = one short sentence. Return an empty list if the image shows nothing security-relevant.",
        input: [
          {
            role: "user",
            content: [
              { type: "input_text", text: `Scan this image (${data.name}) for security issues.` },
              { type: "input_image", image_url: data.image, detail: "high" },
            ],
          },
        ],
        text: { format: { type: "json_schema", name: "image_findings", schema: SCHEMA, strict: true } },
      });
      let out = "";
      for await (const ev of stream) if (ev.type === "response.output_text.delta") out += ev.delta;
      const parsed = JSON.parse(out) as { findings: ImageFinding[] };
      return { findings: parsed.findings };
    } catch (e) {
      console.error(e);
      return { findings: [], error: "Image scan unavailable" };
    }
  });
