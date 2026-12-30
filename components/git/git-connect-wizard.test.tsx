// @vitest-environment jsdom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import en from "@/messages/en.json";
import type { WizardStep } from "@/components/wizard/wizard-dialog";

const h = vi.hoisted(() => ({
  projects: [] as Array<{ id: string; name: string; key: string; owner_id: string }>,
  connections: [] as Array<{ id: string; provider: string; account_login: string | null }>,
  links: [] as Array<{ provider: string; external_repo_id: string }>,
  start: vi.fn(),
  accountStart: vi.fn(),
  candidates: vi.fn(),
  accountCandidates: vi.fn(),
  bind: vi.fn(),
}));
vi.mock("@/lib/auth-context", () => ({ useAuth: () => ({ user: { id: "me" } }) }));
vi.mock("@/lib/projects-context", () => ({ useProjects: () => ({ projects: h.projects }) }));
vi.mock("@/lib/use-refresh-git-account-names", () => ({ useRefreshGitAccountNames: () => {} }));
vi.mock("@/lib/use-git-connections-query", () => ({
  useGitConnectionsQuery: () => ({
    connections: h.connections,
    providers: [{ id: "github", configured: true }, { id: "gitlab", configured: false }],
    loading: false,
  }),
}));
vi.mock("@/lib/git-integration-api", () => ({
  startGitConnectApi: h.start,
  startAccountGitConnectApi: h.accountStart,
  fetchGitCandidatesApi: h.candidates,
  fetchAccountGitCandidatesApi: h.accountCandidates,
  bindGitRepoApi: h.bind,
}));
vi.mock("@/lib/use-project-git-link-query", async (original) => ({
  ...await original<typeof import("@/lib/use-project-git-link-query")>(),
  useProjectGitLinkQuery: () => ({ links: h.links }),
}));
vi.mock("@/components/project-orb", () => ({ ProjectOrb: () => null }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/components/wizard/wizard-choice-card", () => ({
  WizardChoiceCard: ({ label, description, onSelect }: { label: string; description?: string; onSelect: () => void }) => (
    <button type="button" onClick={onSelect}>{label}<span>{description}</span></button>
  ),
}));
// The shell is covered on its own: here a step is its title, its body and its CTA.
vi.mock("@/components/wizard/wizard-dialog", () => ({
  WizardDialog: ({ open, steps, stepIndex, onSubmit }: {
    open: boolean; steps: WizardStep[]; stepIndex: number; onSubmit: (id: string) => void;
  }) => {
    if (!open) return null;
    const step = steps[stepIndex];
    return (
      <div data-steps={steps.map((each) => each.id).join(",")}>
        <h2>{step.title}</h2>
        {step.content}
        {step.hideSubmit ? null : (
          <button data-submit disabled={step.submitDisabled} onClick={() => onSubmit(step.id)}>submit</button>
        )}
      </div>
    );
  },
}));

import { GitConnectWizard, type GitConnectTarget } from "@/components/git/git-connect-wizard";

let root: Root;
let container: HTMLDivElement;
const onOpenChange = vi.fn();

async function render(target: GitConnectTarget, resumeConnectionId: string | null = null) {
  const client = new QueryClient();
  await act(async () => root.render(
    <QueryClientProvider client={client}>
      <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
        <GitConnectWizard open onOpenChange={onOpenChange} target={target} resumeConnectionId={resumeConnectionId} />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  ));
}
const title = () => container.querySelector("h2")?.textContent;
const option = (label: string) =>
  [...container.querySelectorAll<HTMLElement>('[role="option"], button')].find((each) => each.textContent?.includes(label));
async function click(element: HTMLElement) {
  await act(async () => { element.click(); });
}
async function until(assertion: () => void) {
  await vi.waitFor(async () => {
    await act(async () => {});
    assertion();
  });
}

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.scrollIntoView = () => {};
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  h.projects = [
    { id: "mine", name: "Mine", key: "MIN", owner_id: "me" },
    { id: "linked", name: "Linked", key: "LNK", owner_id: "me" },
    { id: "other", name: "Other", key: "OTH", owner_id: "someone" },
    { id: "second", name: "Second", key: "SEC", owner_id: "me" },
  ];
  h.connections = [];
  h.links = [];
  h.start.mockResolvedValue({ mode: "reuse", connectionId: "connection" });
  h.accountStart.mockResolvedValue({ mode: "reuse", connectionId: "connection" });
  const candidates = { candidates: [{ external_repo_id: "42", full_name: "acme/app" }] };
  h.candidates.mockResolvedValue(candidates);
  h.accountCandidates.mockResolvedValue(candidates);
  h.bind.mockResolvedValue({ link: {} });
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("GitConnectWizard", () => {
  it("asks for the project among the owned ones, then links", async () => {
    await render({ kind: "pick" });
    expect(title()).toBe(en.Settings.gitWizardProjectTitle);
    const offered = [...container.querySelectorAll('[role="radio"]')].map((each) => each.textContent);
    expect(offered).toEqual(["MineMIN", "LinkedLNK", "SecondSEC"]);

    await click(option("Second")!);
    expect(title()).toBe(en.Settings.gitWizardProviderTitle);
    // Only the forges the instance has configured.
    expect(option("GitLab")).toBeUndefined();
    await click(option("GitHub")!);
    expect(h.start).toHaveBeenCalledWith("second", "github");

    await until(() => expect(option("acme/app")).toBeDefined());
    expect(h.candidates).toHaveBeenCalledWith("second", "connection");
    const submit = container.querySelector<HTMLButtonElement>("[data-submit]")!;
    expect(submit.disabled).toBe(true);
    await click(option("acme/app")!);
    await click(container.querySelector<HTMLButtonElement>("[data-submit]")!);
    expect(h.bind).toHaveBeenCalledWith("second", "connection", "42");
    await until(() => expect(onOpenChange).toHaveBeenCalledWith(false));
  });

  it("skips the project step when a single project can be linked", async () => {
    h.projects = h.projects.filter((project) => project.id === "mine" || project.id === "other");
    await render({ kind: "pick" });
    expect(container.firstElementChild?.getAttribute("data-steps")).toBe("provider,repository");
    await click(option("GitHub")!);
    expect(h.start).toHaveBeenCalledWith("mine", "github");
  });

  it("shows a repository the project already links without offering it (MIN-1337)", async () => {
    h.connections = [{ id: "fresh", provider: "github", account_login: "acme" }];
    h.links = [{ provider: "github", external_repo_id: "42" }, { provider: "gitlab", external_repo_id: "43" }];
    h.candidates.mockResolvedValue({ candidates: [
      { external_repo_id: "42", full_name: "acme/app" }, { external_repo_id: "43", full_name: "acme/mobile" },
    ] });
    await render({ kind: "project", projectId: "mine" }, "fresh");
    await until(() => expect(option("acme/app")).toBeDefined());
    expect(option("acme/app")!.getAttribute("aria-disabled")).toBe("true");
    expect(option("acme/app")!.textContent).toContain(en.Settings.gitRepoAlreadyLinked);
    // The same id at the other forge is another repository.
    expect(option("acme/mobile")!.getAttribute("aria-disabled")).not.toBe("true");
  });

  it("opens on the repositories of the connection the forge just created", async () => {
    await render({ kind: "project", projectId: "mine" }, "fresh");
    expect(title()).toBe(en.Settings.gitChooseRepo);
    await until(() => expect(h.candidates).toHaveBeenCalledWith("mine", "fresh"));
  });

  it("hands the chosen repository back for a project that does not exist yet", async () => {
    h.connections = [{ id: "connection", provider: "github", account_login: "acme" }];
    const onPicked = vi.fn();
    const beforeLeave = vi.fn();
    await render({ kind: "draft", onPicked, beforeLeave });
    expect(option("GitHub")!.textContent).toContain("acme");
    await click(option("GitHub")!);
    expect(h.accountStart).toHaveBeenCalledWith("github", "wizard");
    await until(() => expect(option("acme/app")).toBeDefined());
    await click(option("acme/app")!);
    await click(container.querySelector<HTMLButtonElement>("[data-submit]")!);
    expect(onPicked).toHaveBeenCalledWith({
      connectionId: "connection", provider: "github", externalRepoId: "42", fullName: "acme/app",
    });
    // Nothing is linked, and the app was never left.
    expect(h.bind).not.toHaveBeenCalled();
    expect(beforeLeave).not.toHaveBeenCalled();
  });
});
