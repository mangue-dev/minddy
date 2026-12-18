import { constants } from "node:fs";
import { access, mkdir, readdir, realpath, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";

import type { CodeSendAttachment } from "@/lib/code-agent/desktop";
import type { CodeCliFile } from "@/lib/code-agent/images";

/**
 * The files the person sends to a code agent (MIN-1203), saved on this
 * computer for the CLI to read: one folder per session under the app's data,
 * outside every repository, so they never show in `git status` nor in a pull
 * request. They are kept a week, which covers a conversation picked up again;
 * the conversation itself shows them from the person's storage.
 */

/** How long a session's files stay after their last message. */
export const CODE_FILES_MAX_AGE_MS = 7 * 24 * 60 * 60_000;

const SESSION_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A name the file system takes on every platform: one segment, no reserved character. */
export function safeCodeFileName(name: string): string {
  const base = name.split(/[\\/]/).at(-1) ?? "";
  // oxlint-disable-next-line no-control-regex -- control characters are exactly what this removes
  const cleaned = base.replace(/[<>:"|?*\u0000-\u001f]/g, "_").replace(/^[.\s]+|[.\s]+$/g, "").trim();
  if (!cleaned) return "file";
  if (cleaned.length <= 120) return cleaned;
  const extension = /\.[a-z0-9]{1,10}$/i.exec(cleaned)?.[0] ?? "";
  return cleaned.slice(0, 120 - extension.length) + extension;
}

async function exists(file: string): Promise<boolean> {
  return access(file, constants.F_OK).then(() => true, () => false);
}

/** A path in `dir` for `name` that no file takes yet: `name`, then `name (2)`, `name (3)`… */
async function freePath(dir: string, name: string): Promise<string> {
  const extension = path.extname(name);
  const stem = name.slice(0, name.length - extension.length);
  for (let index = 1; index < 1_000; index += 1) {
    const candidate = path.join(dir, index === 1 ? name : `${stem} (${index})${extension}`);
    if (!(await exists(candidate))) return candidate;
  }
  return path.join(dir, `${stem}-${Date.now()}${extension}`);
}

/**
 * `root` is read on each call, never when the store is made: the shell makes
 * it while loading, before `app.setName`, and reading `userData` that early
 * would fix the app's data folder under the wrong name, another profile.
 */
export function codeFilesStore(root: () => string) {
  const folderOf = (sessionId: string) => {
    if (!SESSION_ID.test(sessionId)) throw new Error("Invalid session id");
    return path.join(root(), sessionId.toLowerCase());
  };

  return {
    /** Makes the session's folder; its real path, which the CLI is allowed to read. */
    async prepare(sessionId: string): Promise<string> {
      const folder = folderOf(sessionId);
      await mkdir(folder, { recursive: true });
      return realpath(folder);
    },

    /** Writes a message's files, each under its own name, and returns where they went. */
    async save(sessionId: string, attachments: readonly CodeSendAttachment[]): Promise<CodeCliFile[]> {
      const folder = await this.prepare(sessionId);
      const files: CodeCliFile[] = [];
      for (const attachment of attachments) {
        const file = await freePath(folder, safeCodeFileName(attachment.file_name));
        await writeFile(file, attachment.data, { flag: "wx" });
        files.push({ path: file, name: attachment.file_name, mime: attachment.mime_type, data: attachment.data });
      }
      return files;
    },

    /** Removes the folders no message wrote to for `maxAgeMs`. */
    async prune(maxAgeMs = CODE_FILES_MAX_AGE_MS, now = Date.now()): Promise<void> {
      const base = root();
      const entries = await readdir(base, { withFileTypes: true }).catch(() => []);
      await Promise.all(entries.map(async (entry) => {
        if (!entry.isDirectory() || !SESSION_ID.test(entry.name)) return;
        const folder = path.join(base, entry.name);
        const info = await stat(folder).catch(() => null);
        if (info && now - info.mtimeMs > maxAgeMs) await rm(folder, { recursive: true, force: true }).catch(() => {});
      }));
    },
  };
}
