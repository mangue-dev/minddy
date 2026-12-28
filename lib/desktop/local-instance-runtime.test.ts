import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { LocalBackend } from "../../desktop/src/local-backend";
import type { LocalInstanceState } from "./local-instance";
import type { LocalRuntimeStatus } from "./server-choice";

/**
 * `desktop/src/local-runtime.ts` on the instance the app manages, with the
 * backend replaced through `useLocalBackend` and Docker mocked (MIN-1297):
 * what a cancel, a stop and an uninstall leave behind, and what the window is
 * told meanwhile.
 */
const mocks = vi.hoisted(() => ({
  userData: "",
  ensureDockerRunning: vi.fn(),
  forgetLocalAccount: vi.fn(),
}));
vi.mock("../../desktop/node_modules/electron", () => ({
  app: { getPath: () => mocks.userData, getVersion: () => "0.60.2", isPackaged: false, getAppPath: () => mocks.userData },
  utilityProcess: { fork: vi.fn() },
  safeStorage: { isAsyncEncryptionAvailable: async () => false },
  Notification: { isSupported: () => false },
}));
vi.mock("../../desktop/src/local-toolchain", () => ({
  ensureDockerRunning: mocks.ensureDockerRunning,
  logDockerTo: () => {},
  runTool: vi.fn(async () => ({ ok: true, stdout: "", output: "" })),
  toolEnvironment: vi.fn(async () => ({})),
  toolchainPathPrefix: () => [],
}));
vi.mock("../../desktop/src/local-encryption", () => ({
  prepareLocalEncryption: vi.fn(async () => null),
  startEncryptionCatchUp: vi.fn(),
  stopEncryptionCatchUp: vi.fn(),
}));
vi.mock("../../desktop/src/local-stack-secrets", () => ({ prepareLocalStackSecrets: vi.fn(async () => {}) }));
vi.mock("../../desktop/src/local-account", () => ({ forgetLocalAccount: mocks.forgetLocalAccount, moveLocalAccount: vi.fn() }));

vi.stubGlobal("__MINDDY_SERVER_IMAGE__", "minddy/server:test");
vi.stubGlobal("__MINDDY_OPS_IMAGE__", "minddy/ops:test");
vi.stubGlobal("__MINDDY_SCHEDULER_IMAGE__", "node:test");
vi.stubGlobal("__MINDDY_SELF_HOSTING_RELEASE__", "0.60.2");

const PROJECT = "minddy_desktop_1a2b3c4d";
const instance = () => path.join(mocks.userData, "instances", "default");
const keys = (project: string) => path.join(mocks.userData, "instance-keys", `${project}.json`);

function fakeBackend(overrides: Partial<LocalBackend> = {}): LocalBackend {
  return {
    install: vi.fn(async () => {}),
    startDatabase: vi.fn(async () => {}),
    start: vi.fn(async () => {}),
    startInstalled: vi.fn(async () => {}),
    stop: vi.fn(async () => {}),
    status: vi.fn(async () => ({})),
    migrate: vi.fn(async () => {}),
    dump: vi.fn(async () => "/backup"),
    restore: vi.fn(async (state) => state),
    uninstall: vi.fn(async () => {}),
    ...overrides,
  };
}

async function setup(overrides: Partial<LocalBackend> = {}) {
  const runtime = await import("../../desktop/src/local-runtime");
  const backend = fakeBackend(overrides);
  runtime.useLocalBackend(backend);
  const phases: (LocalRuntimeStatus["phase"] | null)[] = [];
  runtime.onLocalRuntimeStatus((status) => phases.push(status?.phase ?? null));
  return { runtime, backend, phases };
}

/** A backend start that ends only when it is canceled, as Docker's commands do. */
const endless = () =>
  vi.fn((_state: unknown, signal: AbortSignal) =>
    new Promise<void>((_resolve, reject) => signal.addEventListener("abort", () => reject(new Error("killed")), { once: true })),
  );

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  mocks.userData = mkdtempSync(path.join(tmpdir(), "minddy-runtime-"));
  mocks.ensureDockerRunning.mockResolvedValue(null);
  mkdirSync(instance(), { recursive: true });
  writeFileSync(
    path.join(instance(), "instance.json"),
    JSON.stringify({
      format: 1,
      id: "default",
      projectId: PROJECT,
      ports: { app: 6463, api: 54421, db: 54422, shadow: 54420 },
      postgresMajor: 17,
      release: "0.60.2",
      image: "minddy/server:test",
    }),
  );
  writeFileSync(path.join(mocks.userData, "local-runtime.json"), JSON.stringify({ instance: "default" }));
  mkdirSync(path.dirname(keys(PROJECT)), { recursive: true });
  for (const project of [PROJECT, "minddy_desktop_0ld0ld00", "minddy"]) writeFileSync(keys(project), "{}");
  vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true })));
});
afterEach(() => rmSync(mocks.userData, { recursive: true, force: true }));

describe("the instance the app manages", () => {
  it("goes from starting to opening, and only its page ends the opening", async () => {
    const { runtime, phases } = await setup();
    await runtime.startLocalRuntime(instance());
    expect(phases).toEqual(["starting", "starting", "opening"]);
    runtime.localRuntimeOpened();
    expect(runtime.localRuntimeStatus()).toBeNull();
    await runtime.stopLocalRuntime();
  });

  it("says that the page did not load, with a retry", async () => {
    const { runtime } = await setup();
    await runtime.startLocalRuntime(instance());
    runtime.localRuntimeOpenFailed();
    expect(runtime.localRuntimeStatus()).toEqual({ phase: "failed", detail: { code: "healthTimeout" }, fix: "retry" });
    await runtime.stopLocalRuntime();
  });

  it("opens a running instance again without starting it", async () => {
    const { runtime, backend, phases } = await setup();
    await runtime.startLocalRuntime(instance());
    phases.length = 0;
    await runtime.startLocalRuntime(instance());
    expect(backend.start).toHaveBeenCalledOnce();
    expect(phases).not.toContain("starting");
    await runtime.stopLocalRuntime();
  });

  it("does not record a canceled start as a failure", async () => {
    const { runtime, backend, phases } = await setup({ start: endless() });
    const started = runtime.startLocalRuntime(instance()).catch((error: Error) => error);
    await vi.waitFor(() => expect(backend.start).toHaveBeenCalled());
    await runtime.stopLocalRuntime();
    expect(await started).toBeInstanceOf(Error);
    expect(phases).not.toContain("failed");
    expect(runtime.localRuntimeStatus()).toBeNull();
    expect(backend.stop).toHaveBeenCalledOnce();
    expect(runtime.localRuntimeNeedsStop()).toBe(false);
  });

  it("starts again after a cancel, once the stop has ended", async () => {
    const start = endless();
    const { runtime, backend } = await setup({ start });
    const first = runtime.startLocalRuntime(instance()).catch(() => "canceled");
    await vi.waitFor(() => expect(start).toHaveBeenCalled());
    void runtime.stopLocalRuntime();
    start.mockImplementation(async () => {});
    await runtime.startLocalRuntime(instance());
    expect(await first).toBe("canceled");
    expect(vi.mocked(backend.stop).mock.invocationCallOrder[0]).toBeLessThan(start.mock.invocationCallOrder[1]);
    expect(runtime.localRuntimeStatus()?.phase).toBe("opening");
    await runtime.stopLocalRuntime();
  });

  it("still reports a start that really failed", async () => {
    const { runtime } = await setup({ start: vi.fn(async () => { throw new Error("no"); }) });
    await expect(runtime.startLocalRuntime(instance())).rejects.toThrow("no");
    expect(runtime.localRuntimeStatus()).toMatchObject({ phase: "failed", detail: { code: "localStartFailed" } });
  });

  it("says that it stops while the app quits", async () => {
    let finish: () => void = () => {};
    const { runtime } = await setup({ stop: vi.fn(() => new Promise<void>((resolve) => { finish = resolve; })) });
    await runtime.startLocalRuntime(instance());
    const stopped = runtime.stopLocalRuntimeForQuit();
    expect(runtime.localRuntimeStatus()).toEqual({ phase: "stopping" });
    expect(runtime.localRuntimeNeedsStop()).toBe(true);
    await vi.waitFor(() => finish());
    await stopped;
    expect(runtime.localRuntimeNeedsStop()).toBe(false);
  });
});

describe("an instance older than the app (MIN-1368)", () => {
  const stateFile = () => path.join(instance(), "instance.json");
  const readState = () => JSON.parse(readFileSync(stateFile(), "utf8"));
  const writeState = (overrides: Partial<LocalInstanceState>) => writeFileSync(stateFile(), JSON.stringify({ ...readState(), ...overrides }));
  const question = { phase: "confirm-update", release: "0.60.2", installedRelease: "0.59.0" };
  const asked = (runtime: { localRuntimeStatus: () => LocalRuntimeStatus | null }) =>
    vi.waitFor(() => expect(runtime.localRuntimeStatus()).toEqual(question));

  beforeEach(() => writeState({ release: "0.59.0", image: "minddy/server:old" }));

  it("touches nothing until the person answers, then updates", async () => {
    const { runtime, backend } = await setup();
    const started = runtime.startLocalRuntime(instance());
    await asked(runtime);
    expect(mocks.ensureDockerRunning).not.toHaveBeenCalled();
    expect(backend.startDatabase).not.toHaveBeenCalled();
    runtime.answerLocalUpdate("update");
    await started;
    expect(backend.dump).toHaveBeenCalledOnce();
    expect(readState()).toMatchObject({ release: "0.60.2", image: "minddy/server:test", previousImage: "minddy/server:old" });
    expect(runtime.pendingLocalUpdate()).toBeNull();
    await runtime.stopLocalRuntime();
  });

  it("stays on its release after Later, without a migration, until the app starts again", async () => {
    const { runtime, backend } = await setup();
    const started = runtime.startLocalRuntime(instance());
    await asked(runtime);
    runtime.answerLocalUpdate("later");
    await started;
    expect(vi.mocked(backend.startInstalled).mock.calls[0][0]).toMatchObject({ release: "0.59.0", image: "minddy/server:old" });
    for (const untouched of [backend.start, backend.migrate, backend.install, backend.dump]) expect(untouched).not.toHaveBeenCalled();
    expect(readState()).toMatchObject({ release: "0.59.0", image: "minddy/server:old" });
    expect(runtime.pendingLocalUpdate()).toBe("0.60.2");

    // A restart from the instance's own page could not show the question.
    await runtime.stopLocalRuntime();
    await runtime.startLocalRuntime(instance());
    expect(backend.startInstalled).toHaveBeenCalledTimes(2);
    await runtime.stopLocalRuntime();

    vi.resetModules();
    const next = await setup();
    const again = next.runtime.startLocalRuntime(instance()).catch(() => "canceled");
    await asked(next.runtime);
    await next.runtime.stopLocalRuntime();
    expect(await again).toBe("canceled");
  });

  it("does not ask again about a skipped release, only about the next one", async () => {
    const { runtime, backend } = await setup();
    const started = runtime.startLocalRuntime(instance());
    await asked(runtime);
    runtime.answerLocalUpdate("skip");
    await started;
    await runtime.stopLocalRuntime();
    expect(readState().skippedRelease).toBe("0.60.2");

    vi.resetModules();
    const next = await setup();
    await next.runtime.startLocalRuntime(instance());
    expect(next.phases).not.toContain("confirm-update");
    expect(next.backend.startInstalled).toHaveBeenCalledOnce();
    expect(backend.start).not.toHaveBeenCalled();
    await next.runtime.stopLocalRuntime();

    writeState({ skippedRelease: "0.60.1" });
    vi.resetModules();
    const later = await setup();
    const again = later.runtime.startLocalRuntime(instance()).catch(() => "canceled");
    await asked(later.runtime);
    await later.runtime.stopLocalRuntime();
    await again;
  });

  it("updates a skipped release when the person asks for it", async () => {
    writeState({ skippedRelease: "0.60.2" });
    const { runtime, phases } = await setup();
    await runtime.startLocalRuntime(instance(), { update: true });
    expect(phases).not.toContain("confirm-update");
    expect(readState().release).toBe("0.60.2");
    expect(readState().skippedRelease).toBeUndefined();
    await runtime.stopLocalRuntime();
  });

  it("restarts a server that stopped answering on the release it runs", async () => {
    vi.useFakeTimers();
    try {
      writeState({ skippedRelease: "0.60.2" });
      const { runtime, backend } = await setup();
      await runtime.startLocalRuntime(instance());
      vi.mocked(fetch).mockResolvedValue({ ok: false } as Response);
      await vi.advanceTimersByTimeAsync(3 * 60_000);
      expect(backend.startInstalled).toHaveBeenCalledTimes(2);
      expect(backend.start).not.toHaveBeenCalled();
      await runtime.stopLocalRuntime();
    } finally {
      vi.useRealTimers();
    }
  });

  it("updates an adopted clone at once: there is no image to stay on", async () => {
    writeState({ image: null });
    const { runtime, phases } = await setup();
    await runtime.startLocalRuntime(instance());
    expect(phases).not.toContain("confirm-update");
    expect(readState().release).toBe("0.60.2");
    await runtime.stopLocalRuntime();
  });
});

describe("removing the instance", () => {
  it("erases everything minddy put on the computer, and only that", async () => {
    const { runtime, backend } = await setup();
    await runtime.uninstallLocalInstance({ keepData: false });
    // The volumes restores replaced go too; a developer's `minddy` stack stays.
    expect(vi.mocked(backend.uninstall).mock.calls[0][1]).toMatchObject({ keepData: false });
    const { otherProjects } = vi.mocked(backend.uninstall).mock.calls[0][1];
    expect(otherProjects).toContain("minddy_desktop_0ld0ld00");
    expect(otherProjects).not.toContain("minddy");
    expect(existsSync(instance())).toBe(false);
    expect(existsSync(keys(PROJECT))).toBe(false);
    expect(existsSync(keys("minddy"))).toBe(true);
    expect(mocks.forgetLocalAccount).toHaveBeenCalledOnce();
    expect(existsSync(path.join(mocks.userData, "local-runtime.json"))).toBe(false);
  });

  it("keeps the folder and the keys with the data", async () => {
    const { runtime } = await setup();
    await runtime.uninstallLocalInstance({ keepData: true });
    expect(existsSync(instance())).toBe(true);
    expect(existsSync(keys(PROJECT))).toBe(true);
    expect(mocks.forgetLocalAccount).not.toHaveBeenCalled();
    expect(runtime.readLocalRuntimeRoot()).toBeNull();
  });

  it("forgets nothing when Docker cannot start: the data would stay without its keys", async () => {
    const { runtime, backend } = await setup();
    mocks.ensureDockerRunning.mockResolvedValue({ state: "stopped" });
    await expect(runtime.uninstallLocalInstance({ keepData: false })).rejects.toMatchObject({ detail: { code: "dockerStopped" } });
    expect(backend.uninstall).not.toHaveBeenCalled();
    expect(existsSync(keys(PROJECT))).toBe(true);
    expect(runtime.readLocalRuntimeRoot()).toBe(instance());
  });

  it("forgets nothing when a volume is still there", async () => {
    const { runtime } = await setup({ uninstall: vi.fn(async () => { throw new Error("volume in use"); }) });
    await expect(runtime.uninstallLocalInstance({ keepData: false })).rejects.toThrow("volume in use");
    expect(existsSync(keys(PROJECT))).toBe(true);
    expect(existsSync(instance())).toBe(true);
    expect(runtime.readLocalRuntimeRoot()).toBe(instance());
  });
});
