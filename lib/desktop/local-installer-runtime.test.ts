import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { parseEnvFile } from "./local-account";

/**
 * `desktop/src/local-installer.ts` with Docker, the runtime and the account
 * mocked (MIN-1147): what it installs, in which order, where, and which data
 * a reinstall takes up again. The instance store, the encryption choice and
 * the stack keys run for real against a temporary app data folder.
 */
const mocks = vi.hoisted(() => ({
  runTool: vi.fn(),
  dockerStatus: vi.fn(),
  installToolchain: vi.fn(),
  startLocalRuntime: vi.fn(),
  stopLocalRuntime: vi.fn(),
  writeLocalRuntimeInstance: vi.fn(),
  ensureLocalAccount: vi.fn(),
  backendInstall: vi.fn(),
  backendMigrate: vi.fn(),
  userData: "",
  appPath: "",
}));
vi.mock("../../desktop/node_modules/electron", () => ({
  app: { getPath: () => mocks.userData, isPackaged: false, getAppPath: () => mocks.appPath },
  Notification: { isSupported: () => false },
  // A keychain that seals visibly, so the stored copies can be read back.
  safeStorage: {
    isAsyncEncryptionAvailable: async () => true,
    encryptStringAsync: async (value: string) => Buffer.from(`sealed:${value}`),
    decryptStringAsync: async (sealed: Buffer) => ({ result: sealed.toString().slice(7), shouldReEncrypt: false }),
  },
}));
vi.mock("../../desktop/src/local-toolchain", async () => {
  const actual = await vi.importActual<typeof import("../../desktop/src/local-toolchain")>("../../desktop/src/local-toolchain");
  return {
    InstallFailure: actual.InstallFailure,
    dockerStatus: mocks.dockerStatus,
    installToolchain: mocks.installToolchain,
    runTool: mocks.runTool,
  };
});
vi.mock("../../desktop/src/local-runtime", () => ({
  startLocalRuntime: mocks.startLocalRuntime,
  stopLocalRuntime: mocks.stopLocalRuntime,
  localRuntimeOpened: vi.fn(),
  writeLocalRuntimeInstance: mocks.writeLocalRuntimeInstance,
  markManaged: (dir: string) => {
    mkdirSync(path.join(dir, ".git"), { recursive: true });
    writeFileSync(path.join(dir, ".git", "minddy-desktop-install"), "");
  },
}));
vi.mock("../../desktop/src/local-backend", async () => {
  const { installMessage } = await import("./local-installer");
  class BackendFailure extends Error {
    constructor(readonly detail: ReturnType<typeof installMessage>) {
      super("failure");
    }
  }
  return {
    BackendFailure,
    SERVER_RELEASE: "0.51.0",
    dockerCliBackend: { install: mocks.backendInstall, migrate: mocks.backendMigrate },
  };
});
vi.mock("../../desktop/src/local-account", () => ({ ensureLocalAccount: mocks.ensureLocalAccount }));

const MANIFEST = '{"files":{}}';
vi.stubGlobal("__MINDDY_SELF_HOST_KIT_SHA256__", createHash("sha256").update(MANIFEST).digest("hex"));

let root: string;
const instance = () => path.join(mocks.userData, "instances", "default");
const env = () => parseEnvFile(readFileSync(path.join(instance(), ".env.local"), "utf8"));
const state = () => JSON.parse(readFileSync(path.join(instance(), "instance.json"), "utf8")) as { projectId: string; postgresMajor: number };

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  root = mkdtempSync(path.join(tmpdir(), "minddy-install-"));
  mocks.userData = path.join(root, "userData");
  mocks.appPath = path.join(root, "app");
  mkdirSync(mocks.userData, { recursive: true });
  // The kit the app ships: an empty manifest and the release's configuration.
  const kit = path.join(mocks.appPath, "dist", "self-host");
  mkdirSync(path.join(kit, "supabase"), { recursive: true });
  writeFileSync(path.join(kit, "kit-manifest.json"), MANIFEST);
  writeFileSync(path.join(kit, "supabase", "config.toml"), 'project_id = "minddy"\n\n[db]\nmajor_version = 17\n');
  mocks.runTool.mockImplementation(async (argv: string[]) => ({
    ok: argv[0] !== "docker" || argv[1] !== "volume",
    stdout: argv[0] === "supabase" ? "2.115.0" : "28.1.1|28.1.1",
    output: "",
  }));
  mocks.dockerStatus.mockResolvedValue({ state: "ready", version: "28.1.1" });
  mocks.installToolchain.mockResolvedValue(undefined);
  mocks.startLocalRuntime.mockResolvedValue(undefined);
  mocks.stopLocalRuntime.mockResolvedValue(undefined);
  mocks.backendInstall.mockResolvedValue(undefined);
  mocks.backendMigrate.mockResolvedValue(undefined);
  mocks.ensureLocalAccount.mockResolvedValue(undefined);
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

async function install() {
  const installer = await import("../../desktop/src/local-installer");
  const steps: string[] = [];
  const result = await installer.runLocalInstall((progress) => {
    if (progress.state !== "running") steps.push(`${progress.step}:${progress.state}`);
  });
  return { result, steps };
}

describe("local installer flow (MIN-1147)", () => {
  it("installs an instance of its own in the app's data folder, with nothing to clone or choose", async () => {
    const { result, steps } = await install();
    expect(result).toEqual({ root: instance() });
    expect(steps).toEqual(["server-download:done", "database-download:done", "database-configure:done", "server-start:done", "account:done"]);
    // Its own project: a developer's `minddy` stack is never touched.
    expect(state().projectId).toMatch(/^minddy_desktop_[0-9a-f]{8}$/);
    expect(state().postgresMajor).toBe(17);
    expect(existsSync(path.join(instance(), ".git", "minddy-desktop-install"))).toBe(true);
    expect(env()).toMatchObject({
      ADMIN_EMAILS: "owner@local.minddy.app",
      MINDDY_CONFIG_OVERRIDES: "1",
      MINDDY_LOCAL_OWNER_ADMIN: "1",
      MINDDY_CONTENT_ENCRYPTION_ENABLED: "true",
    });
    // Its own Supabase keys, never the CLI's public ones (MIN-1142).
    expect(env().SUPABASE_AUTH_JWT_SECRET).toBeTruthy();
    expect(mocks.stopLocalRuntime.mock.invocationCallOrder[0]).toBeLessThan(mocks.backendInstall.mock.invocationCallOrder[0]);
    expect(mocks.backendMigrate).toHaveBeenCalledOnce();
    expect(mocks.writeLocalRuntimeInstance).toHaveBeenCalledWith("default");
    // Never with a question: the installation screen could not show it (MIN-1368).
    expect(mocks.startLocalRuntime).toHaveBeenCalledWith(instance(), { update: true });
    expect(mocks.ensureLocalAccount).toHaveBeenCalledWith(instance());
  });

  it("installs again in place, with the same project and root key (MIN-1141)", async () => {
    await install();
    const first = { projectId: state().projectId, key: env().MINDDY_DATA_ROOT_KEY };
    expect(first.key).toMatch(/^[a-f0-9]{64}$/);
    rmSync(path.join(instance(), ".env.local"));
    await install();
    expect(state().projectId).toBe(first.projectId);
    expect(env().MINDDY_DATA_ROOT_KEY).toBe(first.key);
  });

  it("takes up the data an uninstall kept, with the keys it was encrypted with", async () => {
    const projectId = "minddy_desktop_deadbeef";
    const key = "ab".repeat(32);
    mkdirSync(path.join(mocks.userData, "instance-keys"), { recursive: true });
    writeFileSync(
      path.join(mocks.userData, "instance-keys", `${projectId}.json`),
      JSON.stringify({ sealed: Buffer.from(`sealed:${JSON.stringify({ MINDDY_DATA_ROOT_KEY: key })}`).toString("base64") }),
    );
    mocks.runTool.mockImplementation(async (argv: string[]) => ({
      ok: true,
      stdout: argv[0] === "supabase" ? "2.115.0" : "28.1.1|28.1.1",
      output: "",
    }));
    await install();
    expect(mocks.runTool).toHaveBeenCalledWith(["docker", "volume", "inspect", `supabase_db_${projectId}`], expect.anything());
    expect(state().projectId).toBe(projectId);
    expect(env().MINDDY_DATA_ROOT_KEY).toBe(key);
  });

  it("reports the step that failed, in the page's words", async () => {
    const { BackendFailure } = await import("../../desktop/src/local-backend");
    mocks.backendInstall.mockRejectedValue(new BackendFailure({ code: "dockerPullFailed" }));
    const { result, steps } = await install();
    expect(result).toEqual({ error: { code: "dockerPullFailed" } });
    expect(steps).toEqual(["server-download:failed"]);
    expect(mocks.startLocalRuntime).not.toHaveBeenCalled();
  });
  it("migrates nothing when the server image is older than the kit (MIN-1160)", async () => {
    const { BackendFailure } = await import("../../desktop/src/local-backend");
    mocks.backendInstall.mockRejectedValue(new BackendFailure({ code: "serverImageTooOld" }));
    const { result, steps } = await install();
    expect(result).toEqual({ error: { code: "serverImageTooOld" } });
    expect(steps).toEqual(["server-download:failed"]);
    expect(mocks.backendMigrate).not.toHaveBeenCalled();
    expect(mocks.startLocalRuntime).not.toHaveBeenCalled();
  });

  it("announces the tool steps, then installs Docker first and the Supabase CLI with the database (MIN-1297)", async () => {
    let docker = "stopped";
    let cli = "";
    mocks.dockerStatus.mockImplementation(async () => ({ state: docker }));
    mocks.runTool.mockImplementation(async (argv: string[]) => ({
      ok: argv[0] === "supabase" ? cli !== "" : argv[1] !== "volume",
      stdout: argv[0] === "supabase" ? cli : "",
      output: "",
    }));
    mocks.installToolchain.mockImplementation(async (actions: string[]) => {
      if (actions.includes("supabase")) cli = "2.115.0";
      else docker = "ready";
    });
    const { result, steps } = await install();
    expect(result.error).toBeUndefined();
    expect(steps.slice(0, 2)).toEqual(["docker-start:pending", "cli-download:pending"]);
    expect(mocks.installToolchain.mock.calls.map(([actions]) => actions)).toEqual([["docker-start"], ["supabase"]]);
    expect(mocks.installToolchain.mock.invocationCallOrder[1]).toBeGreaterThan(mocks.backendInstall.mock.invocationCallOrder[0]);
    expect(mocks.installToolchain.mock.invocationCallOrder[1]).toBeLessThan(mocks.backendMigrate.mock.invocationCallOrder[0]);
  });

  // MIN-1161: an installed Docker that is slow to answer is waited for.
  it("starts a Docker that does not answer yet instead of installing it", async () => {
    mocks.dockerStatus
      .mockResolvedValueOnce({ state: "unresponsive" })
      .mockResolvedValue({ state: "ready", version: "28.1.1" });
    const { result } = await install();
    expect(result.error).toBeUndefined();
    expect(mocks.installToolchain).toHaveBeenCalledWith(["docker-start"], expect.anything(), expect.any(Function), {});
  });

  it("stops before updating a Docker that turned out too old once started", async () => {
    mocks.dockerStatus
      .mockResolvedValueOnce({ state: "stopped" })
      .mockResolvedValue({ state: "outdated", version: "26.1.4" });
    const { result } = await install();
    expect(mocks.installToolchain).toHaveBeenCalledWith(["docker-start"], expect.anything(), expect.any(Function), {});
    expect(result).toEqual({ error: { code: "dockerOutdatedVersion", values: { version: "26.1.4", minimum: "27.0.0" } } });
    expect(mocks.backendInstall).not.toHaveBeenCalled();
  });
});
