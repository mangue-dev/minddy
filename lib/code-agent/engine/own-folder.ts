import { existsSync } from "node:fs";
import { mkdir, readdir, realpath, rmdir, stat } from "node:fs/promises";
import path from "node:path";

import { UUID } from "@/lib/code-agent/desktop";

/**
 * The folder of a conversation without a project's folder (MIN-1308): one per
 * session under the app's data, empty at first, outside every repository. The
 * session keeps it for good: its CLI finds its own session again by the folder
 * it started in, and what the agent wrote there is the person's.
 */

/** How long a folder nothing was written in stays. */
export const CODE_OWN_FOLDER_EMPTY_MAX_AGE_MS = 7 * 24 * 60 * 60_000;

/** `root` is read on each call, as in `codeFilesStore`. */
export function codeOwnFolders(root: () => string) {
  return {
    /** Makes the session's folder when it is not there, closed to the machine's other accounts; its real path. */
    async prepare(sessionId: string): Promise<string> {
      if (!UUID.test(sessionId)) throw new Error("Invalid session id");
      const folder = path.join(root(), sessionId.toLowerCase());
      await mkdir(folder, { recursive: true, mode: 0o700 });
      return realpath(folder);
    },

    /** The session's folder if it is there, without making it. */
    find(sessionId: string): string | null {
      const folder = path.join(root(), sessionId.toLowerCase());
      return UUID.test(sessionId) && existsSync(folder) ? folder : null;
    },

    /** Removes the folders that stayed empty for `maxAgeMs`; one that holds anything is never touched. */
    async prune(maxAgeMs = CODE_OWN_FOLDER_EMPTY_MAX_AGE_MS, now = Date.now()): Promise<void> {
      const base = root();
      const entries = await readdir(base, { withFileTypes: true }).catch(() => []);
      await Promise.all(entries.map(async (entry) => {
        if (!entry.isDirectory() || !UUID.test(entry.name)) return;
        const folder = path.join(base, entry.name);
        const info = await stat(folder).catch(() => null);
        // `rmdir` refuses a folder with something in it. A conversation resumed later gets the same one again.
        if (info && now - info.mtimeMs > maxAgeMs) await rmdir(folder).catch(() => {});
      }));
    },
  };
}
