import { Mark } from "@tiptap/core";

/**
 * Superscript and subscript (MIN-1421): “x²” and “H₂O” written `x<sup>2</sup>`
 * and `H<sub>2</sub>O`. Without the marks the tags were dropped on reading and
 * the text said “x2”.
 *
 * Markdown has no syntax for them, so they are written as those same tags. That
 * is tiptap-markdown's default for a mark it does not know, and what underline
 * already does: no serializer to declare here.
 *
 * The priority puts them OUTSIDE bold and italic. The other way round,
 * `a**<sup>b</sup>**` has asterisks between a letter and a `<`, which
 * CommonMark does not read as bold, and tiptap-markdown moves them by one
 * character to repair it: into the tag.
 */
const scriptMark = (name: string, tag: "sup" | "sub") =>
  Mark.create({
    name,
    priority: 200,
    parseHTML() {
      return [{ tag }];
    },
    renderHTML() {
      return [tag, 0];
    },
  });

export const Superscript = scriptMark("superscript", "sup");
export const Subscript = scriptMark("subscript", "sub");
