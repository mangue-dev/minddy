// @vitest-environment jsdom

import { Activity, act, type ComponentProps, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";
import { PullRequestsPage } from "@/components/pull-requests/pull-requests-page";
import type { PrDetail } from "@/components/pull-requests/pr-detail";
import { AppTabRouteProvider } from "./app-tab-route-context";
import { nextReadActivationSequence } from "./read-activation-sequence";
import { allPullRequestsQueryKey, PULL_REQUESTS_PAGE, useCompletedPullRequestsQuery } from "./use-pull-request-queries";
import { ApiError, type PullRequestListItem, type PullRequestListResponse } from "./agent-api";
import en from "@/messages/en.json";

const h = vi.hoisted(() => ({
  fetchList: vi.fn(),
  replace: vi.fn(),
  merge: vi.fn<() => Promise<void>>(),
  prepared: vi.fn<() => typeof PrDetail | undefined>(),
}));
// With AI, as these suites assume (MIN-851).
vi.mock("@/lib/use-ai-availability", async () =>
  (await import("@/test/ai-available-mock")).aiAvailableModule);

vi.mock("./app-tab-surfaces", async () => ({
  ...await vi.importActual<typeof import("./app-tab-surfaces")>("./app-tab-surfaces"),
  preparedPullRequestDetailSurface: h.prepared,
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: h.replace }) }));
vi.mock("next/dynamic", () => ({
  default: () => function Detail({ item, onOptimisticStateChange, onStateChange, onRefetchList }: ComponentProps<typeof PrDetail>) {
    return <section data-dynamic-detail><input aria-label="Unsent PR draft" /><button onClick={async () => {
      onOptimisticStateChange?.(item.prId, "merged");
      await h.merge();
      onStateChange?.(item.prId, "merged");
      onRefetchList();
    }}>Merge {item.title}</button></section>;
  },
}));
vi.mock("./agent-api", async () => ({
  ...await vi.importActual<typeof import("./agent-api")>("./agent-api"),
  fetchAllPullRequestsApi: h.fetchList,
}));
vi.mock("./supabase", () => ({ getSupabase: () => ({}) }));
// The computers that run code agents are read with react-query, which these tests do not mount (MIN-1212).
vi.mock("@/lib/code-agent/use-code-machine-choice", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/code-agent/use-code-machine-choice")>()),
  useCodeAgentMachines: () => ({ available: false, machines: [], localId: null }),
}));
vi.mock("./use-pull-request-queries", async () => {
  const actual = await vi.importActual<typeof import("./use-pull-request-queries")>("./use-pull-request-queries");
  return {
    ...actual,
    useCompletedPullRequestsQuery: vi.fn(actual.useCompletedPullRequestsQuery),
    usePullRequestReadinessBatchQuery: () => ({ readinessByPrId: {}, unavailablePrIds: new Set(), error: false }),
  };
});
vi.mock("./app-tab-navigation-context", () => ({ useOptionalAppTabNavigation: () => null }));
vi.mock("./projects-context", () => ({ useProjects: () => ({ projects: [{ id: "project" }], loading: false }) }));
vi.mock("./auth-context", () => ({ useAuth: () => ({ user: { id: "me" } }) }));
vi.mock("./assistant-panel-context", () => ({ useAssistantContext: () => {}, useAssistantPanelActions: () => ({ openIntent: () => {} }) }));
vi.mock("./current-view-context", () => ({ usePublishCurrentView: () => {} }));
vi.mock("./use-mobile-layout", () => ({ useMobileLayout: () => false }));
vi.mock("./use-my-avatar", () => ({ useMyAvatarSource: () => null }));
vi.mock("@/components/user-avatar", () => ({ UserAvatar: () => null }));
vi.mock("@/components/numo-icon", () => ({ NumoIcon: () => null }));
vi.mock("@/components/project-orb", () => ({ ProjectOrb: () => null }));
vi.mock("@/components/pull-requests/pr-readiness", () => ({ PrReadinessIcon: () => null }));
vi.mock("@/components/pull-requests/pr-state-badge", () => ({ PrStateBadge: () => null }));
vi.mock("@/components/pull-requests/pr-loading-skeleton", () => ({ PrDetailSkeleton: () => null, PrListSkeleton: () => null }));
vi.mock("@/components/ui/app-tooltip", () => ({
  AppTooltip: ({ children }: { children: ReactNode }) => children,
  SelfLabelTooltip: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("@/components/secondary-sidebar", () => ({
  CollectionSidebar: ({ actions, children }: { actions: ReactNode; children: ReactNode }) => <aside>{actions}{children}</aside>,
}));
// Keep the page's real filter actions; render them as plain options instead
// of the positioned dropdown.
vi.mock("@/components/filter-menu", async (importOriginal) => {
  const { useState } = await import("react");
  const actual = await importOriginal<typeof import("@/components/filter-menu")>();
  return { ...actual, FilterMenu: ({ trigger, actions }: ComponentProps<typeof actual.FilterMenu>) => {
    const [open, setOpen] = useState(false);
    const list = typeof actions === "function" ? actions("") : actions;
    return (
      <div>
        <div onClick={() => setOpen(!open)}>{trigger}</div>
        {open ? list.map((action) => (
          <button key={action.id} role="option" data-checked={action.checked ? "true" : undefined} onClick={action.onSelect}>
            {action.label}
          </button>
        )) : null}
      </div>
    );
  } };
});

function item(state: PullRequestListItem["pr_state"] = "open", prId = "pr"): PullRequestListItem {
  return {
    prId, pr_number: 1, pr_url: null, pr_state: state, provider: "github",
    title: prId, author: null, head_branch: "feature", created_at: "2026-10-01", updated_at: "2026-10-01",
    issue: null, project: null, createdByMe: true,
  };
}
function response(pullRequests: PullRequestListItem[]): PullRequestListResponse {
  return { pullRequests, hasMore: false, truncated: false, repoCount: 1, linkedProjectIds: ["project"], anyPr: true };
}
let root: Root;
let container: HTMLDivElement;
let client: QueryClient;
let rows: PullRequestListItem[];
let search: string;
let activation: number;
let historyReplace: MockInstance<History["replaceState"]>;
/** The page drops `?pr=` in place, without a router navigation (MIN-908). */
function expectConsumed(consumed: boolean) {
  if (consumed) expect(historyReplace).toHaveBeenCalledWith(null, "", "/pull-requests");
  else expect(historyReplace).not.toHaveBeenCalledWith(null, "", "/pull-requests");
  expect(h.replace).not.toHaveBeenCalled();
}

async function render(active = true) {
  window.history.replaceState(null, "", active ? `/pull-requests?${search}` : "/projects/project");
  if (active) activation = nextReadActivationSequence();
  await act(() => root.render(
    <QueryClientProvider client={client}>
      <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
        <Activity mode={active ? "visible" : "hidden"}>
          <AppTabRouteProvider route={{ pathname: "/pull-requests", search, projectSegment: null }} active={active} activationSequence={activation}>
            <PullRequestsPage />
          </AppTabRouteProvider>
        </Activity>
      </NextIntlClientProvider>
    </QueryClientProvider>,
  ));
}
async function flush() {
  await act(async () => {
    await vi.waitFor(() => expect(client.isFetching()).toBe(0));
  });
}
async function openFilters() {
  await act(() => container.querySelector<HTMLButtonElement>(`[aria-label="${en.PullRequests.filterSections}"]`)!.click());
}
function option(label = en.PullRequests.sectionCompleted) {
  const found = [...container.querySelectorAll<HTMLElement>('[role="option"]')].find((node) => node.textContent === label);
  expect(found).toBeDefined();
  return found!;
}
function expectCompleted(enabled: boolean) {
  expect(option().hasAttribute("data-checked")).toBe(enabled);
  expect(vi.mocked(useCompletedPullRequestsQuery).mock.calls.at(-1)).toEqual([enabled]);
}
async function toggle(label = en.PullRequests.sectionCompleted) {
  await act(() => option(label).click());
  await flush();
}
async function refetch() {
  await act(async () => {
    await client.refetchQueries({ queryKey: ["pull-requests", "all", "open"] });
  });
  await flush();
}

beforeEach(() => {
  vi.clearAllMocks();
  h.prepared.mockReturnValue(undefined);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  Object.defineProperty(HTMLElement.prototype, "scrollIntoView", { configurable: true, value: vi.fn() });
  rows = [item()];
  search = "pr=pr";
  activation = 0;
  historyReplace = vi.spyOn(window.history, "replaceState");
  h.fetchList.mockImplementation(async ({ state, pin }) => response(
    rows.filter((pr) => state === "completed"
      ? ["merged", "closed"].includes(pr.pr_state)
      : ["open", "draft"].includes(pr.pr_state) || pr.prId === pin?.pr),
  ));
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(() => root.unmount());
  client.clear();
  container.remove();
  Reflect.deleteProperty(HTMLElement.prototype, "scrollIntoView");
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function PreparedDetail() {
  return <section data-prepared-detail><input aria-label="Unsent PR draft" /></section>;
}

describe("prepared pull request renderer", () => {
  it("mounts prepared detail directly and keeps its draft and DOM across tab returns", async () => {
    h.prepared.mockReturnValue(PreparedDetail);
    client.setQueryData(allPullRequestsQueryKey("open", PULL_REQUESTS_PAGE, { pr: "pr" }), response(rows));
    await render(); await flush();
    const input = container.querySelector<HTMLInputElement>("[data-prepared-detail] input")!;
    expect(input).not.toBeNull();
    expect(container.querySelector("[data-dynamic-detail]")).toBeNull();
    input.value = "Unsent prepared draft";
    h.prepared.mockReturnValue(undefined);
    await render(false); await render(); await flush();
    expect(container.querySelector("[data-prepared-detail] input")).toBe(input);
    expect(input.value).toBe("Unsent prepared draft");
  });

  it("keeps a mounted dynamic detail when preparation finishes later", async () => {
    client.setQueryData(allPullRequestsQueryKey("open", PULL_REQUESTS_PAGE, { pr: "pr" }), response(rows));
    await render(); await flush();
    const input = container.querySelector<HTMLInputElement>("[data-dynamic-detail] input")!;
    expect(input).not.toBeNull();
    input.value = "Unsent cold draft";
    h.prepared.mockReturnValue(PreparedDetail);
    await render(false); await render(); await flush();
    expect(container.querySelector("[data-dynamic-detail] input")).toBe(input);
    expect(input.value).toBe("Unsent cold draft");
    expect(container.querySelector("[data-prepared-detail]")).toBeNull();
  });
});

describe("Pull Requests completed filter", () => {
  it("keeps completed off after merging and returning to a retained link tab", async () => {
    let confirm!: () => void;
    h.merge.mockImplementation(() => new Promise<void>((resolve) => { confirm = resolve; }));
    await render();
    await flush();
    await openFilters();
    expectCompleted(false);
    const merge = [...container.querySelectorAll("button")].find((button) => button.textContent === "Merge pr")!;
    expect(merge).toBeDefined();
    await act(() => merge.click());
    expect(client.getQueryData<PullRequestListResponse>(
      allPullRequestsQueryKey("open", PULL_REQUESTS_PAGE, { pr: "pr" }),
    )?.pullRequests).toEqual([]);
    await render(false);
    rows = [item("merged")];
    await act(async () => { confirm(); });
    expectConsumed(false);
    await render();
    await flush();
    await refetch();
    expectCompleted(false);
    expect(h.fetchList.mock.calls.some(([input]) => input.state === "completed")).toBe(false);

    await toggle();
    expectCompleted(true);
    expect(container.querySelector('[data-navigation-href="/pull-requests?pr=pr"]')).not.toBeNull();
    expectConsumed(true);
    await toggle();
    await refetch();
    expectCompleted(false);
  });

  it("drops the link in place when a merge is confirmed on the active tab", async () => {
    h.merge.mockResolvedValue(undefined);
    client.setQueryData(allPullRequestsQueryKey("open", PULL_REQUESTS_PAGE, { pr: "pr" }), response(rows));
    await render();
    await flush();
    const merge = [...container.querySelectorAll("button")].find((button) => button.textContent === "Merge pr")!;
    rows = [item("merged")];
    await act(() => merge.click());
    await flush();
    expectConsumed(true);
    expect(window.location.pathname + window.location.search).toBe("/pull-requests");
  });

  it.each(["merged", "closed"] as const)("requires manual activation for a link pointing to a %s PR", async (state) => {
    rows = [item(state)];
    await render();
    await flush();
    await openFilters();
    expectCompleted(false);
    await refetch();
    expectCompleted(false);
    expect(h.fetchList.mock.calls.some(([input]) => input.state === "completed")).toBe(false);
    await toggle();
    expectCompleted(true);
    expect(h.fetchList.mock.calls.some(([input]) => input.state === "completed")).toBe(true);
    await render(false);
    await render();
    await flush();
    expectCompleted(true);
    await toggle();
    await render(false);
    await render();
    await flush();
    expectCompleted(false);
  });

  it("allows the empty-state action to enable completed PRs explicitly", async () => {
    rows = [item("merged")];
    await render();
    await flush();
    await openFilters();
    expectCompleted(false);
    // Checked sections always show, empty or not: the empty state only
    // appears once the reader unchecks every section.
    expect(container.querySelector<HTMLButtonElement>("button")).not.toBeNull();
    for (const label of [en.PullRequests.sectionCreatedByMe, en.PullRequests.sectionMyReview, en.PullRequests.sectionTeamReview]) {
      await toggle(label);
    }
    const showAll = [...container.querySelectorAll("button")].find((button) => button.textContent === en.PullRequests.emptyShowAll)!;
    expect(showAll).toBeDefined();
    await act(() => showAll.click());
    await flush();
    expectCompleted(true);
    expectConsumed(true);
    await toggle();
    await refetch();
    expectCompleted(false);
  });

  it("still enables a hidden active section when a new link resolves", async () => {
    await render();
    await flush();
    await openFilters();
    await toggle(en.PullRequests.sectionCreatedByMe);
    expect(option(en.PullRequests.sectionCreatedByMe).hasAttribute("data-checked")).toBe(false);
    search = "pr=other";
    rows = [item("open", "other")];
    await render();
    await flush();
    // A finished request can precede React Query's batched observer notification.
    await vi.waitFor(async () => {
      await act(async () => {});
      expect(option(en.PullRequests.sectionCreatedByMe).hasAttribute("data-checked")).toBe(true);
    });
    expectCompleted(false);
    expect(container.querySelector('[data-navigation-href="/pull-requests?pr=other"]')).not.toBeNull();
  });
});

describe("Pull Requests list read failure", () => {
  it("reports a failed read instead of asking to link a repository, then recovers on retry", async () => {
    const failure = Object.assign(new ApiError("Forbidden", "permissionDenied"), { status: 403 });
    const list = h.fetchList.getMockImplementation()!;
    h.fetchList.mockImplementation(async () => { throw failure; });
    await render();
    await flush();
    await vi.waitFor(async () => {
      await act(async () => {});
      expect(container.querySelector('[role="alert"]')?.textContent).toContain(en.PullRequests.listReadFailed);
    });
    expect(container.textContent).not.toContain(en.PullRequests.emptyNoRepo);
    h.fetchList.mockImplementation(list);
    const retry = [...container.querySelectorAll("button")].find((button) => button.textContent === en.PullRequests.readRetry)!;
    await act(() => retry.click());
    await flush();
    await vi.waitFor(async () => {
      await act(async () => {});
      expect(container.querySelector('[data-navigation-href="/pull-requests?pr=pr"]')).not.toBeNull();
    });
    expect(container.textContent).not.toContain(en.PullRequests.listReadFailed);
  });
});

describe("Pull Requests selection stability (MIN-786)", () => {
  function shown() {
    return [...container.querySelectorAll("[data-dynamic-detail] button")].map((button) => button.textContent);
  }
  // A finished request can precede React Query's batched observer notification.
  async function until(assertion: () => void) {
    await vi.waitFor(async () => {
      await act(async () => {});
      assertion();
    });
  }
  function row(prId: string) {
    return container.querySelector<HTMLButtonElement>(`[data-navigation-href="/pull-requests?pr=${prId}"]`);
  }

  it("keeps the default pick when a newer pull request opens", async () => {
    search = "";
    rows = [item("open", "first")];
    await render();
    await flush();
    await until(() => expect(shown()).toEqual(["Merge first"]));
    rows = [item("open", "newer"), item("open", "first")];
    await refetch();
    await until(() => expect(row("newer")).not.toBeNull());
    expect(shown()).toEqual(["Merge first"]);
  });

  it("keeps the selected pull request on screen when a refetch drops it", async () => {
    search = "";
    rows = [item("open", "a"), item("open", "b")];
    await render();
    await flush();
    await until(() => expect(row("b")).not.toBeNull());
    await act(() => row("b")!.click());
    expect(shown()).toEqual(["Merge b"]);
    rows = [item("open", "a")];
    await refetch();
    await until(() => expect(row("a")).not.toBeNull());
    expect(row("b")).not.toBeNull();
    expect(shown()).toEqual(["Merge b"]);
    await act(() => row("a")!.click());
    expect(shown()).toEqual(["Merge a"]);
  });
});

describe("Pull Requests sections follow the filter (MIN-817)", () => {
  function shown() {
    return [...container.querySelectorAll("[data-dynamic-detail] button")].map((button) => button.textContent);
  }
  function headers() {
    return [...container.querySelectorAll("aside span.flex-1.font-medium")].map((node) => node.textContent);
  }
  async function until(assertion: () => void) {
    await vi.waitFor(async () => {
      await act(async () => {});
      assertion();
    });
  }
  const activeHeaders = [en.PullRequests.sectionCreatedByMe, en.PullRequests.sectionMyReview, en.PullRequests.sectionTeamReview];

  it("shows every checked section, empty ones with a line naming what is missing", async () => {
    search = "";
    await render();
    await flush();
    await until(() => expect(headers()).toEqual(activeHeaders));
    const lines = [...container.querySelectorAll('[data-testid="pr-section-empty"]')].map((node) => node.textContent);
    expect(lines).toContain(en.PullRequests.emptySectionTeam);
    expect(container.querySelector('[data-navigation-href="/pull-requests?pr=pr"]')).not.toBeNull();
  });

  it("drops the merged pull request from an unchecked section and clears the selection", async () => {
    search = "";
    let confirm!: () => void;
    h.merge.mockImplementation(() => new Promise<void>((resolve) => { confirm = resolve; }));
    await render();
    await flush();
    await until(() => expect(shown()).toEqual(["Merge pr"]));
    const merge = [...container.querySelectorAll("button")].find((button) => button.textContent === "Merge pr")!;
    await act(() => merge.click());
    // While the forge confirms, the detail stays; the row is already gone.
    expect(shown()).toEqual(["Merge pr"]);
    expect(container.querySelector('[data-navigation-href="/pull-requests?pr=pr"]')).toBeNull();
    rows = [item("merged")];
    await act(async () => { confirm(); });
    await refetch();
    await until(() => expect(shown()).toEqual([]));
    expect(headers()).toEqual(activeHeaders);
    expect(headers()).not.toContain(en.PullRequests.sectionCompleted);
    expect(container.querySelector('[data-testid="pull-requests-home"]')?.textContent).toContain(en.PullRequests.emptySections);

    // The next pull request entering the filter is picked, not the merged one.
    rows = [item("merged"), item("open", "next")];
    await refetch();
    await until(() => expect(shown()).toEqual(["Merge next"]));
  });

  it("keeps the merged pull request in the detail, without a row, while others remain", async () => {
    search = "";
    rows = [item("open", "a"), item("open", "b")];
    await render();
    await flush();
    await until(() => expect(shown()).toEqual(["Merge a"]));
    h.merge.mockResolvedValue();
    rows = [item("merged", "a"), item("open", "b")];
    const merge = [...container.querySelectorAll("button")].find((button) => button.textContent === "Merge a")!;
    await act(() => merge.click());
    await flush();
    expect(shown()).toEqual(["Merge a"]);
    expect(container.querySelector('[data-navigation-href="/pull-requests?pr=a"]')).toBeNull();
    expect(container.querySelector('[data-navigation-href="/pull-requests?pr=b"]')).not.toBeNull();
    expect(headers()).not.toContain(en.PullRequests.sectionCompleted);
  });
});

describe("Pull Requests return to a retained tab (MIN-1078)", () => {
  function shown() {
    return [...container.querySelectorAll("[data-dynamic-detail] button")].map((button) => button.textContent);
  }
  async function until(assertion: () => void) {
    await vi.waitFor(async () => {
      await act(async () => {});
      assertion();
    });
  }
  const row = (prId: string) => container.querySelector(`[data-navigation-href="/pull-requests?pr=${prId}"]`);

  it("opens the first row instead of a pull request merged during the last visit", async () => {
    search = "";
    rows = [item("open", "a"), item("open", "b")];
    await render();
    await flush();
    await until(() => expect(shown()).toEqual(["Merge a"]));
    h.merge.mockResolvedValue();
    rows = [item("merged", "a"), item("open", "b")];
    const merge = [...container.querySelectorAll("button")].find((button) => button.textContent === "Merge a")!;
    await act(() => merge.click());
    await flush();
    expect(shown()).toEqual(["Merge a"]);

    await render(false);
    await render();
    await flush();
    await until(() => expect(shown()).toEqual(["Merge b"]));
    expect(row("a")).toBeNull();
  });

  it("opens the first row when the held pull request was merged at the forge meanwhile", async () => {
    search = "";
    rows = [item("open", "a"), item("open", "b")];
    await render();
    await flush();
    await until(() => expect(shown()).toEqual(["Merge a"]));

    await render(false);
    rows = [item("merged", "a"), item("open", "b")];
    await render();
    // The detail of the held PR is reread on return and reports the merge.
    await act(async () => {
      await client.fetchQuery({
        queryKey: ["pull-request", "a"],
        queryFn: async () => ({ pr: { state: "closed", merged: true, draft: false, updatedAt: "2026-10-02T00:00:00Z" } }),
      });
    });
    await flush();
    await until(() => expect(shown()).toEqual(["Merge b"]));
    expect(row("a")).toBeNull();
  });

  it("keeps a held pull request that still has its row", async () => {
    search = "";
    rows = [item("open", "a"), item("open", "b")];
    await render();
    await flush();
    await until(() => expect(row("b")).not.toBeNull());
    await act(() => (row("b") as HTMLButtonElement).click());
    expect(shown()).toEqual(["Merge b"]);
    await render(false);
    await render();
    await flush();
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });
    expect(shown()).toEqual(["Merge b"]);
  });
});

describe("Pull Requests list follows a newer detail state (MIN-817)", () => {
  it("moves a row out of the open sections when a background detail read says merged", async () => {
    search = "";
    rows = [item("open", "a"), item("open", "b")];
    await render();
    await flush();
    const row = (prId: string) => container.querySelector(`[data-navigation-href="/pull-requests?pr=${prId}"]`);
    await vi.waitFor(async () => { await act(async () => {}); expect(row("b")).not.toBeNull(); });
    // The shell's background refresh reads b's detail from the forge.
    await act(async () => {
      await client.fetchQuery({
        queryKey: ["pull-request", "b"],
        queryFn: async () => ({ pr: { state: "closed", merged: true, draft: false, updatedAt: "2026-10-02T00:00:00Z" } }),
      });
    });
    await vi.waitFor(async () => { await act(async () => {}); expect(row("b")).toBeNull(); });
    expect(row("a")).not.toBeNull();
  });
});

describe("Pull Requests truncation notice (MIN-786)", () => {
  it("only appears at the end of a fully loaded completed list", async () => {
    search = "";
    rows = [item("open", "open"), item("merged", "old")];
    h.fetchList.mockImplementation(async ({ state, offset }) => state === "completed"
      ? { ...response(offset ? [item("merged", "older")] : [item("merged", "old")]), hasMore: !offset, truncated: true }
      : { ...response([item("open", "open")]), truncated: true });
    const notice = () => container.querySelector('[data-testid="pr-list-truncated"]');
    await render();
    await flush();
    expect(notice()).toBeNull();
    await openFilters();
    await toggle();
    await vi.waitFor(async () => {
      await act(async () => {});
      expect(container.querySelector('[data-testid="pr-completed-load-more"]')).not.toBeNull();
    });
    expect(notice()).toBeNull();
    await act(() => container.querySelector<HTMLButtonElement>('[data-testid="pr-completed-load-more"]')!.click());
    await flush();
    await vi.waitFor(async () => {
      await act(async () => {});
      expect(notice()?.textContent).toBe(en.PullRequests.listTruncated);
    });
  });
});
