import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { shortCode } from "@/lib/app-urls";
import { codeRepoPath } from "@/lib/code-agent/engine/repo-store";
import { RUNNER_VERSION_HEADER } from "@/lib/code-agent/runner-protocol";
import { RunnerApi, RunnerOutdatedError, RunnerRevokedError, pairRunner } from "./api";
import { createRunnerMachine } from "./engine";
import { parseCredentials, readCredentials, windowsAclArguments, writeCredentials } from "./credentials";
import { runnerPaths } from "./paths";
import { cloneAttempts, ensureRepository, parseRemote } from "./repos";
import { launchdPlist, macosStartNote, systemdUnit, windowsAccount, windowsLauncher, windowsStartupTask } from "./service";
import { holdRunnerLock, runnerLockAddress } from "./single-instance";
import { npmPrefixOf } from "./update";

const DEVICE = "6f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a4b";
const PROJECT = "0b1c2d3e-4f50-4617-8829-3a4b5c6d7e8f";
const TOKEN = `mdr_${"A".repeat(43)}`;

describe("runner paths (MIN-1212)", () => {
  it("keeps settings under XDG on Linux and macOS, APPDATA on Windows", () => {
    expect(runnerPaths({}, "linux", "/home/ada")).toEqual({
      config: "/home/ada/.config/minddy-runner",
      credentials: "/home/ada/.config/minddy-runner/credentials.json",
      log: "/home/ada/.config/minddy-runner/runner.log",
      repositories: "/home/ada/minddy",
    });
    expect(runnerPaths({ XDG_CONFIG_HOME: "/srv/conf" }, "darwin", "/Users/ada").config).toBe("/srv/conf/minddy-runner");
    const windows = runnerPaths({ APPDATA: "C:\\Users\\ada\\AppData\\Roaming", USERPROFILE: "C:\\Users\\ada" }, "win32", "C:\\Users\\ada");
    expect(windows.credentials).toBe("C:\\Users\\ada\\AppData\\Roaming\\minddy-runner\\credentials.json");
    expect(windows.repositories).toBe("C:\\Users\\ada\\minddy");
  });
});

describe("runner credentials (MIN-1212)", () => {
  let dir: string;
  beforeEach(() => {
    dir = mkdtempSync(path.join(os.tmpdir(), "minddy-runner-"));
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it("reads back what it wrote, readable by the account only", () => {
    const file = path.join(dir, "conf", "credentials.json");
    writeCredentials(file, { origin: "https://minddy.example.com", deviceId: DEVICE, token: TOKEN });
    expect(readCredentials(file)).toEqual({ origin: "https://minddy.example.com", deviceId: DEVICE, token: TOKEN });
    if (process.platform !== "win32") expect(statSync(file).mode & 0o777).toBe(0o600);
  });

  it("refuses a malformed token, device or server", () => {
    const valid = { origin: "https://minddy.example.com", deviceId: DEVICE, token: TOKEN };
    expect(parseCredentials(JSON.stringify(valid))).toEqual(valid);
    expect(parseCredentials(JSON.stringify({ ...valid, token: "mdr_short" }))).toBeNull();
    expect(parseCredentials(JSON.stringify({ ...valid, deviceId: "laptop" }))).toBeNull();
    expect(parseCredentials(JSON.stringify({ ...valid, origin: "not a url" }))).toBeNull();
    expect(parseCredentials("{")).toBeNull();
  });

  it("grants the file to the account and SYSTEM by SID, whatever the Windows language", () => {
    expect(windowsAclArguments("C:\\conf\\credentials.json", "S-1-5-21-1-2-3-1001")).toEqual([
      "C:\\conf\\credentials.json", "/inheritance:r", "/grant:r", "*S-1-5-21-1-2-3-1001:F", "*S-1-5-18:F",
    ]);
  });
});

describe("runner API client (MIN-1212)", () => {
  function api(fetchImpl: typeof fetch) {
    return new RunnerApi({ origin: "https://minddy.example.com", token: TOKEN, deviceId: DEVICE, version: "0.50.0", fetch: fetchImpl });
  }

  it("sends the token and version to its own instance, never follows a redirect", async () => {
    const fetchImpl = vi.fn(async () => Response.json({ ok: true, latest: "0.51.0" }));
    expect(await api(fetchImpl as typeof fetch).heartbeat({ clis: ["claude"], platform: "linux", version: "0.50.0", clones: true }))
      .toEqual({ latest: "0.51.0" });
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`https://minddy.example.com/api/code-devices/${DEVICE}`);
    expect(init.redirect).toBe("error");
    expect(init.headers).toMatchObject({ Authorization: `Bearer ${TOKEN}`, [RUNNER_VERSION_HEADER]: "0.50.0" });
  });

  it("refuses to send the token to another server", async () => {
    const fetchImpl = vi.fn();
    await expect(api(fetchImpl as unknown as typeof fetch).post("https://elsewhere.example.com/api/x", {})).rejects.toThrow(/another server/);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("tells an outdated runner from a removed one", async () => {
    const outdated = api(async () => Response.json({ error: "runner_outdated", minimum: "0.52.0", latest: "0.53.0" }, { status: 426 }));
    await expect(outdated.claim(1)).rejects.toBeInstanceOf(RunnerOutdatedError);
    const revoked = api(async () => Response.json({ error: "Unauthorized" }, { status: 401 }));
    await expect(revoked.claim(1)).rejects.toBeInstanceOf(RunnerRevokedError);
  });

  it("reads a project with no linked repository as null", async () => {
    expect(await api(async () => new Response(null, { status: 404 })).repository(PROJECT)).toBeNull();
  });

  it("reads a conversation from its first event (MIN-1275)", async () => {
    const fetchImpl = vi.fn(async (_url: string) => Response.json({ session: { id: "s1" }, events: [], nextAfterSeq: null }));
    await api(fetchImpl as unknown as typeof fetch).session("s1");
    expect(fetchImpl.mock.calls[0]![0]).toContain("afterSeq=-1");
  });

  it("signs the machine out of its instance, and says when it could not (MIN-1275)", async () => {
    const answers = async (status: number) => api(async () => Response.json({}, { status })).remove();
    // Removed now, or already: nothing is left there.
    for (const status of [200, 401, 404]) expect(await answers(status)).toBe(true);
    expect(await answers(500)).toBe(false);
    expect(await api(async () => { throw new Error("offline"); }).remove()).toBe(false);
  });

  it("knows a refused token from an instance it cannot reach (MIN-1275)", async () => {
    expect(await api(async () => Response.json({}, { status: 401 })).revoked()).toBe(true);
    expect(await api(async () => { throw new Error("offline"); }).revoked()).toBe(false);
    expect(await api(async () => Response.json({ sessions: [] })).revoked()).toBe(false);
  });

  it("names the account it was paired with, safe to print in a terminal (MIN-1275)", async () => {
    const pair = (account: unknown) => pairRunner("https://minddy.example.com", { code: "ABCD2345", platform: "linux", version: "0.50.0" },
      async () => Response.json({ token: TOKEN, deviceId: DEVICE, account }));
    expect(await pair("Ada (ada@example.com)")).toEqual({ token: TOKEN, deviceId: DEVICE, account: "Ada (ada@example.com)" });
    expect((await pair("Ada\u001b[2K\nEve")).account).toBe("Ada[2KEve");
    expect(await pair(undefined)).toEqual({ token: TOKEN, deviceId: DEVICE });
  });

  it("reports a wrong pairing code plainly", async () => {
    await expect(pairRunner("https://minddy.example.com", { code: "ABCD2345", platform: "linux", version: "0.50.0" },
      async () => new Response(null, { status: 404 }))).rejects.toThrow("invalid_code");
  });
});

describe("runner repositories (MIN-1212)", () => {
  let dir: string;
  let origin: string;
  const git = (cwd: string, ...args: string[]) => execFileSync("git", args, {
    cwd, stdio: "ignore",
    env: { ...process.env, GIT_AUTHOR_NAME: "Test", GIT_AUTHOR_EMAIL: "test@example.com", GIT_COMMITTER_NAME: "Test", GIT_COMMITTER_EMAIL: "test@example.com" },
  });

  beforeEach(() => {
    // The links keep the real path: /var is /private/var on macOS.
    // The long name: Windows may hand out the temp folder by its 8.3 name (RUNNER~1), which git never answers.
    dir = realpathSync.native(mkdtempSync(path.join(os.tmpdir(), "minddy-runner-repos-")));
    origin = path.join(dir, "origin");
    mkdirSync(origin);
    git(origin, "init", "-q", "-b", "main");
    writeFileSync(path.join(origin, "README.md"), "hello\n");
    git(origin, "add", ".");
    git(origin, "commit", "-q", "-m", "init");
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  const deps = (repository: { https: string; ssh: string } | null) => ({
    config: path.join(dir, "config"),
    repositories: path.join(dir, "clones"),
    repository: async () => repository && { fullName: "acme/app", defaultBranch: "main", ...repository },
  });

  it("tries HTTPS without a prompt, then SSH in batch mode", () => {
    const attempts = cloneAttempts({ fullName: "acme/app", defaultBranch: "main", https: "https://github.com/acme/app.git", ssh: "git@github.com:acme/app.git" }, "/tmp/x");
    expect(attempts.map((attempt) => attempt.argv[3])).toEqual(["https://github.com/acme/app.git", "git@github.com:acme/app.git"]);
    expect(attempts[0]!.env.GIT_TERMINAL_PROMPT).toBe("0");
    expect(attempts[1]!.env.GIT_SSH_COMMAND).toContain("BatchMode=yes");
  });

  it("clones once into the project's folder and links it", async () => {
    const outcome = await ensureRepository(PROJECT, deps({ https: path.join(dir, "missing"), ssh: origin }));
    const folder = path.join(dir, "clones", shortCode(PROJECT));
    expect(outcome).toEqual({ ok: true, folder });
    // Git for Windows checks text out with CRLF line endings (core.autocrlf).
    expect(readFileSync(path.join(folder, "README.md"), "utf8")).toMatch(/^hello\r?\n$/);
    expect(codeRepoPath(path.join(dir, "config"), PROJECT)).toBe(folder);
    // Closed to the machine's other accounts (MIN-1275).
    if (process.platform !== "win32") expect(statSync(path.join(dir, "clones")).mode & 0o777).toBe(0o700);
    // Linked: no second clone.
    expect(await ensureRepository(PROJECT, deps(null))).toEqual({ ok: true, folder });
  });

  it("says so when the project links no repository", async () => {
    expect(await ensureRepository(PROJECT, deps(null))).toEqual({ ok: false, reason: "no_repo" });
  });

  it("leaves a folder that is not a clone untouched", async () => {
    const target = path.join(dir, "clones", shortCode(PROJECT));
    mkdirSync(target, { recursive: true });
    writeFileSync(path.join(target, "notes.txt"), "mine\n");
    const outcome = await ensureRepository(PROJECT, deps({ https: origin, ssh: origin }));
    expect(outcome).toMatchObject({ ok: false, reason: "clone_failed" });
    expect(readFileSync(path.join(target, "notes.txt"), "utf8")).toBe("mine\n");
  });

  it("removes what a failed clone left and reports it", async () => {
    const outcome = await ensureRepository(PROJECT, deps({ https: path.join(dir, "nope"), ssh: path.join(dir, "nope-too") }));
    expect(outcome).toMatchObject({ ok: false, reason: "clone_failed" });
    expect(() => statSync(path.join(dir, "clones", shortCode(PROJECT)))).toThrow();
  });

  it("reads GitHub and GitLab remotes in HTTPS and SSH form", () => {
    expect(parseRemote("git@github.com:acme/app.git")).toEqual({ provider: "github", fullName: "acme/app" });
    expect(parseRemote("https://github.com/acme/app")).toEqual({ provider: "github", fullName: "acme/app" });
    expect(parseRemote("https://oauth2:secret@gitlab.com/group/sub/app.git\n")).toEqual({ provider: "gitlab", fullName: "group/sub/app" });
    expect(parseRemote("ssh://git@gitlab.com/group/app.git")).toEqual({ provider: "gitlab", fullName: "group/app" });
    expect(parseRemote("https://bitbucket.org/acme/app.git")).toBeNull();
  });
});

describe("runner service (MIN-1212)", () => {
  const target = { node: "/opt/node/bin/node", script: "/home/ada/.local/share/minddy-runner/lib/node_modules/minddy-runner/dist/minddy-runner.mjs", pathEnv: "/usr/local/bin:/usr/bin" };

  it("restarts on failure under systemd, with the installing shell's PATH", () => {
    const unit = systemdUnit(target);
    expect(unit).toContain(`ExecStart="${target.node}" "${target.script}" start`);
    expect(unit).toContain("Restart=on-failure");
    expect(unit).toContain('Environment="PATH=/usr/local/bin:/usr/bin"');
  });

  it("keeps the LaunchAgent alive unless the runner ends on purpose", () => {
    const plist = launchdPlist({ ...target, pathEnv: "/a&b" });
    expect(plist).toContain("<key>SuccessfulExit</key><false/>");
    expect(plist).toContain("<string>/a&amp;b</string>");
  });

  it("starts the runner hidden on Windows", () => {
    expect(windowsLauncher({ node: "C:\\node\\node.exe", script: "C:\\r\\minddy-runner.mjs", pathEnv: "" }))
      .toContain('Run """C:\\node\\node.exe"" ""C:\\r\\minddy-runner.mjs"" start", 0, False');
  });

  it("tells a Mac's owner what starts the runner with the Mac", () => {
    expect(macosStartNote({ fileVault: false, autoLoginUser: "ada", user: "ada" })).toBe("The runner starts with the Mac: it logs this account in by itself.");
    expect(macosStartNote({ fileVault: false, autoLoginUser: "bob", user: "ada" })).toContain("turn on automatic login");
    expect(macosStartNote({ fileVault: true, autoLoginUser: null, user: "ada" })).toContain("asks for the disk password");
  });

  it("starts with Windows under this account, without its password, and never times out", () => {
    const account = windowsAccount({ USERDOMAIN: "LEPC", USERNAME: "ada" });
    expect(account).toBe("LEPC\\ada");
    const task = windowsStartupTask({ node: "C:\\Program Files\\nodejs\\node.exe", script: "C:\\Users\\o'brien\\minddy-runner.mjs", pathEnv: "" }, account);
    expect(task).toContain("New-ScheduledTaskTrigger -AtStartup");
    expect(task).toContain("-UserId 'LEPC\\ada' -LogonType S4U -RunLevel Limited");
    expect(task).toContain("-ExecutionTimeLimit ([TimeSpan]::Zero) -MultipleInstances IgnoreNew");
    // A quote in a path is doubled inside PowerShell's single quotes.
    expect(task).toContain(`-Execute 'C:\\Program Files\\nodejs\\node.exe' -Argument '"C:\\Users\\o''brien\\minddy-runner.mjs" start'`);
  });
});

describe("one runner per account (MIN-1212)", () => {
  let dir: string;
  beforeEach(() => {
    dir = mkdtempSync(path.join(os.tmpdir(), "runner-lock-"));
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it("lets a second runner start only once the first one ended", async () => {
    const address = runnerLockAddress(dir);
    const first = await holdRunnerLock(address, { waitMs: 0 });
    expect(first).not.toBeNull();
    expect(await holdRunnerLock(address, { waitMs: 0 })).toBeNull();
    // A runner handing over (an update) lets the waiting one in.
    const waiting = holdRunnerLock(address, { waitMs: 2_000, retryMs: 20 });
    setTimeout(() => first!.close(), 50);
    const second = await waiting;
    expect(second).not.toBeNull();
    second!.close();
  });

  it.skipIf(process.platform === "win32")("takes over the socket a crashed runner left", async () => {
    const address = runnerLockAddress(dir);
    writeFileSync(address, "");
    const held = await holdRunnerLock(address, { waitMs: 0 });
    expect(held).not.toBeNull();
    held!.close();
  });

  it("names a pipe per account on Windows", () => {
    const one = runnerLockAddress("C:\\Users\\ada\\AppData\\Roaming\\minddy-runner", "win32");
    expect(one).toMatch(/^\\\\\.\\pipe\\minddy-runner-[0-9a-f]{16}$/);
    expect(runnerLockAddress("C:\\Users\\bob\\AppData\\Roaming\\minddy-runner", "win32")).not.toBe(one);
  });
});

describe("runner update (MIN-1212)", () => {
  it("finds the npm prefix the install script used", () => {
    expect(npmPrefixOf("/home/ada/.local/share/minddy-runner/lib/node_modules/minddy-runner/dist/minddy-runner.mjs", "linux"))
      .toBe("/home/ada/.local/share/minddy-runner");
    expect(npmPrefixOf("C:\\Users\\ada\\AppData\\Local\\minddy-runner\\node_modules\\minddy-runner\\dist\\minddy-runner.mjs", "win32"))
      .toBe("C:\\Users\\ada\\AppData\\Local\\minddy-runner");
    expect(npmPrefixOf("/src/minddy/runner/dist/minddy-runner.mjs", "linux")).toBeNull();
  });
});

describe("runner bridge (MIN-1275)", () => {
  it("runs nothing on an answer of its instance that is not one", async () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), "runner-bridge-"));
    try {
      const { bridge, sessions } = createRunnerMachine({ config: dir, api: { deviceId: DEVICE } as RunnerApi });
      const start = vi.spyOn(sessions, "start");
      const send = vi.spyOn(sessions, "send");
      const respond = vi.spyOn(sessions, "respond");
      const input = { sessionId: PROJECT, projectId: PROJECT, cli: "claude", model: null, effort: null, resumeId: null, nextSeq: 0, workspace: null };
      expect(await bridge.start({ ...input, projectId: "../etc" } as never)).toEqual({ ok: false, reason: "failed" });
      expect(await bridge.start({ ...input, cli: "bash" } as never)).toEqual({ ok: false, reason: "failed" });
      expect(await bridge.send({ sessionId: PROJECT, text: 42 } as never)).toBe(false);
      expect(await bridge.respond({ sessionId: PROJECT, requestId: "r", answer: { kind: "approval", decision: "always" } } as never)).toBe(false);
      for (const method of [start, send, respond]) expect(method).not.toHaveBeenCalled();
      // A well-formed one goes through: the project has no folder here.
      expect(await bridge.start(input as never)).toMatchObject({ ok: false });
      expect(start).toHaveBeenCalledOnce();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
