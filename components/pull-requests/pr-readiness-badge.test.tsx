// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import { PrReadinessBadge, PrReadinessControl } from "./pr-readiness";
import type { PullRequestReadiness } from "@/lib/pr-readiness";

// The full design system pulls in emoji data that Node cannot import without attributes.
vi.mock("@/components/ui/badge", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  Badge: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
}));
vi.mock("@/components/pull-requests/pr-insights", () => ({ ChecksDonut: () => null }));

const render = (node: React.ReactNode) =>
  renderToStaticMarkup(<NextIntlClientProvider locale="en" messages={messages}>{node}</NextIntlClientProvider>);

describe("PrReadinessBadge", () => {
  it("says the readiness is loading only while no read has failed", () => {
    expect(render(<PrReadinessBadge readiness={null} />)).toContain(messages.PullRequests.readinessLoading);
    const failed = render(<PrReadinessBadge readiness={null} unavailable />);
    expect(failed).toContain(messages.PullRequests.readinessUnavailable);
    expect(failed).not.toContain(messages.PullRequests.readinessLoading);
  });

  it("shows the draft state of a draft pull request instead of a loading label", () => {
    const draft = { state: "draft", blockers: [], passed: [], mergeAllowed: false } as unknown as PullRequestReadiness;
    const html = render(<PrReadinessBadge readiness={draft} unavailable />);
    expect(html).toContain(messages.PullRequests.readinessDraft);
    expect(html).not.toContain(messages.PullRequests.readinessLoading);
  });
});

describe("PrReadinessControl trigger", () => {
  const readiness = (state: string) =>
    ({ state, blockers: [], passed: [], mergeAllowed: state === "ready", methods: ["squash"], preferredMethod: "squash" }) as unknown as PullRequestReadiness;
  const element = (state: string, overrides: { merging?: boolean; mergeFlowActive?: boolean; fix?: { onCopy: () => void } } = {}) => (
    <NextIntlClientProvider locale="en" messages={messages}>
      <PrReadinessControl readiness={readiness(state)} providerName="GitHub" canAct={() => false} acting={null}
        onAction={() => {}} canMerge merging={overrides.merging ?? false} onMerge={() => {}}
        mergeFlowActive={overrides.mergeFlowActive ?? false} autoMergeAllowed autoMerging={false} onToggleAutoMerge={() => {}}
        fix={overrides.fix} />
    </NextIntlClientProvider>
  );
  const control = (state: string, overrides: { merging?: boolean; mergeFlowActive?: boolean; fix?: { onCopy: () => void } } = {}) =>
    renderToStaticMarkup(element(state, overrides));

  it("is a single button without an inner chevron when there is nothing to fix", () => {
    const html = control("ready");
    expect(html).not.toContain("pr-readiness-split");
    expect(html).not.toContain("pr-fix-action");
    expect(html.match(/<svg/g)).toHaveLength(1);
  });

  it("becomes a split button in the state's color whose menu hands over the fix prompt", async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const onCopy = vi.fn();
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    try {
      await act(async () => root.render(element("checks_failing", { fix: { onCopy } })));
      const split = container.querySelector('[data-testid="pr-readiness-split"]')!;
      const state = split.querySelector('[data-testid="pr-readiness-control"]')!;
      const chevron = split.querySelector<HTMLButtonElement>('[data-testid="pr-fix-action"]')!;
      expect(state.querySelectorAll("svg")).toHaveLength(1);
      expect(state.className).toContain("text-destructive");
      expect(chevron.className).toContain("text-destructive");
      expect(chevron.getAttribute("aria-label")).toBe(messages.PullRequests.cardFix);
      await act(async () => chevron.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })));
      expect(document.querySelector('[data-testid="pr-readiness-popover"]')).toBeNull();
      const copy = document.querySelector<HTMLElement>('[data-testid="pr-fix-menu"] [data-testid="pr-card-fix-copy"]')!;
      await act(async () => copy.click());
      expect(onCopy).toHaveBeenCalledOnce();
      expect(copy.textContent).toBe(messages.PullRequests.cardFeedbackCopied);
    } finally {
      act(() => root.unmount());
      container.remove();
      delete (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT;
    }
  });

  it("says a merge is in flight instead of the state it started from", () => {
    const html = control("ready", { merging: true });
    expect(html).toContain(messages.PullRequests.readinessMerging);
    expect(html).not.toContain(messages.PullRequests.readinessReady);
  });

  it("names a registered auto-merge, even once the pull request is ready, in the state's color", () => {
    const blocked = control("checks_failing", { mergeFlowActive: true });
    expect(blocked).toContain(messages.PullRequests.readinessAutoMergeActive);
    expect(blocked).toContain("text-destructive");
    const ready = control("ready", { mergeFlowActive: true });
    expect(ready).toContain(messages.PullRequests.readinessAutoMergeActive);
    expect(ready).toContain("text-success");
  });

  it("paints a merged pull request in the merged purple, not as an error", () => {
    const html = control("merged", { mergeFlowActive: true });
    expect(html).toContain(messages.PullRequests.readinessMerged);
    expect(html).toContain("text-violet-700");
    expect(html).not.toContain("text-destructive");
  });
});
