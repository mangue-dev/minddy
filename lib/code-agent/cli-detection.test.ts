import { describe, expect, it } from "vitest";

import {
  loginCommandLine,
  macTerminalScript,
  parseCliAccountEmail,
  parseCliSignedIn,
  parseCliVersion,
  folderTerminalLaunches,
  terminalLaunch,
  windowsInstallFolders,
  windowsLoginCommandLine,
} from "./cli-detection";

const result = (ok: boolean, stdout: string, stderr = "") => ({ ok, stdout, output: stdout + stderr });

describe("code agent CLI detection", () => {
  it("reads the version each CLI prints", () => {
    expect(parseCliVersion("2.1.300 (Claude Code)\n")).toBe("2.1.300");
    expect(parseCliVersion("codex-cli 0.178.0")).toBe("0.178.0");
    expect(parseCliVersion("\u001b[32m1.18.30\u001b[0m")).toBe("1.18.30");
    expect(parseCliVersion("opencode v2.6.1\n")).toBe("2.6.1");
    expect(parseCliVersion("unknown")).toBeNull();
  });

  it("reads Claude Code's JSON status, and falls back on the exit code", () => {
    expect(parseCliSignedIn("claude", result(true, '{"loggedIn": true, "authMethod": "claude.ai"}'))).toBe(true);
    expect(parseCliSignedIn("claude", result(false, '{"loggedIn": false, "authMethod": "none"}'))).toBe(false);
    expect(parseCliSignedIn("claude", result(false, "Not logged in"))).toBe(false);
  });

  it("reads the address of a Claude account, only while it is signed in (MIN-1280)", () => {
    const status = (loggedIn: boolean) => result(loggedIn, JSON.stringify({ loggedIn, email: "work@example.test" }));
    expect(parseCliAccountEmail("claude", status(true))).toBe("work@example.test");
    expect(parseCliAccountEmail("claude", status(false))).toBeNull();
    expect(parseCliAccountEmail("claude", result(true, '{"loggedIn": true}'))).toBeNull();
    expect(parseCliAccountEmail("codex", status(true))).toBeNull();
  });

  it("reads Codex's status from its words, which it prints on stderr", () => {
    expect(parseCliSignedIn("codex", result(true, "", "Logged in using ChatGPT\n"))).toBe(true);
    expect(parseCliSignedIn("codex", result(false, "", "Not logged in\n"))).toBe(false);
    expect(parseCliSignedIn("codex", result(false, "", "error: something else"))).toBeNull();
  });

  it("counts OpenCode's credentials, including providers found in the environment", () => {
    const stored = "┌  Credentials ~/.local/share/opencode/auth.json\n│\n●  OpenRouter api\n│\n└  1 credentials\n";
    expect(parseCliSignedIn("opencode", result(true, stored))).toBe(true);
    expect(parseCliSignedIn("opencode", result(true, "┌  Credentials\n└  0 credentials\n"))).toBe(false);
    expect(parseCliSignedIn("opencode", result(true, "└  0 credentials\n┌  Environment\n●  OpenRouter OPENROUTER_API_KEY\n")))
      .toBe(true);
  });

  it("reads OpenCode 2's table of stored credentials", () => {
    const table = "OpenCode Go  API key      stored\nOpenRouter   API key      stored\n";
    expect(parseCliSignedIn("opencode", result(true, table))).toBe(true);
    expect(parseCliSignedIn("opencode", result(true, ""))).toBeNull();
  });

  it("reads the status of Antigravity and Kimi Code, and takes no silence for an answer (MIN-1281)", () => {
    expect(parseCliSignedIn("antigravity", result(true, "Signed in as work@example.test\n"))).toBe(true);
    expect(parseCliSignedIn("antigravity", result(false, "", "Not signed in\n"))).toBe(false);
    expect(parseCliSignedIn("antigravity", result(false, "", "unknown flag"))).toBeNull();
    expect(parseCliSignedIn("kimi", result(true, "kimi-code  oauth\n"))).toBe(true);
    expect(parseCliSignedIn("kimi", result(true, "No providers configured.\n"))).toBe(false);
    expect(parseCliSignedIn("kimi", result(true, "\n"))).toBeNull();
  });

  it("signs in through the executable it found, quoted for the shell", () => {
    expect(loginCommandLine("opencode", "/Users/user/.opencode/bin/opencode"))
      .toBe("'/Users/user/.opencode/bin/opencode' auth login");
    expect(loginCommandLine("codex", null)).toBe("codex login");
    // An added account's folder, on the line: the terminal starts from its own environment (MIN-1280).
    expect(loginCommandLine("claude", null, { CLAUDE_CONFIG_DIR: "/data/it's here", ANTHROPIC_API_KEY: undefined }))
      .toBe(`CLAUDE_CONFIG_DIR='/data/it'"'"'s here' claude auth login`);
  });

  it("signs in on Windows through the executable it found, escaped for the console that starts it", () => {
    expect(windowsLoginCommandLine("codex", "C:\\Users\\Ada\\AppData\\Roaming\\npm\\codex.cmd"))
      .toBe('"C:\\Users\\Ada\\AppData\\Roaming\\npm\\codex.cmd" login');
    expect(windowsLoginCommandLine("claude", "D:\\R&D\\claude.exe")).toBe('"D:\\R^&D\\claude.exe" auth login');
    expect(windowsLoginCommandLine("opencode", null)).toBe("opencode auth login");
  });

  it("looks in npm's global folder on Windows, and Claude Code's native one", () => {
    expect(windowsInstallFolders("claude", "C:\\Users\\Ada", "C:\\Users\\Ada\\AppData\\Roaming\\"))
      .toEqual(["C:\\Users\\Ada\\AppData\\Roaming\\npm", "C:\\Users\\Ada\\.local\\bin"]);
    expect(windowsInstallFolders("codex", "C:\\Users\\Ada", undefined)).toEqual([]);
  });

  it("opens a terminal that runs the sign-in and stays open, or says it cannot", () => {
    expect(terminalLaunch("darwin", "codex login", "/tmp/a/codex-login.command"))
      .toEqual({ command: "open", args: ["-a", "Terminal", "/tmp/a/codex-login.command"] });
    expect(terminalLaunch("darwin", "codex login", null)).toBeNull();
    expect(terminalLaunch("win32", '"C:\\Users\\Ada\\AppData\\Roaming\\npm\\claude.cmd" auth login', null)).toEqual({
      command: "cmd.exe",
      args: ["/d", "/c", "start", '""', "cmd.exe", "/k", '""C:\\Users\\Ada\\AppData\\Roaming\\npm\\claude.cmd" auth login"'],
      windowsVerbatimArguments: true,
    });
    expect(terminalLaunch("linux", "opencode auth login", null)?.args.slice(0, 3)).toEqual(["-e", "sh", "-c"]);
    expect(terminalLaunch("freebsd", "codex login", null)).toBeNull();
    expect(macTerminalScript("codex login")).toMatch(/^#!\/bin\/zsh -l\ncodex login\n/);
  });

  it("opens a terminal in a folder without its name reaching a shell, nor a program the folder may hold (MIN-1278)", () => {
    const folder = "/work/a & b; $(id)";
    expect(folderTerminalLaunches("darwin", folder)).toEqual([{ command: "/usr/bin/open", args: ["-a", "Terminal", folder] }]);
    const [windows] = folderTerminalLaunches("win32", folder, "D:\\Windows");
    expect(windows.command).toBe("D:\\Windows\\System32\\cmd.exe");
    expect(windows.args).toContain('"D:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe"');
    expect(JSON.stringify([windows, ...folderTerminalLaunches("linux", folder)])).not.toContain("a & b");
    expect(folderTerminalLaunches("freebsd", folder)).toEqual([]);
  });
});
