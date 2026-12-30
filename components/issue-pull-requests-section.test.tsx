// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import messages from "@/messages/en.json";
import type { LinkedIssuePr } from "@/lib/issue-pr";

const state = vi.hoisted(() => ({
  pullRequests: [] as unknown[],
  repository: { id: "repo" } as object | null,
  picker: null as { linkedPullRequestIds?: string[]; onSelect: (target: unknown) => void } | null,
  push: vi.fn(),
  link: vi.fn(async () => ({ linked: [], failed: [] })),
  requestUnlink: vi.fn(),
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: state.push }) }));
vi.mock("@/lib/use-pull-request-queries", () => ({ useIssuePullRequestsQuery: () => state.pullRequests }));
vi.mock("@/lib/use-project-git-link-query", () => ({ useProjectGitLinkQuery: () => ({ links: state.repository ? [state.repository] : [] }) }));
vi.mock("@/lib/use-link-issues-to-pull-request", () => ({ useLinkIssuesToPullRequest: () => state.link }));
vi.mock("@/components/pull-requests/pr-unlink-confirmation", () => ({
  usePrUnlinkConfirmation: () => ({ isPending: false, requestUnlink: state.requestUnlink }),
}));
vi.mock("@/components/pull-requests/pr-hover-card", () => ({
  PullRequestHoverCard: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
vi.mock("@/components/pull-requests/pr-link-target-picker", () => ({
  PullRequestPalettePicker: (props: NonNullable<typeof state.picker>) => {
    state.picker = props;
    return null;
  },
}));
const { IssuePullRequestsSection } = await import("./issue-pull-requests-section");

function pullRequest(prNumber: number, prState: LinkedIssuePr["state"]) {
  return { prId: `pr-${prNumber}`, prNumber, state: prState, title: `Change ${prNumber}` };
}

let root: Root;
let container: HTMLDivElement;

async function renderSection(readOnly = false) {
  await act(async () => {
    root.render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <TooltipProvider>
          <IssuePullRequestsSection issueId="issue" projectId="project" identifier="MIN-42" readOnly={readOnly} />
        </TooltipProvider>
      </NextIntlClientProvider>,
    );
  });
}

/** The button with this accessible name: its `aria-label`, otherwise its text. */
const button = (name: string) =>
  [...container.querySelectorAll("button")].find(
    (element) => (element.getAttribute("aria-label") ?? element.textContent) === name,
  );
const click = (name: string) => act(async () => button(name)!.click());

beforeEach(() => {
  state.pullRequests = [pullRequest(12, "open"), pullRequest(9, "merged")];
  state.repository = { id: "repo" };
  state.picker = null;
  vi.clearAllMocks();
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  container = document.body.appendChild(document.createElement("div"));
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

describe("IssuePullRequestsSection", () => {
  it("lists every pull request with its state and opens the one clicked", async () => {
    await renderSection();
    expect(button("Open#12Change 12")).toBeTruthy();
    await click("Merged#9Change 9");
    expect(state.push).toHaveBeenCalledWith(expect.stringContaining("pr-9"));
  });

  it("links another pull request while one is open, and leaves out those already linked", async () => {
    await renderSection();
    await click("Link to a pull request");
    expect(state.picker?.linkedPullRequestIds).toEqual(["pr-12", "pr-9"]);
    state.picker!.onSelect({ prId: "pr-15", pr_number: 15, pr_state: "draft" });
    expect(state.link).toHaveBeenCalledWith(["issue"], { prId: "pr-15", prNumber: 15, state: "draft" });
  });

  it("asks for confirmation to unlink one pull request", async () => {
    await renderSection();
    await click("Unlink pull request #9");
    expect(state.requestUnlink).toHaveBeenCalledWith({ prId: "pr-9", issueId: "issue", identifier: "MIN-42" });
  });

  it("gives a reader the list without the controls", async () => {
    await renderSection(true);
    expect(container.textContent).toContain("#12");
    expect(button("Link to a pull request")).toBeUndefined();
    expect(button("Unlink pull request #12")).toBeUndefined();
  });

  it("offers a first link when the project has a repository", async () => {
    state.pullRequests = [];
    await renderSection();
    expect(button("Link to a pull request")).toBeTruthy();
  });

  it("is absent without a pull request or a repository", async () => {
    state.pullRequests = [];
    state.repository = null;
    await renderSection();
    expect(container.innerHTML).toBe("");
  });

  it("shows the pull requests past the fifth on demand", async () => {
    state.pullRequests = [1, 2, 3, 4, 5, 6].map((number) => pullRequest(number, "merged"));
    await renderSection();
    expect(container.textContent).not.toContain("#6");
    await click("Show more");
    expect(container.textContent).toContain("#6");
  });
});
