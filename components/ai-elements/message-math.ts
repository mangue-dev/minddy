import { parseMarkdownIntoBlocks, type MathPlugin } from "streamdown";
import { rehypeMath, remarkMath } from "@/components/markdown-math";

/** Whether a text ends inside a `\[` block. */
function endsInsideBrackets(text: string): boolean {
  const lines = text.replace(/\n$/, "").split("\n");
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    const line = lines[index].replace(/^[\s>]+/, "").trimEnd();
    if (line === "\\[") return true;
    if (!line || line === "\\]") return false;
  }
  return false;
}

/**
 * Streamdown renders an answer block by block, and cuts it with a parser that
 * knows `$$` only: a `+ 1` line in a `\[` block would start a list, and leave
 * neither half an equation.
 */
export function splitKeepingMath(markdown: string): string[] {
  const blocks: string[] = [];
  for (const block of parseMarkdownIntoBlocks(markdown)) {
    const previous = blocks.at(-1);
    if (previous !== undefined && endsInsideBrackets(previous)) blocks[blocks.length - 1] = previous + block;
    else blocks.push(block);
  }
  return blocks;
}

/** For Streamdown, which runs `rehypePlugin` after its sanitizer. */
export const STREAMDOWN_MATH: MathPlugin = {
  name: "katex",
  type: "math",
  remarkPlugin: remarkMath as MathPlugin["remarkPlugin"],
  rehypePlugin: rehypeMath,
};
