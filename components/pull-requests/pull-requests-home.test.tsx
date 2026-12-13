// @vitest-environment jsdom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import en from "@/messages/en.json";
import type { GitConnectTarget } from "@/components/git/git-connect-wizard";

const h = vi.hoisted(() => ({
  projects: [] as Array<{ id: string; name: string; owner_id: string }>,
  wizard: null as { open: boolean; target: unknown } | null,
}));
vi.mock("@/lib/auth-context", () => ({ useAuth: () => ({ user: { id: "me" } }) }));
vi.mock("@/lib/use-is-admin", () => ({ useIsAdmin: () => false }));
vi.mock("@/lib/projects-context", () => ({ useProjects: () => ({ projects: h.projects }) }));
vi.mock("@/components/empty-scene", () => ({
  EmptyScene: ({ title, children }: { title: string; children?: React.ReactNode }) => (
    <div data-testid="scene"><p>{title}</p>{children}</div>
  ),
}));
// The wizard has its own suite; here only what the home hands it counts.
vi.mock("@/components/git/git-connect-wizard", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  GitConnectWizard: (props: { open: boolean; target: GitConnectTarget }) => {
    h.wizard = props;
    return null;
  },
}));

import { PullRequestsHome } from "@/components/pull-requests/pull-requests-home";
import type { PublicRuntimeConfig } from "@/lib/public-runtime-config";
import { RuntimeConfigProvider } from "@/lib/runtime-config-provider";

let root: Root;
let container: HTMLDivElement;
const onShowQueue = vi.fn();

async function render(props: Partial<Parameters<typeof PullRequestsHome>[0]> = {}) {
  await act(async () => root.render(
    <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
      <PullRequestsHome
        title={en.PullRequests.emptyNoRepo}
        queueCounts={{ created: 0, review: 0, team: 0 }}
        linkedProjectIds={[]}
        onShowQueue={onShowQueue}
        {...props}
      />
    </NextIntlClientProvider>,
  ));
}
const button = (label: string) =>
  [...container.querySelectorAll("button")].find((candidate) => candidate.textContent?.includes(label));
async function click(label: string) {
  await act(async () => { button(label)!.click(); });
}

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  h.wizard = null;
  h.projects = [
    { id: "mine", name: "Mine", owner_id: "me" },
    { id: "linked", name: "Linked", owner_id: "me" },
    { id: "other", name: "Other", owner_id: "someone" },
  ];
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.clearAllMocks();
});

describe("PullRequestsHome queues", () => {
  it("counts each queue and opens the one clicked", async () => {
    await render({ queueCounts: { created: 2, review: 0, team: 5 }, linkedProjectIds: ["mine", "linked"] });
    expect(button(en.PullRequests.sectionCreatedByMe)!.textContent).toContain("2");
    // An empty queue has nothing to open.
    expect(button(en.PullRequests.sectionMyReview)).toBeUndefined();
    await click(en.PullRequests.sectionTeamReview);
    expect(onShowQueue).toHaveBeenCalledWith("team");
  });

  it("marks the counts as floors when the list holds more than it loaded", async () => {
    await render({ queueCounts: { created: 100, review: 0, team: 0 }, countsPartial: true });
    expect(button(en.PullRequests.sectionCreatedByMe)!.textContent).toContain("100+");
  });
});

describe("PullRequestsHome repository link", () => {
  it("opens the wizard on the projects that have no repository", async () => {
    await render({ linkedProjectIds: ["linked"] });
    expect(h.wizard?.open).toBe(false);
    await click(en.Settings.gitLinkRepository);
    expect(h.wizard).toMatchObject({ open: true, target: { kind: "pick", linkedProjectIds: ["linked"] } });
  });

  it("puts the link in the scene while no repository is linked, in the header after", async () => {
    await render();
    const scene = () => container.querySelector('[data-testid="scene"]')!;
    expect(scene().contains(button(en.Settings.gitLinkRepository)!)).toBe(true);
    await render({ title: en.PullRequests.emptyNone, linkedProjectIds: ["linked"] });
    expect(scene().contains(button(en.Settings.gitLinkRepository)!)).toBe(false);
  });

  it("says who can link when the user owns no project", async () => {
    h.projects = [{ id: "other", name: "Other", owner_id: "someone" }];
    await render();
    expect(container.textContent).toContain(en.PullRequests.homeLinkOwnerOnly);
    expect(button(en.Settings.gitLinkRepository)).toBeUndefined();
  });

  it("offers nothing once every owned project has its repository", async () => {
    await render({ title: en.PullRequests.emptyNone, linkedProjectIds: ["mine", "linked"] });
    expect(button(en.Settings.gitLinkRepository)).toBeUndefined();
    expect(container.textContent).not.toContain(en.PullRequests.homeLinkOwnerOnly);
    expect(h.wizard).toBeNull();
  });
});

describe("PullRequestsHome without GitHub or GitLab (MIN-863)", () => {
  it("offers no repository link and says once that the feature is not on this instance", async () => {
    // Only the fields the home reads; the rest of the configuration is not involved.
    const config = {
      edition: "self-hosted",
      appUrl: "https://minddy.example.com",
      capabilities: {
        github: { state: "disabled", configured: false },
        gitlab: { state: "disabled", configured: false },
      },
    } as unknown as PublicRuntimeConfig;
    await act(async () => root.render(
      <RuntimeConfigProvider config={config}>
        <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
          <PullRequestsHome
            title={en.PullRequests.emptyNoRepo}
            queueCounts={{ created: 0, review: 0, team: 0 }}
            linkedProjectIds={[]}
            onShowQueue={onShowQueue}
          />
        </NextIntlClientProvider>
      </RuntimeConfigProvider>,
    ));
    expect(button(en.Settings.gitLinkRepository)).toBeUndefined();
    expect(container.textContent).toContain(en.Capabilities.memberUnavailable);
    expect(container.textContent).not.toContain(en.PullRequests.homeLinkOwnerOnly);
    expect(h.wizard).toBeNull();
  });
});
