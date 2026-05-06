import OpenAI from "openai";
import { z } from "zod";

import { paragraphLinesWithLengthBudget } from "@/lib/docx/replacement-policy";

import { buildTailorLlmAttempts, isTransientLlmFailure } from "./providers";

const responseSchema = z.object({
  replacements: z.record(z.string(), z.string()),
});

export type ParagraphSnapshot = { index: number; text: string };

type TailorRequestCore = {
  jobDescription: string;
  paragraphs: ParagraphSnapshot[];
  allowedTech: string[];
  originalPlainText: string;
};

export type ParagraphReplacementResult = {
  replacements: Record<number, string>;
  providerLabel: "openai" | "groq";
  model: string;
};

const SYSTEM_PROMPT = `You tailor resume paragraph text for a target job while preserving factual truth.
Rules:
- Output JSON only with shape {"replacements":{"<paragraphIndex>":"<new text>"}}
- Only include paragraph indices that should change; omit unchanged paragraphs.
- Never invent employers, dates, degrees, metrics, or responsibilities that are not supported by the original paragraph text.
- Do not introduce technologies, vendors, clouds, frameworks, or tools that are not explicitly listed in the ALLOWED_TECH list.
- CRITICAL for layout: each replacement must be roughly the SAME LENGTH as that paragraph's original text (within a few percent). The Word file keeps the same fonts and styles; if you write much more text, the resume spills to extra pages.
- CRITICAL: use a SINGLE LINE of plain text per paragraph index—no newline characters, no bullet lists that were not already in that paragraph, no extra sentences.
- Preserve facts: numbers, titles, company names, dates must remain accurate to the source paragraph.
- Do not add section headings that do not exist in the source structure.`;

export function buildTailorUserMessage(input: {
  jobDescription: string;
  paragraphs: ParagraphSnapshot[];
  allowedTech: string[];
  originalPlainText: string;
}): string {
  const allowed = input.allowedTech.slice(0, 400).join(", ") || "(none parsed)";
  const paragraphLines = paragraphLinesWithLengthBudget(input.paragraphs);

  return [
    `JOB_DESCRIPTION:\n${input.jobDescription.trim()}`,
    "",
    `ALLOWED_TECH (must not introduce items outside this list or the original resume facts):\n${allowed}`,
    "",
    `ORIGINAL_RESUME_PLAINTEXT:\n${input.originalPlainText.slice(0, 12000)}`,
    "",
    `PARAGRAPHS (index: text):\n${paragraphLines}`,
  ].join("\n");
}

async function chatParagraphReplacements(
  client: OpenAI,
  model: string,
  input: TailorRequestCore,
): Promise<Record<number, string>> {
  const completion = await client.chat.completions.create({
    model,
    temperature: 0.2,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: buildTailorUserMessage(input),
      },
    ],
  });

  const raw = completion.choices[0]?.message?.content;
  if (!raw) throw new Error("Empty model response");

  const parsedJson = JSON.parse(raw) as unknown;
  const parsed = responseSchema.safeParse(parsedJson);
  if (!parsed.success) {
    throw new Error("Model returned invalid JSON shape");
  }

  const out: Record<number, string> = {};
  for (const [k, v] of Object.entries(parsed.data.replacements)) {
    const idx = Number(k);
    if (!Number.isInteger(idx)) continue;
    out[idx] = v;
  }
  return out;
}

export async function requestParagraphReplacements(input: {
  jobDescription: string;
  paragraphs: ParagraphSnapshot[];
  allowedTech: string[];
  originalPlainText: string;
  client?: OpenAI;
}): Promise<Record<number, string>> {
  const result = await requestParagraphReplacementResult(input);
  return result.replacements;
}

export async function requestParagraphReplacementResult(input: {
  jobDescription: string;
  paragraphs: ParagraphSnapshot[];
  allowedTech: string[];
  originalPlainText: string;
  client?: OpenAI;
}): Promise<ParagraphReplacementResult> {
  if (input.client) {
    const model = process.env.OPENAI_MODEL ?? "gpt-4o-mini";
    return {
      replacements: await chatParagraphReplacements(input.client, model, input),
      providerLabel: "openai",
      model,
    };
  }

  const attempts = buildTailorLlmAttempts();

  if (attempts.length === 0) {
    throw new Error(
      "No LLM API key configured. Add GROQ_API_KEY (free tier: https://console.groq.com ) and/or OPENAI_API_KEY to .env.local. With both keys, LLM_PROVIDER=auto tries OpenAI first, then Groq on quota or rate limits.",
    );
  }

  let lastError: unknown;
  for (let i = 0; i < attempts.length; i++) {
    const attempt = attempts[i]!;
    try {
      return {
        replacements: await chatParagraphReplacements(
          attempt.client,
          attempt.model,
          input,
        ),
        providerLabel: attempt.providerLabel,
        model: attempt.model,
      };
    } catch (e) {
      lastError = e;
      const last = i === attempts.length - 1;
      if (last || !isTransientLlmFailure(e)) {
        throw e;
      }
    }
  }
  throw lastError;
}
