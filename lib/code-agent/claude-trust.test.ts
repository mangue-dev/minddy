import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { carryClaudeSettings, trustClaudeFolders } from "./engine/claude-trust";

let root: string;
let file: string;
let repository: string;
let worktree: string;
const read = () => JSON.parse(readFileSync(file, "utf8"));

beforeEach(() => {
  root = realpathSync(mkdtempSync(path.join(tmpdir(), "minddy-claude-trust-")));
  file = path.join(root, ".claude.json");
  repository = path.join(root, "repo");
  worktree = path.join(repository, ".minddy", "worktrees", "min-42");
  mkdirSync(worktree, { recursive: true });
});
afterEach(() => {
  vi.useRealTimers();
  rmSync(root, { recursive: true, force: true });
});

describe("trustClaudeFolders (MIN-1345)", () => {
  it("records the repository, which covers its worktrees, and keeps everything else", async () => {
    writeFileSync(file, JSON.stringify({ userID: "u1", projects: {
      [repository]: { allowedTools: ["Read"], hasTrustDialogAccepted: false }, "/other": { hasTrustDialogAccepted: false } } }), { mode: 0o600 });
    expect(await trustClaudeFolders([worktree, repository], file)).toBe(true);
    expect(read()).toEqual({ userID: "u1", projects: {
      [repository]: { allowedTools: ["Read"], hasTrustDialogAccepted: true }, "/other": { hasTrustDialogAccepted: false } } });
    expect(statSync(file).mode & 0o777).toBe(0o600);
    expect(existsSync(`${file}.lock`)).toBe(false);
  });

  it("creates the record on a machine where Claude Code never ran, and writes nothing once it is there", async () => {
    expect(await trustClaudeFolders([repository], file)).toBe(true);
    const before = statSync(file).ino;
    expect(await trustClaudeFolders([worktree, repository], file)).toBe(true);
    // Each write replaces the file.
    expect(statSync(file).ino).toBe(before);
    expect(Object.keys(read().projects)).toEqual([repository]);
  });

  it("leaves alone a file it cannot read, or one Claude Code is writing", async () => {
    writeFileSync(file, "{ half");
    expect(await trustClaudeFolders([repository], file)).toBe(false);
    expect(readFileSync(file, "utf8")).toBe("{ half");

    writeFileSync(file, "{}");
    mkdirSync(`${file}.lock`);
    vi.useFakeTimers();
    const pending = trustClaudeFolders([repository], file);
    await vi.runAllTimersAsync();
    expect(await pending).toBe(false);
    expect(readFileSync(file, "utf8")).toBe("{}");
    expect(existsSync(`${file}.lock`)).toBe(true);
  });
});

describe("carryClaudeSettings (MIN-1280)", () => {
  it("gives an account the person's servers and folder decisions, and keeps its own sign-in", async () => {
    const account = path.join(root, "account.json");
    writeFileSync(file, JSON.stringify({ userID: "main", oauthAccount: { emailAddress: "main@example.test" }, mcpServers: { docs: { url: "https://docs.example" } },
      projects: { [repository]: { hasTrustDialogAccepted: true, allowedTools: ["Read"], lastCost: 3 }, "/seen": { lastCost: 1 } } }));
    writeFileSync(account, JSON.stringify({ userID: "work", oauthAccount: { emailAddress: "work@example.test" }, mcpServers: { old: {} },
      projects: { [repository]: { lastCost: 7 } } }));
    expect(await carryClaudeSettings(file, account)).toBe(true);
    expect(JSON.parse(readFileSync(account, "utf8"))).toEqual({
      userID: "work", oauthAccount: { emailAddress: "work@example.test" }, mcpServers: { docs: { url: "https://docs.example" } },
      projects: { [repository]: { hasTrustDialogAccepted: true, allowedTools: ["Read"], lastCost: 7 } },
    });
    const before = statSync(account).ino;
    expect(await carryClaudeSettings(file, account)).toBe(true);
    expect(statSync(account).ino).toBe(before);
  });

  it("leaves the account as it is when the person's file cannot be read", async () => {
    const account = path.join(root, "account.json");
    writeFileSync(file, "{ half");
    writeFileSync(account, '{"mcpServers":{"docs":{}}}');
    expect(await carryClaudeSettings(file, account)).toBe(false);
    expect(readFileSync(account, "utf8")).toBe('{"mcpServers":{"docs":{}}}');
  });
});
