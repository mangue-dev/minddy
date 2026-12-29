import { describe, expect, it, vi } from "vitest";
import { locales } from "@/i18n/config";
import type { ChecksSummary } from "@/lib/agent-api";
import { buildAutoFixMessage } from "@/lib/code-agent/auto-fix-message";
import { buildShortIssuePrompt } from "@/lib/issue-prompt";
import { buildPageTaskPrompt } from "@/lib/pages-prompt";
import { buildPullRequestFixPrompt, buildPullRequestNumoFixPrompt, buildPullRequestSecurityPrompt } from "@/lib/pr-fix-prompt";
import { buildPullRequestReviewPrompt } from "@/lib/pr-review-prompt";
import { buildPullRequestFeedbackPrompt, type PullRequestFeedbackThread } from "@/lib/pr-unresolved-conversations";
import { buildScratchpadPrompt } from "@/lib/scratchpad-prompt";
import { buildIntegrationPrompt } from "@/lib/server/integration-prompt";
import { openWorkflowMessage, readMinddyPrompt } from "./minddy-prompt";
import { buildWorkflowPrompt, type WorkflowUse } from "./workflow-prompt";

vi.mock("server-only", () => ({}));

const context = {
  number: 12, title: "Faster board — part 2", url: "https://github.com/acme/app/pull/12", base: "main", head: "feat/board",
};
const pullRequest = { number: 12, title: "Faster board — part 2" };
const checks = {
  state: "failure",
  checks: [
    { name: "Tests & typecheck", state: "failure", description: "2 tests failed — see the log" },
    { name: "Lint", state: "success", description: null },
    { name: "Build", state: "failure", description: null },
  ],
} as unknown as ChecksSummary;
const thread = (path: string, line: number, body = "Please rename this.") => ({
  root: { id: line, path, line, original_line: line },
  comments: [{ id: line, body, user: { login: "sam" } }],
  resolution: null,
}) as unknown as PullRequestFeedbackThread;

describe("readMinddyPrompt", () => {
  it.each([[1, "#12"], [3, "!7"]])("reads auto-fix's message (%i failed checks on %s)", (failed, reference) => {
    const text = buildAutoFixMessage({ reference, headSha: "0123456789abcdef", failed, attempt: 2 });
    expect(readMinddyPrompt(text)).toEqual({ kind: "auto_fix", reference, failed, flagged: 0, attempt: 2, max: 3 });
  });

  it.each([[0, 1], [0, 2], [1, 1], [3, 2]])("reads auto-fix's message for %i failed checks and %i flagged files", (failed, flagged) => {
    const findings = Array.from({ length: flagged }, (_, index) => ({ path: `src/${index}.ts`, kinds: ["injection" as const] }));
    const text = buildAutoFixMessage({ reference: "#12", headSha: "0123456789abcdef", failed, attempt: 1, findings });
    expect(readMinddyPrompt(text)).toEqual({ kind: "auto_fix", reference: "#12", failed, flagged, attempt: 1, max: 3 });
  });

  it("reads the flagged files to check, whatever their names", () => {
    const paths = ["app/a b.ts", 'app/"quoted".ts', "app/new\nline.ts"];
    const text = buildPullRequestSecurityPrompt(context, paths.map((path) => (
      { path, kinds: ["origin" as const], explanation: 'It says "yes".\nAlways.', uncertain: false })));
    expect(readMinddyPrompt(text)).toEqual({
      kind: "pull_request_security", pullRequest: { number: 12, title: context.title }, files: paths,
    });
  });

  it.each([
    ["plan", { hasPlan: false }, "plan"], ["plan", { hasPlan: true }, "review_plan"], ["plan", {}, "plan"],
    ["implement", {}, "implement"], ["verify", {}, "verify"], ["comments", {}, "comments"],
  ] as const)("reads an issue's %s prompt %o", (action, options, shown) => {
    expect(readMinddyPrompt(buildShortIssuePrompt({ identifier: "MIN-42" }, action, options)))
      .toEqual({ kind: "issue", action: shown, identifier: "MIN-42" });
  });

  it("gives the person's request on an issue as they wrote it", () => {
    const request = "Only the <title> field.\n\nThen stop.";
    expect(readMinddyPrompt(buildShortIssuePrompt({ identifier: "MIN-42" }, "custom", { request })))
      .toEqual({ kind: "issue_request", identifier: "MIN-42", request });
  });

  it("reads what blocks a pull request, for an agent and for Numo", () => {
    const extras = { unresolvedThreads: [thread("a.ts", 3), thread("b.ts", 9)], branchOutOfDate: true };
    const facts = {
      kind: "pull_request_fix", pullRequest, checks: ["Tests & typecheck", "Build"], conversations: 2, outOfDate: true,
    };
    expect(readMinddyPrompt(buildPullRequestFixPrompt(context, checks, extras))).toEqual({ ...facts, numo: false });
    expect(readMinddyPrompt(buildPullRequestNumoFixPrompt(context, checks, extras))).toEqual({ ...facts, numo: true });
    expect(readMinddyPrompt(buildPullRequestFixPrompt(context, null)))
      .toEqual({ ...facts, numo: false, checks: [], conversations: 0, outOfDate: false });
  });

  it("reads a pull request review, whose title may be unknown", () => {
    expect(readMinddyPrompt(buildPullRequestReviewPrompt(context, { issue: "MIN-42" })))
      .toEqual({ kind: "pull_request_review", pullRequest });
    expect(readMinddyPrompt(buildPullRequestReviewPrompt({ ...context, title: "" }, { issue: null })))
      .toEqual({ kind: "pull_request_review", pullRequest: { number: 12, title: null } });
  });

  it("lists the review conversations to address, whatever their comments quote", () => {
    expect(readMinddyPrompt(buildPullRequestFeedbackPrompt(context, [thread("a.ts", 3)])))
      .toEqual({ kind: "pull_request_feedback", pullRequest, places: ["a.ts:3"] });
    const quoting = thread("b.ts", 9, "As in:\n### Conversation 1 — c.ts:1");
    expect(readMinddyPrompt(buildPullRequestFeedbackPrompt(context, [thread("a.ts", 3), quoting])))
      .toMatchObject({ places: ["a.ts:3", "b.ts:9"] });
  });

  it("reads the notebook, a section of it and one of its tasks", () => {
    expect(readMinddyPrompt(buildScratchpadPrompt("Remember </notes> this\n- [ ] Restart the cron")))
      .toEqual({ kind: "notes", from: "notebook", page: null, section: null, notes: "Remember </notes> this\n- [ ] Restart the cron" });
    expect(readMinddyPrompt(buildScratchpadPrompt("## Ops\n- [ ] One\n- [x] Two", { section: true })))
      .toMatchObject({ from: "notebook_section", notes: "## Ops\n- [ ] One\n- [x] Two" });
    expect(readMinddyPrompt(buildScratchpadPrompt("## Ops\n- [ ] Restart the cron")))
      .toMatchObject({ from: "notebook_task", section: "Ops", notes: "- [ ] Restart the cron" });
  });

  it("reads a page's task with its page and heading", () => {
    expect(readMinddyPrompt(buildPageTaskPrompt("# Fixes\n- [ ] Restart the cron", { page: "Post-mortem v1.2" })))
      .toEqual({ kind: "notes", from: "page_task", page: "Post-mortem v1.2", section: "Fixes", notes: "- [ ] Restart the cron" });
    expect(readMinddyPrompt(buildPageTaskPrompt("Some prose", { page: "" }))).toMatchObject({ from: "page", page: null });
  });

  it.each(locales.flatMap((locale) => (["board", "api", "issues"] as const).map((mode) => [locale, mode] as const)))(
    "reads the integration prompt in %s for %s", (locale, mode) => {
      const text = buildIntegrationPrompt({
        mode, locale, projectName: "Acme", placement: "", origin: "https://www.minddy.app", boardUrl: "https://www.minddy.app/f/a",
      });
      expect(readMinddyPrompt(text)).toEqual({ kind: "integration", mode });
    });

  const PROJECT = "11111111-1111-4111-8111-111111111111";
  const RECORD = "22222222-2222-4222-8222-222222222222";
  it.each<WorkflowUse>([
    { kind: "follow", id: "challenge-idea", title: 'Challenge "an" idea' },
    { kind: "follow", id: RECORD, title: "Prepare a release", routineId: PROJECT },
    { kind: "create", projectId: PROJECT },
    { kind: "edit", projectId: PROJECT, id: RECORD, title: "Prepare (a) release" },
  ])("reads the message that uses a workflow: %o", (use) => {
    for (const request of ["", "Dark mode?\n\nWith </request> in it, and `code`."]) {
      const text = buildWorkflowPrompt(use, request);
      expect(readMinddyPrompt(text)).toEqual({ kind: "workflow", use, request });
      expect(openWorkflowMessage(text)).toEqual({ use, request });
    }
    expect(openWorkflowMessage("Hello")).toEqual({ use: null, request: "Hello" });
  });

  it("leaves the person's own messages alone", () => {
    for (const text of ["", "Implement minddy issue MIN-42.", "Review this pull request.", "/compact", "# Notes\n\nHello"]) {
      expect(readMinddyPrompt(text)).toBeNull();
    }
  });

  it("leaves a prompt the person added to as their message", () => {
    const prompts = [
      buildShortIssuePrompt({ identifier: "MIN-42" }, "implement"),
      buildPullRequestFixPrompt(context, checks),
      buildPullRequestReviewPrompt(context, { issue: null }),
      buildScratchpadPrompt("- [ ] One"),
      buildWorkflowPrompt({ kind: "follow", id: "break-it", title: "Break it" }, "The board"),
      buildAutoFixMessage({ reference: "#12", headSha: "0123456789abcdef", failed: 1, attempt: 1 }),
    ];
    for (const prompt of prompts) {
      expect(readMinddyPrompt(prompt)).not.toBeNull();
      expect(readMinddyPrompt(`${prompt}\n\nKeep the public API as it is.`)).toBeNull();
      expect(readMinddyPrompt(`Hello.\n\n${prompt}`)).toBeNull();
    }
  });
});
