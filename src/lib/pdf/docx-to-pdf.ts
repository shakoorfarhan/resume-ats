import PDFDocument from "pdfkit";

import { extractParagraphsFromDocx } from "@/lib/docx/docx-buffer";

export async function docxBufferToPdfBuffer(docx: Buffer): Promise<Buffer> {
  const paragraphs = await extractParagraphsFromDocx(docx);
  const text = paragraphs.map((p) => p.text).join("\n\n");

  const doc = new PDFDocument({ margin: 50, size: "LETTER" });
  const chunks: Buffer[] = [];
  doc.on("data", (c) => chunks.push(c as Buffer));

  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });

  doc.fontSize(10.5);
  doc.text(text || " ", { width: 512, align: "left" });
  doc.end();

  return done;
}
