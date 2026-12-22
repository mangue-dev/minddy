import { describe, expect, it } from "vitest";
import { CODE_AGENT_FRESH_MS } from "./running-agents";
import { groupCodeSessions } from "./session-groups";
import type { CodeSession, CodeSessionStatus } from "./sessions";

const NOW = Date.parse("2026-12-22T12:00:00Z");
const session = (id: string, status: CodeSessionStatus, age = 0) => {
  const at = new Date(NOW - age).toISOString();
  return { id, status, heartbeatAt: at, updatedAt: at } as CodeSession;
};
const shape = (sessions: CodeSession[]) =>
  groupCodeSessions(sessions, NOW).map((group) => [group.key, group.sessions.map(({ id }) => id)]);

describe("groupCodeSessions", () => {
  it("puts what waits on the person first, then what runs, each in its own order", () => {
    expect(shape([
      session("idle", "idle"), session("run-1", "running"), session("ask", "waiting_input"),
      session("failed", "error"), session("run-2", "running"),
    ])).toEqual([["waiting", ["ask"]], ["running", ["run-1", "run-2"]], ["earlier", ["idle", "failed"]]]);
  });

  it("leaves out a group without conversations", () => {
    expect(shape([session("idle", "idle")])).toEqual([["earlier", ["idle"]]]);
    expect(shape([])).toEqual([]);
  });

  it("files a session its computer stopped reporting with the earlier ones", () => {
    expect(shape([
      session("lost", "running", CODE_AGENT_FRESH_MS + 1), session("asleep", "waiting_input", CODE_AGENT_FRESH_MS + 1),
    ])).toEqual([["earlier", ["lost", "asleep"]]]);
  });
});
