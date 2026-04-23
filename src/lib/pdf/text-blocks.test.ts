import { describe, expect, it } from "vitest";

import { textToParagraphSnapshots } from "./text-blocks";

describe("textToParagraphSnapshots", () => {
  it("splits on blank lines when enough blocks exist", () => {
    const raw = "Title line\n\nSecond block\n\nThird block\n\nFourth block";
    const ps = textToParagraphSnapshots(raw);
    expect(ps.length).toBeGreaterThanOrEqual(4);
    expect(ps[0]?.text).toContain("Title");
  });

  it("falls back to line-based chunks for compact PDF text", () => {
    const raw = "A\nB\nC\nD";
    const ps = textToParagraphSnapshots(raw);
    expect(ps.map((p) => p.text)).toEqual(["A", "B", "C", "D"]);
  });
});
