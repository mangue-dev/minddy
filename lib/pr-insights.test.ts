// @vitest-environment jsdom

import { act, createElement, type ComponentProps, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PrInsights } from "@/components/pull-requests/pr-insights";
import type { CheckState, ChecksSummary } from "@/lib/agent-api";
import type { ReadinessBlocker } from "@/lib/pr-readiness";
import messages from "@/messages/en.json";
import { groupReviewThreads } from "@/lib/pr-review-threads";
import { AI_REVIEW_PROVIDERS } from "@/lib/pr-ai-review/providers";

vi.mock("@/components/ui/app-tooltip", () => ({
  AppTooltip: ({ children }: { children: ReactElement }) => children,
}));
vi.mock("@/components/numo-icon", () => ({ NumoIcon: () => createElement("span", { "data-numo-icon": true }) }));
vi.mock("@/components/git/forge-user-avatar", () => ({
  ForgeUserAvatar: ({ user }: { user: { login: string } }) => createElement("span", { "data-reviewer-login": user.login }),
}));

function checks(...states: CheckState[]): ChecksSummary {
  return {
    state: states.includes("failure") ? "failure" : states.includes("pending") ? "pending" : "success",
    passing: states.filter((state) => state === "success" || state === "neutral").length,
    total: states.length,
    startedAt: "2026-10-05T10:00:00Z",
    completedAt: states.includes("pending") ? null : "2026-10-05T10:01:32Z",
    checks: states.map((state, index) => ({
      name: `Check ${index + 1}`, state,
      url: null, appName: null, appAvatarUrl: null, description: null,
      startedAt: "2026-10-05T10:00:00Z", completedAt: null,
      durationMs: state === "pending" ? null : 92_000, required: true, rerunRef: null,
    })),
  };
}

describe("pull request insight properties", () => {
  let root: Root;
  let container: HTMLDivElement;
  let props: ComponentProps<typeof PrInsights>;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
    props = {
      readiness: null, checks: checks("success"), provider: "github", deployment: null,
      conversationThreads: [], timeline: [], requestedReviewers: [], canRequestReviewer: true,
      onRequestReviewer: vi.fn(), canAct: () => false, acting: null, onAction: vi.fn(),
      onOpenConversations: vi.fn(), onOpenReviewApprove: vi.fn(), onStartFileReview: vi.fn(),
      numoMerge: null, checksOpen: false,
      onChecksOpenChange: vi.fn(),
    };
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    delete (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT;
  });

  async function render() {
    await act(async () => root.render(createElement(NextIntlClientProvider, {
      locale: "en", messages, timeZone: "UTC", now: new Date("2026-10-05T10:02:00Z"),
      children: createElement(PrInsights, props),
    })));
  }

  function trigger(id: string) {
    return document.querySelector<HTMLButtonElement>(`[data-testid="pr-status-card-${id}"]`)!;
  }

  it.each([
    { kind: "policy", action: "enable_auto_merge", statusLabel: "Policy blocked", actionLabel: "Open merge flow" },
  ] as const)("announces the status and direct action for $kind", async ({ kind, action, statusLabel, actionLabel }) => {
    const blocker: ReadinessBlocker = { id: kind, kind, action, required: true, status: "blocked", source: "pull_request" };
    props.readiness = { state: "draft", blockers: [blocker], passed: [], mergeAllowed: false, methods: [], preferredMethod: null };
    props.canAct = () => true;
    await render();
    expect(trigger(kind).getAttribute("aria-label")).toBe(`${statusLabel}: ${actionLabel}`);
    await act(async () => trigger(kind).click());
    expect(props.onAction).toHaveBeenCalledExactlyOnceWith(blocker);
    expect(document.querySelector('[data-slot="popover-content"]')).toBeNull();
    props.acting = action;
    await render();
    expect(trigger(kind).disabled).toBe(true);
    expect(trigger(kind).getAttribute("aria-label")).toBe(`${statusLabel}: ${actionLabel}`);
    await act(async () => trigger(kind).click());
    expect(props.onAction).toHaveBeenCalledOnce();
  });

  it("keeps checks and reviews available without empty conversation rows", async () => {
    props.checks = checks();
    await render();
    expect(trigger("checks").textContent).toBe("No checks");
    expect(trigger("checks").getAttribute("aria-label")).toContain("No checks");
    expect(trigger("checks").querySelector("circle")).not.toBeNull();
    expect(trigger("reviews").textContent).toBe("No reviews yet");
    expect(trigger("reviews").getAttribute("aria-label")).toContain("No reviews yet");
    expect(trigger("reviews").querySelector("svg")).not.toBeNull();
    expect(trigger("reviews").querySelector("[data-numo-icon]")).toBeNull();
    expect(trigger("conversations")).toBeNull();
  });

  it("opens one reviewer picker action and dismisses the popover", async () => {
    await render();
    await act(async () => trigger("reviews").click());
    const popover = document.querySelector('[data-testid="pr-reviews-popover"]');
    expect(popover).not.toBeNull();
    expect(container.contains(popover)).toBe(false);
    const request = popover!.querySelector<HTMLButtonElement>('[data-testid="pr-request-reviewer"]')!;
    await act(async () => request.click());
    expect(document.querySelector('[data-testid="pr-reviews-popover"]')).toBeNull();
    expect(props.onRequestReviewer).toHaveBeenCalledOnce();
  });

  it("names failed checks in a red pill, and tints a passed verdict green", async () => {
    props.checks = checks("failure", "pending");
    await render();
    expect(document.querySelector('[data-testid="pr-insight-blockers"]')).toBeNull();
    // The other check still runs, so its clock follows the verdict.
    expect(trigger("checks").textContent).toMatch(/^Failed\d/);
    expect(trigger("checks").getAttribute("aria-label")).toContain("1 check failed");
    expect(trigger("checks").className).toMatch(/bg-destructive/);
    expect(trigger("checks").className).not.toMatch(/border/);
    // The pill carries the verdict; the row label stays neutral.
    const label = trigger("checks").closest(".min-h-9")!.firstElementChild!;
    expect(label.classList.contains("text-destructive")).toBe(false);
    // No verdict yet: a neutral pill, neither green nor red.
    expect(trigger("reviews").className).not.toMatch(/bg-destructive|bg-success/);
    props.checks = checks("success");
    await render();
    expect(trigger("checks").className).toMatch(/bg-success/);
  });

  it("tells a queued check from a running one", async () => {
    const queue = (summary: ChecksSummary, ...queued: number[]) => ({
      ...summary,
      checks: summary.checks.map((check, index) => queued.includes(index) ? { ...check, queued: true, startedAt: null } : check),
    });
    props.checks = queue(checks("pending", "pending"), 1);
    await render();
    expect(trigger("checks").getAttribute("aria-label")).toContain("1 check in progress");
    props.checks = queue(checks("pending", "pending"), 0, 1);
    props.checksOpen = true;
    await render();
    expect(trigger("checks").getAttribute("aria-label")).toContain("2 checks queued");
    const rows = [...document.querySelectorAll<HTMLElement>('[data-testid="pr-check-row"]')];
    expect(rows).toHaveLength(2);
    for (const row of rows) {
      expect(row.hasAttribute("data-check-queued")).toBe(true);
      expect(row.textContent).toContain(messages.PullRequests.checkStateQueued);
      expect(row.textContent).not.toContain(messages.PullRequests.checkStatePending);
      // No clock: the check has not started.
      expect(row.querySelector(".font-mono")?.textContent).toBe("");
    }
  });

  it("retains the checks row and completion circle when a suite settles", async () => {
    props.checks = checks("pending", "success");
    await render();
    const before = trigger("checks");
    expect(before.querySelectorAll("circle")).toHaveLength(2);
    props.checks = checks("success", "success");
    await render();
    expect(trigger("checks")).toBe(before);
    expect(trigger("checks").getAttribute("aria-label")).toContain("2 checks passed");
    // A settled suite reads as its verdict; the clock only runs while checks do.
    expect(trigger("checks").textContent).toBe("Passed");
    expect(trigger("checks").querySelectorAll("circle")).toHaveLength(2);
  });

  it("does not count skipped checks as passed checks", async () => {
    props.checks = checks("success", "neutral");
    await render();
    expect(trigger("checks").getAttribute("aria-label")).toContain("1 check passed");
    props.checks = checks("neutral", "neutral");
    await render();
    expect(trigger("checks").getAttribute("aria-label")).toContain("Skipped");
  });

  it("keeps the rows in one fixed order whatever their state, and lets another control open the checks", async () => {
    const order = () => [...document.querySelectorAll('[data-testid^="pr-status-card-"]')].map((node) => node.getAttribute("data-testid"));
    props.readiness = { state: "ready", blockers: [], passed: [{ id: "mergeable", kind: "mergeability", required: true, source: "pull_request" }], mergeAllowed: true, methods: [], preferredMethod: null };
    await render();
    const before = order();
    expect(before).toEqual(["pr-status-card-checks", "pr-status-card-reviews", "pr-status-card-branch"]);
    props.checks = checks("failure");
    await render();
    expect(order()).toEqual(before);
    props.checksOpen = true;
    await render();
    expect(document.querySelector('[data-testid="pr-checks-popover"]')).not.toBeNull();
  });

  it("opens a menu to update an out-of-date branch, and the fix prompt for conflicts", async () => {
    const outOfDate: ReadinessBlocker = { id: "branch-out-of-date", kind: "branch", action: "update_branch", required: true, status: "blocked", source: "repository" };
    props.readiness = { state: "branch_out_of_date", blockers: [outOfDate], passed: [], mergeAllowed: false, methods: [], preferredMethod: null };
    props.canAct = () => true;
    await render();
    await act(async () => trigger("branch").click());
    expect(props.onAction).not.toHaveBeenCalled();
    await act(async () => trigger("branch").dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })));
    const update = document.querySelector<HTMLElement>('[data-testid="pr-branch-menu"] [data-testid="pr-card-update-branch"]')!;
    expect(update.textContent).toBe("Update branch");
    await act(async () => update.click());
    expect(props.onAction).toHaveBeenCalledExactlyOnceWith(outOfDate);

    const onCopy = vi.fn();
    props.fix = { onCopy };
    props.readiness = { ...props.readiness, state: "conflicts", blockers: [{ id: "conflicts", kind: "conflicts", action: "open_forge", required: true, status: "blocked", source: "pull_request" }] };
    await render();
    expect(trigger("branch").textContent).toBe("Conflicts");
    await act(async () => trigger("branch").dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })));
    const copy = document.querySelector<HTMLElement>('[data-testid="pr-branch-menu"] [data-testid="pr-branch-fix-copy"]')!;
    await act(async () => copy.click());
    expect(onCopy).toHaveBeenCalledOnce();
    expect(copy.textContent).toBe("Copied");
  });

  it("gives a draft or an unanswered mergeability no row of its own", async () => {
    props.readiness = { state: "draft", passed: [], mergeAllowed: false, methods: [], preferredMethod: null, blockers: [
      { id: "draft", kind: "draft", action: "mark_ready", required: true, status: "blocked", source: "pull_request" },
      { id: "mergeability", kind: "mergeability", action: "open_forge", required: true, status: "pending", source: "pull_request" },
    ] };
    props.canAct = () => true;
    await render();
    expect(trigger("draft")).toBeNull();
    expect(trigger("mergeability")).toBeNull();
    expect(trigger("branch").textContent).toBe("Unknown");
  });

  it("always shows whether the branch is up to date once the forge has answered", async () => {
    await render();
    expect(trigger("branch")).toBeNull();
    const readiness = (blockers: ReadinessBlocker[], mergeable: boolean) => ({
      state: "ready" as const, blockers, mergeAllowed: blockers.length === 0, methods: [], preferredMethod: null,
      passed: mergeable ? [{ id: "mergeable", kind: "mergeability" as const, required: true, source: "pull_request" as const }] : [],
    });
    props.readiness = readiness([], true);
    await render();
    expect(trigger("branch").textContent).toBe("Up to date");
    props.readiness = readiness([{ id: "branch-out-of-date", kind: "branch", action: "update_branch", required: false, status: "pending", source: "repository" }], false);
    await render();
    expect(trigger("branch").textContent).toBe("Out of date");
    props.readiness = readiness([{ id: "conflicts", kind: "conflicts", action: "open_forge", required: true, status: "blocked", source: "pull_request" }], false);
    await render();
    expect(trigger("branch").textContent).toBe("Conflicts");
    expect(document.querySelector('[data-testid="pr-status-card-conflicts"]')).toBeNull();
    // A forge that blocks the merge for another reason does not say whether the branch is behind.
    props.readiness = readiness([], false);
    await render();
    expect(trigger("branch").textContent).toBe("Unknown");
  });
  it("keeps a human change request blocking", async () => {
    props.timeline = [{
      id: "review:1", kind: "reviewed", actor: { login: "reviewer", avatar_url: null },
      createdAt: "2026-10-05T09:00:00Z", reviewState: "changes_requested",
    }];
    await render();
    expect(trigger("reviews").closest("[data-tone]")!.getAttribute("data-tone")).toBe("danger");
    expect(trigger("reviews").textContent).toBe("Changes requested");
    expect(trigger("reviews").getAttribute("aria-label")).toContain("Changes requested");
    expect(trigger("reviews").querySelector('[data-reviewer-login="reviewer"]')).not.toBeNull();
  });

  it("shimmers only active external review logos", async () => {
    const provider = AI_REVIEW_PROVIDERS[0];
    props.aiReviews = [{ provider, state: "running", startedAt: "2026-10-07T10:00:00Z", durationMs: null, updatedAt: "2026-10-07T10:00:00Z", url: null }];
    await render();
    expect(trigger("reviews").querySelector(".review-logo-shimmer")).not.toBeNull();
    props.aiReviews = [{ ...props.aiReviews[0], state: "clean" }];
    await render();
    expect(trigger("reviews").querySelector(".review-logo-shimmer")).toBeNull();
  });

  it("shows check results and durations without details links in the popover", async () => {
    props.checks = checks("success", "pending");
    props.checks.checks[0].url = "https://github.com/test/repository/actions/runs/1";
    props.checksOpen = true;
    await render();
    const popover = document.querySelector('[data-testid="pr-checks-popover"]')!;
    expect(popover.querySelector("a")).toBeNull();
    expect(popover.querySelector("h3")).toBeNull();
    expect(popover.getAttribute("aria-label")).toBe("Checks");
    expect(popover.textContent).toContain("Check 1");
    expect(popover.textContent).toContain("Passed");
    expect(popover.textContent).toContain("Running");
    expect(popover.textContent).toContain("1 min 32s");
  });

  it("shows human reviewer avatars and external logos without duplicate bot avatars", async () => {
    const provider = AI_REVIEW_PROVIDERS[0];
    const bot = { login: provider.githubLogins[0], avatar_url: null };
    props.timeline = [
      { id: "review:human", kind: "reviewed", actor: { login: "reviewer", avatar_url: null }, createdAt: null, reviewState: "commented" },
      { id: "review:bot", kind: "reviewed", actor: bot, createdAt: null, reviewState: "commented" },
    ];
    props.requestedReviewers = [{ login: "reviewer", avatar_url: null }, { login: "pending-reviewer", avatar_url: null }];
    props.aiReviews = [{ provider, state: "completed", startedAt: null, durationMs: 30_000, updatedAt: "2026-10-05T10:00:00Z", url: null }];
    await render();
    const button = trigger("reviews");
    expect(button.textContent).toBe(messages.PullRequests.pendingReviewRequests);
    expect(button.querySelectorAll('[data-reviewer-login="reviewer"]')).toHaveLength(1);
    expect(button.querySelector('[data-reviewer-login="pending-reviewer"]')).not.toBeNull();
    expect(button.querySelector(`[data-reviewer-login="${bot.login}"]`)).toBeNull();
    expect(button.querySelector(`[data-testid="pr-review-provider-${provider.id}"]`)).not.toBeNull();
  });

  it("opens running checks with the page clock instead of resetting to provider time", async () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date("2026-10-05T10:05:00Z"));
      props.checks = checks("pending");
      props.checksOpen = true;
      await render();
      expect(document.querySelector('[data-testid="pr-check-row"] .font-mono')!.textContent).toBe("5 min 0s");
      props.checksOpen = false;
      await render();
      await act(async () => vi.advanceTimersByTime(60_000));
      props.checksOpen = true;
      await render();
      const duration = () => document.querySelector('[data-testid="pr-check-row"] .font-mono')!.textContent;
      expect(duration()).toBe("6 min 0s");
      props.checksOpen = false;
      await render();
      await act(async () => vi.advanceTimersByTime(60_000));
      props.checksOpen = true;
      await render();
      expect(duration()).toBe("7 min 0s");
    } finally {
      vi.useRealTimers();
    }
  });

  it.each(["requested", "running", "completed", "clean", "findings", "failed", "skipped"] as const)("groups %s agent metadata and verdicts below one banner without agent actions", async (state) => {
    const provider = AI_REVIEW_PROVIDERS[0];
    props.onRequestAiReview = vi.fn();
    props.timeline = [{ id: "review:codex", kind: "reviewed", actor: { login: provider.githubLogins[0], avatar_url: null }, createdAt: "2026-10-05T10:00:00Z", reviewState: "approved" }];
    props.aiReviews = [{ provider, state, startedAt: "2026-10-05T10:00:00Z", durationMs: 30_000, updatedAt: "2026-10-05T10:00:30Z", url: "https://github.com/test/repository/pull/1" }];
    props.requestedReviewers = [{ login: provider.githubLogins[0], avatar_url: null }, { login: "pending-reviewer", avatar_url: null }];
    await render();
    await act(async () => trigger("reviews").click());
    const section = document.querySelector(`[data-testid="pr-insight-detail-ai-review-${provider.id}"]`)!;
    const header = section.querySelector("header")!;
    expect(header.textContent).toBe(provider.name);
    expect(section.querySelector("button")).toBeNull();
    expect(section.querySelector("time")).not.toBeNull();
    expect(section.textContent).toContain("approved");
    expect(header.textContent).not.toContain("approved");
    expect(document.querySelector('[data-testid="pr-reviews-details"]')!.querySelectorAll(`[data-reviewer-login="${provider.githubLogins[0]}"]`)).toHaveLength(0);
    const pending = document.querySelector('[data-testid="pr-reviews-details"] [data-reviewer-login="pending-reviewer"]')!;
    expect(pending.closest("header")).not.toBeNull();
  });

  it("opens the feedback sidebar directly from the conversation value", async () => {
    props.conversationThreads = groupReviewThreads([{
      id: 1, body: "Review feedback", path: "app.tsx", line: 1, original_line: 1,
      side: "RIGHT", start_line: null, original_start_line: null, start_side: null,
      in_reply_to_id: null, review_id: 1, diff_hunk: "@@ -1 +1 @@", user: { login: "reviewer", avatar_url: null },
      created_at: "2026-10-05T10:00:00Z", html_url: "https://example.test/review/1",
    }]);
    await render();
    expect(trigger("conversations").getAttribute("aria-label")).toContain(messages.PullRequests.viewConversations);
    await act(async () => trigger("conversations").click());
    expect(props.onOpenConversations).toHaveBeenCalledOnce();
    expect(document.querySelector('[data-slot="popover-content"]')).toBeNull();
    expect(trigger("conversations").hasAttribute("aria-expanded")).toBe(false);
    expect(trigger("conversations").querySelectorAll("svg")).toHaveLength(1);
  });

  it("keeps deployment copy feedback visible and closes the menu when viewing the deployment", async () => {
    const url = "https://preview.example.test";
    const writeText = vi.fn().mockResolvedValue(undefined);
    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    const originalClipboard = Object.getOwnPropertyDescriptor(navigator, "clipboard");
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    try {
      props.deployment = { status: "success", url, startedAt: null, durationMs: 30_000 };
      await render();
      await act(async () => trigger("deployment").dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })));
      const copy = document.querySelector<HTMLElement>('[data-testid="pr-card-copy-deployment"]')!;
      const view = document.querySelector<HTMLElement>('[data-testid="pr-card-view-deployment"]')!;
      expect(document.querySelector('[data-testid="pr-deployment-menu"]')?.getAttribute("role")).toBe("menu");
      expect(copy.querySelector("svg")).not.toBeNull();
      expect(view.querySelector("svg")).not.toBeNull();
      await act(async () => copy.click());
      expect(writeText).toHaveBeenCalledWith(url);
      expect(copy.textContent).toBe("Copied");
      expect(document.contains(copy)).toBe(true);
      await act(async () => view.click());
      expect(open).toHaveBeenCalledWith(url, "_blank", "noreferrer");
      expect(document.contains(view)).toBe(false);
    } finally {
      open.mockRestore();
      if (originalClipboard) Object.defineProperty(navigator, "clipboard", originalClipboard);
      else Reflect.deleteProperty(navigator, "clipboard");
    }
  });

});
