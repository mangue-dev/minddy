import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { listCodeAccounts } from "./engine/accounts";
import { acpAdapter } from "./engine/acp";
import type { CodeAdapterStartOptions } from "./engine/adapter";
import { addCustomAgent, readCustomAgent, shareCodeCli, shareCustomAgent } from "./engine/custom-agents";
import { detectCodeClis } from "./engine/detect";
import { setCodeEngineHost } from "./engine/host";
import type { CodeEventInput } from "./events";

// The login shell's environment takes a shell to read, and would find the CLIs of whoever runs the tests.
vi.mock("./engine/tools", async (original) => ({ ...await original<object>(), toolEnvironment: async () => ({ PATH: "/nonexistent" }) }));

/** An agent of a few lines, run as a real program. It writes down what it is given. */
const AGENT = `
const { appendFileSync } = require("node:fs");
const lines = require("node:readline").createInterface({ input: process.stdin });
const say = (message) => process.stdout.write(JSON.stringify({ jsonrpc: "2.0", ...message }) + "\\n");
if (process.argv[3] === "broken") { console.error("no licence on this machine"); process.exit(3); }
lines.on("line", (line) => {
  const { id, method, params } = JSON.parse(line);
  appendFileSync(process.argv[2], JSON.stringify({ method, params, cwd: process.cwd() }) + "\\n");
  if (id === undefined) return;
  if (method === "initialize") say({ id, result: { protocolVersion: 1, agentCapabilities: { mcpCapabilities: { http: true } } } });
  else if (method === "session/new") say({ id, result: { sessionId: "session-1", models: { currentModelId: "one", availableModels: [{ modelId: "one", name: "One" }] } } });
  else if (method === "session/prompt") {
    if (params.prompt[0].text.includes("crash")) process.exit(1);
    say({ method: "session/update", params: { sessionId: "session-1", update: { sessionUpdate: "agent_message_chunk", content: { type: "text", text: "Hello" } } } });
    say({ id, result: { stopReason: "end_turn" } });
  } else say({ id, result: {} });
});
`;

let root: string;
let journal: string;
const turn = { model: null, effort: null, permissionMode: null };
const calls = () => readFileSync(journal, "utf8").trim().split("\n").map((line) => JSON.parse(line) as { method: string; params: Record<string, unknown>; cwd: string });

function folderOf(name: string, args: string[]): string {
  const account = addCustomAgent(root, name, { command: process.execPath, args })!;
  return path.join(root, "code-accounts", `acp-${account.id}`);
}

function options(accountFolder: string, over: Partial<CodeAdapterStartOptions> = {}): { events: CodeEventInput[]; ended: ReturnType<typeof vi.fn>; start: CodeAdapterStartOptions } {
  const events: CodeEventInput[] = [];
  const ended = vi.fn();
  return { events, ended, start: { cwd: root, accountFolder, resumeId: null, filesDir: null, mcp: null, instructions: null, model: null, effort: null,
    emit: (event) => events.push(event), ended, ...over } };
}

beforeEach(() => {
  root = realpathSync(mkdtempSync(path.join(tmpdir(), "minddy-acp-")));
  journal = path.join(root, "journal.jsonl");
  writeFileSync(path.join(root, "agent.cjs"), AGENT);
  setCodeEngineHost({ version: () => "1.0.0", extraToolPaths: () => [], dataFolder: () => root });
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

describe("an agent the person added, as a real program (MIN-1281)", () => {
  it("answers in the conversation's folder, reaches minddy through the relay, and ends with it", async () => {
    const { events, ended, start } = options(folderOf("Mine", [path.join(root, "agent.cjs"), journal]),
      { mcp: { url: "https://minddy.example/api/mcp", token: "the-person-own-token" } });
    const run = await acpAdapter("acp").start(start);
    await run.send("Hi", turn, []);
    await vi.waitFor(() => expect(events.some(({ type }) => type === "turn_finished")).toBe(true));
    expect(events).toContainEqual(expect.objectContaining({ type: "text", text: "Hello" }));
    const opened = calls().find(({ method }) => method === "session/new")!;
    expect(opened.cwd).toBe(root);
    expect(opened.params.mcpServers).toEqual([expect.objectContaining({ type: "http", url: expect.stringMatching(/^http:\/\/127\.0\.0\.1:\d+\/mcp$/) })]);
    expect(readFileSync(journal, "utf8")).not.toContain("the-person-own-token");
    await run.close();
    await vi.waitFor(() => expect(ended).toHaveBeenCalledOnce());
  });

  it("says that a turn failed when the agent dies in it", async () => {
    const { events, ended, start } = options(folderOf("Mine", [path.join(root, "agent.cjs"), journal]));
    const run = await acpAdapter("acp").start(start);
    await run.send("crash", turn, []).catch(() => {});
    await vi.waitFor(() => expect(ended).toHaveBeenCalledOnce());
    expect(events).toContainEqual(expect.objectContaining({ type: "turn_finished", reason: "error" }));
  });

  it("tells why an agent did not start, in its own words", async () => {
    const { ended, start } = options(folderOf("Broken", [path.join(root, "agent.cjs"), journal, "broken"]));
    await expect(acpAdapter("acp").start(start)).rejects.toThrow("no licence on this machine");
    expect(ended).not.toHaveBeenCalled();
    await expect(acpAdapter("acp").start({ ...start, accountFolder: path.join(root, "gone") })).rejects.toThrow("no longer on this computer");
  });

  it("runs a teammate's conversation once its owner shared it, and no longer after", async () => {
    const folder = folderOf("Mine", [path.join(root, "agent.cjs"), journal]);
    const account = listCodeAccounts(root, "acp")[0]!;
    const { start } = options(folder, { mcpAlone: true });
    await expect(acpAdapter("acp").start(start)).rejects.toThrow("not shared");
    expect(existsSync(journal)).toBe(false);
    expect(shareCustomAgent(root, account, true)).toBe(true);
    expect((await detectCodeClis(true)).find(({ cli }) => cli === "acp")?.accounts).toEqual([expect.objectContaining({ shared: true })]);
    await (await acpAdapter("acp").start(start)).close();
    expect(shareCustomAgent(root, account, false)).toBe(true);
    expect(readCustomAgent(folder)).not.toBeNull();
    await expect(acpAdapter("acp").start(start)).rejects.toThrow("not shared");
  });

  it("reads what the agent offers in an empty folder, away from any project", async () => {
    const read = await acpAdapter("acp").capabilities(root, folderOf("Mine", [path.join(root, "agent.cjs"), journal]));
    expect(read).toMatchObject({ defaultModel: "one", models: [{ id: "one", label: "One" }] });
    const { cwd } = calls().find(({ method }) => method === "session/new")!;
    expect(cwd).not.toBe(root);
    expect(existsSync(cwd)).toBe(false);
  });

  it("does not claim to have deleted what it cannot delete", async () => {
    await expect(acpAdapter("acp").deleteSession("session-1")).rejects.toThrow("keeps its conversations");
    await expect(acpAdapter("copilot").deleteSession("session-1")).rejects.toThrow("keeps its conversations");
  });
});

describe.skipIf(process.platform === "win32")("deleting a conversation of Antigravity (MIN-1281)", () => {
  const session = "11111111-1111-4111-8111-111111111111";
  const brain = (id: string) => path.join(root, ".gemini", "antigravity-cli", "brain", id);

  beforeEach(() => {
    vi.stubEnv("HOME", root);
    mkdirSync(path.join(root, ".local", "bin"), { recursive: true });
    for (const id of [session, "other"]) mkdirSync(brain(id), { recursive: true });
  });
  afterEach(() => vi.unstubAllEnvs());

  function agy(script: string): void {
    const file = path.join(root, ".local", "bin", "agy");
    writeFileSync(file, `#!/bin/sh\n${script}\n`);
    chmodSync(file, 0o700);
  }

  it("also removes the transcript its own command leaves, and that one only", async () => {
    agy(`echo "$@" > ${journal}`);
    await acpAdapter("antigravity").deleteSession(session);
    expect(readFileSync(journal, "utf8")).toBe(`conversations clean --yes ${session}\n`);
    expect(readdirSync(brain(""))).toEqual(["other"]);
    await acpAdapter("antigravity").deleteSession("other");
    expect(readdirSync(brain(""))).toEqual(["other"]);
  });

  it("is not confirmed when the command fails", async () => {
    agy("echo locked >&2; exit 1");
    await expect(acpAdapter("antigravity").deleteSession(session)).rejects.toThrow("did not delete");
    expect(existsSync(brain(session))).toBe(true);
  });
});

describe.skipIf(process.platform === "win32")("finding GitHub Copilot (MIN-1281)", () => {
  beforeEach(() => {
    vi.stubEnv("HOME", root);
    mkdirSync(path.join(root, ".local", "bin"), { recursive: true });
  });
  afterEach(() => vi.unstubAllEnvs());

  function copilot(version: string): void {
    const file = path.join(root, ".local", "bin", "copilot");
    writeFileSync(file, `#!${process.execPath}
const { appendFileSync, existsSync } = require("node:fs");
if (process.argv[2] === "--version") { console.log(${JSON.stringify(version)}); process.exit(0); }
appendFileSync(${JSON.stringify(path.join(root, "starts"))}, "1");
require("node:readline").createInterface({ input: process.stdin }).on("line", (line) => {
  const { id, method } = JSON.parse(line);
  const answer = method === "initialize" ? { result: { protocolVersion: 1, agentCapabilities: { loadSession: true } } }
    : { error: existsSync(${JSON.stringify(path.join(root, "signed-in"))}) ? { code: -32602, message: "No session" } : { code: -32000, message: "Authentication required" } };
  console.log(JSON.stringify({ jsonrpc: "2.0", id, ...answer }));
});
`);
    chmodSync(file, 0o700);
  }
  const status = async (keptMs?: number) => (await detectCodeClis(true, keptMs)).find(({ cli }) => cli === "copilot");

  it("sees a sign-in at the next look, then remembers it", async () => {
    copilot("GitHub Copilot CLI 1.0.129.");
    expect(await status()).toMatchObject({ installed: true, version: "1.0.129", signedIn: false });
    writeFileSync(path.join(root, "signed-in"), "");
    mkdirSync(path.join(root, ".copilot"));
    writeFileSync(path.join(root, ".copilot", "config.json"), "{}");
    expect(await status(600_000)).toMatchObject({ signedIn: true });
    rmSync(path.join(root, "signed-in"));
    expect(await status(600_000)).toMatchObject({ signedIn: true });
    expect(await status()).toMatchObject({ signedIn: false });
  });

  it("does not run for a teammate until its owner shared it on the machine", async () => {
    copilot("GitHub Copilot CLI 1.0.129.");
    const { start } = options(root, { accountFolder: null, mcpAlone: true });
    await expect(acpAdapter("copilot").start(start)).rejects.toThrow("not shared");
    expect(existsSync(path.join(root, "starts"))).toBe(false);
    expect((await status())?.shared).toBeUndefined();
    shareCodeCli(root, "copilot", true);
    expect((await status())?.shared).toBe(true);
    // It then goes as far as its servers, which this one does not list.
    await expect(acpAdapter("copilot").start(start)).rejects.toThrow("another member's conversation");
  });

  it("is not started at every look while signed out", async () => {
    copilot("GitHub Copilot CLI 1.0.129.");
    const starts = () => readFileSync(path.join(root, "starts"), "utf8").length;
    await status();
    const before = starts();
    await status(600_000);
    await status(600_000);
    expect(starts()).toBe(before);
    // A sign-in that no file tells of.
    writeFileSync(path.join(root, "signed-in"), "");
    vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 6 * 60_000 });
    expect(await status(600_000)).toMatchObject({ signedIn: true });
    vi.useRealTimers();
  });

  it("is not the AWS command of the same name", async () => {
    copilot("copilot version: v1.34.1");
    expect(await status()).toMatchObject({ installed: false });
  });
});

describe("where added agents are kept (MIN-1281)", () => {
  it("keeps the command in the agent's own folder, and nothing of one it refuses", () => {
    const folder = folderOf("Mine", ["--acp"]);
    expect(readCustomAgent(folder)).toEqual({ command: process.execPath, args: ["--acp"] });
    if (process.platform !== "win32") expect(statSync(folder).mode & 0o777).toBe(0o700);
    expect(addCustomAgent(root, "Bad", { command: "./here", args: [] })).toBeNull();
    expect(addCustomAgent(root, " ", { command: "agent", args: [] })).toBeNull();
    expect(listCodeAccounts(root, "acp").map(({ name }) => name)).toEqual(["Mine"]);
    expect(readdirSync(path.join(root, "code-accounts"))).toHaveLength(1);
    writeFileSync(path.join(folder, "agent.json"), JSON.stringify({ command: "../other", args: [] }));
    expect(readCustomAgent(folder)).toBeNull();
  });

  it("finds an agent installed as long as one program is there, and shows each command", async () => {
    folderOf("Mine", ["--acp", "a b"]);
    addCustomAgent(root, "Gone", { command: "no-such-agent", args: [] });
    const status = (await detectCodeClis(true)).find(({ cli }) => cli === "acp");
    expect(status).toMatchObject({ installed: true, accounts: [
      { name: "Mine", signedIn: null, command: expect.stringContaining("--acp \"a b\"") }, { name: "Gone", signedIn: false, command: "no-such-agent" },
    ] });
  });
});
