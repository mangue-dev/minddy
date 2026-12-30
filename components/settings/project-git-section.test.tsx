// @vitest-environment jsdom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import en from "@/messages/en.json";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { Project, ProjectGitLink } from "@/lib/types";

/** The repositories of a project (MIN-1337): each one's controls act on it alone. */

const h = vi.hoisted(() => ({
  links: [] as unknown[],
  isOwner: true,
  params: "",
  sync: vi.fn(),
  unlink: vi.fn(),
  wizard: null as { open: boolean; resumeConnectionId?: string | null } | null,
}));
vi.mock("next/navigation", () => ({
  usePathname: () => "/projects/p/settings",
  useRouter: () => ({ replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(h.params),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/lib/git-integration-api", () => ({
  setGitIssueSyncApi: h.sync, unlinkGitRepoApi: h.unlink, addDemoPullRequestApi: vi.fn(),
}));
vi.mock("@/lib/use-project-git-link-query", async (original) => ({
  ...await original<typeof import("@/lib/use-project-git-link-query")>(),
  useProjectGitLinkQuery: () => ({
    links: h.links, isOwner: h.isOwner, loading: false, providers: [{ id: "github", configured: true }],
  }),
  useProjectGitWarningsQuery: () => (id: string) => ({
    writeMissingUrl: null, pushMissingUrl: id === "mobile" ? "https://github.com/settings/installations/2" : null,
  }),
}));
vi.mock("@/components/git/git-connect-wizard", () => ({
  GitConnectWizard: (props: { open: boolean; resumeConnectionId?: string | null }) => { h.wizard = props; return null; },
}));
vi.mock("@/components/settings/pr-security-setting", () => ({ PrSecuritySetting: () => <p data-testid="security" /> }));

const { ProjectGitSection } = await import("./project-git-section");

const link = (id: string, over: Partial<ProjectGitLink> = {}) => ({
  id, provider: "github", external_repo_id: id, repo_full_name: `acme/${id}`, default_branch: "main",
  account_login: "acme", issue_sync_enabled: false, issue_sync_backfilled_at: null, ...over,
});

let root: Root;
let container: HTMLDivElement;
async function render() {
  await act(async () => root.render(
    <QueryClientProvider client={new QueryClient()}>
      <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
        <TooltipProvider><ProjectGitSection project={{ id: "p" } as Project} /></TooltipProvider>
      </NextIntlClientProvider>
    </QueryClientProvider>,
  ));
}
const named = (name: string) => [...document.querySelectorAll<HTMLButtonElement>("button")]
  .find((element) => (element.getAttribute("aria-label") ?? element.textContent) === name);
const click = async (name: string) => { await act(async () => { named(name)!.click(); }); };

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  h.links = [link("site", { issue_sync_enabled: true }), link("mobile")];
  h.isOwner = true;
  h.params = "";
  h.wizard = null;
  h.sync.mockResolvedValue({});
  h.unlink.mockResolvedValue(undefined);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("ProjectGitSection", () => {
  it("lists every repository with its own sync and warnings, and the scan once", async () => {
    await render();
    expect(container.textContent).toContain("acme/site");
    expect(container.textContent).toContain("acme/mobile");
    expect(named("Sync GitHub issues: acme/site")!.getAttribute("aria-checked")).toBe("true");
    expect(named("Sync GitHub issues: acme/mobile")!.getAttribute("aria-checked")).toBe("false");
    expect(container.querySelectorAll('a[href^="https://github.com/settings"]')).toHaveLength(1);
    expect(container.querySelectorAll('[data-testid="security"]')).toHaveLength(1);

    await click("Sync GitHub issues: acme/mobile");
    expect(h.sync).toHaveBeenCalledExactlyOnceWith("p", expect.objectContaining({ id: "mobile" }), true);
    expect(named("Sync GitHub issues: acme/site")!.getAttribute("aria-checked")).toBe("true");
  });

  it("unlinks the repository the confirmation names", async () => {
    await render();
    await click("Unlink: acme/mobile");
    expect(document.body.textContent).toContain("Unlink acme/mobile?");
    expect(h.unlink).not.toHaveBeenCalled();
    await click("Unlink");
    expect(h.unlink).toHaveBeenCalledExactlyOnceWith("p", expect.objectContaining({ id: "mobile" }));
  });

  it("links one more, also on the way back from the forge", async () => {
    await render();
    expect(h.wizard).toMatchObject({ open: false });
    await click(en.Settings.gitLinkRepository);
    expect(h.wizard).toMatchObject({ open: true });

    await act(async () => root.unmount());
    root = createRoot(container);
    h.params = "tab=git&git=connected&connection=fresh";
    await render();
    expect(h.wizard).toMatchObject({ open: true, resumeConnectionId: "fresh" });
  });

  it("shows a member the repositories without a way to change them", async () => {
    h.isOwner = false;
    await render();
    expect(container.textContent).toContain("acme/mobile");
    expect(named("Unlink: acme/mobile")).toBeUndefined();
    expect(named(en.Settings.gitLinkRepository)).toBeUndefined();
    expect(named("Sync GitHub issues: acme/site")!.disabled).toBe(true);
    expect(h.wizard).toBeNull();
  });
});
