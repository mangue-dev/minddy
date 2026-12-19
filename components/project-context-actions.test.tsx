// @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Project } from "@/lib/types";
import { useProjectContextActions, type ProjectContextActions } from "./project-context-actions";

const state = vi.hoisted(() => ({
  pathname: "/projects/a/settings",
  user: { id: "owner" } as { id: string } | null,
  openCreateIssue: vi.fn(), openCreateObjective: vi.fn(), push: vi.fn(), replace: vi.fn(),
  deleteProject: vi.fn(), toast: { error: vi.fn(), success: vi.fn() },
  dialog: null as null | { open: boolean; onConfirm: () => Promise<void>; title: string },
  hideDialog: null as null | { open: boolean; onConfirm: () => void; title: string },
  leaveDialog: null as null | { open: boolean; onConfirm: () => Promise<void>; title: string },
  removeMember: vi.fn(), refetch: vi.fn(),
  hidden: new Set<string>(), setProjectHidden: vi.fn(),
  canInvite: true,
}));
vi.mock("@/lib/use-public-reachability", () => ({ useCanInvite: () => state.canInvite }));
vi.mock("next/navigation", () => ({ usePathname: () => state.pathname }));
vi.mock("next-intl", () => ({ useTranslations: (ns: string) => (key: string) => `${ns}.${key}` }));
vi.mock("@hugeicons/react", () => ({ HugeiconsIcon: () => null }));
vi.mock("@/lib/auth-context", () => ({ useAuth: () => ({ user: state.user }) }));
vi.mock("@/lib/create-context", () => ({ useCreate: () => ({ openCreateIssue: state.openCreateIssue, openCreateObjective: state.openCreateObjective }) }));
vi.mock("@/lib/use-app-router", () => ({ useAppRouter: () => ({ push: state.push, replace: state.replace }) }));
vi.mock("@/lib/projects-context", () => ({ useProjects: () => ({ deleteProject: state.deleteProject, refetch: state.refetch }) }));
vi.mock("@/lib/members-api", () => ({ removeMemberApi: state.removeMember }));
vi.mock("@/lib/use-pages-query", () => ({ useCreatePage: () => vi.fn() }));
vi.mock("@/lib/use-hidden-projects", () => ({ useHiddenProjects: () => ({
  isHidden: (id: string) => state.hidden.has(id), setProjectHidden: state.setProjectHidden,
}) }));
vi.mock("sonner", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  toast: state.toast,
}));
vi.mock("@/components/ui/confirm-delete-dialog", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  ConfirmDeleteDialog: (props: { open: boolean; onConfirm: () => Promise<void>; title: string }) => {
    if (props.title.startsWith("Nav.")) state.hideDialog = props;
    else if (props.title === "Settings.leaveProjectTitle") state.leaveDialog = props;
    else state.dialog = props;
    return null;
  },
}));

const project = (id: string, owner_id = "owner") => ({ id, name: `Project ${id}`, owner_id }) as Project;
let root: Root, host: HTMLDivElement, actions: ProjectContextActions;
const createPage = vi.fn();
function Probe() {
  actions = useProjectContextActions({ createProjectPage: createPage });
  return actions.dialog as ReactNode;
}
const render = () => act(() => root.render(<Probe />));

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.clearAllMocks();
  state.pathname = "/projects/a/settings"; state.user = { id: "owner" }; state.dialog = null; state.hideDialog = null; state.leaveDialog = null; state.hidden = new Set(); state.canInvite = true;
  host = document.createElement("div"); document.body.append(host); root = createRoot(host);
});
afterEach(() => { act(() => root.unmount()); host.remove(); vi.unstubAllGlobals(); });

describe("useProjectContextActions", () => {
  it("offers New, Invite, Settings, Hide and, for the owner, Move to trash last", async () => {
    await render();
    const menu = actions.projectActions(project("b"));
    expect(menu.map((entry) => entry.id)).toEqual(["project-new", "project-invite", "project-settings", "project-hide", "project-trash"]);
    expect(menu.at(-1)?.variant).toBe("destructive");
    expect(menu[0].children?.map((entry) => entry.id)).toEqual(["project-new-issue", "project-new-objective", "project-new-page"]);
  });

  it("hides Move to trash from members but keeps Invite and their personal Hide entry", async () => {
    state.user = { id: "member" };
    await render();
    const ids = actions.projectActions(project("b", "owner")).map((entry) => entry.id);
    expect(ids).not.toContain("project-trash");
    expect(ids).toContain("project-invite");
    expect(ids).toContain("project-hide");
  });

  it("offers no Invite to a reader (MIN-1105)", async () => {
    state.user = { id: "reader" };
    await render();
    const reader = { ...project("b", "owner"), my_role: "reader" } as Project;
    expect(actions.projectActions(reader).map((entry) => entry.id)).not.toContain("project-invite");
  });

  it("offers no Invite on an instance nobody else can reach (MIN-1166)", async () => {
    state.canInvite = false;
    await render();
    expect(actions.projectActions(project("b")).map((entry) => entry.id)).toEqual(["project-new", "project-settings", "project-hide", "project-trash"]);
  });

  it("asks before hiding the right-clicked project, and shows a hidden one at once", async () => {
    state.hidden = new Set(["c"]);
    await render();
    const hide = actions.projectActions(project("b")).find((entry) => entry.id === "project-hide")!;
    const show = actions.projectActions(project("c")).find((entry) => entry.id === "project-show")!;
    expect(hide.variant).toBe("destructive");
    expect(show.variant).toBeUndefined();

    act(() => hide.onSelect!());
    expect(state.setProjectHidden).not.toHaveBeenCalled();
    expect(state.hideDialog?.open).toBe(true);
    act(() => state.hideDialog!.onConfirm());
    expect(state.setProjectHidden).toHaveBeenNthCalledWith(1, expect.objectContaining({ id: "b" }), true);

    show.onSelect?.();
    expect(state.setProjectHidden).toHaveBeenNthCalledWith(2, expect.objectContaining({ id: "c" }), false);
  });

  it("binds every creation to the right-clicked project, not the one on screen", async () => {
    await render();
    const [issue, objective, page] = actions.projectActions(project("b"))[0].children!;
    issue.onSelect?.(); objective.onSelect?.(); page.onSelect?.();
    expect(state.openCreateIssue).toHaveBeenCalledWith({ projectId: "b" });
    expect(state.openCreateObjective).toHaveBeenCalledWith({ projectId: "b" });
    expect(createPage).toHaveBeenCalledWith("b");
    actions.tabActions(project("b"), "feedback")[0].onSelect?.();
    expect(state.push).toHaveBeenCalledWith("/projects/b/feedback?new=1");
  });

  it("leaves the screen only when the trashed project is the one displayed", async () => {
    state.deleteProject.mockResolvedValue(undefined);
    await render();
    act(() => actions.projectActions(project("b")).at(-1)!.onSelect!());
    expect(state.dialog?.open).toBe(true);
    await act(() => state.dialog!.onConfirm());
    expect(state.deleteProject).toHaveBeenCalledWith("b");
    expect(state.replace).not.toHaveBeenCalled();
    expect(state.dialog?.open).toBe(false);

    act(() => actions.projectActions(project("a")).at(-1)!.onSelect!());
    await act(() => state.dialog!.onConfirm());
    expect(state.replace).toHaveBeenCalledWith("/home");
  });

  it("keeps the confirmation open when the trash request fails", async () => {
    state.deleteProject.mockRejectedValue(new Error("Refused"));
    await render();
    act(() => actions.projectActions(project("a")).at(-1)!.onSelect!());
    await act(() => state.dialog!.onConfirm());
    expect(state.toast.error).toHaveBeenCalledWith("Refused");
    expect(state.toast.success).not.toHaveBeenCalled();
    expect(state.dialog?.open).toBe(true);
    expect(state.replace).not.toHaveBeenCalled();
  });

  it("lets a member leave a project, and leaves its screen", async () => {
    state.user = { id: "member" };
    state.pathname = "/projects/a";
    state.removeMember.mockResolvedValue(undefined);
    await render();
    const ids = actions.projectActions(project("a")).map((entry) => entry.id);
    expect(ids.slice(-1)).toEqual(["project-leave"]);
    act(() => actions.projectActions(project("a")).at(-1)!.onSelect!());
    expect(state.leaveDialog?.open).toBe(true);
    await act(() => state.leaveDialog!.onConfirm());
    expect(state.removeMember).toHaveBeenCalledWith("a", "member");
    expect(state.refetch).toHaveBeenCalled();
    expect(state.replace).toHaveBeenCalledWith("/home");
    expect(state.leaveDialog?.open).toBe(false);
  });

  it("offers the owner no way to leave their own project", async () => {
    await render();
    expect(actions.projectActions(project("a")).map((entry) => entry.id)).not.toContain("project-leave");
  });
});
