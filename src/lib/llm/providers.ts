import OpenAI from "openai";
import { APIConnectionError, APIError } from "openai";

const GROQ_BASE_URL = "https://api.groq.com/openai/v1";

export type TailorLlmAttempt = {
  client: OpenAI;
  model: string;
  /** For logs / debugging only */
  providerLabel: "openai" | "groq";
};

/** True when another provider might succeed (quota, auth, overload, network). */
export function isTransientLlmFailure(err: unknown): boolean {
  if (err instanceof APIConnectionError) return true;
  if (!(err instanceof APIError)) return false;
  const s = err.status;
  if (s === undefined) return false;
  if (s === 401 || s === 403 || s === 429) return true;
  return s >= 500;
}

/**
 * Builds ordered LLM clients for tailoring.
 * - `LLM_PROVIDER=auto` (default): OpenAI first if `OPENAI_API_KEY` is set, then Groq if `GROQ_API_KEY` is set.
 * - `LLM_PROVIDER=openai`: OpenAI only.
 * - `LLM_PROVIDER=groq`: Groq only (free tier: https://console.groq.com ).
 */
export function buildTailorLlmAttempts(): TailorLlmAttempt[] {
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  const groqKey = process.env.GROQ_API_KEY?.trim();
  const openaiModel = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";
  const groqModel = process.env.GROQ_MODEL?.trim() || "llama-3.3-70b-versatile";
  const mode = (process.env.LLM_PROVIDER || "auto").toLowerCase();

  const openaiAttempt: TailorLlmAttempt | null = openaiKey
    ? {
        client: new OpenAI({ apiKey: openaiKey }),
        model: openaiModel,
        providerLabel: "openai",
      }
    : null;

  const groqAttempt: TailorLlmAttempt | null = groqKey
    ? {
        client: new OpenAI({
          apiKey: groqKey,
          baseURL: GROQ_BASE_URL,
        }),
        model: groqModel,
        providerLabel: "groq",
      }
    : null;

  if (mode === "openai") {
    if (!openaiAttempt) {
      throw new Error("LLM_PROVIDER=openai requires OPENAI_API_KEY in .env.local.");
    }
    return [openaiAttempt];
  }
  if (mode === "groq") {
    if (!groqAttempt) {
      throw new Error("LLM_PROVIDER=groq requires GROQ_API_KEY in .env.local.");
    }
    return [groqAttempt];
  }

  const attempts: TailorLlmAttempt[] = [];
  if (openaiAttempt) attempts.push(openaiAttempt);
  if (groqAttempt) attempts.push(groqAttempt);
  return attempts;
}
