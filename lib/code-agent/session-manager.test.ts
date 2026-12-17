import { describe, expect, it, vi } from "vitest";

import { CodeSessionManager, type CodeSessionManagerDeps } from "../../desktop/src/code-agent/session-manager";
import type { CodeAdapterStartOptions, CodeAgentAdapter } from "../../desktop/src/code-agent/adapter";
import type { CodeAgentCapabilities } from "./capabilities";
import type { CodeEventMessage } from "./desktop";

const SESSION = "aaaaaaaa-0000-4000-8000-000000000001";
const PROJECT = "bbbbbbbb-0000-4000-8000-000000000001";

const CAPABILITIES: CodeAgentCapabilities = {
  models: [{ id: "opus", label: "Opus", efforts: ["low", "high"] }],
  defaultModel: "opus", interrupt: true, resume: true, questions: true, approvals: true, subagents: true, workflows: false,
};

function setup(overrides: Partial<CodeSessionManagerDeps> = {}) {
  const delivered: CodeEventMessage[] = [];
  let options: CodeAdapterStartOptions | null = null;
  const run = { send: vi.fn(async () => {}), interrupt: vi.fn(async () => {}), respond: vi.fn(async () => {}),
    close: vi.fn(async () => {}) };
  const adapter: CodeAgentAdapter = {
    cli: "claude",
    capabilities: vi.fn(async () => CAPABILITIES),
    start: vi.fn(async (startOptions) => {
      options = startOptions;
      return run;
    }),
  };
  const manager = new CodeSessionManager({
    adapters: { claude: adapter },
    repository: () => "/repo",
    workspace: async () => "/repo",
    installed: async () => true,
    deliver: (message) => delivered.push(message),
    now: () => new Date("2026-12-17T10:00:00.000Z"),
    ...overrides,
  });
  const start = (input: Partial<Parameters<CodeSessionManager["start"]>[0]> = {}) => manager.start({
    sessionId: SESSION, projectId: PROJECT, cli: "claude", model: null, effort: null, resumeId: null, nextSeq: 0, ...input,
  });
  return { manager, adapter, run, delivered, start, options: () => options! };
}

describe("code session manager", () => {
  it("refuses to start without an adapter, the CLI or the project's repository", async () => {
    expect(await setup().start({ cli: "codex" })).toEqual({ ok: false, reason: "unsupported" });
    expect(await setup({ installed: async () => false }).start()).toEqual({ ok: false, reason: "cli_missing" });
    expect(await setup({ workspace: async () => null }).start()).toEqual({ ok: false, reason: "no_repo" });
    expect(await setup().start({ model: "gpt-6" })).toEqual({ ok: false, reason: "invalid_model" });
    expect(await setup().start({ model: "opus", effort: "max" })).toEqual({ ok: false, reason: "invalid_model" });
  });

  it("numbers events from the persisted seq, records the person's messages and delivers everything", async () => {
    const { start, manager, run, delivered, options } = setup();
    expect(await start({ nextSeq: 5, model: "opus", effort: "low" })).toEqual({ ok: true, capabilities: CAPABILITIES });
    expect(options()).toMatchObject({ cwd: "/repo", model: "opus", effort: "low", resumeId: null });

    expect(await manager.send({ sessionId: SESSION, text: "Fix it", model: "opus", effort: "high" })).toBe(true);
    expect(run.send).toHaveBeenCalledWith("Fix it", { model: "opus", effort: "high" });
    options().emit({ type: "text", messageId: "m1", text: "Done." });

    expect(delivered.flatMap((message) => message.events).map((event) => [event.seq, event.type])).toEqual([
      [5, "user_message"], [6, "text"],
    ]);
    expect(delivered[0].events[0].at).toBe("2026-12-17T10:00:00.000Z");
    expect(await manager.send({ sessionId: SESSION, text: "Again", model: "unknown", effort: null })).toBe(false);
  });

  it("starts a session once, even when the page asks twice", async () => {
    const { start, adapter } = setup();
    const [first, second] = await Promise.all([start(), start()]);
    expect(first).toEqual(second);
    expect(await start()).toMatchObject({ ok: true });
    expect(adapter.start).toHaveBeenCalledTimes(1);
  });

  it("replays to a reloaded page what it missed, and says when the CLI ended", async () => {
    const { start, manager, delivered, options } = setup();
    await start();
    options().emit({ type: "turn_started", turnId: "t1" });
    options().emit({ type: "text", messageId: "m1", text: "Hi" });
    expect(manager.attach(SESSION, 0)?.events.map((event) => event.seq)).toEqual([1]);
    options().ended();
    expect(manager.attach(SESSION, -1)).toMatchObject({ running: false });
    expect(delivered.at(-1)).toEqual({ sessionId: SESSION, events: [], ended: true });
    expect(await manager.send({ sessionId: SESSION, text: "Hi", model: null, effort: null })).toBe(false);
    expect(manager.attach("cccccccc-0000-4000-8000-000000000001", -1)).toBeNull();
  });

  it("records answers to questions and approvals before handing them to the CLI", async () => {
    const { start, manager, run, delivered } = setup();
    await start();
    await manager.respond({ sessionId: SESSION, requestId: "q1",
      answer: { kind: "question", answers: [{ question: "Name?", answer: "minus" }] } });
    await manager.respond({ sessionId: SESSION, requestId: "a1", answer: { kind: "approval", decision: "deny" } });
    expect(delivered.flatMap((message) => message.events).map((event) => event.type))
      .toEqual(["question_answered", "approval_resolved"]);
    expect(run.respond).toHaveBeenLastCalledWith("a1", { kind: "approval", decision: "deny" });
  });

  it("closes every session's CLI", async () => {
    const { start, manager, run } = setup();
    await start();
    await manager.closeAll();
    expect(run.close).toHaveBeenCalledOnce();
    expect(manager.attach(SESSION, -1)).toBeNull();
  });
});
