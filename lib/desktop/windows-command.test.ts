import { describe, expect, it } from "vitest";

import { findWindowsExecutable, installerCommand } from "./local-installer";
import { cmdArgument, readCmdShim, windowsLaunch, windowsPathExtensions, type WindowsLaunchFiles } from "./windows-command";

/** The shim npm 7 and later writes for a package's bin (`cmd-shim`). */
const NPM_SHIM = [
  "@ECHO off",
  "GOTO start",
  ":find_dp0",
  "SET dp0=%~dp0",
  "EXIT /b",
  ":start",
  "SETLOCAL",
  "CALL :find_dp0",
  "",
  'IF EXIST "%dp0%\\node.exe" (',
  '  SET "_prog=%dp0%\\node.exe"',
  ") ELSE (",
  '  SET "_prog=node"',
  "  SET PATHEXT=%PATHEXT:;.JS;=;%",
  ")",
  "",
  'endLocal & goto #_undefined_# 2>NUL || title %COMSPEC% & "%_prog%"  "%dp0%\\node_modules\\@openai\\codex\\bin\\codex.js" %*',
].join("\r\n");

/** The shim npm 6 wrote. */
const OLD_NPM_SHIM = [
  '@IF EXIST "%~dp0\\node.exe" (',
  '  "%~dp0\\node.exe"  "%~dp0\\node_modules\\@anthropic-ai\\claude-code\\cli.js" %*',
  ") ELSE (",
  "  @SETLOCAL",
  "  @SET PATHEXT=%PATHEXT:;.JS;=;%",
  '  node  "%~dp0\\node_modules\\@anthropic-ai\\claude-code\\cli.js" %*',
  ")",
].join("\r\n");

/** A shim for a bin that is itself a program. */
const EXE_SHIM = '@ECHO off\r\n"%~dp0\\node_modules\\opencode-ai\\bin\\opencode.exe"   %*\r\n';

const NPM = "C:\\Users\\Ada\\AppData\\Roaming\\npm";

function files(entries: Record<string, string>, node: string | null = "C:\\Program Files\\nodejs\\node.exe"): WindowsLaunchFiles {
  return {
    readFile: (file) => entries[file] ?? null,
    isFile: (file) => file in entries,
    findNode: () => node,
  };
}

describe("Windows command lookup and launch", () => {
  it("tries PATHEXT's startable extensions in its order, then a PowerShell script", () => {
    expect(windowsPathExtensions(undefined)).toEqual([".com", ".exe", ".bat", ".cmd"]);
    expect(windowsPathExtensions(".EXE;.CMD;.VBS;.JS;.exe")).toEqual([".exe", ".cmd"]);
    expect(windowsPathExtensions(".VBS")).toEqual([".com", ".exe", ".bat", ".cmd"]);

    const present = new Set([`${NPM}\\codex.cmd`, `${NPM}\\codex.ps1`, "D:\\bin\\codex.exe", "E:\\ps\\tool.ps1"]);
    const isFile = (file: string) => present.has(file);
    // PATH order wins over the extension: Windows looks folder by folder.
    expect(findWindowsExecutable("codex", `${NPM};D:\\bin`, isFile)).toBe(`${NPM}\\codex.cmd`);
    expect(findWindowsExecutable("codex", `D:\\bin;${NPM}`, isFile)).toBe("D:\\bin\\codex.exe");
    // A `.ps1` only when nothing PATHEXT names exists anywhere on PATH.
    expect(findWindowsExecutable("tool", `${NPM};E:\\ps`, isFile)).toBe("E:\\ps\\tool.ps1");
    expect(findWindowsExecutable("codex", `${NPM}`, isFile, ".EXE")).toBe(`${NPM}\\codex.ps1`);
  });

  it("reads what an npm shim runs, old and new", () => {
    expect(readCmdShim(NPM_SHIM, NPM)).toEqual({ target: `${NPM}\\node_modules\\@openai\\codex\\bin\\codex.js`, node: true });
    expect(readCmdShim(OLD_NPM_SHIM, `${NPM}\\`)).toEqual({
      target: `${NPM}\\node_modules\\@anthropic-ai\\claude-code\\cli.js`,
      node: true,
    });
    expect(readCmdShim(EXE_SHIM, NPM)).toEqual({ target: `${NPM}\\node_modules\\opencode-ai\\bin\\opencode.exe`, node: false });
    expect(readCmdShim("@echo off\r\necho hello\r\n", NPM)).toBeNull();
  });

  it("starts an npm shim's script with Node, each argument as it is", () => {
    const shim = `${NPM}\\codex.cmd`;
    const script = `${NPM}\\node_modules\\@openai\\codex\\bin\\codex.js`;
    const args = ["app-server", "--config", 'note="a & b"'];
    expect(windowsLaunch(shim, args, files({ [shim]: NPM_SHIM, [script]: "" }))).toEqual({
      command: "C:\\Program Files\\nodejs\\node.exe",
      args: [script, ...args],
    });
    // The shim's own `node.exe` comes first, as the shim does.
    const beside = `${NPM}\\node.exe`;
    expect(windowsLaunch(shim, [], files({ [shim]: NPM_SHIM, [script]: "", [beside]: "" })).command).toBe(beside);
    // A shim for a program starts the program.
    const opencode = `${NPM}\\opencode.cmd`;
    const exe = `${NPM}\\node_modules\\opencode-ai\\bin\\opencode.exe`;
    expect(windowsLaunch(opencode, ["serve"], files({ [opencode]: EXE_SHIM, [exe]: "" }))).toEqual({ command: exe, args: ["serve"] });
  });

  it("runs any other batch file through cmd.exe, escaped, and a .ps1 through PowerShell", () => {
    const bat = "C:\\Tools (x86)\\claude.cmd";
    const spec = windowsLaunch(bat, ["-p", "50% & done"], files({ [bat]: "@echo off\r\nrun %*\r\n" }));
    expect(spec.command).toBe("cmd.exe");
    expect(spec.windowsVerbatimArguments).toBe(true);
    expect(spec.args.slice(0, 3)).toEqual(["/d", "/s", "/c"]);
    expect(spec.args[3]).toBe('"C:\\Tools^ ^(x86^)\\claude.cmd ^^^"-p^^^" ^^^"50^^^%^^^ ^^^&^^^ done^^^""');
    // A shim whose script is gone falls back to cmd.exe too.
    const shim = `${NPM}\\codex.cmd`;
    expect(windowsLaunch(shim, [], files({ [shim]: NPM_SHIM })).windowsVerbatimArguments).toBe(true);
    expect(windowsLaunch(shim, [], { ...files({ [shim]: NPM_SHIM, [`${NPM}\\node_modules\\@openai\\codex\\bin\\codex.js`]: "" }, null), comspec: "C:\\Windows\\System32\\cmd.exe" }).command)
      .toBe("C:\\Windows\\System32\\cmd.exe");

    expect(windowsLaunch("E:\\ps\\tool.ps1", ["run"], files({}))).toEqual({
      command: "powershell.exe",
      args: ["-NoLogo", "-NoProfile", "-NonInteractive", "-File", "E:\\ps\\tool.ps1", "run"],
    });
    expect(windowsLaunch("D:\\bin\\codex.exe", ["login"], files({}))).toEqual({ command: "D:\\bin\\codex.exe", args: ["login"] });
  });

  it("quotes an argument for the program, then for cmd.exe", () => {
    expect(cmdArgument("plain", false)).toBe('^"plain^"');
    expect(cmdArgument('say "hi"', false)).toBe('^"say^ \\^"hi\\^"^"');
    expect(cmdArgument("C:\\dir\\", false)).toBe('^"C:\\dir\\\\^"');
  });

  it("goes through the shim only when the caller passes file reads", () => {
    const shim = `${NPM}\\claude.cmd`;
    expect(installerCommand("win32", ["claude", "--version"], () => shim)).toEqual({ command: shim, args: ["--version"] });
    const script = `${NPM}\\node_modules\\@anthropic-ai\\claude-code\\cli.js`;
    expect(installerCommand("win32", ["claude", "--version"], () => shim, files({ [shim]: OLD_NPM_SHIM, [script]: "" })))
      .toEqual({ command: "C:\\Program Files\\nodejs\\node.exe", args: [script, "--version"] });
    expect(installerCommand("darwin", ["claude", "--version"], () => shim)).toEqual({ command: "claude", args: ["--version"] });
  });
});
