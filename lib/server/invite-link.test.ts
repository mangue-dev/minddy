import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * MIN-1105: the project's invite link. One row per project, created on the
 * first read by someone who may invite; resetting replaces the token so the
 * old link stops resolving; joining runs under the owner's guest limit.
 */

type LinkRow = Record<string, unknown> & { project_id: string };

let links: LinkRow[] = [];
let access: { canWrite: boolean } | null = { canWrite: true };
let rpcCalls: { name: string; args: Record<string, unknown> }[] = [];
let rpcResult: { data: unknown; error: { message: string } | null } = { data: null, error: null };

function linksTable() {
  const filters: ((row: LinkRow) => boolean)[] = [];
  let staged: { kind: "update"; patch: Record<string, unknown> } | null = null;
  const matching = () => links.filter((row) => filters.every((keep) => keep(row)));
  const withProject = (row: LinkRow) => ({
    ...row,
    projects: { id: row.project_id, owner_id: "owner", name: "Atlas", deleted_at: null },
  });
  const query = {
    select: () => query,
    eq: (column: string, value: unknown) => {
      filters.push((row) => row[column] === value);
      return query;
    },
    upsert: async (payload: LinkRow) => {
      if (!links.some((row) => row.project_id === payload.project_id)) {
        links.push({ role: "member", can_comment: false, ...payload });
      }
      return { error: null };
    },
    update: (patch: Record<string, unknown>) => {
      staged = { kind: "update", patch };
      return query;
    },
    maybeSingle: async () => {
      if (staged) for (const row of matching()) Object.assign(row, staged.patch);
      const row = matching()[0];
      return { data: row ? withProject(row) : null, error: null };
    },
  };
  return query;
}

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    from: (name: string) => {
      if (name !== "project_invite_links") throw new Error(`unexpected table ${name}`);
      return linksTable();
    },
    rpc: async (name: string, args: Record<string, unknown>) => {
      rpcCalls.push({ name, args });
      return rpcResult;
    },
  }),
}));
vi.mock("@/lib/server/project-access", () => ({
  getProjectAccess: async () => access,
}));
vi.mock("@/lib/server/members", () => ({
  canInvite: (value: { canWrite: boolean }) => value.canWrite,
}));
vi.mock("@/lib/server/entitlements", () => ({ getMemberLimit: async () => 5 }));
const notifyInviter = vi.fn();
vi.mock("@/lib/server/invitation-response", () => ({ notifyInviter }));
vi.mock("@/lib/server/project-content", () => ({
  decodeProjectName: async (project: { name: string }) => project.name,
}));
vi.mock("@/lib/server/encryption/content-config", () => ({
  isContentEncryptionEnabled: () => false,
}));
vi.mock("@/lib/server/encryption/registry", () => ({ getEncryptedStore: () => null }));
vi.mock("@/lib/server/encryption/audit", () => ({ auditDecryption: () => {} }));

const {
  getInviteLink,
  peekInviteLink,
  joinByInviteLink,
  previewInviteLink,
  resetInviteLink,
  updateInviteLinkRole,
} = await import("./invite-link");

beforeEach(() => {
  links = [];
  access = { canWrite: true };
  rpcCalls = [];
  rpcResult = { data: { project_id: "p1", joined: true }, error: null };
});

describe("invite link (MIN-1105)", () => {
  it("peeks at the link without creating one, for those who may invite", async () => {
    expect(await peekInviteLink("p1", "member-1")).toEqual({ ok: true, link: null });
    expect(links).toHaveLength(0);
    const created = await getInviteLink("p1", "member-1");
    expect(await peekInviteLink("p1", "member-1")).toEqual(created);
    access = { canWrite: false };
    expect(await peekInviteLink("p1", "reader-1")).toMatchObject({ ok: false, status: 403 });
  });

  it("creates the link on the first read and returns the same one afterwards", async () => {
    const first = await getInviteLink("p1", "member-1");
    const second = await getInviteLink("p1", "member-2");
    expect(first.ok && second.ok).toBe(true);
    if (!first.ok || !second.ok) return;
    expect(first.link.token).toBe(second.link.token);
    expect(first.link.role).toBe("member");
    expect(links).toHaveLength(1);
    expect(links[0].token_lookup).toMatch(/^sha256:[0-9a-f]{64}$/);
  });

  it("refuses a reader", async () => {
    access = { canWrite: false };
    const result = await getInviteLink("p1", "reader-1");
    expect(result).toEqual({ ok: false, status: 403, errorKey: "readerCannotInvite" });
    expect(links).toHaveLength(0);
  });

  it("creates no link on an instance only this computer opens (MIN-1166)", async () => {
    vi.stubEnv("MINDDY_EDITION", "self-hosted");
    vi.stubEnv("MINDDY_PUBLIC_APP_URL", "http://localhost:3000");
    try {
      const result = await getInviteLink("p1", "member-1");
      expect(result).toEqual({ ok: false, status: 403, errorKey: "localInstanceCannotInvite" });
      expect(links).toHaveLength(0);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("keeps the comment option for readers only", async () => {
    const reader = await updateInviteLinkRole("p1", "member-1", "reader", true);
    expect(reader.ok && reader.link).toMatchObject({ role: "reader", canComment: true });
    const member = await updateInviteLinkRole("p1", "member-1", "member", true);
    expect(member.ok && member.link).toMatchObject({ role: "member", canComment: false });
    expect(await updateInviteLinkRole("p1", "member-1", "owner", false)).toMatchObject({
      ok: false,
      errorKey: "invalidRole",
    });
  });

  it("resetting stops the old link from resolving", async () => {
    const before = await getInviteLink("p1", "member-1");
    if (!before.ok) throw new Error("no link");
    expect(await previewInviteLink(before.link.token)).toMatchObject({ projectId: "p1", projectName: "Atlas" });

    const after = await resetInviteLink("p1", "member-1");
    if (!after.ok) throw new Error("no link");
    expect(after.link.token).not.toBe(before.link.token);
    expect(await previewInviteLink(before.link.token)).toBeNull();
    expect(await previewInviteLink(after.link.token)).toMatchObject({ projectId: "p1" });
  });

  it("joins under the owner's guest limit and reports a full project", async () => {
    const created = await getInviteLink("p1", "member-1");
    if (!created.ok) throw new Error("no link");

    expect(await joinByInviteLink("guest-1", created.link.token)).toEqual({
      ok: true,
      projectId: "p1",
      joined: true,
    });
    expect(rpcCalls[0]).toMatchObject({
      name: "join_project_by_invite_link",
      args: { p_user_id: "guest-1", p_member_limit: 5 },
    });

    rpcResult = { data: null, error: { message: "member_limit_reached" } };
    expect(await joinByInviteLink("guest-2", created.link.token)).toMatchObject({
      ok: false,
      error: "memberLimitReached",
    });
  });

  // MIN-1106: a join that settles email invitations tells their senders.
  it("tells the senders of the invitations a join settled", async () => {
    const created = await getInviteLink("p1", "member-1");
    if (!created.ok) throw new Error("no link");
    notifyInviter.mockReset();
    rpcResult = { data: { project_id: "p1", joined: true, inviters: ["member-1", "owner-1"] }, error: null };
    await joinByInviteLink("guest-1", created.link.token);
    expect(notifyInviter.mock.calls).toEqual([
      ["guest-1", "member-1", "p1", "accept"],
      ["guest-1", "owner-1", "p1", "accept"],
    ]);
  });

  it("an unknown link joins nothing", async () => {
    expect(await joinByInviteLink("guest-1", "not-a-link")).toEqual({ ok: false, error: "linkNotFound" });
    expect(rpcCalls).toHaveLength(0);
  });
});
