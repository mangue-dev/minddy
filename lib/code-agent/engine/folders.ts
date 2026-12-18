import { existsSync } from "node:fs";
import { readdir, stat } from "node:fs/promises";
import path from "node:path";

import { CODE_FOLDER_LISTING_MAX, type CodeFolderListing } from "@/lib/code-agent/remote";
import { gitTopLevel } from "./repo-store";

/**
 * The folders of this machine, for its owner choosing a project's repository
 * from another device (MIN-1212). Folder names only: files are never listed,
 * nor read. Hidden folders (a leading dot) and Windows' system folders are
 * left out; a folder that holds `.git` is marked as a repository.
 */

const WINDOWS_SYSTEM = new Set(["$recycle.bin", "system volume information", "recovery", "config.msi", "$windows.~bt", "$windows.~ws"]);

export class CodeFolderNotFoundError extends Error {
  constructor() {
    super("Folder not found");
  }
}

function hidden(name: string, platform: NodeJS.Platform): boolean {
  return name.startsWith(".") || (platform === "win32" && WINDOWS_SYSTEM.has(name.toLowerCase()));
}

/** The drives of a Windows machine that exist, `C:\` first. */
function windowsDrives(): string[] {
  const drives: string[] = [];
  for (let code = 67; code <= 90; code += 1) {
    const root = `${String.fromCharCode(code)}:\\`;
    if (existsSync(root)) drives.push(root);
  }
  return drives;
}

export async function listCodeFolder(requested: string | null, { home, platform = process.platform }: {
  home: string;
  platform?: NodeJS.Platform;
}): Promise<CodeFolderListing> {
  const paths = platform === "win32" ? path.win32 : path.posix;
  const folder = paths.resolve(requested ?? home);
  try {
    if (!(await stat(folder)).isDirectory()) throw new CodeFolderNotFoundError();
  } catch {
    throw new CodeFolderNotFoundError();
  }

  const entries = await readdir(folder, { withFileTypes: true });
  const names = entries
    .filter((entry) => entry.isDirectory() && !hidden(entry.name, platform))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base", numeric: true }));
  const shown = names.slice(0, CODE_FOLDER_LISTING_MAX);
  const folders = shown.map((name) => {
    const child = paths.join(folder, name);
    return { name, path: child, repo: existsSync(paths.join(child, ".git")) };
  });

  const above = paths.dirname(folder);
  const places: CodeFolderListing["places"] = [{ kind: "home", label: paths.basename(home) || home, path: home }];
  if (platform === "win32") {
    for (const drive of windowsDrives()) places.push({ kind: "drive", label: drive.slice(0, 2), path: drive });
  }
  return {
    path: folder,
    parent: above === folder ? null : above,
    repo: (await gitTopLevel(folder).catch(() => null)) !== null,
    folders,
    truncated: names.length > shown.length,
    places,
  };
}
