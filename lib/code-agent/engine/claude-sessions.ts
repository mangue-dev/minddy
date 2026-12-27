import { readdir, rm } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";

import { parseCodeUuid } from "@/lib/code-agent/desktop";
import { toolEnvironment } from "./tools";

/**
 * Deletes a saved Claude Code session (MIN-1361). The CLI has no command for
 * one session: `claude purge` deletes a whole project's. Its SDK's
 * `deleteSession` removes the same two entries as here, the transcript
 * `<session id>.jsonl` and the sub-agents' folder `<session id>/`, from the
 * folder Claude Code keeps for the working folder. The id is unique, so every
 * one of those folders is searched rather than its name derived.
 */
export async function deleteClaudeSession(nativeSessionId: string, configDir?: string): Promise<void> {
  // It becomes a file name: nothing but the UUID Claude Code gives a session.
  const id = parseCodeUuid(nativeSessionId);
  if (!id) throw new Error("Not a Claude Code session");
  const projects = path.join(configDir ?? ((await toolEnvironment()).CLAUDE_CONFIG_DIR || path.join(homedir(), ".claude")), "projects");
  const folders = await readdir(projects, { withFileTypes: true }).catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") return [];
    throw error;
  });
  for (const folder of folders) {
    if (!folder.isDirectory()) continue;
    // The folder first: a failure leaves the transcript, and the next try finds both.
    await rm(path.join(projects, folder.name, id), { recursive: true, force: true });
    await rm(path.join(projects, folder.name, `${id}.jsonl`), { force: true });
  }
}
