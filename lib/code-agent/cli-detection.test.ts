import { describe, expect, it } from "vitest";

import { loginCommandLine, macTerminalScript, parseCliSignedIn, parseCliVersion, terminalLaunch } from "./cli-detection";

const result = (ok: boolean, stdout: string, stderr = "") => ({ ok, stdout, output: stdout + stderr });

describe("code agent CLI detection", () => {
  it("reads the version each CLI prints", () => {
    expect(parseCliVersion("2.1.300 (Claude Code)\n")).toBe("2.1.300");
    expect(parseCliVersion("codex-cli 0.178.0")).toBe("0.178.0");
    expect(parseCliVersion("\u001b[32m1.18.30\u001b[0m")).toBe("1.18.30");
    expect(parseCliVersion("unknown")).toBeNull();
  });

  it("reads Claude Code's JSON status, and falls back on the exit code", () => {
    expect(parseCliSignedIn("claude", result(true, '{"loggedIn": true, "authMethod": "claude.ai"}'))).toBe(true);
    expect(parseCliSignedIn("claude", result(false, '{"loggedIn": false, "authMethod": "none"}'))).toBe(false);
    expect(parseCliSignedIn("claude", result(false, "Not logged in"))).toBe(false);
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

  it("signs in through the executable it found, quoted for the shell", () => {
    expect(loginCommandLine("opencode", "/Users/user/.opencode/bin/opencode"))
      .toBe("'/Users/user/.opencode/bin/opencode' auth login");
    expect(loginCommandLine("codex", null)).toBe("codex login");
  });

  it("opens a terminal that runs the sign-in and stays open, or says it cannot", () => {
    expect(terminalLaunch("darwin", "codex login", "/tmp/a/codex-login.command"))
      .toEqual({ command: "open", args: ["-a", "Terminal", "/tmp/a/codex-login.command"] });
    expect(terminalLaunch("darwin", "codex login", null)).toBeNull();
    expect(terminalLaunch("win32", "claude auth login", null))
      .toEqual({ command: "cmd.exe", args: ["/c", "start", '""', "cmd.exe", "/k", "claude", "auth", "login"] });
    expect(terminalLaunch("linux", "opencode auth login", null)?.args.slice(0, 3)).toEqual(["-e", "sh", "-c"]);
    expect(terminalLaunch("freebsd", "codex login", null)).toBeNull();
    expect(macTerminalScript("codex login")).toMatch(/^#!\/bin\/zsh -l\ncodex login\n/);
  });
});
