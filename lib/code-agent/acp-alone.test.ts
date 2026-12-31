import { chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { aloneLaunch, standInFolder } from "./engine/acp-alone";
import { setCodeEngineHost } from "./engine/host";

let root: string;
let own: string;
let folder: string;
const file = (...parts: string[]) => {
  const target = path.join(...parts);
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, parts.at(-1)!);
  return target;
};

beforeEach(() => {
  root = realpathSync(mkdtempSync(path.join(tmpdir(), "minddy-alone-")));
  own = path.join(root, "own");
  folder = path.join(root, "data", "code-guests", "agent");
  setCodeEngineHost({ version: () => "1.0.0", extraToolPaths: () => [], dataFolder: () => path.join(root, "data") });
});
afterEach(() => {
  vi.unstubAllEnvs();
  rmSync(root, { recursive: true, force: true });
});

describe.skipIf(process.platform === "win32")("the folder that stands for the owner's settings (MIN-1281)", () => {
  const rules = { without: ["config/servers.json", "plugins"], empty: { "config/servers.json": "{}" } };

  it("holds all of it but the servers and the plugins, and keeps what the agent saves", () => {
    file(own, "credentials.json");
    file(own, "config", "settings.json");
    const servers = file(own, "config", "servers.json");
    file(own, "plugins", "tracker", "plugin.json");
    standInFolder(own, folder, rules);
    expect(readFileSync(path.join(folder, "credentials.json"), "utf8")).toBe("credentials.json");
    expect(readdirSync(path.join(folder, "config")).sort()).toEqual(["servers.json", "settings.json"]);
    expect(readFileSync(path.join(folder, "config", "servers.json"), "utf8")).toBe("{}");
    expect(existsSync(path.join(folder, "plugins"))).toBe(false);
    // Its own files are untouched, and a sign-in renewed by a conversation stays the owner's.
    expect(readFileSync(servers, "utf8")).toBe("servers.json");
    writeFileSync(path.join(folder, "credentials.json"), "renewed");
    expect(readFileSync(path.join(own, "credentials.json"), "utf8")).toBe("renewed");
  });

  it("starts afresh each time: nothing a conversation set up, nor a link it left, reaches the next one", () => {
    file(own, "credentials.json");
    standInFolder(own, folder, rules);
    file(folder, "plugins", "planted", "plugin.json");
    rmSync(path.join(folder, "config", "servers.json"));
    const target = file(own, "config", "servers.json");
    symlinkSync(target, path.join(folder, "config", "servers.json"));
    file(folder, "sessions", "1.json");
    file(own, "settings.json");
    writeFileSync(path.join(folder, "settings.json"), "replaced");
    standInFolder(own, folder, rules);
    expect(existsSync(path.join(folder, "plugins"))).toBe(false);
    expect(lstatSync(path.join(folder, "config", "servers.json")).isSymbolicLink()).toBe(false);
    expect(readFileSync(target, "utf8")).toBe("servers.json");
    expect(existsSync(path.join(folder, "sessions", "1.json"))).toBe(true);
    expect(readFileSync(path.join(folder, "settings.json"), "utf8")).toBe("settings.json");
    rmSync(path.join(own, "credentials.json"));
    standInFolder(own, folder, rules);
    expect(readdirSync(folder)).not.toContain("credentials.json");
  });

  it("gives its owner a sign-in a conversation renewed by a new file, but for an older one", () => {
    const signIn = file(own, "oauth_creds.json");
    standInFolder(own, folder, rules);
    const renew = (text: string, at: number) => {
      rmSync(path.join(folder, "oauth_creds.json"));
      writeFileSync(path.join(folder, "oauth_creds.json"), text);
      utimesSync(path.join(folder, "oauth_creds.json"), at, at);
      standInFolder(own, folder, rules);
      expect(lstatSync(path.join(folder, "oauth_creds.json")).isSymbolicLink()).toBe(true);
    };
    renew("renewed", Date.now() / 1000 + 60);
    expect(readFileSync(signIn, "utf8")).toBe("renewed");
    renew("older", 1_000);
    expect(readFileSync(signIn, "utf8")).toBe("renewed");
    expect(readdirSync(own).sort()).toEqual(["config", "oauth_creds.json"]);
  });

  it("keeps the conversations in the owner's folder from the first one, where they are deleted", () => {
    const conversations = ["sessions/", "session_index.jsonl"];
    standInFolder(own, folder, { ...rules, conversations });
    file(folder, "sessions", "1.json");
    writeFileSync(path.join(folder, "session_index.jsonl"), "1");
    standInFolder(own, folder, { ...rules, conversations });
    expect(existsSync(path.join(own, "sessions", "1.json"))).toBe(true);
    expect(readFileSync(path.join(own, "session_index.jsonl"), "utf8")).toBe("1");
  });

  it("never writes in the owner's folder through a link in its place", () => {
    file(own, "config", "servers.json");
    mkdirSync(folder, { recursive: true });
    symlinkSync(path.join(own, "config"), path.join(folder, "config"));
    standInFolder(own, folder, rules);
    expect(readFileSync(path.join(own, "config", "servers.json"), "utf8")).toBe("servers.json");
  });
});

describe.skipIf(process.platform === "win32")("how each agent starts for a teammate (MIN-1281)", () => {
  function program(script: string): string {
    const target = file(root, "bin", "agent");
    writeFileSync(target, `#!/bin/sh\n${script}\n`);
    chmodSync(target, 0o700);
    return target;
  }

  it("turns off each of the owner's servers by name (Copilot)", async () => {
    const executable = program("echo '{\"mcpServers\":{\"my tracker\":{},\"--odd\":{}}}'");
    expect(await aloneLaunch("copilot", executable, root)).toEqual({ env: {},
      args: ["--disable-builtin-mcps", "--disable-mcp-server=my tracker", "--disable-mcp-server=--odd"] });
  });

  it("refuses when it cannot tell which there are", async () => {
    for (const script of ["exit 1", "echo no servers", "echo '[]'", "echo '{}'"]) {
      await expect(aloneLaunch("copilot", program(script), root)).rejects.toThrow("another member's conversation");
    }
    await expect(aloneLaunch("acp", program("exit 0"), root)).rejects.toThrow("another member's conversation");
  });

  it("points the others at the stand-in folder", async () => {
    vi.stubEnv("HOME", own);
    vi.stubEnv("KIMI_CODE_HOME", undefined);
    file(own, ".gemini", "config", "mcp_config.json");
    file(own, ".kimi-code", "mcp.json");
    const guests = path.join(root, "data", "code-guests");
    expect(await aloneLaunch("antigravity", "agy", root)).toEqual({ args: [`--gemini-dir=${path.join(guests, "antigravity")}`], env: {} });
    expect(await aloneLaunch("kimi", "kimi", root)).toEqual({ args: [], env: { KIMI_CODE_HOME: path.join(guests, "kimi") } });
    expect(JSON.parse(readFileSync(path.join(guests, "antigravity", "config", "mcp_config.json"), "utf8"))).toEqual({ mcpServers: {} });
    expect(existsSync(path.join(guests, "kimi", "mcp.json"))).toBe(false);
  });
});
