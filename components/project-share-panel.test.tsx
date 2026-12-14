// @vitest-environment jsdom

import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  pathname: "/projects/aur-1",
  link: undefined as unknown,
  linkPending: false,
  canInvite: true,
}));
vi.mock("@/lib/use-public-reachability", () => ({ useCanInvite: () => mocks.canInvite }));
// The link's state comes from the sharing flow's own query.
vi.mock("@tanstack/react-query", () => ({
  useQuery: ({ select, enabled }: { select?: (data: unknown) => unknown; enabled: boolean }) =>
    enabled && !mocks.linkPending && select ? { data: select(mocks.link), isPending: false } : { data: undefined, isPending: mocks.linkPending },
}));
vi.mock("@/components/pages/share-choices", () => ({
  ShareLinkField: ({ url }: { url: string }) => <input readOnly data-link value={url} />,
}));
vi.mock("next/navigation", () => ({ usePathname: () => mocks.pathname }));
vi.mock("next-intl", () => ({
  useTranslations: (namespace: string) => Object.assign((key: string) => `${namespace}.${key}`, { rich: (key: string) => key }),
}));
vi.mock("@hugeicons/react", () => ({ HugeiconsIcon: () => null }));
vi.mock("@/lib/auth-context", () => ({ useAuth: () => ({ user: { id: "me" } }) }));
vi.mock("@/lib/projects-context", () => ({ useProjects: () => ({ projects: [{ id: "p1", name: "Aurora" }] }) }));
vi.mock("@/lib/use-project-presence", () => ({ useProjectPresence: () => [] }));
vi.mock("@/components/project-members", () => ({
  ProjectMembers: ({ projectId }: { projectId: string }) => <div data-members={projectId} />,
}));
vi.mock("@/components/typed-mention-chip", () => ({ TypedMentionChip: () => null }));
vi.mock("@/components/ui/side-panel", () => {
  const Pass = ({ children }: { children?: React.ReactNode }) => <div>{children}</div>;
  return {
    SidePanel: ({ open, children }: { open: boolean; children?: React.ReactNode }) => <div data-open={String(open)}>{children}</div>,
    SidePanelContent: Pass, SidePanelHeader: Pass, SidePanelBody: Pass, SidePanelTitle: Pass, SidePanelDescription: Pass,
  };
});

import { openProjectSharePanel, projectLinkQuery } from "@/lib/project-share-panel";
import { ProjectSharePanel } from "./project-share-panel";

let host: HTMLDivElement;
let root: Root;
const isOpen = () => host.querySelector("[data-open]")?.getAttribute("data-open");
const selectedTab = () => host.querySelector('[role="tab"][aria-selected="true"]')?.textContent;
const linkShare = { kind: "view" as const, name: "Roadmap", label: "Share view", onOpen: vi.fn() };

beforeEach(async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  // The tab list measures its active tab.
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  mocks.pathname = "/projects/aur-1";
  mocks.link = undefined;
  mocks.linkPending = false;
  mocks.canInvite = true;
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await act(() => root.render(<ProjectSharePanel />));
});

afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

describe("ProjectSharePanel", () => {
  it("closes when the screen it was opened from is left", async () => {
    await act(() => openProjectSharePanel({ projectId: "p1" }));
    expect(isOpen()).toBe("true");

    mocks.pathname = "/projects/bcn-2";
    await act(() => root.render(<ProjectSharePanel />));

    expect(isOpen()).toBe("false");
    // The closing panel still shows the project it was opened for.
    expect(host.querySelector("[data-members]")?.getAttribute("data-members")).toBe("p1");
  });

  it("starts every opening on the project tab", async () => {
    await act(() => openProjectSharePanel({ projectId: "p1", linkShare }));
    const linkTab = [...host.querySelectorAll<HTMLElement>('[role="tab"]')].find((tab) => tab.textContent === "Roadmap");
    await act(() => {
      linkTab?.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 0 }));
      linkTab?.focus();
    });
    expect(selectedTab()).toBe("Roadmap");

    await act(() => openProjectSharePanel({ projectId: "p1", linkShare }));
    expect(selectedTab()).toBe("Aurora");
  });

  const openLinkTab = async () => {
    const link = projectLinkQuery(["view-share", "v1"], async () => mocks.link as { token: string; level: "password" | "public" } | null,
      (share) => share && { url: `https://app.example/share/${share.token}`, level: share.level });
    await act(() => openProjectSharePanel({ projectId: "p1", linkShare: { ...linkShare, link } }));
    const tab = [...host.querySelectorAll<HTMLElement>('[role="tab"]')].find((item) => item.textContent === "Roadmap");
    await act(() => {
      tab?.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 0 }));
      tab?.focus();
    });
  };

  it("holds only the element's link on an instance nobody else can reach (MIN-1166)", async () => {
    mocks.canInvite = false;
    mocks.link = null;
    await act(() => openProjectSharePanel({ projectId: "p1", linkShare }));
    expect(host.querySelector("[data-members]")).toBeNull();
    expect(host.querySelector('[role="tab"]')).toBeNull();
    expect(host.textContent).toContain("Members.shareOnlyView");
    expect(host.textContent).toContain("Share view");
  });

  it("offers to share an element that has no link yet", async () => {
    mocks.link = null;
    await openLinkTab();
    expect(host.textContent).toContain("Members.shareOnlyView");
    expect(host.querySelector("[data-link]")).toBeNull();
    expect(host.textContent).toContain("Share view");
  });

  it("shows the existing link, who can open it and the way to its options", async () => {
    mocks.link = { token: "tok", level: "password" };
    await openLinkTab();
    expect(host.textContent).toContain("Members.linkSharedView");
    expect(host.textContent).toContain("ShareView.hintPassword");
    expect(host.querySelector<HTMLInputElement>("[data-link]")?.value).toBe("https://app.example/share/tok");
    expect(host.textContent).toContain("Members.manageLink");
    expect(host.textContent).not.toContain("Members.shareOnlyView");
  });
});
