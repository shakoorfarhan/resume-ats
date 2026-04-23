import { describe, expect, it } from "vitest";
import {
  extractParagraphsFromDocx,
  tailorDocxBuffer,
} from "@/lib/docx/docx-buffer";
import { buildMinimalDocxBuffer } from "@/lib/docx/test-minimal-docx";

describe("docx-buffer", () => {
  it("extracts paragraphs in order", async () => {
    const buf = await buildMinimalDocxBuffer(["Alpha", "Beta"]);
    const paras = await extractParagraphsFromDocx(buf);
    expect(paras.map((p) => p.text)).toEqual(["Alpha", "Beta"]);
  });

  it("replaces paragraph text without changing paragraph count", async () => {
    const buf = await buildMinimalDocxBuffer(["Hello", "World"]);
    const next = await tailorDocxBuffer(buf, { 0: "Hi" });
    const paras = await extractParagraphsFromDocx(next);
    expect(paras.map((p) => p.text)).toEqual(["Hi", "World"]);
  });
});
