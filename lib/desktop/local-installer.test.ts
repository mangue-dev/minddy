import { describe, expect, it } from "vitest";

import {
  LOCAL_INSTALL_STAGES,
  awaitsPerson,
  evaluatePrerequisite,
  windowsProgramFile,
  findWindowsExecutable,
  installStages,
  installerCommand,
  kitProblemCode,
  lastOutputLine,
  loginShellPathProbe,
  pageMessage,
  stoppedByPerson,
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

  it("tells a missing, stopped, slow, refused, old and ready Docker apart", () => {
    expect(evaluatePrerequisite("docker", { ok: false, stdout: "", output: "", failure: "not-found" }).state).toBe("missing");
    expect(evaluatePrerequisite("docker", { ok: false, stdout: "", output: "", failure: "not-found", installed: true }).state).toBe("stopped");
    expect(evaluatePrerequisite("docker", { ok: false, stdout: "", output: "", failure: "timeout" })).toEqual({ id: "docker", state: "unresponsive" });
    expect(
      evaluatePrerequisite("docker", { ok: false, stdout: "28.1.1|", output: "Cannot connect to the Docker daemon at unix:///var/run/docker.sock" }),
    ).toMatchObject({ state: "stopped" });
    expect(evaluatePrerequisite("docker", { ok: true, stdout: "28.1.1|28.1.1" })).toEqual({ id: "docker", state: "ready", version: "28.1.1" });
    expect(evaluatePrerequisite("docker", { ok: true, stdout: "24.0.7|24.0.7" }).state).toBe("outdated");
  });
});

describe("a program named by its full path on Windows (MIN-1281)", () => {
  const found = (file: string, ...files: string[]) => windowsProgramFile(file, (candidate) => files.includes(candidate));

  it("is the file Windows can start, not the script npm leaves beside it", () => {
    expect(found("C:\\npm\\qwen", "C:\\npm\\qwen", "C:\\npm\\qwen.cmd")).toBe("C:\\npm\\qwen.cmd");
    expect(found("C:\\npm\\qwen.CMD", "C:\\npm\\qwen.CMD")).toBe("C:\\npm\\qwen.CMD");
    expect(found("C:\\npm\\qwen", "C:\\npm\\qwen")).toBeNull();
  });
});

describe("local installer steps", () => {
  it("groups every step under four stages (MIN-1297)", () => {
    expect(LOCAL_INSTALL_STAGES.map((stage) => stage.id)).toEqual(["docker", "server", "database", "open"]);
    expect(installStages({}).map((stage) => stage.state)).toEqual(["running", "pending", "pending", "pending"]);
  });

  it("lists the tool steps only once announced, and follows the stage under way", () => {
    const stages = installStages({
      "docker-start": { step: "docker-start", state: "done" },
      "cli-download": { step: "cli-download", state: "pending" },
      "server-download": { step: "server-download", state: "running" },
    });
    expect(stages.map((stage) => stage.state)).toEqual(["done", "running", "pending", "pending"]);
    expect(stages[0].steps).toEqual(["docker-start"]);
    expect(stages[2].steps).toEqual(["cli-download", "database-download", "database-configure"]);
  });

  it("counts Docker as done when it was ready from the start", () => {
    const stages = installStages({ "server-download": { step: "server-download", state: "running" } });
    expect(stages[0]).toEqual({ id: "docker", state: "done", steps: [] });
  });

  it("marks the stage of a failed step", () => {
    const stages = installStages({
      "server-download": { step: "server-download", state: "done" },
      "database-download": { step: "database-download", state: "failed" },
    });
    expect(stages.map((stage) => stage.state)).toEqual(["done", "done", "failed", "pending"]);
  });

  it("tells a window waiting for the person, and their refusal, from a failure", () => {
    expect(awaitsPerson({ code: "systemPasswordPrompt" })).toBe(true);
    expect(awaitsPerson({ code: "dockerWaiting" })).toBe(false);
    expect(stoppedByPerson({ code: "authorizationDeclined" })).toBe(true);
    expect(stoppedByPerson({ code: "installCanceled" })).toBe(true);
    expect(stoppedByPerson({ code: "dockerInstallFailed" })).toBe(false);
    expect(stoppedByPerson(null)).toBe(false);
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

  it("runs tools directly, with no shell, on every platform", () => {
    expect(installerCommand("darwin", ["supabase", "stop", "/Users/some one/minddy"])).toEqual({
      command: "supabase",
      args: ["stop", "/Users/some one/minddy"],
    });
    // The server's health command and the scheduler's script hold quotes,
    // `!` and newlines: they reach `docker` as they are.
    const health = 'node -e "fetch(\'http://127.0.0.1:3000/api/health\').then((r) => process.exit(r.ok ? 0 : 1))"';
    const script = 'const ok = !process.env.X;\nconsole.log("50% done");';
    const windows = installerCommand("win32", ["docker", "run", "--health-cmd", health, "--eval", script], (name) =>
      name === "docker" ? "C:\\Program Files\\Docker\\Docker\\resources\\bin\\docker.exe" : null,
    );
    expect(windows).toEqual({
      command: "C:\\Program Files\\Docker\\Docker\\resources\\bin\\docker.exe",
      args: ["run", "--health-cmd", health, "--eval", script],
    });
  });

  it("finds a Windows executable on absolute PATH folders only", () => {
    const files = new Set(["C:\\tools\\supabase.exe", "D:\\bin\\docker.exe"]);
    const isFile = (candidate: string) => files.has(candidate);
    const pathValue = '.;bin;"C:\\tools\\";D:\\bin';
    expect(findWindowsExecutable("supabase", pathValue, isFile)).toBe("C:\\tools\\supabase.exe");
    expect(findWindowsExecutable("docker", pathValue, isFile)).toBe("D:\\bin\\docker.exe");
    // A relative entry would resolve against the working folder.
    expect(findWindowsExecutable("supabase", ".;bin", () => true)).toBeNull();
    expect(findWindowsExecutable("git", pathValue, isFile)).toBeNull();
  });

  it("keeps the last readable output line, without colours and bounded", () => {
    expect(lastOutputLine("first\n\u001b[32mProgress: resolved 10\u001b[39m\n\n")).toBe("Progress: resolved 10");
    expect(lastOutputLine("\n  \n")).toBeUndefined();
    expect(lastOutputLine("x".repeat(400), 20)).toHaveLength(20);
  });
});

describe("what the page shows (MIN-1162)", () => {
  it("names a situation the kit marks with a catalog code, and only a catalog code", () => {
    expect(kitProblemCode("Supabase bootstrap failed: … stopped. [minddy:localStackExposed]\n")).toBe("localStackExposed");
    expect(kitProblemCode("[minddy:notACode]")).toBeNull();
    expect(kitProblemCode("Error: port is already allocated")).toBeNull();
  });

  it("turns a printed line into nothing while running, and into a catalog failure when it failed", () => {
    expect(pageMessage({ code: "dockerWaiting" }, false)).toEqual({ code: "dockerWaiting" });
    expect(pageMessage({ text: "→ supabase start" }, false)).toBeUndefined();
    expect(pageMessage({ text: "exit status 1" }, true)).toEqual({ code: "localStartFailed" });
    expect(pageMessage(undefined, true)).toBeUndefined();
  });
});
