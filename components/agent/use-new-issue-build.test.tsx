// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import type { Issue, Project } from "@/lib/types";
import { useNewIssueBuild, type NewIssueBuild } from "./use-new-issue-build";

const h = vi.hoisted(() => ({
  available: true,
  machines: [] as { id: string; name: string | null; platform: string; icon: null }[],
  localId: null as string | null,
  meta: {} as Record<string, unknown>,
  canWrite: true,
  choose: vi.fn(),
  open: vi.fn(),
  updateIssue: vi.fn(),
}));
vi.mock("@/lib/code-agent/use-code-machine-choice", () => ({
  useCodeAgentMachines: ({ enabled }: { enabled: boolean }) => ({
    available: enabled && h.available, machines: enabled ? h.machines : [], localId: h.localId,
  }),
  chooseCodeMachine: h.choose,
}));
vi.mock("@/lib/assistant-panel-context", () => ({ useOptionalAssistantPanelActions: () => ({ open: h.open }) }));
vi.mock("@/lib/auth-context", () => ({ useAuth: () => ({ user: { id: "user", user_metadata: h.meta } }) }));
vi.mock("@/lib/use-issue-mutations", () => ({ useIssueMutations: () => ({ updateIssue: h.updateIssue }) }));
vi.mock("@/lib/use-project-capabilities", () => ({ capabilitiesForProject: () => ({ canWrite: h.canWrite }) }));
vi.mock("./build-actions", () => ({ buildKindIcon: () => null }));

const project = { id: "project", key: "MIN" } as Project;
const issue = { id: "issue", project_id: "project", number: 42, title: "Keyboard navigation", status: "backlog" } as Issue;
const mac = { id: "mac", name: "Studio", platform: "darwin", icon: null };
const runner = { id: "runner", name: "Runner", platform: "linux", icon: null };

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
  Object.assign(h, { available: true, machines: [mac], localId: "mac", meta: {}, canWrite: true });
  root = createRoot(document.createElement("div"));
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});

describe("useNewIssueBuild", () => {
  it("offers one entry for a single machine, and names each of several", async () => {
    await mount();
    expect(current.entries).toMatchObject([{ label: "Create and launch the agent", deviceId: "mac" }]);
    h.machines = [mac, runner];
    await mount();
    expect(current.entries).toMatchObject([
      { label: "Create and launch the agent on Studio (this computer)", deviceId: "mac" },
      { label: "Create and launch the agent on Runner", deviceId: "runner" },
    ]);
  });

  it("offers nothing without a machine, on a closed form or to a reader", async () => {
    h.available = false;
    h.machines = [];
    await mount();
    expect(current.entries).toEqual([]);
    h.available = true;
    h.machines = [mac];
    await mount(false);
    expect(current.entries).toEqual([]);
    h.canWrite = false;
    await mount();
    expect(current.entries).toEqual([]);
  });

  it("opens a conversation on the issue that sends its prompt, and starts the issue", async () => {
    await mount();
    current.launch(issue, "implement", "runner");
    expect(h.choose).toHaveBeenCalledExactlyOnceWith("project", "runner");
    expect(h.open).toHaveBeenCalledExactlyOnceWith({ codeDraft: expect.objectContaining({
      origin: "issue", issueId: "issue", projectId: "project", branch: "min-42-keyboard-navigation",
      message: expect.stringContaining("MIN-42"), turnKind: "work", autoSend: true,
    }) });
    expect(h.updateIssue).toHaveBeenCalledExactlyOnceWith("issue", { status: "in_progress" });
  });

  it("leaves the status alone for a plan, a started issue, or with the preference off", async () => {
    await mount();
    current.launch(issue, "plan", null);
    expect(h.open.mock.calls[0][0].codeDraft).toMatchObject({ turnKind: "plan" });
    current.launch({ ...issue, status: "in_review" }, "implement", null);
    h.meta = { prompt_copy_auto_start: false };
    await mount();
    current.launch(issue, "implement", null);
    expect(h.open).toHaveBeenCalledTimes(3);
    expect(h.updateIssue).not.toHaveBeenCalled();
    expect(h.choose).not.toHaveBeenCalled();
  });
});
