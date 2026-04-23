import JSZip from "jszip";
import {
  applyParagraphTextReplacements,
  listParagraphsFromDocumentXml,
} from "./document-xml";

const DOCUMENT_XML = "word/document.xml";

export async function readDocumentXmlFromDocx(buffer: Buffer): Promise<string> {
  const zip = await JSZip.loadAsync(buffer);
  const file = zip.file(DOCUMENT_XML);
  if (!file) {
    throw new Error(
      "This file is missing word/document.xml. Please upload a .docx resume.",
    );
  }
  return file.async("string");
}

export async function tailorDocxBuffer(
  buffer: Buffer,
  replacements: Record<number, string>,
): Promise<Buffer> {
  const zip = await JSZip.loadAsync(buffer);
  const file = zip.file(DOCUMENT_XML);
  if (!file) {
    throw new Error(
      "This file is missing word/document.xml. Please upload a .docx resume.",
    );
  }
  const xml = await file.async("string");
  zip.file(DOCUMENT_XML, applyParagraphTextReplacements(xml, replacements));
  const out = await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
  return out as Buffer;
}

export async function extractParagraphsFromDocx(buffer: Buffer) {
  const xml = await readDocumentXmlFromDocx(buffer);
  return listParagraphsFromDocumentXml(xml);
}

export async function docxPlainTextStats(buffer: Buffer): Promise<{
  charCount: number;
  paragraphCount: number;
}> {
  const paragraphs = await extractParagraphsFromDocx(buffer);
  const charCount = paragraphs.map((p) => p.text).join("\n").length;
  return { charCount, paragraphCount: paragraphs.length };
}
