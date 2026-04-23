import { describe, expect, it } from "vitest";
import { RateLimitError } from "openai";

import { httpErrorFromOpenAi } from "./openai-errors";

describe("httpErrorFromOpenAi", () => {
  it("maps 429 insufficient_quota to a billing-oriented message", () => {
    const err = new RateLimitError(
      429,
      { code: "insufficient_quota", message: "You exceeded your current quota" } as never,
      "429 You exceeded your current quota",
      undefined as never,
    );
    const { message, status } = httpErrorFromOpenAi(err);
    expect(status).toBe(502);
    expect(message).toMatch(/billing|quota/i);
  });

  it("passes through generic errors", () => {
    const { message, status } = httpErrorFromOpenAi(new Error("Something else"));
    expect(status).toBe(500);
    expect(message).toBe("Something else");
  });
});
