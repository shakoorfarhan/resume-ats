import { describe, expect, it } from "vitest";
import {
  extractAllowedLexicon,
  findUnknownProperNounPhrases,
} from "@/lib/lexicon";

describe("lexicon", () => {
  it("collects skills lines and tokens", () => {
    const text = [
      "Jane Doe",
      "Skills",
      "TypeScript, React, Node.js",
      "Experience",
      "Acme — Software Engineer",
    ].join("\n");

    const lex = extractAllowedLexicon(text);
    expect(lex).toContain("TypeScript");
    expect(lex).toContain("React");
    expect(lex).toContain("Node.js");
  });

  it("flags unknown proper nouns", () => {
    const original = "We use React and Postgres.";
    const tailored = "We use React and Kubernetes.";
    const unknown = findUnknownProperNounPhrases(tailored, original);
    expect(unknown.join(" ")).toContain("Kubernetes");
  });
});
