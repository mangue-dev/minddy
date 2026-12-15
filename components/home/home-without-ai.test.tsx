// @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import type { HomeSummaryIssue, MyNotification, Project } from "@/lib/types";
import { HomeWithoutAi } from "./home-without-ai";

const state = vi.hoisted(() => ({
  projects: [] as Partial<Project>[],
  projectsLoading: false,
  hidden: new Set<string>(),
  openCreateProject: vi.fn(),
  summary: {} as Record<string, unknown>,
  notifications: [] as Partial<MyNotification>[],
}));

vi.mock("@/lib/projects-context", () => ({
  useProjects: () => ({
    projects: state.projects,
    loading: state.projectsLoading,
    openCreateProject: state.openCreateProject,
  }),
}));
vi.mock("@/lib/use-hidden-projects", async (original) => ({
  ...(await original<typeof import("@/lib/use-hidden-projects")>()),
  useHiddenProjects: () => ({ hiddenProjectIds: state.hidden }),
}));
vi.mock("@/lib/use-project-order", () => ({ useProjectOrder: () => ({ order: [] }) }));
vi.mock("@/lib/use-home-summary-query", () => ({
  useHomeSummaryQuery: () => ({
    cycles: null,
    cycleIssues: [],
    dueSoon: [],
    assigned: [],
    recentProjectIds: [],
    loading: false,
    ...state.summary,
  }),
}));
vi.mock("@/lib/use-notifications", () => ({
  useNotifications: () => ({
    notifications: state.notifications,
    loading: false,
    markRead: vi.fn().mockResolvedValue(undefined),
    markUnread: vi.fn().mockResolvedValue(undefined),
    remove: vi.fn().mockResolvedValue(undefined),
  }),
}));
vi.mock("@/lib/use-mobile-layout", () => ({ useMobileLayout: () => false }));
vi.mock("@/lib/use-app-router", () => ({ useAppRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/components/app-link", () => ({
  default: ({ href, children, className }: { href: string; children: ReactNode; className?: string }) => (
    <a href={href} className={className}>{children}</a>
  ),
}));
vi.mock("@/components/ui/truncated-text", () => ({
  TruncatedText: ({ text }: { text: string }) => <span>{text}</span>,
}));
vi.mock("@/components/project-orb", () => ({ ProjectOrb: () => <span /> }));
vi.mock("@/components/issue-card-face", () => ({
  IssueCardStatus: ({ value }: { value: string }) => <span data-status={value} />,
  IssueCardDueDate: ({ value }: { value: string }) => <span data-due={value} />,
}));
vi.mock("@/components/inbox-row", () => ({
  InboxNotificationRow: ({ notification }: { notification: MyNotification }) => (
    <li data-notification-id={notification.id} />
  ),
}));

function issue(id: string, overrides: Partial<HomeSummaryIssue> = {}): HomeSummaryIssue {
  return {
    id,
    project_id: "p1",
    number: 7,
    title: `Title ${id}`,
    status: "todo",
    priority: "none",
    effort: null,
    due_date: null,
    cycle_id: null,
    category_ids: [],
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
    ...overrides,
  };
}

const PROJECT: Partial<Project> = { id: "p1", key: "MIN", name: "Minddy", orb_seed: null, icon_url: null };

let container: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
beforeEach(() => {
  state.projects = [PROJECT];
  state.projectsLoading = false;
  state.hidden = new Set();
  state.openCreateProject.mockReset();
  state.summary = {};
  state.notifications = [];
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

const render = () =>
  act(() =>
    root.render(
      <NextIntlClientProvider locale="en" messages={messages} timeZone="UTC">
        <HomeWithoutAi />
      </NextIntlClientProvider>,
    ),
  );
const headings = () => [...container.querySelectorAll("h2")].map((h) => h.textContent);

describe("Home without AI", () => {
  it("lists the reader's open issues and links each to its board", async () => {
    state.summary = { assigned: [issue("a", { status: "in_progress" })] };
    await render();
    const list = container.querySelector('[data-testid="home-waiting-issues"]');
    expect(list?.textContent).toContain("MIN-7");
    expect(list?.textContent).toContain("Title a");
    expect(list?.querySelector("a")?.getAttribute("href")).toContain("issue=MIN-7");
  });

  it("shows the current cycle with its progress, and no cycle section without one", async () => {
    state.summary = {
      cycles: { enabled: true, current: { id: "c1", start_date: "2026-12-14", end_date: "2026-12-28" }, upcoming: [], past: [] },
      cycleIssues: [issue("a", { status: "done" }), issue("b")],
    };
    await render();
    expect(headings()).toContain(messages.Cycles.currentCycle);
    expect(container.textContent).toContain("1 of 2 issues done");

    state.summary = {};
    await render();
    expect(headings()).not.toContain(messages.Cycles.currentCycle);
  });

  it("lists unread notifications only", async () => {
    state.notifications = [
      { id: "n1", read_at: null },
      { id: "n2", read_at: "2026-12-14T00:00:00Z" },
    ];
    await render();
    const rows = [...container.querySelectorAll("[data-notification-id]")].map((row) => row.getAttribute("data-notification-id"));
    expect(rows).toEqual(["n1"]);
  });

  it("hides every section with nothing to show, keeping the project shortcut", async () => {
    await render();
    expect(headings()).toEqual([messages.Home.recentProjectsTitle]);
    expect(container.querySelector('[data-testid="home-recent-projects"] a')?.textContent).toBe("Minddy");
  });

  it("offers to create a first project when there is none", async () => {
    state.projects = [];
    await render();
    expect(container.querySelector('[data-testid="home-without-ai"]')).toBeNull();
    const button = container.querySelector<HTMLButtonElement>('[data-testid="home-no-project"] button');
    expect(button?.textContent).toBe(messages.Nav.newProject);
    await act(() => button!.click());
    expect(state.openCreateProject).toHaveBeenCalledOnce();
  });

  it("shows nothing while the project list is unknown", async () => {
    state.projects = [];
    state.projectsLoading = true;
    await render();
    expect(container.textContent).toBe("");
  });
});
