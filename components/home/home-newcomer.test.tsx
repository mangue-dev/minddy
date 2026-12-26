// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import type { Project } from "@/lib/types";

/** The first steps Home offers (MIN-1354): only those this account can take. */

const h = vi.hoisted(() => ({
  projects: [] as Partial<Project>[],
  canInvite: true,
  numo: true,
  mobile: false,
  createProject: vi.fn(),
  createIssue: vi.fn(),
  openAssistant: vi.fn(),
}));
vi.mock("next/dynamic", () => ({ default: () => () => null }));
vi.mock("@/lib/auth-context", () => ({ useAuth: () => ({ user: { id: "me" } }) }));
vi.mock("@/lib/projects-context", () => ({
  useProjects: () => ({ projects: h.projects, openCreateProject: h.createProject }),
}));
vi.mock("@/lib/create-context", () => ({ useCreate: () => ({ openCreateIssue: h.createIssue }) }));
vi.mock("@/lib/assistant-panel-context", () => ({ useAssistantPanelActions: () => ({ open: h.openAssistant }) }));
vi.mock("@/lib/use-ai-availability", () => ({ useNumoAvailable: () => h.numo }));
vi.mock("@/lib/use-documentation-href", () => ({ useDocumentationHref: (slug: string) => `/docs/${slug}` }));
vi.mock("@/lib/use-mobile-layout", () => ({ useMobileLayout: () => h.mobile }));
vi.mock("@/lib/use-public-reachability", () => ({ useCanInvite: () => h.canInvite }));
vi.mock("@/components/first-run/connect-agent-dialog", () => ({ ConnectAgentDialog: () => null }));
vi.mock("@/components/first-run/invite-people-dialog", () => ({ InvitePeopleDialog: () => null }));
vi.mock("@/components/home/onboarding-join-dialog", () => ({ OnboardingJoinDialog: () => null }));
vi.mock("@/components/home/home-newcomer-art", () => ({
  AgentArt: () => null, BoardArt: () => null, IssueArt: () => null, NumoArt: () => null, PageArt: () => null, TeamArt: () => null,
}));

import { HomeNewcomer } from "./home-newcomer";

let host: HTMLDivElement;
let root: Root;
const { Home: home, Onboarding: onboarding } = messages;

function render(stage: "no_project" | "first_issue"): string {
  act(() => root.render(
    <NextIntlClientProvider locale="en" messages={messages}><HomeNewcomer stage={stage} /></NextIntlClientProvider>,
  ));
  return host.textContent ?? "";
}
const click = (label: string) => act(() => [...host.querySelectorAll("button")]
  .find((element) => element.textContent === label)!.click());

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  h.projects = [{ id: "p1", name: "Aurora", owner_id: "me" }];
  h.canInvite = true;
  h.numo = true;
  h.mobile = false;
  vi.clearAllMocks();
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("without a project", () => {
  it("offers to create one or join one, and says what else minddy does", () => {
    h.projects = [];
    const text = render("no_project");
    expect(text).toContain(onboarding.joinCta);
    expect(host.querySelector("a")?.getAttribute("href")).toBe("/docs/pages");
    expect(text).toContain(home.agentsTitle);
    click(onboarding.projectCta);
    expect(h.createProject).toHaveBeenCalledOnce();
  });

  it("has nothing to join on an instance nobody else reaches", () => {
    h.canInvite = false;
    expect(render("no_project")).not.toContain(onboarding.joinCta);
  });
});

describe("with a project and no issue", () => {
  it("creates the first issue in the project it names", () => {
    expect(render("first_issue")).toContain("Aurora");
    click(onboarding.ticketsCreateCta);
    expect(h.createIssue).toHaveBeenCalledExactlyOnceWith({ projectId: "p1", source: "home" });
  });

  it("offers an import on a computer, to the owner of a project", () => {
    expect(render("first_issue")).toContain(onboarding.ticketsImportCta);
    h.mobile = true;
    expect(render("first_issue")).not.toContain(onboarding.ticketsImportCta);
  });

  it("leaves out Numo without AI, and the team where nobody can be invited", () => {
    expect(render("first_issue")).toContain(home.numoBody);
    h.numo = false;
    h.canInvite = false;
    const text = render("first_issue");
    expect(text).not.toContain(home.numoBody);
    expect(text).not.toContain(home.teamTitle);
    expect(text).toContain(home.firstIssueBodyNoAi);
  });
});
