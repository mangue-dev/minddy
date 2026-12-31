import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { CodeCliStatus } from "@/lib/code-agent/desktop";
import { codeAccountPath, listCodeAccounts } from "@/lib/code-agent/engine/accounts";
import { isCodeCliShared, isCustomAgentShared, readCustomAgent } from "@/lib/code-agent/engine/custom-agents";
import * as tools from "@/lib/code-agent/engine/tools";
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

  it("shares an agent with the members, and stops", async () => {
    await run("add", "My agent", process.execPath, "--acp");
    const shared = () => {
      const [account] = listCodeAccounts(config, "acp");
      return isCustomAgentShared(codeAccountPath(config, account!));
    };
    expect(shared()).toBe(false);
    await run("share", "my", "agent");
    expect(shared()).toBe(true);
    await run("unshare", "My agent");
    expect(shared()).toBe(false);
    await expect(run("share", "Other")).rejects.toThrow("No agent");
    await expect(run("share")).rejects.toThrow("Usage");
  });

  it("shares an agent it finds by itself only when told to, by its command or its name", async () => {
    const shared = () => (["antigravity", "copilot", "kimi"] as const).filter((cli) => isCodeCliShared(config, cli));
    expect(shared()).toEqual([]);
    await run("share", "Kimi", "Code");
    await run("share", "antigravity");
    expect(shared()).toEqual(["antigravity", "kimi"]);
    await run("unshare", "kimi");
    expect(shared()).toEqual(["antigravity"]);
    // Claude Code and Codex come with the machine, and OpenCode is never shared.
    for (const cli of ["claude", "codex", "opencode"]) await expect(run("share", cli)).rejects.toThrow("No agent");
    // An added agent of the same name is the one meant.
    await run("add", "Kimi", process.execPath);
    await run("share", "kimi");
    expect(shared()).toEqual(["antigravity"]);
  });

  it("keeps the full path of a program found on this terminal's PATH, whatever the login shell's holds", async () => {
    vi.spyOn(tools, "toolEnvironment").mockResolvedValue({ ...process.env, PATH: "/nonexistent" });
    vi.stubEnv("PATH", path.dirname(process.execPath));
    await run("add", "Mine", path.basename(process.execPath), "--acp");
    const [account] = listCodeAccounts(config, "acp");
    expect(readCustomAgent(codeAccountPath(config, account!))).toEqual({ command: process.execPath, args: ["--acp"] });
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("lists each agent with its command, and names those that can run", () => {
    const statuses = [{ cli: "acp", installed: true, version: null, signedIn: null, accounts: [
      { id: "aaaaaaaaaaaa", name: "Mine", signedIn: null, command: "qwen --acp" }, { id: "bbbbbbbbbbbb", name: "Gone", signedIn: false, command: "gone" },
    ] }] as CodeCliStatus[];
    expect(agentLines(statuses)).toEqual(["Agent \"Mine\": qwen --acp", "Agent \"Gone\": gone (program not found on this machine)"]);
    expect(readyAgentNames(statuses)).toEqual(["Mine"]);
    expect(agentLines([{ cli: "kimi", installed: true, version: null, signedIn: true, shared: true }, { cli: "copilot", installed: true, version: null, signedIn: true }]))
      .toEqual(["Kimi Code (shared)"]);
  });
});
