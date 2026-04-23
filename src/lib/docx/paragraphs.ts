import type { Element, Node } from "@xmldom/xmldom";
import { W_NS } from "./word-ns";
import { childElements, isElement } from "./dom-utils";

function collectTextNodesInParagraph(paragraph: Element): Element[] {
  const texts: Element[] = [];
  const visit = (node: Node) => {
    if (isElement(node) && node.namespaceURI === W_NS && node.localName === "t") {
      texts.push(node);
      return;
    }
    for (let i = 0; i < node.childNodes.length; i++) {
      visit(node.childNodes.item(i)!);
    }
  };
  visit(paragraph);
  return texts;
}

export function paragraphPlainText(paragraph: Element): string {
  return collectTextNodesInParagraph(paragraph)
    .map((t) => t.textContent ?? "")
    .join("");
}

function walkCell(tc: Element, paragraphs: Element[]): void {
  for (const child of childElements(tc)) {
    if (child.namespaceURI === W_NS && child.localName === "p") {
      paragraphs.push(child);
    } else if (child.namespaceURI === W_NS && child.localName === "tbl") {
      walkTable(child, paragraphs);
    }
  }
}

function walkTable(tbl: Element, paragraphs: Element[]): void {
  for (const tr of childElements(tbl)) {
    if (tr.namespaceURI !== W_NS || tr.localName !== "tr") continue;
    for (const tc of childElements(tr)) {
      if (tc.namespaceURI !== W_NS || tc.localName !== "tc") continue;
      walkCell(tc, paragraphs);
    }
  }
}

/** Collects `w:p` elements in reading order from `word/document.xml` body. */
export function collectBodyParagraphElements(body: Element): Element[] {
  const paragraphs: Element[] = [];
  for (const child of childElements(body)) {
    if (child.namespaceURI === W_NS && child.localName === "p") {
      paragraphs.push(child);
    } else if (child.namespaceURI === W_NS && child.localName === "tbl") {
      walkTable(child, paragraphs);
    }
  }
  return paragraphs;
}

export function extractParagraphSnapshots(body: Element): {
  index: number;
  text: string;
}[] {
  const ps = collectBodyParagraphElements(body);
  return ps.map((p, index) => ({ index, text: paragraphPlainText(p) }));
}

/**
 * Replaces visible text for a paragraph while keeping runs, styles, and
 * numbering structure. Extra `w:t` nodes are emptied so spacing markup stays stable.
 */
export function replaceParagraphText(paragraph: Element, newText: string): void {
  const texts = collectTextNodesInParagraph(paragraph);
  if (texts.length === 0) return;
  const needsPreserve = /^\s|\s$/.test(newText);
  texts[0]!.textContent = newText;
  if (needsPreserve) {
    texts[0]!.setAttributeNS("http://www.w3.org/XML/1998/namespace", "xml:space", "preserve");
  } else {
    texts[0]!.removeAttribute("xml:space");
  }
  for (let i = 1; i < texts.length; i++) {
    texts[i]!.textContent = "";
    texts[i]!.removeAttribute("xml:space");
  }
}
