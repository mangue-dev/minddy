// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { PullRequestLink } from "@/components/pull-requests/pull-request-link";
import { IssuePanelProvider, useIssuePanel } from "./issue-panel-context";
import { PagePanelProvider, usePagePanelActions, usePagePanelTarget } from "./page-panel-context";
import {
  PullRequestPanelProvider,
  usePullRequestPanelTarget,
} from "./pull-request-panel-context";
import { useOpenPullRequest } from "./use-open-pull-request";

const push = vi.hoisted(() => vi.fn());
vi.mock("./use-app-router", () => ({ useAppRouter: () => ({ push }) }));
// Next calls `onNavigate` for a plain click only.
vi.mock("@/components/app-link", () => ({
  default: ({ onNavigate, ...props }: React.ComponentProps<"a"> & { onNavigate?: (event: { preventDefault: () => void }) => void }) => (
    <a {...props} onClick={(event) => { event.preventDefault(); onNavigate?.({ preventDefault: () => {} }); }} />
  ),
}));

let root: Root;
let host: HTMLDivElement;
let panels: {
  pullRequest: string | null;
  issue: string | null;
  page: string | null;
  openPullRequest: (id: string) => void;
  openIssue: (projectId: string, id: string) => void;
  openPage: (projectId: string, id: string) => void;
};
let openWithoutPanel: (id: string) => void;

function Probe() {
  const issue = useIssuePanel();
  panels = {
    pullRequest: usePullRequestPanelTarget(),
    issue: issue.target?.issueId ?? null,
    page: usePagePanelTarget()?.pageId ?? null,
    openPullRequest: useOpenPullRequest(),
    openIssue: issue.openIssue,
    openPage: usePagePanelActions().openPage,
  };
  return <PullRequestLink prId="linked">#7</PullRequestLink>;
}
function Outside() {
  openWithoutPanel = useOpenPullRequest();
  return null;
}

beforeEach(async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  push.mockClear();
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
  await act(async () => root.render(
    <>
      <PullRequestPanelProvider>
        <IssuePanelProvider><PagePanelProvider><Probe /></PagePanelProvider></IssuePanelProvider>
      </PullRequestPanelProvider>
      <Outside />
    </>,
  ));
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

it("opens a pull request over the issue or the page it was opened from", async () => {
  await act(async () => panels.openIssue("p", "issue"));
  await act(async () => panels.openPullRequest("pr"));
  expect(panels).toMatchObject({ pullRequest: "pr", issue: "issue" });
  expect(push).not.toHaveBeenCalled();
});

it("closes the pull request when an issue or a page opens, which it would hide", async () => {
  await act(async () => panels.openPullRequest("pr"));
  await act(async () => panels.openIssue("p", "issue"));
  expect(panels).toMatchObject({ pullRequest: null, issue: "issue" });
  await act(async () => panels.openPullRequest("pr"));
  await act(async () => panels.openPage("p", "page"));
  expect(panels).toMatchObject({ pullRequest: null, page: "page" });
});

it("reads a pull request link in the panel, and keeps its address for a new tab", async () => {
  const link = host.querySelector("a")!;
  expect(link.getAttribute("href")).toBe("/pull-requests?pr=linked");
  await act(async () => link.click());
  expect(panels.pullRequest).toBe("linked");
});

it("goes to the Code review page where there is no panel", () => {
  openWithoutPanel("pr");
  expect(push).toHaveBeenCalledWith("/pull-requests?pr=pr");
});
