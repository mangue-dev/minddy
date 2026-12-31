import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { CodeCliStatus } from "@/lib/code-agent/desktop";
import { listCodeAccounts } from "@/lib/code-agent/engine/accounts";
import { agentLines, parseAgentArguments, readyAgentNames, runAgentCommand } from "./agents";

let config: string;
let log: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  config = mkdtempSync(path.join(tmpdir(), "minddy-runner-agents-"));
  log = vi.spyOn(console, "log").mockImplementation(() => {});
});
afterEach(() => {
  log.mockRestore();
  rmSync(config, { recursive: true, force: true });
});

const run = (...args: string[]) => runAgentCommand(config, args, async () => []);
const names = () => listCodeAccounts(config, "acp").map(({ name }) => name);

describe("the agents added to a runner (MIN-1281)", () => {
  it("reads a name, a program and its arguments as the shell parted them", () => {
    expect(parseAgentArguments(["My agent", "qwen", "--acp", "a b"])).toEqual({ name: "My agent", agent: { command: "qwen", args: ["--acp", "a b"] } });
    for (const args of [[], ["Mine"], [" ", "qwen"], ["Mine", "./qwen"]]) expect(() => parseAgentArguments(args)).toThrow("Usage");
  });

  it("adds a program that is there, once by name, and removes it", async () => {
    await expect(run("add", "Mine", "/nonexistent/agent")).rejects.toThrow("was not found");
    expect(names()).toEqual([]);
    await run("add", "Mine", process.execPath, "--acp");
    await expect(run("add", "mine", process.execPath)).rejects.toThrow("already");
    expect(names()).toEqual(["Mine"]);
    await expect(run("remove", "Other")).rejects.toThrow("No agent");
    await run("remove", "mine");
    expect(names()).toEqual([]);
    await expect(run("run", "Mine")).rejects.toThrow("Usage");
  });

  it("lists each agent with its command, and names those that can run", () => {
    const statuses = [{ cli: "acp", installed: true, version: null, signedIn: null, accounts: [
      { id: "aaaaaaaaaaaa", name: "Mine", signedIn: null, command: "qwen --acp" }, { id: "bbbbbbbbbbbb", name: "Gone", signedIn: false, command: "gone" },
    ] }] as CodeCliStatus[];
    expect(agentLines(statuses)).toEqual(["Agent \"Mine\": qwen --acp", "Agent \"Gone\": gone (program not found on this machine)"]);
    expect(readyAgentNames(statuses)).toEqual(["Mine"]);
  });
});
