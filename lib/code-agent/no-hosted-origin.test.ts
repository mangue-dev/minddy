import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

/**
 * The code agent reaches the instance the app is signed in to, never a fixed
 * address (MIN-1132): a self-hosted instance gives its CLIs its own MCP URL.
 * The recorded fixtures and the tests may name minddy.app; the code may not.
 */
const FOLDERS = ["lib/code-agent", "desktop/src/code-agent", "runner/src"];

function sources(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(folder, entry.name);
    if (entry.isDirectory()) return entry.name === "fixtures" ? [] : sources(file);
    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [file] : [];
  });
}

describe("code agent origin", () => {
  it("never names the hosted service's address in its code", () => {
    const files = FOLDERS.flatMap((folder) => sources(path.join(process.cwd(), folder)));
    expect(files.length).toBeGreaterThan(20);
    const offending = files.filter((file) => /minddy\.app/i.test(readFileSync(file, "utf8")));
    expect(offending.map((file) => path.relative(process.cwd(), file))).toEqual([]);
  });
});
