// @vitest-environment jsdom

import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import en from "@/messages/en.json";
import type { Project } from "@/lib/types";
import type { ProjectDraft } from "@/lib/project-draft";
import { takeSeedHandoff } from "@/lib/project-seed-handoff";
import type { WizardStep } from "@/components/wizard/wizard-dialog";

const mocks = vi.hoisted(() => ({
  push: vi.fn(), createProject: vi.fn(), createPage: vi.fn(),
  updateProject: vi.fn(), deleteDraft: vi.fn(), invalidate: vi.fn(),
  track: vi.fn(), close: vi.fn(), toastError: vi.fn(), toastSuccess: vi.fn(),
  saveDraft: vi.fn(), projects: [] as Project[],
  closeDialog: null as { onSave: () => void; onDiscard: () => void } | null,
}));
// With AI, as these suites assume (MIN-851).
vi.mock("@/lib/use-ai-availability", async () =>
  (await import("@/test/ai-available-mock")).aiAvailableModule);

vi.mock("@/lib/use-app-router", () => ({ useAppRouter: () => ({ push: mocks.push }) }));
// GitHub or GitLab is on unless a suite turns it off (MIN-863).
const git = vi.hoisted(() => ({ available: true }));
vi.mock("@/lib/use-capability", () => ({ useGitAvailable: () => git.available }));
vi.mock("next-intl", () => ({
  useLocale: () => "en",
  useTranslations: (namespace: keyof typeof en) => (key: string, values: Record<string, unknown> = {}) =>
    Object.entries(values).reduce((text, [name, value]) => text.replaceAll(`{${name}}`, String(value)).replaceAll(`{${name}, number}`, String(value)),
      (en[namespace] as Record<string, string>)[key] ?? key),
}));
vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ invalidateQueries: mocks.invalidate }),
}));
vi.mock("@/lib/auth-context", () => ({ useAuth: () => ({ user: { id: "owner", email: "Owner@Example.com" } }) }));
vi.mock("@/components/user-avatar", () => ({ UserAvatar: ({ seed }: { seed: string }) => <span data-avatar={seed} /> }));
vi.mock("@/lib/projects-context", () => ({ useProjects: () => ({
  projects: mocks.projects, createProject: mocks.createProject, updateProject: mocks.updateProject,
  saveProjectDraft: mocks.saveDraft, deleteProjectDraft: mocks.deleteDraft,
}) }));
vi.mock("@/lib/pages-api", () => ({ createPageApi: mocks.createPage }));
vi.mock("@/lib/use-analytics", () => ({ useAnalytics: () => ({ track: mocks.track }) }));
vi.mock("@/lib/use-track-view", () => ({ useTrackView: vi.fn() }));
vi.mock("@hugeicons/react", () => ({ HugeiconsIcon: () => null }));
vi.mock("@/components/ui/button", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  Button: ({ children, variant: _variant, size: _size, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: string; size?: string }) => <button {...props}>{children}</button>,
}));
vi.mock("@/components/ui/input", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  Input: (props: React.InputHTMLAttributes<HTMLInputElement>) => <input {...props} />,
}));
vi.mock("@/components/ui/textarea", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  Textarea: (props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...props} />,
}));
vi.mock("@/components/ui/spinner", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  Spinner: () => null,
}));
vi.mock("@/components/ui/switch", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  Switch: () => null,
}));
vi.mock("sonner", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  toast: { success: mocks.toastSuccess, error: mocks.toastError },
}));
vi.mock("@/components/ui/tooltip", () => ({
  Tooltip: ({ children }: { children: React.ReactNode }) => children,
  TooltipTrigger: ({ children }: { children: React.ReactNode }) => children,
  TooltipContent: () => null,
  useTooltipScope: () => ({ provided: false, insideTrigger: false }),
}));
vi.mock("@/components/project-orb", () => ({ ProjectOrb: () => null }));
vi.mock("@/components/project-icon-picker", () => ({
  ProjectIconPicker: ({ iconUrl, siteUrl, siteInvalid, onSiteUrlChange, onChanged }: {
    iconUrl: string | null; siteUrl: string; siteInvalid: boolean;
    onSiteUrlChange: (url: string) => void; onChanged: (choice: { kind: "none" }) => void;
  }) => <div data-icon={iconUrl ?? "generated"} data-refused={siteInvalid}>
    <span data-address>{siteUrl}</span>
    <button data-type-address onClick={() => onSiteUrlChange("acme.test")} />
    <button data-clear-address onClick={() => onSiteUrlChange("")} />
    <button data-use-generated onClick={() => onChanged({ kind: "none" })} />
  </div>,
}));
const previewIcon = vi.hoisted(() => vi.fn());
vi.mock("@/lib/projects-api", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  previewProjectIconApi: previewIcon,
}));
vi.mock("@/components/git/git-connect-wizard", () => ({ GitConnectWizard: () => null }));
vi.mock("@/components/code-agent/wizard-code-folders", () => ({ WizardCodeFolderPicker: () => null }));
vi.mock("@/lib/code-agent/use-code-desktop", () => ({ useCodeBridge: () => null, linkCodeRepoHere: vi.fn() }));
vi.mock("@/components/import/import-guide", () => ({ ImportGuideBlock: () => null }));
vi.mock("@/components/close-project-draft-dialog", () => ({
  CloseProjectDraftDialog: (props: { onSave: () => void; onDiscard: () => void }) => {
    mocks.closeDialog = props;
    return null;
  },
}));
vi.mock("@/components/home/onboarding-join-dialog", () => ({ OnboardingJoinDialog: () => null }));
vi.mock("@/components/wizard/wizard-choice-card", () => ({ WizardChoiceCard: () => null }));
vi.mock("@/components/wizard/wizard-dialog", () => ({
  WizardDialog: ({ steps, stepIndex, submitting, error, onSubmit }: {
    steps: WizardStep[]; stepIndex: number; submitting: boolean; error: string | null;
    onSubmit: (id: string) => void;
  }) => {
    const step = steps[stepIndex];
    return <div>
      <h1>{step.title}</h1><p>{step.subtitle}</p>{step.content}
      {error && <div role="alert">{error}</div>}
      <button data-submit disabled={submitting || step.submitDisabled} onClick={() => onSubmit(step.id)}>
        {step.submitLabel ?? "Continue"}
      </button>
    </div>;
  },
}));

import { CreateProjectWizard } from "./create-project-wizard";

let host: HTMLDivElement;
let root: Root;
const draft: ProjectDraft = {
  id: "11111111-1111-4111-8111-111111111111", name: "New project", key: "NEW",
  orbSeed: null, keyTouched: true, step: "seed", seed: null,
  icon: { kind: "none" }, repo: null, smartAssignEnabled: true,
  updatedAt: "2026-10-06T10:00:00Z",
};

beforeEach(() => {
  vi.clearAllMocks();
  git.available = true;
  vi.stubGlobal("React", React);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  mocks.createProject.mockResolvedValue({ id: draft.id, name: draft.name });
  mocks.projects = [];
  mocks.saveDraft.mockResolvedValue(draft);
  mocks.createPage.mockResolvedValue({ id: "brief-page" });
  mocks.updateProject.mockResolvedValue(undefined);
  mocks.deleteDraft.mockResolvedValue(undefined);
  takeSeedHandoff();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
  takeSeedHandoff();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function mount(overrides: Partial<ProjectDraft> = {}) {
  await act(() => root.render(<CreateProjectWizard open onOpenChange={mocks.close}
    resume={{ draft: { ...draft, ...overrides }, connectionId: null }} />));
}


async function submit() {
  const button = host.querySelector<HTMLButtonElement>("[data-submit]")!;
  expect(button.disabled).toBe(false);
  await act(() => button.click());
}

function expectNormalNavigation() {
  expect(mocks.push).toHaveBeenCalledExactlyOnceWith(`/projects/${draft.id.slice(0, 8)}`);
  expect(takeSeedHandoff()).toBeNull();
}

describe("issue import", () => {
  it("hands the CSV over to the new project's board", async () => {
    await mount();
    const file = new File(["title\nImported issue"], "issues.csv", { type: "text/csv" });
    const input = host.querySelector<HTMLInputElement>('input[type="file"]')!;
    await act(() => {
      Object.defineProperty(input, "files", { value: [file] });
      input.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await submit(); // import → finish
    await submit(); // finish
    expect(mocks.createPage).not.toHaveBeenCalled();
    expect(takeSeedHandoff()).toEqual({ kind: "import", file });
    expect(mocks.push).toHaveBeenCalledExactlyOnceWith(`/projects/${draft.id.slice(0, 8)}?setup=import`);
  });
});


describe("finishing step", () => {
  it("saves automatic assignment as the only project assignment setting", async () => {
    await mount({ step: "finish" });
    await submit();
    expect(mocks.updateProject).toHaveBeenCalledExactlyOnceWith(draft.id, {
      smart_assign_enabled: true,
    });
  });

  it("opens the new project's board without an import when no CSV was chosen", async () => {
    await mount({ step: "finish" });
    await submit();
    expectNormalNavigation();
    expect(mocks.track).toHaveBeenCalledWith("project_wizard_completed", {
      has_git_link: false,
      smart_assign_enabled: true,
    });
  });

  it("writes no assignment setting when automatic assignment is off", async () => {
    await mount({ step: "finish", smartAssignEnabled: false });
    await submit();
    expect(mocks.createProject).toHaveBeenCalledOnce();
    expect(mocks.updateProject).not.toHaveBeenCalled();
  });
});

describe("closing while Finish runs", () => {

  it("finishes a project already being created, without writing into the fresh wizard or navigating", async () => {
    let created: (value: { id: string; name: string }) => void = () => {};
    mocks.createProject.mockImplementation(() => new Promise((resolve) => { created = resolve; }));
    await mount({ step: "finish" });
    await submit();
    await act(async () => mocks.closeDialog!.onDiscard());
    expect(mocks.close).toHaveBeenCalledExactlyOnceWith(false);

    await act(async () => created({ id: draft.id, name: draft.name }));
    // The project exists: its setup completes and the toast says so.
    expect(mocks.toastSuccess).toHaveBeenCalledOnce();
    // The user closed the wizard: they stay where they are.
    expect(mocks.push).not.toHaveBeenCalled();
    expect(mocks.close).toHaveBeenCalledOnce();
  });
});

describe("the website address of the icon step (MIN-1297)", () => {
  const title = () => host.querySelector("h1")?.textContent;
  const press = (name: string) =>
    act(async () => host.querySelector<HTMLButtonElement>(`[${name}]`)!.click());

  it("imports an address that was typed without pressing Import", async () => {
    previewIcon.mockResolvedValue({ icon_url: "data:image/webp;base64,AA" });
    await mount({ step: "icon" });
    await press("data-type-address");
    await submit();
    expect(previewIcon).toHaveBeenCalledExactlyOnceWith("acme.test");
    expect(title()).toBe(en.Projects.wizardGitTitle);
  });

  it("stays on the step and says why when the site gives no icon", async () => {
    previewIcon.mockRejectedValue(new Error(en.ApiErrors.iconNotFound));
    await mount({ step: "icon" });
    await press("data-type-address");
    await submit();
    expect(title()).toBe(en.Projects.wizardIconTitle);
    expect(host.querySelector('[role="alert"]')?.textContent).toContain(en.ApiErrors.iconNotFound);
    expect(host.querySelector("[data-refused]")?.getAttribute("data-refused")).toBe("true");

    // Clearing the address is the way on without it.
    await press("data-clear-address");
    expect(host.querySelector('[role="alert"]')).toBeNull();
    await submit();
    expect(title()).toBe(en.Projects.wizardGitTitle);
    expect(previewIcon).toHaveBeenCalledOnce();
  });

  it("does not import again the address of a resumed draft, and drops it with the icon", async () => {
    await mount({ step: "icon", icon: { kind: "site", siteUrl: "acme.test", previewUrl: "data:x" } });
    expect(host.querySelector("[data-address]")?.textContent).toBe("acme.test");
    await press("data-use-generated");
    expect(host.querySelector("[data-address]")?.textContent).toBe("");
    await press("data-type-address");
    await mount({ step: "icon", icon: { kind: "site", siteUrl: "acme.test", previewUrl: "data:x" } });
    await submit();
    expect(title()).toBe(en.Projects.wizardGitTitle);
    expect(previewIcon).not.toHaveBeenCalled();
  });
});

describe("without GitHub or GitLab (MIN-863)", () => {
  const title = () => host.querySelector("h1")?.textContent;

  it("goes from the icon straight to the issue import", async () => {
    await mount({ step: "git" });
    expect(title()).toBe(en.Projects.wizardGitTitle);
    git.available = false;
    await mount({ step: "icon" });
    expect(title()).toBe(en.Projects.wizardIconTitle);
    await submit();
    expect(title()).toBe(en.Projects.wizardSeedImportTitle);
  });

  it("resumes a draft saved at the Git step at the issue import", async () => {
    git.available = false;
    await mount({ step: "git" });
    expect(title()).toBe(en.Projects.wizardSeedImportTitle);
  });
});
