import { describe, expect, it } from "vitest";
import type { CodeSession, CodeSessionPullRequest } from "./code-agent/sessions";
import { homeWork, PANEL_ROWS, WAITING_SHOWN, type HomeWorkInput, type WaitingItem } from "./home-work";
import type { PullRequestListItem } from "./pull-request-contract";
import type { HomeSummaryIssue } from "./types";

const NOW = Date.parse("2026-12-22T12:00:00Z");
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const ago = (ms: number) => new Date(NOW - ms).toISOString();

const session = (id: string, over: Partial<CodeSession> = {}): CodeSession => ({
  id, projectId: "p1", issueId: null, status: "idle", unread: false, sideChatOf: null, pullRequests: [],
  heartbeatAt: ago(0), updatedAt: ago(0), ...over,
} as CodeSession);
const onPullRequest = (id: string, state: CodeSessionPullRequest["state"] = "open") =>
  ({ id, state } as CodeSessionPullRequest);
const pull = (prId: string, over: Partial<PullRequestListItem> = {}): PullRequestListItem => ({
  prId, pr_number: 1, pr_state: "open", createdByMe: true, reviewRequestedForMe: false,
  updated_at: ago(HOUR), issue: null, issues: [], project: { id: "p1" }, ...over,
} as PullRequestListItem);
const issue = (id: string, over: Partial<HomeSummaryIssue> = {}): HomeSummaryIssue => ({
  id, project_id: "p1", number: 1, title: id, status: "in_progress", priority: "none", effort: null,
  due_date: null, cycle_id: null, category_ids: [], created_at: ago(DAY), updated_at: ago(HOUR), ...over,
});

const work = (over: Partial<HomeWorkInput>) => homeWork({
  now: NOW, sessions: [], pullRequests: [], readiness: {}, dueSoon: [],
  shown: () => true, ...over,
});
const idOf = (item: WaitingItem) => item.kind === "session" ? item.session.id
  : item.kind === "pull_request" ? item.pullRequest.prId : item.issue.id;
const rows = (over: Partial<HomeWorkInput>) => work(over).waiting.map((item) => [idOf(item), item.state]);

describe("what waits for the reader", () => {
  it("puts the most blocking first", () => {
    expect(rows({
      sessions: [
        session("done", { unread: true }),
        session("asks", { status: "waiting_input", updatedAt: ago(2 * 60_000) }),
      ],
      pullRequests: [pull("changes")],
      readiness: { changes: { state: "changes_requested" } },
      dueSoon: [issue("due", { status: "todo", due_date: "2026-12-23" })],
    })).toEqual([["asks", "waiting"], ["changes", "changes_requested"], ["done", "finished"], ["due", "due"]]);
  });

  it("reads deadlines the earliest first", () => {
    const late = issue("late", { due_date: "2026-12-20" });
    const soon = issue("soon", { due_date: "2026-12-24" });
    expect(rows({ dueSoon: [soon, late] })).toEqual([["late", "due"], ["soon", "due"]]);
  });

  it("keeps late issues nobody started from filling the panel", () => {
    const late = Array.from({ length: 8 }, (_, i) => issue(`late${i}`, { status: "todo", due_date: `2026-12-0${i + 1}` }));
    const started = issue("started", { due_date: "2026-12-20" });
    expect(rows({ dueSoon: [...late, started] })).toEqual([["late0", "due"], ["late1", "due"], ["started", "due"]]);
    const all = Array.from({ length: 9 }, (_, i) => issue(`i${i}`, { due_date: "2026-12-20" }));
    expect(rows({ dueSoon: all })).toHaveLength(3);
    const asking = Array.from({ length: 9 }, (_, i) => session(`s${i}`, { status: "waiting_input" }));
    expect(rows({ sessions: asking, dueSoon: all })).toHaveLength(WAITING_SHOWN);
  });

  it("leaves work that simply goes on to its own screen", () => {
    expect(rows({
      sessions: [session("quiet"), session("runs", { status: "running", unread: true })],
      pullRequests: [pull("open"), pull("draft", { pr_state: "draft" })],
    })).toEqual([]);
  });
});

describe("a piece of work appears once", () => {
  it("shows the agent that waits instead of the issue and the pull request it works on", () => {
    expect(rows({
      sessions: [session("agent", { status: "waiting_input", issueId: "i1", pullRequests: [onPullRequest("pr")] })],
      pullRequests: [pull("pr", { issue: { id: "i2", number: 1, title: "" } })],
      readiness: { pr: { state: "changes_requested" } },
      dueSoon: [issue("i1", { due_date: "2026-12-23" }), issue("i2", { due_date: "2026-12-23" })],
    })).toEqual([["agent", "waiting"]]);
  });

  it("shows, of two agents on one issue, the one that asks something", () => {
    expect(rows({ sessions: [
      session("done", { unread: true, issueId: "i1" }),
      session("asks", { status: "waiting_input", issueId: "i1", updatedAt: ago(60_000) }),
    ] })).toEqual([["asks", "waiting"]]);
  });

  it("keeps the deadline of an issue whose pull request is not on the page", () => {
    expect(rows({
      pullRequests: [pull("open", { issues: [{ id: "i1" } as never] })],
      dueSoon: [issue("i1", { due_date: "2026-12-23" })],
    })).toEqual([["i1", "due"]]);
  });

  it("keeps a pull request that can be merged, and its issue, in the review panel", () => {
    const result = work({
      pullRequests: [pull("ready", { issues: [{ id: "i1" } as never] })],
      readiness: { ready: { state: "ready" } },
      dueSoon: [issue("i1", { status: "in_review", due_date: "2026-12-23" })],
    });
    expect(result.waiting).toEqual([]);
    expect(result.review).toMatchObject([{ state: "ready", pullRequest: { prId: "ready" } }]);
  });
});

describe("what is left out", () => {
  it("drops side chats", () => {
    expect(rows({
      sessions: [session("side", { status: "waiting_input", sideChatOf: { sessionId: "main", nativeSessionId: null, deleted: false } })],
    })).toEqual([]);
  });

  it("drops everything of a hidden project, and keeps a conversation without a project", () => {
    const result = work({
      shown: () => false,
      sessions: [session("hidden", { unread: true }), session("free", { unread: true, projectId: null })],
      pullRequests: [pull("pr"), pull("review", { createdByMe: false, reviewRequestedForMe: true })],
      readiness: { pr: { state: "changes_requested" } },
      dueSoon: [issue("i1", { due_date: "2026-12-23" })],
    });
    expect(result.waiting.map(idOf)).toEqual(["free"]);
    expect(result.review).toEqual([]);
  });
});

describe("the review panel", () => {
  it("lists the reviews asked of the reader, then their own that can be merged", () => {
    const result = work({
      pullRequests: [
        pull("mine"),
        pull("team", { createdByMe: false }),
        pull("asked", { createdByMe: false, reviewRequestedForMe: true }),
      ],
      readiness: { mine: { state: "ready" } },
    });
    expect(result.review.map((row) => [row.pullRequest.prId, row.state])).toEqual([["asked", "requested"], ["mine", "ready"]]);
  });

  it("holds a few rows", () => {
    const asked = Array.from({ length: 5 }, (_, i) => pull(`r${i}`, { createdByMe: false, reviewRequestedForMe: true }));
    expect(work({ pullRequests: asked }).review).toHaveLength(PANEL_ROWS);
  });
});
