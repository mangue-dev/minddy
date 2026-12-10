import { describe, expect, it, vi } from "vitest";

/**
 * MIN-1106: opening the invitation link accepted the invitation while the
 * page rendered, so any page could make a signed-in invitee join. The page
 * now offers Join, and accepting is the inbox's own request.
 */

const h = vi.hoisted(() => ({ respondToInvitation: vi.fn(), claim: vi.fn() }));

vi.mock("next/navigation", () => ({ redirect: (to: string) => { throw new Error(`redirect ${to}`); } }));
vi.mock("@/lib/supabase-server", () => ({
  createServerSupabase: async () => ({
    auth: { getClaims: async () => ({ data: { claims: { sub: "user-1" }, header: {} } }) },
  }),
}));
vi.mock("@/lib/supabase-service", () => ({ getServiceClient: () => ({}) }));
vi.mock("@/lib/server/auth-jwks", () => ({
  verificationJwks: async () => undefined,
  noteVerifiedSigningKey: () => {},
}));
vi.mock("@/lib/server/auth-users", () => ({
  fetchAuthUsersById: async () => new Map([["user-1", { id: "user-1", email: "ana@example.com" }]]),
}));
vi.mock("@/lib/server/invitation-token", () => ({
  findInvitationByToken: async () => ({
    invitationId: "invitation-1", invitedEmail: "ana@example.com", projectName: "Atlas",
  }),
  acceptedInvitationProject: async () => null,
}));
vi.mock("@/lib/server/project-access", () => ({ getProjectAccess: async () => null }));
vi.mock("@/lib/server/invitation-response", () => ({ respondToInvitation: h.respondToInvitation }));
vi.mock("@/lib/server/members", () => ({ claimPendingInvitationsLate: h.claim }));
vi.mock("@/lib/app-metadata", () => ({ appPageMetadata: () => ({}) }));
vi.mock("@/components/invitation-landing", () => ({ InvitationLanding: () => null }));

const { default: InvitationPage } = await import("@/app/(app)/invitations/[token]/page");

describe("the invitation link page", () => {
  it("offers to join and accepts nothing while it renders", async () => {
    const page = await InvitationPage({ params: Promise.resolve({ token: "token-1" }) });
    expect(page.props).toEqual({ state: "accept", invitationId: "invitation-1", projectName: "Atlas" });
    expect(h.respondToInvitation).not.toHaveBeenCalled();
  });
});
