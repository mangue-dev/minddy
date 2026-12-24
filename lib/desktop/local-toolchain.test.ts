import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import {
  MANAGED_SUPABASE_CLI_VERSION,
  DOCKER_CODE_REQUIREMENT,
  SUPABASE_CLI_SHA256,
  administratorScript,
  authorizedCommand,
  dockerDesktopUrl,
  linuxDockerRoute,
  linuxPrivilegedScript,
  promptDeclined,
  signedByDocker,
  supabaseCliAsset,
  toolchainPathEntries,
  toolchainPathFallbacks,
  toolchainPlan,
  toolchainSteps,
  windowsInstallerScript,
  windowsInstallerSucceeded,
} from "./local-toolchain";
import type { LocalPrerequisiteResult } from "./local-installer";

const ready = (id: LocalPrerequisiteResult["id"]): LocalPrerequisiteResult => ({ id, state: "ready" });

describe("toolchain plan", () => {
  it("installs nothing when both tools are ready", () => {
    expect(toolchainPlan([ready("supabase"), ready("docker")])).toEqual([]);
  });

  it("does the one thing Docker needs first, then installs the Supabase CLI", () => {
    expect(toolchainPlan([])).toEqual(["docker", "supabase"]);
    expect(toolchainPlan([{ id: "supabase", state: "outdated", version: "2.90.0" }, { id: "docker", state: "stopped" }])).toEqual([
      "docker-start",
      "supabase",
    ]);
    expect(toolchainPlan([ready("supabase"), { id: "docker", state: "outdated", version: "24.0.0" }])).toEqual(["docker-upgrade"]);
    expect(toolchainPlan([ready("supabase"), { id: "docker", state: "permission" }])).toEqual(["docker-grant"]);
    expect(toolchainPlan([ready("supabase"), { id: "docker", state: "missing" }])).toEqual(["docker"]);
  });

  // MIN-1161: a Docker that answers slowly is waited for, never installed again.
  it("starts an unresponsive Docker rather than installing it", () => {
    expect(toolchainPlan([ready("supabase"), { id: "docker", state: "unresponsive" }])).toEqual(["docker-start"]);
  });
});

describe("managed tool sources", () => {
  it("pins the same Supabase CLI as the release workflow", () => {
    const workflow = readFileSync(".github/workflows/promote-production.yml", "utf8");
    expect(workflow).toContain(`SUPABASE_CLI_VERSION: "${MANAGED_SUPABASE_CLI_VERSION}"`);
  });

  it("has a digest for every platform the app ships on, and downloads from the CLI's own releases", () => {
    for (const [platform, arch] of [["darwin", "arm64"], ["darwin", "x64"], ["linux", "x64"], ["linux", "arm64"], ["win32", "x64"], ["win32", "arm64"]] as const) {
      const asset = supabaseCliAsset(platform, arch);
      expect(asset, `${platform}-${arch}`).not.toBeNull();
      expect(asset!.sha256).toMatch(/^[0-9a-f]{64}$/);
      expect(asset!.url.startsWith(`https://github.com/supabase/cli/releases/download/v${MANAGED_SUPABASE_CLI_VERSION}/`)).toBe(true);
    }
    expect(supabaseCliAsset("win32", "x64")?.executable).toBe("supabase.exe");
    expect(supabaseCliAsset("darwin", "arm64")?.url).toContain("_darwin_arm64.tar.gz");
    expect(supabaseCliAsset("freebsd", "x64")).toBeNull();
    expect(Object.keys(SUPABASE_CLI_SHA256)).toHaveLength(6);
  });

  it("downloads Docker Desktop for macOS and Windows only, and trusts Docker's signing team", () => {
    expect(dockerDesktopUrl("darwin", "arm64")).toBe("https://desktop.docker.com/mac/main/arm64/Docker.dmg");
    expect(dockerDesktopUrl("win32", "x64")).toBe("https://desktop.docker.com/win/main/amd64/Docker%20Desktop%20Installer.exe");
    expect(dockerDesktopUrl("linux", "x64")).toBeNull();
    expect(signedByDocker("Identifier=com.docker.docker\nTeamIdentifier=9BNSXJN65R\n")).toBe(true);
    expect(signedByDocker("TeamIdentifier=ABCDE12345\nComment=9BNSXJN65R")).toBe(false);
    // The team alone could be self-declared: the chain must lead to Apple.
    expect(DOCKER_CODE_REQUIREMENT).toBe('anchor apple generic and certificate leaf[subject.OU] = "9BNSXJN65R"');
  });
});

describe("toolchain on this computer", () => {
  it("puts the managed Supabase CLI and Docker Desktop's CLI on PATH", () => {
    expect(toolchainPathEntries("darwin", "/Users/c/Library/Application Support/minddy/toolchain", "/Users/c")).toEqual([
      `/Users/c/Library/Application Support/minddy/toolchain/supabase/${MANAGED_SUPABASE_CLI_VERSION}`,
      "/Applications/Docker.app/Contents/Resources/bin",
      "/Users/c/.docker/bin",
    ]);
    expect(toolchainPathEntries("win32", "C:\\Users\\c\\AppData\\Roaming\\minddy\\toolchain", "C:\\Users\\c")).toEqual([
      `C:\\Users\\c\\AppData\\Roaming\\minddy\\toolchain\\supabase\\${MANAGED_SUPABASE_CLI_VERSION}`,
      "C:\\Program Files\\Docker\\Docker\\resources\\bin",
    ]);
    expect(toolchainPathEntries("linux", "/home/c/.config/minddy/toolchain", "/home/c")).toHaveLength(1);
  });

  it("keeps Docker's and Homebrew's folders reachable when the login shell did not answer", () => {
    expect(toolchainPathFallbacks("darwin")).toEqual(["/usr/local/bin", "/opt/homebrew/bin"]);
    expect(toolchainPathFallbacks("win32")).toEqual([]);
  });

  it("asks once for root on Linux, quoting the person's names", () => {
    const script = linuxPrivilegedScript({ docker: true, user: "o'neil", dockerScript: "/tmp/minddy install/get-docker.sh" });
    expect(script).toContain(`sh '/tmp/minddy install/get-docker.sh'`);
    expect(script).toContain("systemctl enable --now docker");
    expect(script).toContain(`usermod -aG docker 'o'"'"'neil'`);
    // An unreachable daemon is most often a missing group: start AND join it.
    expect(linuxPrivilegedScript({ docker: false, user: "c", dockerScript: "" })).toBe(
      "set -e\nsystemctl enable --now docker\nusermod -aG docker 'c'\n",
    );
  });

  it("starts Docker Desktop for Linux without the system prompt, whose script would fail on it", () => {
    // Docker Engine: one prompt installs, upgrades, starts and grants.
    for (const action of ["docker", "docker-start", "docker-upgrade", "docker-grant"] as const) {
      expect(linuxDockerRoute(action, { state: "stopped", dockerDesktop: false })).toBe("privileged");
    }
    // Docker Desktop has no `docker.service` to enable and no `docker` group.
    expect(linuxDockerRoute("docker-start", { state: "stopped", dockerDesktop: true })).toBe("start");
    expect(linuxDockerRoute("docker", { state: "stopped", dockerDesktop: true })).toBe("start");
    // Slow to answer: time, not a password, whichever Docker it is.
    expect(linuxDockerRoute("docker-start", { state: "unresponsive", dockerDesktop: false })).toBe("wait");
    expect(linuxDockerRoute("docker-start", { state: "unresponsive", dockerDesktop: true })).toBe("wait");
  });

  it("announces the steps each action runs (MIN-1297)", () => {
    expect(toolchainSteps("docker", "darwin")).toEqual(["docker-download", "docker-verify", "docker-install", "docker-start"]);
    // Docker's Linux script has no signature of its own to check.
    expect(toolchainSteps("docker", "linux")).toEqual(["docker-download", "docker-install", "docker-start"]);
    expect(toolchainSteps("docker-grant", "linux")).toEqual(["docker-grant", "docker-start"]);
    expect(toolchainSteps("supabase", "win32")).toEqual(["cli-download"]);
  });
});

describe("the system's own consent (MIN-1297)", () => {
  it("says why macOS asks for the password, and when it was accepted", () => {
    const command = authorizedCommand("/tmp/it's here", "/bin/true");
    expect(command).toBe(`/usr/bin/touch '/tmp/it'"'"'s here' && /bin/true`);
    expect(administratorScript('echo "a"', 'minddy "needs" it')).toBe(
      'do shell script "echo \\"a\\"" with prompt "minddy \\"needs\\" it" with administrator privileges',
    );
    expect(administratorScript("x", undefined)).toBe('do shell script "x" with administrator privileges');
  });

  it("tells a refusal from a failure on each system", () => {
    expect(promptDeclined("darwin", { code: 1, output: "execution error: User canceled. (-128)" })).toBe(true);
    expect(promptDeclined("darwin", { code: 1, output: "execution error: installer failed (1)" })).toBe(false);
    expect(promptDeclined("win32", { code: 1223, output: "" })).toBe(true);
    expect(promptDeclined("win32", { code: 1, output: "" })).toBe(false);
    expect(promptDeclined("linux", { code: 126, output: "" })).toBe(true);
    expect(promptDeclined("linux", { code: 127, output: "" })).toBe(false);
  });

  it("waits for the Windows installer's own process and returns its code", () => {
    const script = windowsInstallerScript("C:\\Users\\o'neil\\Docker Desktop Installer.exe");
    expect(script).toContain("-PassThru");
    expect(script).not.toMatch(/-Wait\b/);
    expect(script).toContain("o''neil");
    expect(windowsInstallerSucceeded(0)).toBe(true);
    expect(windowsInstallerSucceeded(3010)).toBe(true);
    expect(windowsInstallerSucceeded(1)).toBe(false);
    expect(windowsInstallerSucceeded(null)).toBe(false);
  });
});
