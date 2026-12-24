import { realpathSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";

/** Beyond it, the agent opens the file itself: a command line only holds so much, 32,767 characters on Windows. */
const MAX_CHARS = 16_000;
const FILES = ["CLAUDE.md", path.join(".claude", "CLAUDE.md")];

/**
 * The text of a folder's CLAUDE.md, for a Claude Code started without what the
 * repository holds for it (repo-trust.ts): it informs the agent and runs
 * nothing. A link that leaves the folder is not followed. Null when there is none.
 */
export async function claudeInstructions(folder: string): Promise<string | null> {
  const parts: string[] = [];
  for (const file of FILES) {
    try {
      const real = realpathSync(path.join(folder, file));
      if (!real.startsWith(realpathSync(folder) + path.sep)) continue;
      const text = (await readFile(real, "utf8")).replaceAll("\0", "").trim();
      if (!text) continue;
      parts.push(parts.join("").length + text.length > MAX_CHARS
        ? `The repository's instructions are in ${file}: read that file before you work.`
        : `Contents of ${file}, the repository's instructions:\n\n${text}`);
    } catch {
      // Missing or unreadable: the agent works without it.
    }
  }
  return parts.length ? parts.join("\n\n") : null;
}
