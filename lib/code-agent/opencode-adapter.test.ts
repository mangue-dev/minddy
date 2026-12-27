import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { openCodeSessionPath, opencodeAdapter } from "@/lib/code-agent/engine/opencode";
import type { CodeProcessOptions } from "@/lib/code-agent/engine/process";

const { startCodeProcess, runTool } = vi.hoisted(() => ({ startCodeProcess: vi.fn(), runTool: vi.fn() }));
vi.mock("@/lib/code-agent/engine/process", () => ({ startCodeProcess }));
vi.mock("@/lib/code-agent/engine/detect", () => ({ findCodeCli: async () => "/bin/opencode" }));
vi.mock("@/lib/code-agent/engine/tools", () => ({ runTool, toolEnvironment: async () => ({}) }));

describe("OpenCode adapter", () => {
  it("refuses a teammate's conversation before starting a server, which would share the owner's MCP servers (MIN-1215)", async () => {
    const emit = vi.fn();
    await expect(opencodeAdapter.start({ cwd: "/repo", resumeId: null, filesDir: null, model: null, effort: null,
      mcp: null, mcpAlone: true, instructions: null, emit, ended: () => {} })).rejects.toThrow(/another member/);
    expect(emit).not.toHaveBeenCalled();
  });
});

describe("the server's password and the agent's commands (MIN-1283)", () => {
  let exit: () => void = () => {};

  /** Starts the server of `version`, which announces itself with `line`, and returns how it was started. */
  async function launch(version: string, line: string): Promise<CodeProcessOptions> {
    runTool.mockResolvedValue({ ok: true, stdout: version, output: version });
    startCodeProcess.mockImplementation(async (options: CodeProcessOptions) => {
      const exited = new Promise((resolve) => { exit = () => resolve({ code: 0, signal: null }); });
      queueMicrotask(() => options.onStdoutLine(line));
      return { exited, stop: async () => exit() };
    });
    // Only the start matters here: the model list that follows may fail.
    await opencodeAdapter.capabilities(`/repo-${version}`).catch(() => {});
    return startCodeProcess.mock.calls[0][0] as CodeProcessOptions;
  }

  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 404 })));
  });

  afterEach(async () => {
    exit();
    await new Promise((resolve) => setImmediate(resolve));
    vi.clearAllMocks();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("has OpenCode 2 remove it with --stdio, and reads the address that mode prints", async () => {
    const options = await launch("opencode v2.6.1", '{"url":"http://127.0.0.1:4242"}');
    expect(options.argv).toContain("--stdio");
    expect(JSON.parse(options.env!.OPENCODE_CONFIG_CONTENT!)).not.toHaveProperty("plugin");
    expect(vi.mocked(fetch).mock.calls[0][0]).toMatch(/^http:\/\/127\.0\.0\.1:4242\//);
    // OpenCode 2 would prefer an inherited one to minddy's.
    expect(options.removeEnv!("OPENCODE_PASSWORD")).toBe(true);
  });

  it("deletes a session through the API of the server's version (MIN-1361)", async () => {
    await launch("opencode v2.6.1", '{"url":"http://127.0.0.1:4242"}');
    // Already gone: the 404 every call gets here.
    await expect(opencodeAdapter.deleteSession("ses_1")).resolves.toBeUndefined();
    expect(fetch).toHaveBeenLastCalledWith(expect.stringMatching(/\/session\/ses_1(\?|$)/), expect.objectContaining({ method: "DELETE" }));
    vi.mocked(fetch).mockImplementation(async () => new Response("{}", { status: 500 }));
    await expect(opencodeAdapter.deleteSession("ses_1")).rejects.toThrow("HTTP 500");
    expect(openCodeSessionPath("ses_1", true, "/repo")).toBe("/api/session/ses_1");
    expect(openCodeSessionPath("ses_1", false, "/repo")).toBe("/session/ses_1?directory=%2Frepo");
  });

  it("gives OpenCode 1 a plugin that removes it, gone with the server", async () => {
    const options = await launch("1.19.6", "opencode server listening on http://127.0.0.1:4243");
    expect(options.argv).not.toContain("--stdio");
    const [plugin] = JSON.parse(options.env!.OPENCODE_CONFIG_CONTENT!).plugin as string[];
    vi.stubEnv("OPENCODE_SERVER_PASSWORD", options.env!.OPENCODE_SERVER_PASSWORD);
    const loaded = await import(/* @vite-ignore */ plugin) as { default: { id: string; server: () => Promise<object> } };
    await loaded.default.server();
    expect(process.env.OPENCODE_SERVER_PASSWORD).toBeUndefined();

    exit();
    await vi.waitFor(() => expect(existsSync(fileURLToPath(plugin))).toBe(false));
  });

  it("starts no server when the version is unknown", async () => {
    runTool.mockResolvedValue({ ok: false, stdout: "", output: "" });
    await expect(opencodeAdapter.capabilities("/repo-unknown")).rejects.toThrow(/version/);
    expect(startCodeProcess).not.toHaveBeenCalled();
  });
});
