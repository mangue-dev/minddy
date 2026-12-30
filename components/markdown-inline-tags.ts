type MdastNode = { type: string; value?: string; children?: MdastNode[]; data?: Record<string, unknown> };

/** The formatting an editor writes as HTML: what Markdown has no syntax for
    (superscript, subscript, see components/pages/script-marks.ts, underline),
    and bold, italic and strikethrough where their delimiters would not be read
    (components/pages/markdown-writer.ts). */
const OPEN = /^<(sup|sub|u|strong|em|s)>$/;

/**
 * Remark plugin: `x<sup>2</sup>` reads as the editor shows it. Raw HTML is
 * dropped by the read-only renderers, which left “x2” in a posted comment
 * (MIN-1421). Only a bare tag closed within the same text counts; a tag with
 * attributes, or one left open, stays raw HTML.
 */
export function remarkInlineTags() {
  const visit = (node: MdastNode) => {
    const { children } = node;
    if (!children) return;
    // Backwards, so a pair inside another one is already an element.
    for (let open = children.length - 1; open >= 0; open -= 1) {
      const tag = children[open].type === "html" ? OPEN.exec(children[open].value ?? "")?.[1] : undefined;
      if (!tag) continue;
      const close = children.findIndex((child, index) =>
        index > open && child.type === "html" && child.value === `</${tag}>`);
      if (close < 0) continue;
      const content = children.slice(open + 1, close);
      children.splice(open, close - open + 1, { type: "inlineTag", data: { hName: tag }, children: content });
    }
    children.forEach(visit);
  };
  return visit;
}
