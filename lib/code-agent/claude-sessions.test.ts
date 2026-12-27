import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { deleteClaudeSession } from "./engine/claude-sessions";

const SESSION = "5f0f7f3c-1111-4222-8333-444455556666";
const OTHER = "5f0f7f3c-1111-4222-8333-444455557777";

describe("deleting a Claude Code session (MIN-1361)", () => {
  let config: string;
  const entry = (...names: string[]) => path.join(config, "projects", ...names);
  beforeEach(() => {
    config = mkdtempSync(path.join(tmpdir(), "minddy-claude-"));
  });
  afterEach(() => rmSync(config, { recursive: true, force: true }));

  it("removes its transcript and its sub-agents' wherever they are, and nothing else", async () => {
    for (const id of [SESSION, OTHER]) {
      mkdirSync(entry("-repo", id, "subagents"), { recursive: true });
      writeFileSync(entry("-repo", id, "subagents", "agent-1.jsonl"), "{}");
      writeFileSync(entry("-repo", `${id}.jsonl`), "{}");
    }
    mkdirSync(entry("-other"));
    await deleteClaudeSession(SESSION, config);
    expect(existsSync(entry("-repo", SESSION))).toBe(false);
    expect(existsSync(entry("-repo", `${SESSION}.jsonl`))).toBe(false);
    expect(existsSync(entry("-repo", OTHER, "subagents", "agent-1.jsonl"))).toBe(true);
    expect(existsSync(entry("-repo", `${OTHER}.jsonl`))).toBe(true);
  });

  it("counts a session already gone as deleted, Claude Code never used included", async () => {
    await expect(deleteClaudeSession(SESSION, config)).resolves.toBeUndefined();
  });

  it("refuses an id that is not a session's, which could name another file", async () => {
    mkdirSync(entry("-repo", "memory"), { recursive: true });
    for (const id of ["memory", "..", `../${SESSION}`, ""]) {
      await expect(deleteClaudeSession(id, config)).rejects.toThrow();
    }
    expect(existsSync(entry("-repo", "memory"))).toBe(true);
  });
});
