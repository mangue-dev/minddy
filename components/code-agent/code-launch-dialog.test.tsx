// @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { CodeDevice } from "@/lib/code-agent/remote";
import { CodeLaunchProvider, useRequestCodeLaunch, type CodeLaunchRequest } from "@/lib/code-launch-context";
import type { Project } from "@/lib/types";
import { CodeLaunchDialog } from "./code-launch-dialog";

const WEBSITE = { id: "p1", name: "Website", key: "WEB", icon_url: null } as Project;
const MOBILE = { id: "p2", name: "Mobile", key: "MOB", icon_url: null } as Project;
const RUNNER = {
  id: "vps", kind: "runner", platform: "linux", name: "Runner", icon: null, clis: ["claude"], capabilities: {},
  repoProjects: ["p1"], repoFolders: { p1: "website" }, repoPaths: {}, clones: false, owner: null, sharedProjectIds: [],
  version: "99.0.0", seenAt: new Date().toISOString(), offlineAt: null,
} as unknown as CodeDevice;

const h = vi.hoisted(() => ({
  machine: null as unknown as Record<string, unknown>,
  worktree: false,
  pathname: "/projects/p1",
}));
vi.mock("next/navigation", () => ({ usePathname: () => h.pathname }));
vi.mock("next/link", () => ({ default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a> }));
vi.mock("@/lib/code-agent/use-code-machine-choice", () => ({ useCodeMachineChoice: () => h.machine }));
vi.mock("@/lib/code-agent/use-code-desktop", () => ({
  useCodeClis: () => ({ bridge: null, statuses: null }),
  useCodeRepo: () => ({ repo: null, loaded: true, choose: vi.fn(), link: null, forget: vi.fn() }),
  useCodePreferences: () => ({ cli: "claude", models: {}, permission: null, worktree: h.worktree }),
  useCodeCapabilities: () => null,
}));
vi.mock("@/lib/projects-context", () => ({ useProjects: () => ({ projects: [WEBSITE, MOBILE] }) }));
vi.mock("@/lib/code-agent/use-code-projects", () => ({
  useCodeProjectChoices: () => ({ writable: [WEBSITE, MOBILE], offered: [WEBSITE, MOBILE] }),
  withCodeProject: (projects: Project[]) => projects,
}));
vi.mock("./code-folder-browser", () => ({
  CodeFolderBrowser: () => null,
  useHereRepoFolderChooser: () => ({ choosing: false, choose: () => {}, browser: null }),
}));
vi.mock("./add-machine-wizard", () => ({ AddMachineWizard: () => null }));
vi.mock("@/components/project-orb", () => ({ ProjectOrb: () => null }));
vi.mock("@/components/mcp-agent-logo", () => ({ McpAgentLogo: () => null }));
vi.mock("@/components/ai-elements/dictate-button", () => ({ DictateButton: () => null }));

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
let request: ReturnType<typeof useRequestCodeLaunch>;
const launch = vi.fn<CodeLaunchRequest["launch"]>();

function Probe() {
  request = useRequestCodeLaunch();
  return null;
}
const render = () => act(async () => root.render(
  <NextIntlClientProvider locale="en" timeZone="UTC" messages={messages}>
    <TooltipProvider><CodeLaunchProvider><Probe /><CodeLaunchDialog /></CodeLaunchProvider></TooltipProvider>
  </NextIntlClientProvider>,
));
const ask = (change: Partial<CodeLaunchRequest> = {}) => act(async () => request!({
  projectId: "p1", origin: "issue", action: "Implement the issue", subject: "WEB-42 Dark theme", launch, ...change,
}));
const dialog = () => document.querySelector<HTMLElement>('[role="dialog"][data-state="open"]');
const submit = () => dialog()!.querySelector<HTMLButtonElement>('button[type="submit"]')!;
const control = (label: string) => dialog()!.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)!;

beforeEach(async () => {
  vi.clearAllMocks();
  h.machine = {
    machines: [RUNNER], chosenId: "vps", device: RUNNER, local: false, localId: null, loaded: true, choose: vi.fn(),
  };
  h.worktree = false;
  h.pathname = "/projects/p1";
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await render();
});
afterEach(async () => {
  await act(async () => root.unmount());
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

describe("CodeLaunchDialog", () => {
  it("shows what the agent starts with, and launches once confirmed", async () => {
    expect(dialog()).toBeNull();
    await ask();
    expect(dialog()!.textContent).toContain("Implement the issue");
    expect(dialog()!.textContent).toContain("WEB-42 Dark theme");
    expect(control(messages.CodeMachines.placeComputer).textContent).toContain("Runner");
    expect(control(messages.CodeAgent.cliPickerLabel).textContent).toContain("Claude Code");
    // Enter confirms the choices of last time.
    expect(document.activeElement).toBe(submit());
    expect(launch).not.toHaveBeenCalled();

    await act(async () => submit().click());
    expect(launch).toHaveBeenCalledExactlyOnceWith({ projectId: "p1", withoutFolder: false, instructions: "" });
    expect(dialog()).toBeNull();
  });

  it("keeps the project of an issue or a pull request, and lets a note pick another", async () => {
    await ask();
    expect(control(messages.CodeMachines.placeProject).disabled).toBe(true);
    await ask({ origin: "free", chooseProject: true });
    expect(control(messages.CodeMachines.placeProject).disabled).toBe(false);
  });

  it("launches nothing when it is cancelled", async () => {
    await ask();
    const cancel = [...dialog()!.querySelectorAll("button")].find((button) => button.textContent === messages.Common.cancel)!;
    await act(async () => cancel.click());
    expect(dialog()).toBeNull();
    expect(launch).not.toHaveBeenCalled();
  });

  it("gives the focus back when it is cancelled, to the surface underneath when nothing had it", async () => {
    const field = document.createElement("input");
    const form = document.createElement("div");
    Object.assign(form, { tabIndex: -1 });
    form.setAttribute("role", "dialog");
    form.dataset.state = "open";
    form.append(field);
    document.body.append(form);
    const escape = () => act(async () => {
      document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    });
    field.focus();
    await ask();
    await escape();
    await vi.waitFor(() => expect(document.activeElement).toBe(field));
    // A form blurs its editor before its shortcut runs.
    field.blur();
    await ask();
    await escape();
    await vi.waitFor(() => expect(document.activeElement).toBe(form));
  });

  it("waits for the instructions of a custom launch, and starts each one from an empty field", async () => {
    await ask({ asksInstructions: true });
    const field = () => dialog()!.querySelector("textarea")!;
    expect(submit().disabled).toBe(true);
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!.call(field(), "Rename it. ");
      field().dispatchEvent(new Event("input", { bubbles: true }));
    });
    await act(async () => submit().click());
    expect(launch).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ instructions: "Rename it." }));
    await ask({ asksInstructions: true });
    expect(field().value).toBe("");
  });

  it("says why the agent cannot start there, instead of launching", async () => {
    h.worktree = true;
    await ask({ origin: "pull_request", fromFork: true });
    expect(dialog()!.querySelector('[role="alert"]')!.textContent).toContain(messages.CodeAgent.worktreeFork);
    expect(submit().disabled).toBe(true);
  });

  it("offers to add a computer when none can run the agent any more", async () => {
    h.machine = { ...h.machine, machines: [], chosenId: null, device: null };
    await ask();
    expect(dialog()!.textContent).toContain(messages.CodeMachines.noneConnected);
    expect(submit().disabled).toBe(true);
  });

  it("closes when a fix leads to another page", async () => {
    await ask();
    h.pathname = "/settings";
    await render();
    expect(dialog()).toBeNull();
    expect(launch).not.toHaveBeenCalled();
  });
});
