// @vitest-environment jsdom

import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import en from "@/messages/en.json";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { Member } from "@/lib/types";
import type { ShareViewer } from "@/lib/share-context";

const mocks = vi.hoisted(() => ({
  share: null as ShareViewer | null,
  present: [] as string[],
  members: [] as Member[],
  presenceFor: [] as (string | null | undefined)[],
  open: vi.fn(),
  canWrite: true,
  instanceCanInvite: true,
  tutorial: null as null | { id: string; enabled: boolean; action?: { label: string; run: () => void } },
}));
vi.mock("next-intl", () => ({
  useTranslations: (namespace: keyof typeof en) => (key: string, values: Record<string, unknown> = {}) =>
    Object.entries(values).reduce((text, [name, value]) => text.replaceAll(`{${name}}`, String(value)),
      (en[namespace] as Record<string, string>)[key] ?? key),
}));
vi.mock("@/lib/share-context", () => ({ useShare: () => mocks.share }));
vi.mock("@/lib/use-project-presence", () => ({
  useProjectPresence: (projectId: string | null | undefined) => {
    mocks.presenceFor.push(projectId);
    return projectId ? mocks.present : [];
  },
}));
vi.mock("@/lib/use-members-query", () => ({ useMembersQuery: () => ({ members: mocks.members, loading: false }) }));
vi.mock("@/lib/use-project-capabilities", () => ({ useProjectCapabilities: () => ({ canWrite: mocks.canWrite }) }));
vi.mock("@/lib/use-public-reachability", () => ({ useCanInvite: () => mocks.instanceCanInvite }));
vi.mock("@/components/tutorials/feature-tutorial", () => ({
  FeatureTutorial: ({ children, ...props }: { children: React.ReactNode; id: string; enabled: boolean; action?: { label: string; run: () => void } }) => {
    mocks.tutorial = props;
    return <>{children}</>;
  },
}));
vi.mock("@/lib/project-share-panel", () => ({ openProjectSharePanel: mocks.open }));
vi.mock("@hugeicons/react", () => ({ HugeiconsIcon: () => null }));
vi.mock("@/components/user-avatar", () => ({
  UserAvatar: ({ seed, alt }: { seed: string | null; alt?: string }) => <span data-avatar={seed ?? ""} aria-label={alt} />,
}));

import { ProjectShareButton } from "./project-share-button";

const member = (index: number): Member => ({
  user_id: `u${index}`, email: `u${index}@example.com`, full_name: `Person ${index}`, avatar_seed: `seed-${index}`,
  role: "member", can_comment: true, is_owner: false,
});

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  mocks.share = null;
  mocks.presenceFor = [];
  mocks.members = Array.from({ length: 10 }, (_, index) => member(index));
  mocks.present = [];
  mocks.canWrite = true;
  mocks.instanceCanInvite = true;
  mocks.tutorial = null;
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

const render = (props: Partial<React.ComponentProps<typeof ProjectShareButton>> = {}) =>
  act(() => root.render(<TooltipProvider><ProjectShareButton projectId="p" {...props} /></TooltipProvider>));
const faces = () => [...host.querySelectorAll("[data-avatar]")];
const counts = () => [...host.querySelectorAll("[aria-hidden]")].map((count) => count.textContent);

describe("ProjectShareButton", () => {
  it("opens the project's share panel with the screen's link-sharing gesture", async () => {
    const linkShare = { kind: "view" as const, name: "Sprint", label: "Share view", onOpen: vi.fn() };
    await render({ linkShare });
    const button = host.querySelector("button")!;
    expect(button.getAttribute("aria-label")).toBe(en.Common.share);
    await act(() => button.click());
    expect(mocks.open).toHaveBeenCalledExactlyOnceWith({ projectId: "p", linkShare });
  });

  it("shows a share guest neither the button nor who is in the project", async () => {
    mocks.share = { token: "t", projectId: "p", rootPageId: "page", includeChildren: false, access: "read", guest: null };
    mocks.present = ["u1"];
    await render();
    expect(host.innerHTML).toBe("");
    // The guest's tab does not join the members' presence either.
    expect(mocks.presenceFor.every((projectId) => projectId === null)).toBe(true);
  });

  it("draws no faces when nobody else is in the project", async () => {
    await render();
    expect(faces()).toHaveLength(0);
    expect(host.querySelector("button")).toBeTruthy();
  });

  it("names each person present", async () => {
    mocks.present = ["u1", "u2", "u3"];
    await render();
    expect(faces().map((face) => face.getAttribute("aria-label"))).toEqual([
      "Person 1 is online in this project",
      "Person 2 is online in this project",
      "Person 3 is online in this project",
    ]);
    expect(counts()).toEqual(["+2"]);
  });

  it("never grows past three faces and a count, or one face and a count on a phone", async () => {
    mocks.present = mocks.members.map((entry) => entry.user_id);
    await render();
    expect(faces()).toHaveLength(3);
    // Every face after the first leaves a phone's header.
    expect(faces().map((face) => face.parentElement!.className.includes("app-mobile:hidden"))).toEqual([false, true, true]);
    const [desktop, phone] = [...host.querySelectorAll("[aria-hidden]")];
    expect([desktop.textContent, phone.textContent]).toEqual(["+7", "+9"]);
    expect(desktop.className).toContain("app-mobile:hidden");
    expect(phone.className).toContain("app-desktop:hidden");
  });

  it("offers the share tutorial to someone who may invite, while alone in the project (MIN-1105)", async () => {
    mocks.members = [member(0)];
    await render();
    expect(mocks.tutorial).toMatchObject({ id: "share", enabled: true });
    await act(() => mocks.tutorial!.action!.run());
    expect(mocks.open).toHaveBeenCalledExactlyOnceWith({ projectId: "p", linkShare: undefined });

    mocks.members = [member(0), member(1)];
    await render();
    expect(mocks.tutorial!.enabled).toBe(false);

    mocks.members = [member(0)];
    mocks.canWrite = false;
    await render();
    expect(mocks.tutorial!.enabled).toBe(false);
  });

  it("keeps only a link to share on an instance nobody else can reach (MIN-1166)", async () => {
    mocks.instanceCanInvite = false;
    mocks.members = [member(0)];
    await render();
    expect(host.innerHTML).toBe("");

    const linkShare = { kind: "page" as const, name: "Notes", label: "Share page", onOpen: vi.fn() };
    await render({ linkShare });
    expect(host.querySelector("button")).toBeTruthy();
    // Alone in the project, but there is nobody to invite.
    expect(mocks.tutorial!.enabled).toBe(false);
  });

  it("leaves the faces to a header that already shows who is on the element", async () => {
    mocks.present = ["u1"];
    await render({ faces: false });
    expect(faces()).toHaveLength(0);
    expect(mocks.presenceFor.every((projectId) => projectId === null)).toBe(true);
  });
});
