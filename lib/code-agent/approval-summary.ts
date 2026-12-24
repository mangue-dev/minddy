/**
 * What a permission request says it would do. The person allows what they
 * read, so a text too long to carry whole is marked: the card then offers no
 * Allow, and the session manager refuses one (MIN-1275).
 */

/** `summary`'s limit in `./events`, copied: its runtime pulls zod. */
const SUMMARY_MAX = 20_000;

export function approvalSummary(text: string): { summary: string; truncated?: true } {
  return text.length > SUMMARY_MAX ? { summary: text.slice(0, SUMMARY_MAX), truncated: true } : { summary: text };
}

/** A command line's words, quotes removed as a POSIX shell does; null when a quote stays open. */
function shellWords(line: string): string[] | null {
  const words: string[] = [];
  let word: string | null = null;
  for (let index = 0; index < line.length; index++) {
    const char = line[index];
    if (char === " " || char === "\t" || char === "\n") {
      if (word !== null) words.push(word);
      word = null;
    } else if (char === "'") {
      const end = line.indexOf("'", index + 1);
      if (end < 0) return null;
      word = (word ?? "") + line.slice(index + 1, end);
      index = end;
    } else if (char === "\"") {
      word ??= "";
      for (index++; line[index] !== "\""; index++) {
        if (index >= line.length) return null;
        if (line[index] === "\\" && "\\\"$`".includes(line[index + 1] ?? " ")) index++;
        word += line[index];
      }
    } else if (char === "\\") {
      if (index + 1 >= line.length) return null;
      word = (word ?? "") + line[++index];
    } else {
      word = (word ?? "") + char;
    }
  }
  if (word !== null) words.push(word);
  return words;
}

const SHELL = /^\/(?:usr\/(?:local\/)?|opt\/homebrew\/)?bin\/(?:ba|da|z)?sh$/;

/**
 * The script of a command a CLI wraps in the system's shell
 * (`/bin/zsh -lc 'git status'`), whole; any other command as it is.
 */
export function unwrapShell(command: string): string {
  const words = shellWords(command);
  return words?.length === 3 && SHELL.test(words[0]) && (words[1] === "-lc" || words[1] === "-c") ? words[2] : command;
}
