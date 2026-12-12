import { describe, expect, it } from "vitest";

import compatibility from "@/deploy/self-hosted/compatibility.json";
import {
  DOCKER_ENGINE_MINIMUM,
  classifyDockerFailure,
  dockerAction,
  dockerStartCommands,
  dockerStateProblem,
  evaluateDocker,
  problemFix,
  versionAtLeast,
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
    expect(evaluateDocker({ ok: false, stdout: "", output: "docker: command not found" })).toEqual({ state: "missing" });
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

  it("offers one action per state, and a message for every state the instance cannot start in", () => {
    expect(dockerAction("ready")).toBe("none");
    expect(dockerAction("missing")).toBe("install");
    expect(dockerAction("stopped")).toBe("start");
    expect(dockerAction("outdated")).toBe("upgrade");
    expect(dockerAction("permission")).toBe("grant");
    expect(dockerStateProblem("ready")).toBeNull();
    for (const state of ["missing", "stopped", "permission", "outdated"] as const) {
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
    expect(dockerStartCommands("darwin")[0]).toEqual(["docker", "desktop", "start", "--detach"]);
    expect(dockerStartCommands("win32").at(-1)).toContain("--minimized");
    const linux = dockerStartCommands("linux");
    expect(linux.at(-1)?.[0]).toBe("pkexec");
    expect(linux.slice(0, -1).some((command) => command[0] === "pkexec")).toBe(false);
  });
});
