import { mkdtemp, readFile, readdir, rm, utimes } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { codeFilesStore, safeCodeFileName } from "../../desktop/src/code-agent/files";

const SESSION = "aaaaaaaa-0000-4000-8000-000000000001";
const roots: string[] = [];

async function store() {
  const root = await mkdtemp(path.join(os.tmpdir(), "minddy-code-files-"));
  roots.push(root);
  return { root, files: codeFilesStore(() => root) };
}

const attachment = (file_name: string, bytes: number[]) => ({
  storage_path: "chat/cccccccc-0000-4000-8000-000000000001/a1", file_name, mime_type: "text/plain",
  data: new Uint8Array(bytes),
});

afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })));
});

describe("code agent files on this computer", () => {
  it("keeps a sent file's name inside one folder per session, and never overwrites one", async () => {
    const { files } = await store();
    const [first, second] = await files.save(SESSION, [attachment("notes.txt", [1]), attachment("../notes.txt", [2])]);
    expect(path.basename(first.path)).toBe("notes.txt");
    expect(path.basename(second.path)).toBe("notes (2).txt");
    expect(path.dirname(first.path)).toBe(await files.prepare(SESSION));
    expect([...await readFile(second.path)]).toEqual([2]);
    await expect(files.save("../escape", [attachment("a.txt", [1])])).rejects.toThrow("Invalid session id");
  });

  it("makes a name every file system takes", () => {
    expect(safeCodeFileName("C:\\Users\\a\\re:port?.pdf")).toBe("re_port_.pdf");
    expect(safeCodeFileName("..")).toBe("file");
    expect(safeCodeFileName(`${"a".repeat(200)}.png`)).toHaveLength(120);
  });

  it("removes the folders of sessions idle for a week", async () => {
    const { root, files } = await store();
    const folder = await files.prepare(SESSION);
    await files.prepare("aaaaaaaa-0000-4000-8000-000000000002");
    const old = new Date(Date.now() - 8 * 24 * 60 * 60_000);
    await utimes(folder, old, old);
    await files.prune();
    expect(await readdir(root)).toEqual(["aaaaaaaa-0000-4000-8000-000000000002"]);
  });
});
