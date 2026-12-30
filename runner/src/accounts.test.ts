import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";

import type { CodeCliStatus } from "@/lib/code-agent/desktop";
import { addCodeAccount, codeAccountFolder, deleteCodeAccount } from "@/lib/code-agent/engine/accounts";
import { accountLines, findAccount, parseAccountArguments } from "./accounts";

const work = { cli: "claude" as const, id: "aaaaaaaaaaaa", name: "Work" };

describe("the runner's accounts (MIN-1280)", () => {
  it("reads the CLI and a name of several words", () => {
    expect(parseAccountArguments(["Claude", "Work", "laptop"])).toEqual({ cli: "claude", name: "Work laptop" });
    for (const args of [[], ["claude"], ["claude", " "], ["opencode", "Work"]]) expect(() => parseAccountArguments(args)).toThrow("Usage");
  });

  it("finds an account by its name or id, and guesses between none", () => {
    expect(findAccount([work], "work")).toBe(work);
    expect(findAccount([work], work.id)).toBe(work);
    expect(findAccount([work], "home")).toBeNull();
    expect(() => findAccount([work, { ...work, id: "bbbbbbbbbbbb" }], "Work")).toThrow("bbbbbbbbbbbb");
  });

  it("tells how to sign in the accounts that are not", () => {
    const status = { cli: "claude", installed: true, signedIn: true, accounts: [
      { id: work.id, name: "Work", signedIn: true, email: "work@example.test" }, { id: "bbbbbbbbbbbb", name: "My own", signedIn: false },
    ] } as unknown as CodeCliStatus;
    expect(accountLines([status])).toEqual([
      'Claude Code, account "Work" (work@example.test): signed in.',
      'Claude Code, account "My own": not signed in. Run: minddy-runner account login claude "My own"',
    ]);
  });

  // Here rather than with the engine's tests: these run on Windows too, where the shared folders are junctions.
  it("removes an account without touching the folders it shares", async () => {
    const root = mkdtempSync(path.join(tmpdir(), "minddy-runner-accounts-"));
    try {
      const own = path.join(root, "claude");
      const skill = path.join(own, "skills", "review", "SKILL.md");
      const transcript = path.join(own, "projects", "site", "said.jsonl");
      for (const file of [skill, transcript]) {
        mkdirSync(path.dirname(file), { recursive: true });
        writeFileSync(file, "mine");
      }
      const data = path.join(root, "data");
      const { id } = addCodeAccount(data, "claude", "Work")!;
      const folder = (await codeAccountFolder(data, "claude", id, { ...process.env, CLAUDE_CONFIG_DIR: own }))!;
      expect(readFileSync(path.join(folder, "skills", "review", "SKILL.md"), "utf8")).toBe("mine");
      expect(deleteCodeAccount(data, "claude", id)).toBe(true);
      expect(existsSync(folder)).toBe(false);
      for (const file of [skill, transcript]) expect(readFileSync(file, "utf8")).toBe("mine");
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
