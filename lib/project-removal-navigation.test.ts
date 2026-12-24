// @vitest-environment jsdom
import { act, createElement, Fragment, type ComponentProps, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ProjectSettingsPage from "@/app/(app)/projects/[id]/settings/page";
import { ProjectGeneralSection } from "@/components/settings/project-general-section";
import { AppTabsSession } from "./app-tabs-session";
import { createHomeTab } from "./app-tabs";
import { projectPath } from "./app-urls";
import { registerRecordIds } from "./ref-registry";
import type { Project } from "./types";

const state = vi.hoisted(() => ({
  session: null as AppTabsSession | null,
  confirmDelete: null as (() => Promise<void>) | null,
  deleteProject: vi.fn(async () => {}),
  removeMember: vi.fn(async () => {}),
  refetch: vi.fn(),
  router: { push: vi.fn(), replace: vi.fn() },
  pathname: "/projects/project/settings",
  projects: [] as Project[],
}));
const project = { id: "project", owner_id: "owner", name: "Project", key: "PRJ" } as Project;
state.projects = [project];
// With AI, as these suites assume (MIN-851).
vi.mock("@/lib/use-ai-availability", async () =>
  (await import("@/test/ai-available-mock")).aiAvailableModule);

vi.mock("next/navigation", () => ({
  useParams: () => ({ id: state.pathname.split("/")[2] }),
  usePathname: () => state.pathname,
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => state.router,
}));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/lib/app-tabs-context", () => ({ useOptionalAppTabSession: () => state.session }));
vi.mock("@/lib/auth-context", () => ({ useAuth: () => ({ user: { id: "owner" } }) }));
vi.mock("@/lib/projects-context", () => ({ useProjects: () => ({
  projects: state.projects, loading: false, fetching: false, hasData: true, error: null,
  deleteProject: state.deleteProject, refetch: state.refetch,
}) }));
vi.mock("@/lib/members-api", () => ({ removeMemberApi: state.removeMember }));
vi.mock("@/lib/use-members-query", () => ({ useMembersQuery: () => ({ members: [] }) }));
vi.mock("@/lib/assistant-panel-context", () => ({ useAssistantContext: () => {} }));
vi.mock("@/components/ui/button", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  Button: ({ children, onClick, disabled }: ComponentProps<"button">) => createElement("button", { onClick, disabled }, children),
}));
vi.mock("@/components/ui/confirm-delete-dialog", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  ConfirmDeleteDialog: ({ onConfirm }: { onConfirm: () => Promise<void> }) => { state.confirmDelete = onConfirm; return null; },
}));
vi.mock("@/components/ui/badge", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  Badge: () => null,
}));
vi.mock("@/components/ui/input", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  Input: () => null,
}));
vi.mock("@/components/ui/spinner", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  Spinner: () => null,
}));
vi.mock("sonner", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  toast: { success: vi.fn(), error: vi.fn() },
}));
vi.mock("@/components/settings/settings-ui", () => ({
  SettingsGroup: ({ children, action }: { children?: ReactNode; action?: ReactNode }) => createElement(Fragment, null, children, action),
  SettingsRow: ({ control }: { control?: ReactNode }) => createElement(Fragment, null, control),
  SettingsBlock: ({ children }: { children?: ReactNode }) => createElement(Fragment, null, children),
}));
vi.mock("@/components/settings-shell", () => ({ SettingsShell: () => null }));
vi.mock("@/components/project-members", () => ({ ProjectMembers: () => null }));
vi.mock("@/components/project-categories", () => ({ ProjectCategories: () => null }));
vi.mock("@/components/project-integrations", () => ({ ProjectIntegrations: () => null }));
vi.mock("@/components/project-feedback-settings", () => ({ ProjectFeedbackSettings: () => null }));
vi.mock("@/components/settings/project-git-section", () => ({ ProjectGitSection: () => null }));
vi.mock("@/components/settings/project-import-section", () => ({ ProjectImportSection: () => null }));
vi.mock("@/components/settings/project-recurrences-section", () => ({ ProjectRecurrencesSection: () => null }));
vi.mock("@/components/settings/smart-assign-section", () => ({ SmartAssignSection: () => null }));
vi.mock("@/components/settings/project-visibility-section", () => ({ ProjectVisibilityRow: () => null }));
vi.mock("@/components/settings/project-identity-header", () => ({ ProjectIdentityHeader: () => null }));
vi.mock("@/components/stats/project-statistics", () => ({ ProjectStatistics: () => null }));
vi.mock("@/components/route-skeletons", () => ({ SettingsPageSkeleton: () => null }));

let root: Root;
let container: HTMLDivElement;
let projectTabId: string;
let homeTabId: string;
beforeEach(async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.clearAllMocks();
  state.pathname = "/projects/project/settings";
  state.projects = [project];
  state.confirmDelete = null;
  const home = createHomeTab("owner");
  const settings = { ...createHomeTab("owner", undefined, 1), href: "/projects/project/settings" };
  homeTabId = home.id;
  projectTabId = settings.id;
  state.session = new AppTabsSession("owner", {
    create: vi.fn(), patch: vi.fn(), close: vi.fn(), move: vi.fn(),
  });
  state.session.receive([home, settings]);
  await state.session.initialize(settings.href);
  state.router.replace.mockImplementation((href: string) => state.session!.observe(href, null));
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(() => root.unmount());
  state.session!.dispose();
  container.remove();
  vi.unstubAllGlobals();
});

/** The settings page reads its shares through React Query on a local instance. */
const settingsPage = () =>
  createElement(QueryClientProvider, { client: new QueryClient() }, createElement(ProjectSettingsPage));

function expectProjectDestinationReplaced() {
  expect(state.router.replace).toHaveBeenCalledExactlyOnceWith("/home");
  expect(state.router.push).not.toHaveBeenCalled();
  const snapshot = state.session!.getSnapshot();
  expect(snapshot.activeId).toBe(projectTabId);
  expect(snapshot.tabs.find((tab) => tab.id === projectTabId)?.href).toBe("/home");
  expect(snapshot.tabs.find((tab) => tab.id === homeTabId)?.href).toBe("/home");
}

describe("project removal navigation", () => {
  it("replaces the deleted project's tab even when Home is already open", async () => {
    await act(() => root.render(settingsPage()));
    await act(async () => { await state.confirmDelete!(); });
    expect(state.deleteProject).toHaveBeenCalledExactlyOnceWith(project.id);
    expectProjectDestinationReplaced();
  });
  it("replaces the departed project's tab even when Home is already open", async () => {
    await act(() => root.render(createElement(ProjectGeneralSection, { project, isOwner: false, onRequestDelete: vi.fn() })));
    await act(async () => { container.querySelector("button")!.click(); });
    // Leave only asks; the removal runs once the confirmation is accepted.
    expect(state.removeMember).not.toHaveBeenCalled();
    await act(async () => { await state.confirmDelete!(); });
    expect(state.removeMember).toHaveBeenCalledExactlyOnceWith(project.id, "owner");
    expect(state.refetch).toHaveBeenCalledOnce();
    expectProjectDestinationReplaced();
  });
  it("finds the project its short-code URL names", async () => {
    // Links address a project by its short code, never by its id (#571).
    const coded = { ...project, id: "3f2a9c81-0000-4000-8000-000000000001" } as Project;
    registerRecordIds([coded]);
    state.projects = [coded];
    state.pathname = projectPath(coded, "settings");
    expect(state.pathname).not.toContain(coded.id);
    await act(() => root.render(settingsPage()));
    expect(container.textContent).not.toContain("projectNotFound");
    await act(async () => { await state.confirmDelete!(); });
    expect(state.deleteProject).toHaveBeenCalledExactlyOnceWith(coded.id);
  });
});
