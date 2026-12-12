import { describe, expect, it } from "vitest";

import {
  LOCAL_INSTALL_STEPS,
  evaluatePrerequisite,
  installerCommand,
  lastOutputLine,
  loginShellPathProbe,
  withAdminEmail,
  withConfigOverrides,
  withLocalOwnerAdmin,
} from "./local-installer";
import { MANAGED_SUPABASE_CLI_VERSION } from "./local-toolchain";

describe("local installer prerequisites", () => {
  it("accepts only the pinned Supabase CLI, and replaces any other", () => {
    expect(evaluatePrerequisite("supabase", { ok: false, stdout: "" })).toEqual({ id: "supabase", state: "missing" });
    expect(evaluatePrerequisite("supabase", { ok: true, stdout: `${MANAGED_SUPABASE_CLI_VERSION}\n` }).state).toBe("ready");
    expect(evaluatePrerequisite("supabase", { ok: true, stdout: "2.90.0\n" })).toEqual({
      id: "supabase",
      state: "outdated",
      version: "2.90.0",
    });
  });

  it("tells a missing, stopped, refused, old and ready Docker apart", () => {
    expect(evaluatePrerequisite("docker", { ok: false, stdout: "", output: "docker: command not found" }).state).toBe("missing");
    expect(
      evaluatePrerequisite("docker", { ok: false, stdout: "28.1.1|", output: "Cannot connect to the Docker daemon at unix:///var/run/docker.sock" }),
    ).toMatchObject({ state: "stopped" });
    expect(evaluatePrerequisite("docker", { ok: true, stdout: "28.1.1|28.1.1" })).toEqual({ id: "docker", state: "ready", version: "28.1.1" });
    expect(evaluatePrerequisite("docker", { ok: true, stdout: "24.0.7|24.0.7" }).state).toBe("outdated");
  });
});

describe("local installer steps", () => {
  it("downloads the image, configures, prepares, starts and signs in, with no folder to choose", () => {
    expect(LOCAL_INSTALL_STEPS).toEqual(["image", "configure", "prepare", "start", "account"]);
  });

  it("records the instance's administrator once", () => {
    expect(withAdminEmail("", "owner@local.minddy.app")).toBe("ADMIN_EMAILS=owner@local.minddy.app\n");
    expect(withAdminEmail("A=1\nADMIN_EMAILS=old@example.com\nB=2\n", " owner@local.minddy.app ")).toBe(
      "A=1\nADMIN_EMAILS=owner@local.minddy.app\nB=2\n",
    );
  });
});

describe("instance variables from the admin dashboard (MIN-847)", () => {
  it("turns the overrides on for the instance it installs", () => {
    expect(withConfigOverrides("ADMIN_EMAILS=owner@local.minddy.app\n")).toBe(
      "ADMIN_EMAILS=owner@local.minddy.app\nMINDDY_CONFIG_OVERRIDES=1\n",
    );
  });

  it("keeps a choice already written in the file", () => {
    expect(withConfigOverrides("MINDDY_CONFIG_OVERRIDES=0\n")).toBe("MINDDY_CONFIG_OVERRIDES=0\n");
    expect(withConfigOverrides("MINDDY_CONFIG_OVERRIDES=\n")).toBe("MINDDY_CONFIG_OVERRIDES=1\n");
  });
});

describe("the local owner's admin access (MIN-857)", () => {
  it("marks the instance it installs", () => {
    expect(withLocalOwnerAdmin("ADMIN_EMAILS=owner@local.minddy.app\n")).toBe(
      "ADMIN_EMAILS=owner@local.minddy.app\nMINDDY_LOCAL_OWNER_ADMIN=1\n",
    );
    expect(withLocalOwnerAdmin(withLocalOwnerAdmin(""))).toBe("MINDDY_LOCAL_OWNER_ADMIN=1\n");
  });

  it("keeps a choice already written in the file", () => {
    expect(withLocalOwnerAdmin("MINDDY_LOCAL_OWNER_ADMIN=0\n")).toBe("MINDDY_LOCAL_OWNER_ADMIN=0\n");
  });
});

describe("local installer processes", () => {
  it("asks the login shell for PATH on macOS and Linux only", () => {
    expect(loginShellPathProbe("darwin")).toEqual({ command: "/bin/zsh", args: ["-lc", 'printf "%s" "$PATH"'] });
    expect(loginShellPathProbe("linux", "/usr/bin/fish")?.command).toBe("/usr/bin/fish");
    expect(loginShellPathProbe("win32")).toBeNull();
  });

  it("runs tools directly on POSIX and quotes them for cmd.exe on Windows", () => {
    expect(installerCommand("darwin", ["supabase", "stop", "/Users/some one/minddy"])).toEqual({
      command: "supabase",
      args: ["stop", "/Users/some one/minddy"],
    });
    const windows = installerCommand("win32", ["git", "clone", "C:\\Users\\some one\\minddy"]);
    expect(windows.command).toBe("cmd.exe");
    expect(windows.windowsVerbatimArguments).toBe(true);
    expect(windows.args.at(-1)).toBe('"git clone "C:\\Users\\some one\\minddy""');
  });

  it("refuses on Windows an argument cmd.exe would still interpret", () => {
    for (const folder of ["C:\\Users\\%USERPROFILE%\\minddy", 'C:\\a"&calc&"', "C:\\Users\\wow!\\minddy"]) {
      expect(() => installerCommand("win32", ["git", "clone", folder])).toThrow(/cannot be used on Windows/);
    }
    // POSIX runs without a shell: the same names are plain arguments.
    expect(installerCommand("linux", ["git", "clone", "/tmp/50%!"]).args.at(-1)).toBe("/tmp/50%!");
  });

  it("keeps the last readable output line, without colours and bounded", () => {
    expect(lastOutputLine("first\n\u001b[32mProgress: resolved 10\u001b[39m\n\n")).toBe("Progress: resolved 10");
    expect(lastOutputLine("\n  \n")).toBeUndefined();
    expect(lastOutputLine("x".repeat(400), 20)).toHaveLength(20);
  });
});
