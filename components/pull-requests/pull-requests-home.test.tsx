// @vitest-environment jsdom

import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import en from "@/messages/en.json";

const h = vi.hoisted(() => ({
  projects: [] as Array<{ id: string; name: string; owner_id: string }>,
  fetchLink: vi.fn(),
  start: vi.fn(),
  candidates: vi.fn(),
  bind: vi.fn(),
}));
vi.mock("@/lib/auth-context", () => ({ useAuth: () => ({ user: { id: "me" } }) }));
vi.mock("@/lib/projects-context", () => ({ useProjects: () => ({ projects: h.projects }) }));
vi.mock("@/lib/git-integration-api", () => ({
  fetchProjectGitLinkApi: h.fetchLink,
  startGitConnectApi: h.start,
  fetchGitCandidatesApi: h.candidates,
  bindGitRepoApi: h.bind,
}));
vi.mock("@/components/project-orb", () => ({ ProjectOrb: () => null }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
// The picker's menu is the shared search menu; here each option is a button.
vi.mock("@/components/search-select", () => ({
  SearchSelect: ({ trigger, options, onChange }: {
    trigger: ReactNode;
    options: Array<{ value: string; label: string }>;
    onChange: (value: string) => void;
  }) => (
    <div>
      {trigger}
      {options.map((option) => (
        <button key={option.value} role="option" aria-selected="false" onClick={() => onChange(option.value)}>
          {option.label}
        </button>
      ))}
    </div>
  ),
}));

import { PullRequestsHome } from "@/components/pull-requests/pull-requests-home";

let root: Root;
let container: HTMLDivElement;
const onShowQueue = vi.fn();

async function render(props: Partial<Parameters<typeof PullRequestsHome>[0]> = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await act(async () => root.render(
    <QueryClientProvider client={client}>
      <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
        <PullRequestsHome
          description={en.PullRequests.emptyNoRepo}
          queueCounts={{ created: 0, review: 0, team: 0 }}
          linkedProjectIds={[]}
          onShowQueue={onShowQueue}
          {...props}
        />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  ));
}
const button = (label: string) =>
  [...container.querySelectorAll("button")].find((candidate) => candidate.textContent?.includes(label));
async function click(label: string) {
  await act(async () => { button(label)!.click(); });
}
async function until(assertion: () => void) {
  await vi.waitFor(async () => {
    await act(async () => {});
    assertion();
  });
}

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  h.projects = [
    { id: "mine", name: "Mine", owner_id: "me" },
    { id: "linked", name: "Linked", owner_id: "me" },
    { id: "other", name: "Other", owner_id: "someone" },
    { id: "second", name: "Second", owner_id: "me" },
  ];
  h.fetchLink.mockResolvedValue({
    link: null,
    isOwner: true,
    providers: [{ id: "github", configured: true, connection: null }],
    writeMissingUrl: null,
    pushMissingUrl: null,
  });
  h.start.mockResolvedValue({ mode: "reuse", connectionId: "connection" });
  h.candidates.mockResolvedValue({ candidates: [{ external_repo_id: "42", full_name: "acme/app" }] });
  h.bind.mockResolvedValue({ link: {} });
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.clearAllMocks();
});

describe("PullRequestsHome queues", () => {
  it("counts each queue and opens the one clicked", async () => {
    await render({ queueCounts: { created: 2, review: 0, team: 5 }, linkedProjectIds: ["mine", "linked", "second"] });
    const created = button(en.PullRequests.sectionCreatedByMe)!;
    expect(created.textContent).toContain("2");
    // An empty queue has nothing to open.
    expect(button(en.PullRequests.sectionMyReview)).toBeUndefined();
    await click(en.PullRequests.sectionTeamReview);
    expect(onShowQueue).toHaveBeenCalledWith("team");
  });

  it("marks the counts as floors when the list holds more than it loaded", async () => {
    await render({ queueCounts: { created: 100, review: 0, team: 0 }, countsPartial: true });
    expect(button(en.PullRequests.sectionCreatedByMe)!.textContent).toContain("100+");
  });

  it("shows no counts when no pull request is open", async () => {
    await render();
    expect(container.querySelector(`[aria-label="${en.PullRequests.homeQueues}"]`)).toBeNull();
  });
});

describe("PullRequestsHome repository link", () => {
  it("offers only the owned projects that have no repository", async () => {
    await render({ linkedProjectIds: ["linked"] });
    const offered = [...container.querySelectorAll('[role="option"]')].map((option) => option.textContent);
    expect(offered).toEqual(["Mine", "Second"]);
  });

  it("links the chosen repository to the chosen project", async () => {
    await render({ linkedProjectIds: ["linked"] });
    await click("Second");
    await until(() => expect(button("Connect GitHub")).toBeDefined());
    await click("Connect GitHub");
    expect(h.start).toHaveBeenCalledWith("second", "github");
    await until(() => expect(button("acme/app")).toBeDefined());
    expect(h.candidates).toHaveBeenCalledWith("second", "connection");
    await click("acme/app");
    expect(h.bind).toHaveBeenCalledWith("second", "connection", "42");
    // Linked: the block is ready for another project.
    await until(() => expect(button(en.Settings.gitChooseRepo)).toBeUndefined());
  });

  it("goes straight to the forge when a single project can be linked", async () => {
    await render({ linkedProjectIds: ["linked", "second"] });
    await until(() => expect(button("Connect GitHub")).toBeDefined());
    await click("Connect GitHub");
    expect(h.start).toHaveBeenCalledWith("mine", "github");
  });

  it("says who can link when the user owns no project", async () => {
    h.projects = [{ id: "other", name: "Other", owner_id: "someone" }];
    await render();
    expect(container.textContent).toContain(en.PullRequests.homeLinkOwnerOnly);
    expect(container.querySelector("section")).toBeNull();
  });

  it("offers nothing once every owned project has its repository", async () => {
    await render({ description: en.PullRequests.emptyNone, linkedProjectIds: ["mine", "linked", "second"] });
    expect(container.textContent).not.toContain(en.PullRequests.homeLinkTitle);
    expect(container.textContent).not.toContain(en.PullRequests.homeLinkOwnerOnly);
  });
});
