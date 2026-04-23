import { describe, expect, it } from "vitest";
import type OpenAI from "openai";
import { requestParagraphReplacements } from "@/lib/llm/tailor";

describe("tailor", () => {
  it("parses model JSON into replacement map", async () => {
    const mockClient = {
      chat: {
        completions: {
          create: async () => ({
            choices: [
              {
                message: {
                  content: JSON.stringify({
                    replacements: { "1": "Tailored second paragraph" },
                  }),
                },
              },
            ],
          }),
        },
      },
    } as unknown as OpenAI;

    const replacements = await requestParagraphReplacements({
      jobDescription: "Need a backend engineer.",
      paragraphs: [
        { index: 0, text: "First" },
        { index: 1, text: "Second" },
      ],
      allowedTech: ["Node.js"],
      originalPlainText: "First\nSecond",
      client: mockClient,
    });

    expect(replacements[1]).toBe("Tailored second paragraph");
    expect(replacements[0]).toBeUndefined();
  });
});
