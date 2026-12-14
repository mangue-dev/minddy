import { describe, expect, it } from "vitest";

import compatibility from "@/deploy/self-hosted/compatibility.json";
import {
  DOCKER_ENGINE_MINIMUM,
  classifyDockerFailure,
  describeDockerProbe,
  dockerAction,
  dockerDesktopRunning,
  dockerSettingsFile,
  dockerStartCommands,
  dockerStateProblem,
  evaluateDocker,
  problemFix,
  versionAtLeast,
  withQuietDockerSettings,
} from "./local-docker";
import { INSTALL_MESSAGE_CODES } from "./local-installer";

describe("Docker on this computer (MIN-1147)", () => {
  it("asks for the engine the self-hosted releases require", () => {
    const minimums = new Set(compatibility.entries.map((entry) => entry.containerRuntime.dockerEngineMinimum));
    expect([...minimums]).toEqual([DOCKER_ENGINE_MINIMUM]);
  });

  it("compares versions by major, minor and patch", () => {
    expect(versionAtLeast("27.0.0", "27.0.0")).toBe(true);
    expect(versionAtLeast("28.1.1", "27.0.0")).toBe(true);
    expect(versionAtLeast("26.9.9", "27.0.0")).toBe(false);
    expect(versionAtLeast("27.1", "27.0.5")).toBe(true);
  });

  it("tells each state apart from `docker version`", () => {
    expect(evaluateDocker({ ok: false, stdout: "", output: "", failure: "not-found" })).toEqual({ state: "missing" });
    expect(evaluateDocker({ ok: false, stdout: "28.1.1|", output: "Cannot connect to the Docker daemon" })).toEqual({
      state: "stopped",
      version: "28.1.1",
    });
    expect(
      evaluateDocker({ ok: false, stdout: "28.1.1|", output: "permission denied while trying to connect to the Docker daemon socket" }).state,
    ).toBe("permission");
    expect(evaluateDocker({ ok: true, stdout: "26.1.0|26.1.0" })).toEqual({ state: "outdated", version: "26.1.0" });
    expect(evaluateDocker({ ok: true, stdout: "28.1.1|28.1.1\n" })).toEqual({ state: "ready", version: "28.1.1" });
  });

  // MIN-1161: Docker Desktop that was starting, killed at the probe's
  // deadline before printing anything, was read as missing and reinstalled.
  it("never reads an installed or slow Docker as missing", () => {
    expect(evaluateDocker({ ok: false, stdout: "", output: "", failure: "timeout" })).toEqual({ state: "unresponsive" });
    expect(evaluateDocker({ ok: false, stdout: "", output: "", failure: "timeout", installed: true })).toEqual({ state: "unresponsive" });
    expect(evaluateDocker({ ok: false, stdout: "28.1.1|", output: "", failure: "timeout" })).toEqual({
      state: "unresponsive",
      version: "28.1.1",
    });
    // Docker.app without its client on PATH: there, so started, not installed.
    expect(evaluateDocker({ ok: false, stdout: "", output: "", failure: "not-found", installed: true })).toEqual({ state: "stopped" });
    // The client ran and failed without a word: the engine is away, not the client.
    expect(evaluateDocker({ ok: false, stdout: "", output: "", code: 1 })).toEqual({ state: "stopped" });
    // A slow but present engine that answers in time is read as usual.
    expect(evaluateDocker({ ok: true, stdout: "28.1.1|28.1.1", installed: true })).toEqual({ state: "ready", version: "28.1.1" });
  });

  it("logs what the probe saw and what the app concluded", () => {
    const probe = { ok: false, stdout: "", output: "", failure: "timeout" as const, installed: true };
    expect(describeDockerProbe(probe, evaluateDocker(probe), "4.102.0")).toBe(
      "docker probe: timed out, Docker Desktop 4.102.0 -> unresponsive",
    );
    const refused = { ok: false, stdout: "28.1.1|", output: "28.1.1|\nCannot connect to the Docker daemon", code: 1 };
    expect(describeDockerProbe(refused, evaluateDocker(refused))).toBe(
      "docker probe: exit 1, no Docker Desktop -> stopped (28.1.1); output: 28.1.1| / Cannot connect to the Docker daemon",
    );
  });

  it("offers one action per state, and a message for every state the instance cannot start in", () => {
    expect(dockerAction("ready")).toBe("none");
    expect(dockerAction("missing")).toBe("install");
    expect(dockerAction("stopped")).toBe("start");
    expect(dockerAction("unresponsive")).toBe("start");
    expect(dockerAction("outdated")).toBe("upgrade");
    expect(dockerAction("permission")).toBe("grant");
    expect(dockerStateProblem("ready")).toBeNull();
    for (const state of ["missing", "stopped", "unresponsive", "permission", "outdated"] as const) {
      expect(INSTALL_MESSAGE_CODES).toContain(dockerStateProblem(state));
    }
  });

  it("recognizes the failures it can explain, and leaves the rest as they were printed", () => {
    expect(classifyDockerFailure("write /var/lib/docker/tmp: no space left on device")).toBe("dockerDiskFull");
    expect(classifyDockerFailure("Bind for 127.0.0.1:54321 failed: port is already allocated")).toBe("dockerPortBusy");
    expect(classifyDockerFailure("WSL 2 installation is incomplete.")).toBe("dockerWslMissing");
    expect(classifyDockerFailure("Cannot connect to the Docker daemon at unix:///var/run/docker.sock")).toBe("dockerStopped");
    expect(classifyDockerFailure("Error response from daemon: manifest unknown")).toBe("dockerPullFailed");
    expect(classifyDockerFailure("permission denied while trying to connect to the Docker daemon socket at unix:///var/run/docker.sock")).toBe("dockerPermission");
    expect(classifyDockerFailure("ERROR: relation \"issues\" does not exist")).toBeNull();
    for (const problem of ["dockerStopped", "dockerDiskFull", "dockerWslMissing", "dockerPortBusy", "dockerPermission", "dockerOutdated", "dockerPullFailed"] as const) {
      expect(INSTALL_MESSAGE_CODES).toContain(problem);
    }
    // Disk space is the person's to free: no button pretends to fix it.
    expect(problemFix("dockerDiskFull")).toBeNull();
    expect(problemFix("dockerStopped")).toBe("start");
  });

  it("starts Docker in the background, and asks for root on Linux only as a last resort", () => {
    // Not running: opened hidden, `docker desktop start` only as a fallback.
    expect(dockerStartCommands("darwin")[0]).toEqual(["open", "--background", "--hide", "-a", "Docker"]);
    expect(dockerStartCommands("darwin").at(-1)).toEqual(["docker", "desktop", "start", "--detach"]);
    expect(dockerStartCommands("win32")[0]).toContain("--minimized");
    // Opening a Docker Desktop that runs shows its dashboard: only its CLI then.
    expect(dockerStartCommands("darwin", { running: true })).toEqual([["docker", "desktop", "start", "--detach"]]);
    expect(dockerStartCommands("win32", { running: true })).toEqual([["docker", "desktop", "start", "--detach"]]);
    const linux = dockerStartCommands("linux");
    expect(linux.at(-1)?.[0]).toBe("pkexec");
    expect(linux.slice(0, -1).some((command) => command[0] === "pkexec")).toBe(false);
  });

  it("tells a running Docker Desktop from its process list", () => {
    expect(dockerDesktopRunning("darwin", { ok: true, stdout: "16970\n" })).toBe(true);
    expect(dockerDesktopRunning("darwin", { ok: false, stdout: "" })).toBe(false);
    expect(dockerDesktopRunning("win32", { ok: true, stdout: "com.docker.backend.exe  4242 Console  1  52,000 K" })).toBe(true);
    expect(dockerDesktopRunning("win32", { ok: true, stdout: "INFO: No tasks are running which match the specified criteria." })).toBe(false);
  });

  it("turns Docker Desktop's dashboard at startup off only where the person never chose", () => {
    expect(dockerSettingsFile("darwin", "/Users/c")).toBe("/Users/c/Library/Group Containers/group.com.docker/settings-store.json");
    expect(dockerSettingsFile("win32", "C:\\Users\\c", "C:\\Users\\c\\AppData\\Roaming")).toBe(
      "C:\\Users\\c\\AppData\\Roaming\\Docker\\settings-store.json",
    );
    expect(JSON.parse(withQuietDockerSettings(null)!)).toEqual({ OpenUIOnStartupDisabled: true, DisplayedOnboarding: true });
    expect(JSON.parse(withQuietDockerSettings('{"AutoStart":false,"DisplayedOnboarding":true}')!)).toEqual({
      AutoStart: false,
      DisplayedOnboarding: true,
      OpenUIOnStartupDisabled: true,
    });
    // A choice already made stays, and nothing is rewritten.
    expect(withQuietDockerSettings('{"OpenUIOnStartupDisabled":false,"DisplayedOnboarding":false}')).toBeNull();
    // A file the app cannot read is left as it is.
    expect(withQuietDockerSettings("{not json")).toBeNull();
    expect(withQuietDockerSettings("[]")).toBeNull();
  });
});
