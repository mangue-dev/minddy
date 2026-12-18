import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";

import { runnerInstallCommand } from "./runner-install";
import { runnerInstallPowerShell, runnerInstallShell } from "./runner-scripts";

const site = { origin: "https://minddy.example.com", version: "0.50.0" };

describe("runner install scripts (MIN-1212)", () => {
  it("pair with the instance that serves them, at its version", () => {
    const shell = runnerInstallShell(site);
    expect(shell).toContain("SERVER='https://minddy.example.com'");
    expect(shell).toContain("VERSION='0.50.0'");
    expect(shell).toContain('"$RUNNER" pair "$PAIR" --server "$SERVER"');
    const powershell = runnerInstallPowerShell(site);
    expect(powershell).toContain("$Server = 'https://minddy.example.com'");
    expect(powershell).toContain("& $Runner pair $Pair --server $Server");
  });

  it("take the arguments of the command the wizard shows", () => {
    expect(runnerInstallCommand(site.origin, "linux", "ABCD2345")).toContain("sh -s -- --pair ABCD-2345");
    expect(runnerInstallShell(site)).toContain("--pair) PAIR=");
    expect(runnerInstallCommand(site.origin, "win32", "ABCD2345")).toContain("-Pair ABCD-2345");
    expect(runnerInstallPowerShell(site)).toContain("[Parameter(Mandatory = $true)][string]$Pair");
  });

  it("check the Node.js download against its published checksum", () => {
    expect(runnerInstallShell(site)).toContain("SHASUMS256.txt");
  });

  it("download no program on Windows, which Microsoft Defender blocks", () => {
    const powershell = runnerInstallPowerShell(site);
    expect(powershell).not.toMatch(/Invoke-WebRequest|Expand-Archive|SecurityProtocol/);
    expect(powershell).toContain("winget install OpenJS.NodeJS.LTS");
  });

  it("quote a server address so it cannot run as code", () => {
    expect(runnerInstallShell({ origin: "https://x.example.com/'$(id)'", version: "1" })).toContain(`SERVER='https://x.example.com/'"'"'$(id)'"'"''`);
    expect(runnerInstallPowerShell({ origin: "https://x.example.com/'x'", version: "1" })).toContain("$Server = 'https://x.example.com/''x'''");
  });

  it.skipIf(process.platform === "win32")("is valid POSIX shell", () => {
    expect(() => execFileSync("sh", ["-n"], { input: runnerInstallShell(site) })).not.toThrow();
  });
});
