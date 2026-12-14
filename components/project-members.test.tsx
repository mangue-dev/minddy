// @vitest-environment jsdom

import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import en from "@/messages/en.json";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { Collaborator, Invitation, Member } from "@/lib/types";

const mocks = vi.hoisted(() => ({
  invite: vi.fn(), inviteCollaborator: vi.fn(), toastError: vi.fn(), toastSuccess: vi.fn(),
  collaborators: [] as Collaborator[], members: [] as Member[], invitations: [] as Invitation[],
  isOwner: true,
  canInvite: true,
  seats: undefined as { used: number; limit: number | null } | undefined,
  maxMembers: null as number | null,
  userId: "u-other",
  inviteLink: { token: "link-tok", role: "member", canComment: false } as
    { token: string; role: "member" | "reader"; canComment: boolean } | null,
  inviteLinkError: false,
  refetchInviteLink: vi.fn(),
  instanceCanInvite: true,
}));
vi.mock("next-intl", () => ({
  useFormatter: () => ({ dateTime: (date: Date) => date.toISOString().slice(0, 10) }),
  useTranslations: (namespace: keyof typeof en) => (key: string, values: Record<string, unknown> = {}) =>
    Object.entries(values).reduce((text, [name, value]) => text.replaceAll(`{${name}}`, String(value)),
      (en[namespace] as Record<string, string>)[key] ?? key),
}));
vi.mock("@/lib/use-members-query", () => ({
  useMembersQuery: () => ({
    members: mocks.members, invitations: mocks.invitations, isOwner: mocks.isOwner,
    canInvite: mocks.canInvite, seats: mocks.seats, loading: false,
    invite: mocks.invite, inviteCollaborator: mocks.inviteCollaborator,
    cancelInvitation: vi.fn(), resendInvitation: vi.fn(), removeMember: vi.fn(), updateMemberRole: vi.fn(),
    updateInvitationRole: vi.fn(), transferOwnership: vi.fn(),
  }),
}));
vi.mock("@/lib/use-invite-link-query", () => ({
  useInviteLinkQuery: () => ({
    link: mocks.inviteLink, isPending: false, isError: mocks.inviteLinkError,
    refetch: mocks.refetchInviteLink, changeRole: vi.fn(), changingRole: false,
    reset: vi.fn(), resetting: false,
  }),
}));
vi.mock("@/components/pages/share-choices", () => ({
  ShareLinkField: ({ url }: { url: string }) => <input readOnly value={url} data-invite-link />,
}));
vi.mock("@/lib/use-public-reachability", () => ({ useCanInvite: () => mocks.instanceCanInvite }));
vi.mock("@/lib/auth-context", () => ({ useAuth: () => ({ user: { id: mocks.userId } }) }));
vi.mock("@/lib/use-billing-query", () => ({ usePlanGates: () => ({ maxMembersPerProject: mocks.maxMembers }) }));
vi.mock("@/lib/use-collaborators-query", () => ({ useCollaboratorsQuery: () => mocks.collaborators }));
vi.mock("sonner", () => ({ toast: { success: mocks.toastSuccess, error: mocks.toastError } }));
vi.mock("@hugeicons/react", () => ({ HugeiconsIcon: () => null }));
vi.mock("@/components/user-avatar", () => ({ UserAvatar: ({ seed }: { seed: string }) => <span data-avatar={seed} /> }));
vi.mock("@/components/app-link", () => ({ default: ({ children }: { children: React.ReactNode }) => <a>{children}</a> }));
vi.mock("@/components/ui/select", () => ({
  Select: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SelectTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SelectValue: () => null, SelectContent: () => null, SelectItem: () => null,
}));
vi.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: () => null, DropdownMenuTrigger: () => null, DropdownMenuContent: () => null, DropdownMenuItem: () => null,
}));

import { ProjectMembers } from "./project-members";

const owner: Member = { user_id: "u-owner", email: "owner@example.com", full_name: "Owner", avatar_seed: "s", role: "owner", can_comment: true, is_owner: true };
const ana: Collaborator = { user_id: "u-ana", email: "ana@example.com", full_name: "Ana Costa", avatar_seed: "seed-ana" };
const bo: Collaborator = { user_id: "u-bo", email: "bo@example.com", full_name: "Bo Lind", avatar_seed: "seed-bo" };
const cy: Collaborator = { user_id: "u-cy", email: "cy@example.com", full_name: "Cy Ward", avatar_seed: "seed-cy" };

let host: HTMLDivElement;
let root: Root;

beforeEach(async () => {
  vi.clearAllMocks();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  // The settings cards adapt to the pointer and the viewport.
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: false, media: query, addEventListener: () => {}, removeEventListener: () => {},
    addListener: () => {}, removeListener: () => {}, onchange: null, dispatchEvent: () => false,
  }));
  mocks.isOwner = true;
  mocks.canInvite = true;
  mocks.instanceCanInvite = true;
  mocks.seats = undefined;
  mocks.maxMembers = null;
  mocks.userId = "u-other";
  mocks.inviteLink = { token: "link-tok", role: "member", canComment: false };
  mocks.inviteLinkError = false;
  mocks.refetchInviteLink.mockReset();
  mocks.collaborators = [ana, bo, cy];
  mocks.members = [owner, { ...owner, user_id: "u-bo", email: "bo@example.com", full_name: "Bo Lind", role: "member", is_owner: false, can_comment: false }];
  mocks.invitations = [{ id: "i1", project_id: "p", invited_email: "cy@example.com", status: "pending", created_at: "2026-12-01T10:00:00Z", expires_at: "2026-12-31T10:00:00Z", role: "member", can_comment: false }];
  mocks.invite.mockResolvedValue({ emailed: true });
  mocks.inviteCollaborator.mockResolvedValue(undefined);
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  // Help hints carry a tooltip, which needs the app's root provider.
  await act(() => root.render(<TooltipProvider><ProjectMembers projectId="p" enabled /></TooltipProvider>));
});

afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

async function type(value: string, field = "#invite-email") {
  const input = host.querySelector<HTMLInputElement>(field)!;
  await act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}
const submit = () => act(async () => host.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
// The list is a popover, portaled out of the form.
const options = () => [...document.body.querySelectorAll('[role="option"]')].map((o) => o.textContent);

describe("project settings — inviting people from other projects (MIN-689)", () => {
  it("proposes only collaborators who are neither members nor already invited", async () => {
    expect(options()).toEqual([]);
    await type("a");
    expect(options()).toEqual(["Ana Costaana@example.com"]);
  });

  it("invites a picked collaborator by account with the chosen role", async () => {
    await type("costa");
    await act(() => document.body.querySelector<HTMLButtonElement>('[role="option"]')!.click());
    expect(host.querySelector("#invite-email")).toBeNull();
    expect(host.querySelector('[data-avatar="seed-ana"]')).toBeTruthy();
    await submit();
    expect(mocks.inviteCollaborator).toHaveBeenCalledExactlyOnceWith("u-ana", { role: "member", can_comment: false });
    expect(mocks.invite).not.toHaveBeenCalled();
    expect(mocks.toastSuccess).toHaveBeenCalledWith(en.Members.invitationSent.replace("{email}", "Ana Costa"));
  });

  it("walks the list from the field with the arrows and picks with Enter", async () => {
    const dee: Collaborator = { user_id: "u-dee", email: "dee@example.com", full_name: "Dee Moss", avatar_seed: "seed-dee" };
    mocks.collaborators = [ana, bo, cy, dee];
    await type("example");
    expect(options()).toEqual(["Ana Costaana@example.com", "Dee Mossdee@example.com"]);
    const input = host.querySelector<HTMLInputElement>("#invite-email")!;
    const press = (key: string) => act(() => input.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })));
    await press("ArrowDown");
    await press("Enter");
    expect(host.querySelector('[data-avatar="seed-dee"]')).toBeTruthy();
    expect(mocks.inviteCollaborator).not.toHaveBeenCalled();
  });

  it("selects the only match of a typed name instead of sending it as an address", async () => {
    await type("ana");
    await submit();
    expect(mocks.inviteCollaborator).not.toHaveBeenCalled();
    expect(host.querySelector('[data-avatar="seed-ana"]')).toBeTruthy();
  });

  it("asks to choose when a name matches nobody, and still invites a typed address", async () => {
    await type("nobody");
    await submit();
    expect(mocks.toastError).toHaveBeenCalledWith(en.Members.inviteChooseOrEmail);
    await type("new@example.com");
    await submit();
    expect(mocks.invite).toHaveBeenCalledExactlyOnceWith("new@example.com", { role: "member", can_comment: false });
  });

  it("says how a new address learns of the invitation when no email goes out (MIN-855)", async () => {
    mocks.invite.mockResolvedValue({ emailed: false });
    await type("new@example.com");
    await submit();
    expect(mocks.toastSuccess).toHaveBeenCalledExactlyOnceWith(en.Members.invitationNotEmailed);
  });

  it("invites every address of a comma-separated list, and keeps the refused ones in the field", async () => {
    mocks.invite.mockImplementation(async (email: string) => {
      if (email === "taken@example.com") throw new Error("Already invited");
    });
    await type("new@example.com, taken@example.com,other@example.com, new@example.com");
    await submit();

    expect(mocks.invite.mock.calls.map(([email]) => email)).toEqual(["new@example.com", "taken@example.com", "other@example.com"]);
    expect(mocks.toastSuccess).toHaveBeenCalledExactlyOnceWith("2 invitations sent.");
    expect(mocks.toastError).toHaveBeenCalledExactlyOnceWith("taken@example.com: Already invited");
    expect(host.querySelector<HTMLInputElement>("#invite-email")!.value).toBe("taken@example.com");
  });

  it("names the viewer's own row \"You\" and keeps the address under it", async () => {
    mocks.userId = "u-bo";
    await act(() => root.render(<TooltipProvider><ProjectMembers projectId="p" enabled /></TooltipProvider>));
    expect(host.textContent).toContain(en.Members.you);
    expect(host.textContent).not.toContain("Bo Lind");
    expect(host.textContent).toContain("bo@example.com");
    expect(host.textContent).toContain("Owner");
  });
});

describe("share panel — the same member management in a narrow column (MIN-1089)", () => {
  const renderPanel = (props: Partial<React.ComponentProps<typeof ProjectMembers>> = {}) =>
    act(() => root.render(
      <TooltipProvider><ProjectMembers projectId="p" enabled layout="panel" {...props} /></TooltipProvider>,
    ));
  const memberNames = () => [...host.querySelectorAll("section")]
    .find((section) => section.querySelector("h3")?.textContent?.startsWith(en.Members.membersLabel))!
    .querySelectorAll(".truncate.text-sm.font-medium");
  const dots = (label: string) => host.querySelectorAll(`[role="img"][aria-label="${label}"]`);

  it("invites from the panel as the settings do, without the settings' explanations", async () => {
    await renderPanel();
    expect(host.querySelector("#invite-email")).toBeNull();
    expect(host.textContent).not.toContain(en.Members.rolesHint);
    await type("new@example.com", "#invite-email-panel");
    await submit();
    expect(mocks.invite).toHaveBeenCalledExactlyOnceWith("new@example.com", { role: "member", can_comment: false });
  });

  it("keeps roles, removal and pending invitations", async () => {
    await renderPanel();
    const headings = [...host.querySelectorAll("h3")].map((heading) => heading.textContent);
    expect(headings).toEqual([en.Members.inviteToProject, en.Members.inviteLinkTitle, `${en.Members.membersLabel} 2`, en.Members.pendingInvitations]);
    expect(host.textContent).toContain("cy@example.com");
    expect(host.textContent).toContain("Sent 2026-12-01, expires 2026-12-31");
  });

  it("lists the members who are in the project first, and says of each whether they are there", async () => {
    await renderPanel({ presentIds: new Set(["u-bo"]) });
    expect([...memberNames()].map((name) => name.textContent)).toEqual(["Bo Lind", "Owner"]);
    expect(dots(en.Members.online)).toHaveLength(1);
    expect(dots(en.Members.offline)).toHaveLength(1);
  });

  it("shows a reader the list without the invitation", async () => {
    mocks.isOwner = false;
    mocks.canInvite = false;
    await renderPanel();
    expect(host.querySelector("form")).toBeNull();
    expect(host.textContent).not.toContain(en.Members.pendingInvitations);
    expect(host.querySelector("[data-invite-link]")).toBeNull();
    expect([...memberNames()].map((name) => name.textContent)).toEqual(["Owner", "Bo Lind"]);
  });

  it("shows only the members on an instance nobody else can reach (MIN-1166)", async () => {
    mocks.instanceCanInvite = false;
    await renderPanel();
    expect(host.querySelector("form")).toBeNull();
    expect(host.querySelector("[data-invite-link]")).toBeNull();
    expect(host.textContent).not.toContain(en.Members.pendingInvitations);
    expect([...host.querySelectorAll("h3")].map((heading) => heading.textContent)).toEqual([`${en.Members.membersLabel} 2`]);
  });

  it("lets a member invite against the owner's plan, without choosing an invitation's role later", async () => {
    mocks.isOwner = false;
    mocks.seats = { used: 3, limit: 3 };
    mocks.maxMembers = 10;
    await renderPanel();
    expect(host.querySelector("form")).toBeTruthy();
    expect(host.textContent).toContain(en.Members.pendingInvitations);
    expect(host.textContent).toContain(en.Members.inviteLimitReachedOwner.replace("{limit}", "3"));
    expect(host.textContent).not.toContain(en.Billing.membersGateCta);
    // The role it grants is shown, not offered: only the owner changes it.
    const pending = [...host.querySelectorAll("section")]
      .find((section) => section.querySelector("h3")?.textContent === en.Members.pendingInvitations)!;
    expect(pending.textContent).toContain(en.Members.roleMember);
  });

  it("gives a member the project's invite link, with the role it grants (MIN-1105)", async () => {
    mocks.isOwner = false;
    mocks.inviteLink = { token: "link-tok", role: "reader", canComment: true };
    await renderPanel();
    const field = host.querySelector<HTMLInputElement>("[data-invite-link]");
    expect(field?.value).toBe(`${window.location.origin}/join/link-tok`);
    const section = [...host.querySelectorAll("section")]
      .find((candidate) => candidate.querySelector("h3")?.textContent === en.Members.inviteLinkTitle)!;
    expect(section.textContent).toContain(en.Members.inviteLinkJoinsAs);
    // A reader link says whether its readers may comment.
    expect(section.querySelector("[role=switch]")).toBeTruthy();
  });

  // MIN-1106: a failed read left the section on its skeleton for good.
  it("says when the invite link cannot be loaded and offers to try again", async () => {
    mocks.inviteLink = null;
    mocks.inviteLinkError = true;
    await renderPanel();
    const section = [...host.querySelectorAll("section")]
      .find((candidate) => candidate.querySelector("h3")?.textContent === en.Members.inviteLinkTitle)!;
    expect(section.textContent).toContain(en.Members.inviteLinkLoadError);
    const retry = [...section.querySelectorAll("button")].find((button) => button.textContent === en.Common.retry)!;
    await act(async () => retry.click());
    expect(mocks.refetchInviteLink).toHaveBeenCalled();
  });

  it("counts a capped project's guests beside the member title instead of a sentence", async () => {
    mocks.maxMembers = 3;
    await renderPanel();
    const headings = [...host.querySelectorAll("h3")].map((heading) => heading.textContent);
    expect(headings).toContain(en.Members.membersLabel);
    expect(host.textContent).toContain("2 of 3");
    expect(host.textContent).not.toContain("pending invitations included");
  });

  it("marks nobody in the settings, which do not follow presence", async () => {
    expect(dots(en.Members.online)).toHaveLength(0);
    expect(dots(en.Members.offline)).toHaveLength(0);
  });
});
