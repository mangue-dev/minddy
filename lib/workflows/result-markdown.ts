import type { ArgumentSign, ResultBlock, WorkflowResult } from "./result";

/** The words the card writes itself, in the language of whoever keeps it. */
export interface ResultWords {
  sign: (sign: ArgumentSign) => string;
  recommended: string;
}

const lines = (parts: readonly (string | null | undefined | false)[]) => parts.filter(Boolean).join("\n");
/** A line of a list stays one: the agent's own breaks would leave it. */
const flat = (text: string) => text.replace(/\s+/g, " ").trim();

function blockMarkdown(block: ResultBlock, words: ResultWords): string {
  switch (block.type) {
    case "arguments":
      return block.items.map(({ sign, title, detail }) =>
        lines([`- **${words.sign(sign)}** ${flat(title)}`, detail && `  ${flat(detail)}`])).join("\n");
    case "findings":
      return block.items.map(({ severity, title, detail, location, status }) => lines([
        `- **${severity}** ${flat(title)}${location ? ` (\`${flat(location).replaceAll("`", "'")}\`)` : ""}${status ? `: ${status.label}` : ""}`,
        detail && `  ${flat(detail)}`,
      ])).join("\n");
    case "options":
      return block.items.map(({ title, summary, pros, cons, recommended }) => [
        `### ${flat(title)}${recommended ? ` (${words.recommended})` : ""}`,
        summary,
        [...(pros ?? []).map((pro) => `- **${words.sign("for")}** ${flat(pro)}`),
          ...(cons ?? []).map((con) => `- **${words.sign("against")}** ${flat(con)}`)].join("\n"),
      ].filter(Boolean).join("\n\n")).join("\n\n");
    case "measures":
      return block.items.map(({ label, before, after, change }) =>
        `- ${flat(label)}: ${before ? `${before} → ` : ""}${after}${change ? ` (${change})` : ""}`).join("\n");
    case "text":
      return [block.title && `## ${flat(block.title)}`, block.markdown].filter(Boolean).join("\n\n");
  }
}

/** The card's content as Markdown, for the issue or the page made from it. Its conclusion is their title. */
export function resultMarkdown(result: WorkflowResult, words: ResultWords): string {
  return result.blocks.map((block) => blockMarkdown(block, words)).join("\n\n");
}
