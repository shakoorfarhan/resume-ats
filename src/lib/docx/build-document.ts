import {
  convertInchesToTwip,
  Document,
  LineRuleType,
  Packer,
  Paragraph,
  TextRun,
} from "docx";

const RESUME_FONT = "Calibri";
/** Half-points (Word convention): 10pt body */
const RESUME_FONT_SIZE = 20;

function runsForParagraphText(text: string): TextRun[] {
  const lines = text.split("\n");
  const runs: TextRun[] = [];
  for (let i = 0; i < lines.length; i++) {
    if (i > 0) runs.push(new TextRun({ break: 1 }));
    runs.push(
      new TextRun({
        text: lines[i] ?? "",
        font: RESUME_FONT,
        size: RESUME_FONT_SIZE,
      }),
    );
  }
  return runs;
}

/**
 * Builds a compact Word document from PDF-derived paragraphs (no original template).
 * Tight margins and single spacing help avoid unnecessary extra pages.
 */
export async function buildDocxFromParagraphTexts(texts: string[]): Promise<Buffer> {
  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: convertInchesToTwip(0.45),
              bottom: convertInchesToTwip(0.45),
              left: convertInchesToTwip(0.55),
              right: convertInchesToTwip(0.55),
            },
          },
        },
        children: texts.map(
          (t) =>
            new Paragraph({
              spacing: {
                after: 40,
                line: 240,
                lineRule: LineRuleType.AUTO,
              },
              children: runsForParagraphText(t),
            }),
        ),
      },
    ],
  });
  const out = await Packer.toBuffer(doc);
  return Buffer.from(out);
}
