import { DOMParser, XMLSerializer } from "@xmldom/xmldom";
import type { Document, Element } from "@xmldom/xmldom";
import { W_NS } from "./word-ns";
import { childElements } from "./dom-utils";
import {
  collectBodyParagraphElements,
  extractParagraphSnapshots,
  replaceParagraphText,
} from "./paragraphs";

function getDocumentBody(documentRoot: Element): Element {
  for (const child of childElements(documentRoot)) {
    if (child.namespaceURI === W_NS && child.localName === "body") return child;
  }
  throw new Error("document.xml is missing w:body");
}

export function parseDocumentXml(xml: string) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xml, "application/xml");
  const root = doc.documentElement;
  if (!root) throw new Error("Invalid document.xml");
  const body = getDocumentBody(root);
  return { doc, body };
}

export function serializeDocumentXml(doc: Document): string {
  return new XMLSerializer().serializeToString(doc);
}

export function listParagraphsFromDocumentXml(xml: string) {
  const { body } = parseDocumentXml(xml);
  return extractParagraphSnapshots(body);
}

export function applyParagraphTextReplacements(
  xml: string,
  replacements: Record<number, string>,
): string {
  const { doc, body } = parseDocumentXml(xml);
  const paragraphs = collectBodyParagraphElements(body);
  for (const [key, value] of Object.entries(replacements)) {
    const idx = Number(key);
    if (!Number.isInteger(idx) || idx < 0 || idx >= paragraphs.length) continue;
    replaceParagraphText(paragraphs[idx]!, value);
  }
  return serializeDocumentXml(doc);
}
