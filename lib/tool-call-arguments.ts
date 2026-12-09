/**
 * Reading a model's tool-call arguments.
 *
 * On long, nested arguments (an issue update carrying a whole plan) a model
 * can write every value correctly and still get the closing brackets wrong:
 * one brace too many, a stray `)` among them, or one missing. Claude Haiku 5.5
 * did it on half of the long `update_issues` calls reproduced through
 * OpenRouter, and Numo rejected the call, asked for it again, and failed the
 * turn after the same mistake three times.
 *
 * When the arguments do not parse, `repairToolCallArguments` rebuilds that
 * closing run, and only that run: the text must end with brackets, braces,
 * parentheses or whitespace after the last value, everything before must be
 * well formed, and the result must be one JSON object. Any other error,
 * such as a value cut off inside a string or content after the object, stays
 * malformed.
 */

const CLOSING_RUN = new Set(["}", "]", ")", " ", "\n", "\r", "\t"]);

/**
 * The repaired arguments, or null when they already parse or cannot be
 * repaired safely.
 */
export function repairToolCallArguments(raw: string): string | null {
  if (typeof raw !== "string" || isJsonObject(raw)) return null;
  let cut = raw.length;
  while (cut > 0 && CLOSING_RUN.has(raw[cut - 1])) cut--;
  const head = raw.slice(0, cut);
  const open = openBrackets(head);
  if (!open || open[0] !== "{") return null;
  const repaired = head + open.reverse().map((bracket) => bracket === "{" ? "}" : "]").join("");
  return isJsonObject(repaired) ? repaired : null;
}

/**
 * The arguments as an object: as written when they parse, after
 * `repairToolCallArguments` otherwise. Null when neither gives an object.
 */
export function parseToolCallArguments(raw: string): Record<string, unknown> | null {
  const text = repairToolCallArguments(raw) ?? raw;
  try {
    const value: unknown = JSON.parse(text);
    return isPlainObject(value) ? value : null;
  } catch {
    return null;
  }
}

/**
 * The brackets still open at the end of `text`, outermost first, or null when
 * the text ends inside a string, closes a bracket it never opened, or goes
 * on after its outermost value has closed.
 */
function openBrackets(text: string): string[] | null {
  const stack: string[] = [];
  let inString = false;
  let escaped = false;
  let closedRoot = false;
  for (const char of text) {
    if (inString) {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === "\"") inString = false;
      continue;
    }
    if (closedRoot && !/\s/.test(char)) return null;
    if (char === "\"") inString = true;
    else if (char === "{" || char === "[") stack.push(char);
    else if (char === "}" || char === "]") {
      if (stack.pop() !== (char === "}" ? "{" : "[")) return null;
      if (stack.length === 0) closedRoot = true;
    }
  }
  return inString || closedRoot ? null : stack;
}

function isJsonObject(text: string): boolean {
  try {
    return isPlainObject(JSON.parse(text));
  } catch {
    return false;
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
