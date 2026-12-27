import { describe, expect, it } from "vitest";
import type { CodeSession, CodeSessionPullRequest } from "./code-agent/sessions";
import { homeWork, PANEL_ROWS, RESUME_SHOWN, TO_START_SHOWN, type HomeWorkInput, type ResumeItem } from "./home-resume";
import type { PullRequestListItem } from "./pull-request-contract";
import type { HomeSummaryIssue, HomeSummaryPage } from "./types";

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
const page = (id: string, over: Partial<HomeSummaryPage> = {}): HomeSummaryPage =>
  ({ id, project_id: "p1", title: id, icon: null, updated_at: ago(HOUR), ...over });

const work = (over: Partial<HomeWorkInput>) => homeWork({
  now: NOW, sessions: [], pullRequests: [], readiness: {}, assigned: [], dueSoon: [], pages: [],
  shown: () => true, ...over,
});
const idOf = (item: ResumeItem) => item.kind === "session" ? item.session.id
  : item.kind === "pull_request" ? item.pullRequest.prId
  : item.kind === "issue" ? item.issue.id : item.page.id;
const cards = (over: Partial<HomeWorkInput>) => work(over).resume.map((item) => [idOf(item), item.state]);

describe("the order of the cards", () => {
  it("puts what waits for the reader first, then what is in progress by date", () => {
    const due = issue("due", { status: "todo", due_date: "2026-12-23" });
    expect(cards({
      sessions: [
        session("done", { unread: true }),
        session("asks", { status: "waiting_input", updatedAt: ago(2 * 60_000) }),
      ],
      pullRequests: [pull("changes")],
      readiness: { changes: { state: "changes_requested" } },
      assigned: [due, issue("started")],
      dueSoon: [due],
    })).toEqual([
      ["asks", "waiting"], ["changes", "changes_requested"], ["done", "finished"], ["due", "due"],
      ["started", "in_progress"],
    ]);
  });

  it("reads deadlines the earliest first", () => {
    const late = issue("late", { due_date: "2026-12-20" });
    const soon = issue("soon", { due_date: "2026-12-24" });
    expect(cards({ assigned: [soon, late], dueSoon: [soon, late] })).toEqual([["late", "due"], ["soon", "due"]]);
  });

  it("keeps late issues nobody started from hiding the work under way", () => {
    const late = Array.from({ length: 8 }, (_, i) => issue(`late${i}`, { status: "todo", due_date: `2026-12-0${i + 1}` }));
    const lateStarted = issue("late-started", { due_date: "2026-12-20" });
    expect(cards({ assigned: [...late, lateStarted, issue("started")], dueSoon: [...late, lateStarted] })).toEqual([
      ["late0", "due"], ["late1", "due"], ["late-started", "due"], ["started", "in_progress"],
    ]);
  });

  it("never shows more than the page holds, nor more than two pages", () => {
    expect(cards({ assigned: Array.from({ length: 9 }, (_, i) => issue(`i${i}`)) })).toHaveLength(RESUME_SHOWN);
    expect(cards({ pages: [page("a"), page("b"), page("c")] })).toEqual([["a", "recent"], ["b", "recent"]]);
  });
});

describe("a piece of work appears once", () => {
  it("shows the agent that waits instead of the issue and the pull request it works on", () => {
    const linked = pull("pr", { issue: { id: "i1", number: 1, title: "" } });
    expect(cards({
      sessions: [session("agent", { status: "waiting_input", issueId: "i1", pullRequests: [onPullRequest("pr")] })],
      pullRequests: [linked],
      assigned: [issue("i1")],
    })).toEqual([["agent", "waiting"]]);
  });

  it("shows, of two agents on one issue, the one that asks something", () => {
    expect(cards({ sessions: [
      session("done", { unread: true, issueId: "i1" }),
      session("asks", { status: "waiting_input", issueId: "i1", updatedAt: ago(60_000) }),
    ] })).toEqual([["asks", "waiting"]]);
  });

  it("shows the work rather than a conversation that waits for nobody", () => {
    expect(cards({
      sessions: [
        session("quiet", { pullRequests: [onPullRequest("pr")] }),
        session("runs", { status: "running", issueId: "i1" }),
      ],
      pullRequests: [pull("pr")],
      assigned: [issue("i1")],
    }).sort()).toEqual([["i1", "in_progress"], ["pr", "in_progress"]]);
  });

  it("keeps a pull request that can be merged, and its issue, in the review panel", () => {
    const result = work({
      pullRequests: [pull("ready", { issues: [{ id: "i1" } as never] })],
      readiness: { ready: { state: "ready" } },
      assigned: [issue("i1", { status: "in_review" })],
    });
    expect(result.resume).toEqual([]);
    expect(result.review).toMatchObject([{ state: "ready", pullRequest: { prId: "ready" } }]);
  });
});

describe("what is left out", () => {
  it("drops side chats, finished conversations, old ones and old pages", () => {
    expect(cards({
      sessions: [
        session("side", { status: "waiting_input", sideChatOf: { sessionId: "main", nativeSessionId: null, deleted: false } }),
        session("merged", { pullRequests: [onPullRequest("pr", "merged")] }),
        session("old", { updatedAt: ago(8 * DAY), heartbeatAt: null }),
      ],
      pages: [page("old-page", { updated_at: ago(15 * DAY) })],
    })).toEqual([]);
  });

  it("drops everything of a hidden project, and keeps a conversation without a project", () => {
    const result = work({
      shown: () => false,
      sessions: [session("hidden", { unread: true }), session("free", { unread: true, projectId: null })],
      pullRequests: [pull("pr"), pull("review", { createdByMe: false, reviewRequestedForMe: true })],
      assigned: [issue("i1"), issue("next", { status: "todo" })],
      pages: [page("page")],
    });
    expect(result.resume.map(idOf)).toEqual(["free"]);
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

describe("the issues to start", () => {
  const ready = [
    issue("backlog", { status: "backlog", priority: "urgent" }),
    issue("low", { status: "todo", priority: "low" }),
    issue("high", { status: "todo", priority: "high" }),
    issue("more", { status: "backlog" }),
  ];

  it("offers the next ones only when nothing is in progress", () => {
    expect(work({ assigned: ready }).toStart.map((item) => item.issue.id)).toEqual(["high", "low", "backlog"]);
    expect(work({ assigned: ready }).toStart).toHaveLength(TO_START_SHOWN);
    expect(work({ assigned: [...ready, issue("started")] }).toStart).toEqual([]);
  });

  it("opens on a close deadline, which alone is not work to resume", () => {
    const due = issue("due", { status: "backlog", due_date: "2026-12-23" });
    const result = work({ assigned: [...ready, due], dueSoon: [due] });
    expect(result.resume).toEqual([]);
    expect(result.toStart.map((item) => [item.issue.id, item.due])).toEqual([["due", true], ["high", false], ["low", false]]);
  });
});
