import { describe, expect, it } from "vitest";
import { CODE_AGENT_FRESH_MS } from "./running-agents";
import {
  cappedCodeSessions, CODE_SESSION_GROUP_LIMIT, groupCodeSessions, groupCodeSessionsByDate, groupCodeSessionsByProject,
  NO_PROJECT_GROUP, resolveCodeSessionArrangement,
  splitPinnedCodeSessions,
} from "./session-groups";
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

  it("puts one that ended unseen with those that wait, until it is read or works again (MIN-1300)", () => {
    const unread = (id: string, status: CodeSessionStatus, age = 0) => ({ ...session(id, status, age), unread: true });
    expect(shape([
      unread("done", "idle"), session("read", "idle"), unread("failed", "error"), unread("again", "running"),
      unread("asleep", "waiting_input", CODE_AGENT_FRESH_MS + 1),
    ])).toEqual([["waiting", ["done", "failed", "asleep"]], ["running", ["again"]], ["earlier", ["read"]]]);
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

it("sets the pinned conversations apart, each side in its own order", () => {
  const pin = (id: string) => ({ ...session(id, "idle"), pinnedAt: new Date(NOW).toISOString() });
  const { pinned, others } = splitPinnedCodeSessions([session("a", "idle"), pin("b"), session("c", "running"), pin("d")]);
  expect(pinned.map(({ id }) => id)).toEqual(["b", "d"]);
  expect(others.map(({ id }) => id)).toEqual(["a", "c"]);
});

describe("the other arrangements", () => {
  const DAY = 86_400_000;

  it("groups by day of last activity and leaves out the empty ones", () => {
    const groups = groupCodeSessionsByDate([
      session("now", "running"), session("earlier", "idle", 1_000), session("week", "idle", 4 * DAY), session("old", "idle", 90 * DAY),
    ], NOW);
    expect(groups.map((group) => [group.key, group.sessions.map(({ id }) => id)]))
      .toEqual([["today", ["now", "earlier"]], ["last7", ["week"]], ["older", ["old"]]]);
  });

  it("groups by project, the one worked on last first", () => {
    const of = (id: string, projectId: string) => ({ ...session(id, "idle"), projectId });
    expect(groupCodeSessionsByProject([of("a", "p2"), of("b", "p1"), of("c", "p2")])
      .map((group) => [group.key, group.sessions.map(({ id }) => id)])).toEqual([["p2", ["a", "c"]], ["p1", ["b"]]]);
  });

  it("keeps the conversations without a project together (MIN-1308)", () => {
    const of = (id: string, projectId: string | null) => ({ ...session(id, "idle"), projectId });
    expect(groupCodeSessionsByProject([of("a", null), of("b", "p1"), of("c", null)])
      .map((group) => [group.key, group.sessions.map(({ id }) => id)]))
      .toEqual([[NO_PROJECT_GROUP, ["a", "c"]], ["p1", ["b"]]]);
  });

  it("reads the account's choice, by state when it has none or an unknown one", () => {
    expect(resolveCodeSessionArrangement({ code_sessions_arrangement: "project" })).toBe("project");
    expect(resolveCodeSessionArrangement({ code_sessions_arrangement: "color" })).toBe("status");
    expect(resolveCodeSessionArrangement(null)).toBe("status");
  });
});

describe("cappedCodeSessions", () => {
  const ids = (count: number, active: string | null) => cappedCodeSessions(
    Array.from({ length: count }, (_, index) => session(String(index + 1), "idle")), active).map(({ id }) => id);

  it("stops at six and keeps the open conversation among them", () => {
    expect(CODE_SESSION_GROUP_LIMIT).toBe(6);
    expect(ids(6, null)).toHaveLength(6);
    expect(ids(9, null)).toEqual(["1", "2", "3", "4", "5", "6"]);
    expect(ids(9, "3")).toEqual(["1", "2", "3", "4", "5", "6"]);
    expect(ids(9, "8")).toEqual(["1", "2", "3", "4", "5", "8"]);
  });
});
