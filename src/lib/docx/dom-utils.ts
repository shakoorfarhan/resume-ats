import type { Element, Node } from "@xmldom/xmldom";

export function isElement(n: Node): n is Element {
  return n.nodeType === 1;
}

export function childElements(parent: Element): Element[] {
  const out: Element[] = [];
  for (let i = 0; i < parent.childNodes.length; i++) {
    const n = parent.childNodes.item(i);
    if (n == null) continue;
    if (isElement(n)) out.push(n);
  }
  return out;
}
