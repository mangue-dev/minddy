import { beforeEach, describe, expect, it, vi } from "vitest";

import { parseDesktopLocalNotification } from "@/lib/desktop/local-notification";
import type { CodeEvent } from "./events";
import { CodeSessionNotifier } from "./session-notifications";
import type { CodeSession } from "./sessions";

const NOW = Date.parse("2026-12-17T15:00:00Z");
const at = "2026-12-17T14:59:58Z";
const session: CodeSession = {
  id: "8b1e04aa-0000-4000-8000-000000000001", projectId: "3f2a9c81-0000-4000-8000-000000000001", withoutFolder: false, issueId: null, issueRef: null,
  pullRequestId: null, pullRequestRef: null, pullRequestState: null, pullRequests: [], autoFix: "off", pinnedAt: null, unread: false, origin: "free", cli: "claude", cliVersion: null, nativeSessionId: null, deviceId: "d1", deviceUserId: "u1",
  title: "Tidy the parser", branch: null, model: null, effort: null, fastMode: false, permissionMode: null, turnKind: null, status: "running",
  heartbeatAt: null, createdAt: at, updatedAt: at, owner: { id: "me", name: "Camille", avatarSeed: null },
};
const finished = (seq: number, reason: "done" | "interrupted" | "error" = "done", extra = {}): CodeEvent =>
  ({ seq, at, type: "turn_finished", turnId: "t", reason, ...extra });
const question = (seq: number): CodeEvent => ({
  seq, at, type: "question", requestId: "q",
  questions: [{ question: "Which parser?", header: "", multiSelect: false, options: [] }],
});
const approval = (seq: number, extra = {}): CodeEvent =>
  ({ seq, at, type: "approval", requestId: "a", tool: "Bash", summary: "rm -r dist", ...extra });

const show = vi.fn();
const dismiss = vi.fn();
let focused: boolean;
let notifier: CodeSessionNotifier;

beforeEach(() => {
  vi.clearAllMocks();
  focused = false;
  notifier = new CodeSessionNotifier({
    show, dismiss, focused: () => focused, now: () => NOW,
    text: () => ({
      finished: (cli) => `${cli} finished.`, failed: (cli) => `${cli} failed.`, approval: (tool) => `Allow ${tool}?`,
    }),
  });
});

describe("code session notifications", () => {
  it("says that a turn ended, on a payload the main process accepts", () => {
    notifier.receive(session, [finished(4)]);
    expect(show).toHaveBeenCalledExactlyOnceWith({
      id: `code:${session.id}:4`, title: "Tidy the parser", body: "Claude Code finished.", target: "/agents?session=8b1e04aa",
    });
    expect(parseDesktopLocalNotification(show.mock.calls[0][0])).not.toBeNull();
  });

  it("shows a question and a permission request, a sub-agent's included", () => {
    notifier.receive(session, [question(1)]);
    notifier.receive(session, [approval(2, { parent: "sub" })]);
    expect(show.mock.calls.map(([payload]) => payload.body)).toEqual(["Which parser?", "Allow Bash?"]);
  });

  it("opens an issue's conversation in its issue", () => {
    const issueId = "5c0d7e12-0000-4000-8000-000000000001";
    notifier.receive({ ...session, origin: "issue", issueId }, [finished(1)]);
    expect(show.mock.calls[0][0].target).toMatch(/^\/projects\/3f2a9c81\?issue=5c0d7e12&session=8b1e04aa$/);
  });

  it("stays silent for what the person sees, did, or already missed", () => {
    focused = true;
    notifier.receive(session, [finished(1)]);
    focused = false;
    notifier.receive(session, [finished(1)]);
    notifier.receive(session, [finished(2, "interrupted")]);
    notifier.receive(session, [finished(3, "done", { parent: "sub" })]);
    notifier.receive(session, [{ ...finished(4), at: "2026-12-17T14:00:00Z" }]);
    expect(show).not.toHaveBeenCalled();
  });

  it("drops a question's banner once answered, not when a sub-agent ends", () => {
    notifier.receive(session, [question(1)]);
    notifier.receive(session, [finished(2, "done", { parent: "sub" })]);
    expect(dismiss).not.toHaveBeenCalled();
    notifier.receive(session, [{ seq: 3, at, type: "question_answered", requestId: "q", answers: [] }]);
    expect(dismiss).toHaveBeenCalledExactlyOnceWith(`code:${session.id}:1`);
  });

  it("says nothing about a question answered in the same batch", () => {
    notifier.receive(session, [question(1), { seq: 2, at, type: "question_answered", requestId: "q", answers: [] }]);
    expect(show).not.toHaveBeenCalled();
  });

  it("takes its banners down with the account", () => {
    notifier.receive(session, [finished(1)]);
    notifier.receive({ ...session, id: "9c1e04aa-0000-4000-8000-000000000002" }, [finished(1)]);
    notifier.dismissAll();
    expect(dismiss).toHaveBeenCalledTimes(2);
  });
});
