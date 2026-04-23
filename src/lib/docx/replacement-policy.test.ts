import { describe, expect, it } from "vitest";

import {
  normalizeAndValidateReplacements,
  sanitizeReplacementPlainTextForDocx,
} from "./replacement-policy";

describe("sanitizeReplacementPlainTextForDocx", () => {
  it("collapses newlines to spaces", () => {
    expect(sanitizeReplacementPlainTextForDocx("a\nb\nc")).toBe("a b c");
  });
});

describe("normalizeAndValidateReplacements", () => {
  it("accepts modest edits", () => {
    const paragraphs = [
      { index: 0, text: "Hello world" },
      { index: 1, text: "Second line here" },
    ];
    const r = normalizeAndValidateReplacements(paragraphs, {
      0: "Hello there",
    });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.map[0]).toBe("Hello there");
  });

  it("rejects huge paragraph growth", () => {
    const paragraphs = [{ index: 0, text: "Short" }];
    const r = normalizeAndValidateReplacements(paragraphs, {
      0: "X".repeat(500),
    });
    expect(r.ok).toBe(false);
  });
});
