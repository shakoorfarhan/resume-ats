import { APIError } from "openai";

/**
 * Maps OpenAI SDK errors to a safe client message and HTTP status.
 */
export function httpErrorFromOpenAi(err: unknown): { message: string; status: number } {
  if (!(err instanceof APIError)) {
    const message = err instanceof Error ? err.message : "Tailoring failed";
    return { message, status: 500 };
  }

  const status = err.status;
  const errBody = err.error as { code?: string } | undefined;
  const code = errBody?.code ?? err.code;
  const combined = `${err.message ?? ""} ${code ?? ""}`.toLowerCase();

  if (status === 401) {
    return {
      message:
        "OpenAI rejected the API key. Confirm OPENAI_API_KEY in .env.local matches a valid key from https://platform.openai.com/api-keys .",
      status: 502,
    };
  }

  if (status === 429) {
    const quotaLike =
      code === "insufficient_quota" ||
      combined.includes("quota") ||
      combined.includes("billing");
    if (quotaLike) {
      return {
        message:
          "OpenAI reports no available quota for this key (billing may be disabled or credits exhausted). Open https://platform.openai.com/account/billing to fix billing, or set GROQ_API_KEY in .env.local (free tier at https://console.groq.com ) with LLM_PROVIDER=auto to fall back automatically.",
        status: 502,
      };
    }
    return {
      message:
        "OpenAI rate limit was hit. Wait a short time and try again, or raise your usage tier in the OpenAI dashboard.",
      status: 502,
    };
  }

  if (status === 400) {
    return {
      message: `OpenAI rejected the request: ${err.message}`,
      status: 502,
    };
  }

  return {
    message: `OpenAI error (${status ?? "unknown"}): ${err.message}`,
    status: 502,
  };
}
