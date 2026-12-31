import { existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, statSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { CODE_OWN_FOLDER_EMPTY_MAX_AGE_MS, codeOwnFolders } from "./engine/own-folder";

const SESSION = "aaaaaaaa-0000-4000-8000-000000000001";
const OTHER = "aaaaaaaa-0000-4000-8000-000000000002";

let data: string;
let root: string;
beforeEach(() => {
  data = realpathSync(mkdtempSync(path.join(tmpdir(), "minddy-own-folder-")));
  root = path.join(data, "code-conversations");
});
afterEach(() => rmSync(data, { recursive: true, force: true }));

describe("the folder of a conversation without a project's folder (MIN-1308)", () => {
  it("is made once, closed to other accounts, and found again with what the agent wrote", async () => {
    const folders = codeOwnFolders(() => root);
    expect(folders.find(SESSION)).toBeNull();
    const folder = await folders.prepare(SESSION);
    expect(folder).toBe(path.join(root, SESSION));
    expect(folders.find(SESSION)).toBe(folder);
    expect(folders.find("..")).toBeNull();
    if (process.platform !== "win32") expect(statSync(folder).mode & 0o777).toBe(0o700);
    writeFileSync(path.join(folder, "notes.md"), "Trip");
    expect(await folders.prepare(SESSION)).toBe(folder);
    expect(existsSync(path.join(folder, "notes.md"))).toBe(true);
  });

  it("is never made from anything but a session id", async () => {
    await expect(codeOwnFolders(() => root).prepare("../../etc")).rejects.toThrow();
    expect(existsSync(root)).toBe(false);
  });

  it("goes away once it stayed empty, never with a file in it nor with what is not a conversation's", async () => {
    const folders = codeOwnFolders(() => root);
    // Nothing there yet.
    await folders.prune();
    const empty = await folders.prepare(SESSION);
    const written = await folders.prepare(OTHER);
    writeFileSync(path.join(written, "notes.md"), "Trip");
    const foreign = path.join(root, "keep-me");
    mkdirSync(foreign);
    const recent = await folders.prepare("aaaaaaaa-0000-4000-8000-000000000003");
    const old = new Date(Date.now() - CODE_OWN_FOLDER_EMPTY_MAX_AGE_MS - 60_000);
    for (const folder of [empty, written, foreign]) utimesSync(folder, old, old);
    await folders.prune();
    expect([empty, written, foreign, recent].map((folder) => existsSync(folder))).toEqual([false, true, true, true]);
  });
});
