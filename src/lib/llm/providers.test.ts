import { afterEach, describe, expect, it, vi } from "vitest";

import { buildTailorLlmAttempts } from "./providers";

describe("buildTailorLlmAttempts", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("auto orders OpenAI before Groq when both keys exist", () => {
    vi.stubEnv("LLM_PROVIDER", "auto");
    vi.stubEnv("OPENAI_API_KEY", "sk-test");
    vi.stubEnv("GROQ_API_KEY", "gsk_test");
    const attempts = buildTailorLlmAttempts();
    expect(attempts.map((a) => a.providerLabel)).toEqual(["openai", "groq"]);
  });

  it("auto uses only Groq when OpenAI key is absent", () => {
    vi.stubEnv("LLM_PROVIDER", "auto");
    vi.stubEnv("OPENAI_API_KEY", "");
    vi.stubEnv("GROQ_API_KEY", "gsk_test");
    const attempts = buildTailorLlmAttempts();
    expect(attempts.map((a) => a.providerLabel)).toEqual(["groq"]);
  });

  it("groq mode returns a single Groq client", () => {
    vi.stubEnv("LLM_PROVIDER", "groq");
    vi.stubEnv("GROQ_API_KEY", "gsk_test");
    vi.stubEnv("GROQ_MODEL", "llama-3.1-8b-instant");
    const attempts = buildTailorLlmAttempts();
    expect(attempts).toHaveLength(1);
    expect(attempts[0]!.providerLabel).toBe("groq");
    expect(attempts[0]!.model).toBe("llama-3.1-8b-instant");
  });
});
