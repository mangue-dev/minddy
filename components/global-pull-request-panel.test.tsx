// @vitest-environment jsdom
import { act, useEffect, useState, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import type { PullRequestListItem } from "@/lib/agent-api";
import { usePrCommentDraft } from "@/lib/pr-comment-draft";
import { GlobalPullRequestPanel } from "./global-pull-request-panel";

const h = vi.hoisted(() => ({
  push: vi.fn(),
  fetchList: vi.fn(),
  view: null as string | null,
  detail: null as null | { item: PullRequestListItem; onOpenIssue: (issueId: string, projectId: string) => void },
}));

// The detail and the side panel are reduced to what this panel decides: which
// pull request it shows, where its header goes, and the ways out.
vi.mock("@/components/pull-requests/pr-detail", () => ({
  PrDetail: (props: NonNullable<typeof h.detail> & { panelHeader: HTMLElement | null }) => {
    h.detail = props;
    const [draft, setDraft] = usePrCommentDraft(props.item.prId);
    return (
      <article data-pr-id={props.item.prId} data-header={props.panelHeader?.dataset.slot}>
        <input value={draft} onChange={(event) => setDraft(event.target.value)} />
        <button type="button" onClick={() => setDraft("Looks good")}>type</button>
      </article>
    );
  },
}));
vi.mock("@/components/pages/page-peek-panel", () => ({
  PagePeekPanel: ({ title, expandLabel, onExpand, onClose, newTabHref, headerSlot, children }: {
    title: string; expandLabel: string; onExpand: () => void; onClose: () => void;
    newTabHref: string; headerSlot: (element: HTMLElement | null) => void; children: ReactNode;
  }) => {
    const [slot, setSlot] = useState<HTMLElement | null>(null);
    useEffect(() => headerSlot(slot), [headerSlot, slot]);
    return (
      <div role="dialog" aria-label={title} data-new-tab={newTabHref}>
        <div ref={setSlot} data-slot="header" />
        <button type="button" onClick={onExpand}>{expandLabel}</button>
        <button type="button" onClick={onClose}>close</button>
        {children}
      </div>
    );
  },
}));
vi.mock("@/lib/use-app-router", () => ({ useAppRouter: () => ({ push: h.push }) }));
vi.mock("@/lib/prefetch-tab-destination", () => ({ prefetchPullRequestDetail: vi.fn() }));
vi.mock("@/lib/current-view-context", () => ({
  useCurrentViewTaggedPublication: () => h.view ? { snapshot: { href: h.view }, tabId: null } : null,
}));
vi.mock("@/lib/agent-api", async (original) => ({
  ...(await original<typeof import("@/lib/agent-api")>()), fetchAllPullRequestsApi: h.fetchList,
}));

const row = (prId: string): PullRequestListItem => ({
  prId, pr_number: 12, pr_url: null, pr_state: "open", provider: "github", title: "Fix the flaky test",
  author: null, head_branch: "fix", created_at: "", updated_at: "", issue: null, project: null,
});
const answer = (pullRequests: PullRequestListItem[]) => ({
  pullRequests, hasMore: false, truncated: false, repoCount: 1, linkedProjectIds: [], anyPr: true,
});

let root: Root;
let host: HTMLDivElement;
let client: QueryClient;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.clearAllMocks();
  h.view = null;
  h.detail = null;
  h.fetchList.mockResolvedValue(answer([row("other"), row("pr-1")]));
  window.history.replaceState(null, "", "/all");
  client = new QueryClient();
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

async function render() {
  const onClose = vi.fn();
  const onOpenIssue = vi.fn();
  await act(async () => root.render(
    <QueryClientProvider client={client}>
      <NextIntlClientProvider locale="en" messages={messages}>
        <GlobalPullRequestPanel prId="pr-1" onClose={onClose} onOpenIssue={onOpenIssue} />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  ));
  return { onClose, onOpenIssue };
}
const button = (label: string) => [...host.querySelectorAll("button")].find((b) => b.textContent === label)!;
const shown = () => host.querySelector("article");

it("reads the pull request pinned in any state, with its header in the panel's", async () => {
  await render();
  await vi.waitFor(() => expect(shown()?.dataset).toMatchObject({ prId: "pr-1", header: "header" }));
  expect(h.fetchList.mock.calls[0][0]).toEqual({ state: "all", limit: 1, pin: { pr: "pr-1" } });
  expect(host.querySelector("[role=dialog]")?.getAttribute("aria-label")).toBe("Fix the flaky test");
});

it("shows the row a list already holds without waiting for the read", async () => {
  h.fetchList.mockReturnValue(new Promise(() => {}));
  client.setQueryData(["pull-requests", "all", "open", 100, null], answer([row("pr-1")]));
  await render();
  expect(shown()?.dataset.prId).toBe("pr-1");
});

it("expands to the Code review page, which it also offers in a new tab", async () => {
  const { onClose } = await render();
  expect(host.querySelector<HTMLElement>("[role=dialog]")?.dataset.newTab).toBe("/pull-requests?pr=pr-1");
  await act(async () => button("Expand").click());
  expect(onClose).toHaveBeenCalled();
  expect(h.push).toHaveBeenCalledWith("/pull-requests?pr=pr-1");
});

it("closes when the pull request is already the one on the Code review page", async () => {
  h.view = "/pull-requests?pr=pr-1";
  expect((await render()).onClose).not.toHaveBeenCalled();
  await act(async () => root.render(null));
  window.history.replaceState(null, "", "/pull-requests");
  expect((await render()).onClose).toHaveBeenCalled();
});

it("says a pull request is unavailable instead of loading forever", async () => {
  h.fetchList.mockResolvedValue(answer([row("other")]));
  await render();
  await vi.waitFor(() => expect(host.textContent).toContain(messages.PullRequests.prUnavailable));
});

it("hands a linked issue to its own panel", async () => {
  const { onOpenIssue } = await render();
  await vi.waitFor(() => expect(h.detail).not.toBeNull());
  h.detail!.onOpenIssue("issue-1", "project-1");
  expect(onOpenIssue).toHaveBeenCalledWith("project-1", "issue-1");
});

it("keeps the comment being written across a close", async () => {
  await render();
  await vi.waitFor(() => expect(shown()).not.toBeNull());
  await act(async () => button("type").click());
  await act(async () => root.render(null));
  await render();
  expect(host.querySelector("input")?.value).toBe("Looks good");
});
