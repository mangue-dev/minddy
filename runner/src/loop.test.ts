import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { CodeMachineCommand } from "@/lib/code-agent/remote";
import type { RunnerApi } from "./api";
import type { RunnerMachine } from "./engine";
import { RunnerLoop } from "./loop";

const PROJECT = "0b1c2d3e-4f50-4617-8829-3a4b5c6d7e8f";
const at = "2026-12-18T10:00:00.000Z";

function setup(live: { ids: string[] }, options: {
  config?: string; home?: string; interrupt?: (sessionId: string) => Promise<boolean>;
  repository?: () => Promise<null>;
} = {}) {
  const finish = vi.fn(async () => {});
  const api = {
    deviceId: "device",
    origin: "https://minddy.example.com",
    finish,
    leave: vi.fn(async () => {}),
    session: vi.fn(async (id: string) => ({ session: { id, projectId: PROJECT }, events: [] })),
    repository: vi.fn(options.repository ?? (async () => null)),
    files: vi.fn(async () => []),
  } as unknown as RunnerApi;
  const machine = {
    bridge: { onEvent: () => () => {}, interrupt: options.interrupt ?? (async () => true) },
    sessions: { live: () => live.ids, closeAll: async () => {} },
  } as unknown as RunnerMachine;
  const update = vi.fn(async () => ({ ok: true }));
  const exit = vi.fn();
  const loop = new RunnerLoop({
    api, machine, version: "0.50.0", platform: "linux", log: () => {},
    repositories: { config: options.config ?? "/nonexistent/config", repositories: "/nonexistent/clones" },
    update, exit, ...(options.home ? { home: options.home } : {}),
  });
  return { loop, finish, update, exit, api };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

describe("runner loop (MIN-1212)", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("updates once no turn runs, reports it, then exits for the service to restart it", async () => {
    const live = { ids: ["busy-session"] };
    const { loop, finish, update, exit } = setup(live);
    expect(await loop.run({ kind: "update", id: "u1", sessionId: null, createdAt: at })).toBeNull();

    // A conversation still runs: no new one starts and the update waits.
    expect(await loop.run({ kind: "start", id: "c1", sessionId: "s2", createdAt: at } as CodeMachineCommand))
      .toEqual({ status: "failed", reason: "busy" });
    await vi.advanceTimersByTimeAsync(1);
    expect(update).not.toHaveBeenCalled();

    live.ids = [];
    await vi.advanceTimersByTimeAsync(30_000);
    expect(update).toHaveBeenCalledOnce();
    expect(finish).toHaveBeenCalledWith("u1", { status: "done" });
    await vi.waitFor(() => expect(exit).toHaveBeenCalledWith(0));
  });

  it("reports a project with no repository before starting anything", async () => {
    const { loop } = setup({ ids: [] });
    expect(await loop.run({ kind: "start", id: "c1", sessionId: "s1", createdAt: at } as CodeMachineCommand))
      .toEqual({ status: "failed", reason: "no_repo" });
  });
});

describe("conversations side by side (MIN-1215)", () => {
  it("runs the commands of different conversations at once, and those of one in order", async () => {
    const pending = new Map<string, ReturnType<typeof deferred<boolean>>>();
    const started: string[] = [];
    const { loop, finish } = setup({ ids: [] }, {
      interrupt: (sessionId) => {
        started.push(sessionId);
        const step = deferred<boolean>();
        pending.set(sessionId, step);
        return step.promise;
      },
    });
    const stop = (id: string, sessionId: string) => ({ kind: "interrupt", id, sessionId, createdAt: at }) as CodeMachineCommand;
    loop.take(stop("c1", "s1"));
    loop.take(stop("c2", "s2"));
    loop.take(stop("c3", "s1"));
    await vi.waitFor(() => expect(started).toEqual(["s1", "s2"]));

    // The second conversation ends first; the first one's next command waits for its first.
    pending.get("s2")!.resolve(true);
    await vi.waitFor(() => expect(finish).toHaveBeenCalledWith("c2", { status: "done" }));
    expect(started).toEqual(["s1", "s2"]);
    pending.get("s1")!.resolve(true);
    await vi.waitFor(() => expect(started).toEqual(["s1", "s2", "s1"]));
    pending.get("s1")!.resolve(true);
    await vi.waitFor(() => expect(finish).toHaveBeenCalledWith("c3", { status: "done" }));
  });

  it("clones a project once for the conversations that start in it together", async () => {
    const answer = deferred<null>();
    const { loop, api } = setup({ ids: [] }, { repository: () => answer.promise });
    const start = (id: string, sessionId: string) => ({ kind: "start", id, sessionId, createdAt: at }) as CodeMachineCommand;
    const first = loop.run(start("c1", "s1"));
    const second = loop.run(start("c2", "s2"));
    await vi.waitFor(() => expect(api.repository).toHaveBeenCalledOnce());
    answer.resolve(null);
    expect(await first).toEqual({ status: "failed", reason: "no_repo" });
    expect(await second).toEqual({ status: "failed", reason: "no_repo" });
    expect(api.repository).toHaveBeenCalledOnce();
  });
});

describe("runner requests from another device (MIN-1212)", () => {
  let root: string;
  beforeEach(() => {
    // The long name: Windows may hand out the temp folder by its 8.3 name (RUNNER~1), which git never answers.
    root = realpathSync.native(mkdtempSync(path.join(tmpdir(), "minddy-runner-requests-")));
    mkdirSync(path.join(root, "config"));
    mkdirSync(path.join(root, "Projets", "autokap", "src"), { recursive: true });
    mkdirSync(path.join(root, "Projets", "notes"));
    mkdirSync(path.join(root, "Projets", ".cache"));
    execFileSync("git", ["init", "-q", path.join(root, "Projets", "autokap")]);
  });
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  it("lists the folders of a folder, starting at home, without hidden ones", async () => {
    const { loop } = setup({ ids: [] }, { home: root });
    const home = await loop.answer({ kind: "browse", path: null, id: "r1", createdAt: at });
    expect(home).toMatchObject({ status: "done", listing: { path: root, repo: false } });

    const projects = await loop.answer({ kind: "browse", path: path.join(root, "Projets"), id: "r2", createdAt: at });
    if (!("listing" in projects)) throw new Error("expected a listing");
    expect(projects.listing.parent).toBe(root);
    expect(projects.listing.folders).toEqual([
      { name: "autokap", path: path.join(root, "Projets", "autokap"), repo: true },
      { name: "notes", path: path.join(root, "Projets", "notes"), repo: false },
    ]);
    expect(projects.listing.places[0]).toMatchObject({ kind: "home", path: root });
  });

  it("says a folder is gone rather than listing another one", async () => {
    const { loop } = setup({ ids: [] }, { home: root });
    expect(await loop.answer({ kind: "browse", path: path.join(root, "missing"), id: "r1", createdAt: at }))
      .toEqual({ status: "failed", reason: "not_found" });
  });

  it("links the repository's top for a folder inside it, and refuses a folder outside git", async () => {
    const config = path.join(root, "config");
    const { loop } = setup({ ids: [] }, { config, home: root });
    expect(await loop.answer({ kind: "link_repo", projectId: PROJECT, path: path.join(root, "Projets", "notes"), id: "r1", createdAt: at }))
      .toEqual({ status: "failed", reason: "not_git" });
    expect(await loop.answer({ kind: "link_repo", projectId: PROJECT, path: path.join(root, "Projets", "autokap", "src"), id: "r2", createdAt: at }))
      .toEqual({ status: "done", folderName: "autokap" });
    const stored = JSON.parse(readFileSync(path.join(config, "code-repos.json"), "utf8")) as { projects: Record<string, { path: string }> };
    expect(stored.projects[PROJECT]?.path).toBe(path.join(root, "Projets", "autokap"));
  });
});
