// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import type { CodeLaunchRequest } from "@/lib/code-launch-context";
import type { Issue, Project } from "@/lib/types";
import { useNewIssueBuild, type NewIssueBuild, type NewIssueBuildKind } from "./use-new-issue-build";

const h = vi.hoisted(() => ({
  available: true,
  meta: {} as Record<string, unknown>,
  canWrite: true,
  request: vi.fn<(request: CodeLaunchRequest) => void>(),
  open: vi.fn(),
  updateIssue: vi.fn(),
}));
vi.mock("@/lib/code-agent/use-code-machine-choice", () => ({
  useCodeAgentMachines: ({ enabled }: { enabled: boolean }) => ({ available: enabled && h.available }),
}));
vi.mock("@/lib/code-launch-context", () => ({ useRequestCodeLaunch: () => h.request }));
vi.mock("@/lib/assistant-panel-context", () => ({ useOptionalAssistantPanelActions: () => ({ open: h.open }) }));
vi.mock("@/lib/auth-context", () => ({ useAuth: () => ({ user: { id: "user", user_metadata: h.meta } }) }));
vi.mock("@/lib/use-issue-mutations", () => ({ useIssueMutations: () => ({ updateIssue: h.updateIssue }) }));
vi.mock("@/lib/use-project-capabilities", () => ({ capabilitiesForProject: () => ({ canWrite: h.canWrite }) }));
vi.mock("./build-actions", () => ({ buildKindIcon: () => null }));

const project = { id: "project", key: "MIN" } as Project;
const issue = { id: "issue", project_id: "project", number: 42, title: "Keyboard navigation", status: "backlog" } as Issue;

let root: Root;
let current: NewIssueBuild;
function Probe({ enabled }: { enabled: boolean }) {
  current = useNewIssueBuild({ project, enabled });
  return null;
}
async function mount(enabled = true) {
  await act(async () => root.render(
    <NextIntlClientProvider locale="en" timeZone="UTC" messages={messages}>
      <Probe enabled={enabled} />
    </NextIntlClientProvider>,
  ));
}

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.clearAllMocks();
  Object.assign(h, { available: true, meta: {}, canWrite: true });
  root = createRoot(document.createElement("div"));
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});

/** Confirms the launch dialog for `kind`, and launches the agent on the row the form saved. */
async function launch(kind: NewIssueBuildKind, saved: Issue = issue, withoutFolder = false) {
  current.ask(kind, "Keyboard navigation", (start) => start(saved));
  await h.request.mock.lastCall![0].launch({ projectId: "project", withoutFolder, instructions: "" });
}

describe("useNewIssueBuild", () => {
  it("offers nothing without a machine, on a closed form or to a reader", async () => {
    await mount();
    expect(current.available).toBe(true);
    h.available = false;
    await mount();
    expect(current.available).toBe(false);
    h.available = true;
    await mount(false);
    expect(current.available).toBe(false);
    h.canWrite = false;
    await mount();
    expect(current.available).toBe(false);
  });

  it("asks for the agent's settings before anything is created (MIN-1331)", async () => {
    await mount();
    const create = vi.fn();
    current.ask("plan", " Keyboard navigation ", create);
    expect(h.request).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      projectId: "project", origin: "issue", action: messages.IssueUI.actionWritePlan, subject: "Keyboard navigation",
    }));
    // The issue keeps its project.
    expect(h.request.mock.lastCall![0].chooseProject).toBeFalsy();
    expect(create).not.toHaveBeenCalled();
    expect(h.open).not.toHaveBeenCalled();
  });

  it("opens a conversation on the issue that sends its prompt, and starts the issue", async () => {
    await mount();
    await launch("implement", issue, true);
    expect(h.open).toHaveBeenCalledExactlyOnceWith({ codeDraft: expect.objectContaining({
      origin: "issue", issueId: "issue", projectId: "project", branch: "min-42-keyboard-navigation",
      message: expect.stringContaining("MIN-42"), turnKind: "work", autoSend: true, withoutFolder: true,
    }) });
    expect(h.updateIssue).toHaveBeenCalledExactlyOnceWith("issue", { status: "in_progress" });
  });

  it("leaves the status alone for a plan, a started issue, or with the preference off", async () => {
    await mount();
    await launch("plan");
    expect(h.open.mock.calls[0][0].codeDraft).toMatchObject({ turnKind: "plan" });
    await launch("implement", { ...issue, status: "in_review" });
    h.meta = { prompt_copy_auto_start: false };
    await mount();
    await launch("implement");
    expect(h.open).toHaveBeenCalledTimes(3);
    expect(h.updateIssue).not.toHaveBeenCalled();
  });
});
