import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * MIN-197 — we invite an ADDRESS, not an account.
 *
 * The rule that these tests pin down is in two halves, and it is their
 * JOINT that is fragile:
 *
 * 1. `inviteMember` inserts the line even when the address does not have an account —
 * `invited_user_id` remains null, and an email leaves with the token.
 * 2. `attachPendingInvitations` requests this line for an account, later,
 * on its email CHECKED.
 *
 * Missing the second half doesn't break anything visible: the invitation exists, the email
 * is gone, the invitee signs up — and never sees anything, because the inbox reads
 * `invited_user_id`. Hence the assertions on the FILTERS of the attachment (email
 * unconfirmed, line already attached, invitation expired), and not only on
 * its happy result.
 *
 * The double PostgREST applies the filters for real: a test which does not apply them
 * would not apply would say nothing about the query we write.
 */

interface Row extends Record<string, unknown> {
  id: string;
}

let projectRows: Row[] = [];
let memberRows: Row[] = [];
let invitationRows: Row[] = [];
let memberLimit: number | null = null;
/** RPC calls the cores made, for the permission transitions (MIN-693). */
let rpcCalls: { name: string; args: Record<string, unknown> }[] = [];
/** Canned results of the permission RPCs, whose logic lives in SQL. */
let permissionRpcResults: Record<string, { data: unknown; error: unknown }> = {};
/** Comptes minddy existants, par email — ce que `findAuthUserByEmail` voit. */
let accounts = new Map<string, { id: string; app_metadata?: Record<string, unknown> }>();
/** Scheduled background jobs to wait for explicitly. */
let background: Promise<unknown>[] = [];

let nextId = 0;
const newId = () => `row-${++nextId}`;

function insertInvitationRow(payload: Record<string, unknown>) {
  if (
    invitationRows.some(
      (row) =>
        row.project_id === payload.project_id &&
        row.invited_email === payload.invited_email &&
        row.status === "pending"
    )
  ) {
    return { data: null, error: { code: "23505", message: "duplicate key" } };
  }
  const row: Row = {
    id: newId(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    token: `tok-${newId()}`,
    expires_at: new Date(Date.now() + 30 * 86_400_000).toISOString(),
    encryption_version: 0,
    ...payload,
  };
  invitationRows.push(row);
  return { data: row, error: null };
}

/** PostgREST string double: accumulate filters, then read/insert/modify. */
function table(name: string, rows: () => Row[]) {
  const filters: ((row: Row) => boolean)[] = [];
  /** `limit(n)`: truncates after filters, like PostgREST. */
  let cap: number | null = null;
  type Payload = Record<string, unknown>;
  let staged:
    | { kind: "insert"; payload: Payload }
    | { kind: "update"; patch: Payload }
    | { kind: "delete" }
    | null = null;
  const query: Record<string, unknown> = {};

  const matching = () => {
    const hits = rows().filter((row) => filters.every((f) => f(row)));
    return cap == null ? hits : hits.slice(0, cap);
  };

  /** `select(..., { count: "exact" })`: the result also carries the count. */
  let counted = false;
  query.select = (_columns?: string, options?: { count?: string }) => {
    counted = options?.count === "exact";
    return query;
  };
  query.insert = (payload: Payload) => {
    staged = { kind: "insert", payload };
    return query;
  };
  query.update = (patch: Payload) => {
    staged = { kind: "update", patch };
    return query;
  };
  query.delete = () => {
    staged = { kind: "delete" };
    return query;
  };
  query.eq = (column: string, value: unknown) => {
    filters.push((row) => row[column] === value);
    return query;
  };
  query.in = (column: string, values: unknown[]) => {
    filters.push((row) => values.includes(row[column]));
    return query;
  };
  query.is = (column: string, value: unknown) => {
    filters.push((row) => (row[column] ?? null) === value);
    return query;
  };
  query.gt = (column: string, value: unknown) => {
    filters.push(
      (row) => Date.parse(String(row[column])) > Date.parse(String(value))
    );
    return query;
  };
  query.gte = (column: string, value: unknown) => {
    filters.push(
      (row) => Date.parse(String(row[column])) >= Date.parse(String(value))
    );
    return query;
  };
  query.lte = (column: string, value: unknown) => {
    filters.push(
      (row) => Date.parse(String(row[column])) <= Date.parse(String(value))
    );
    return query;
  };
  query.order = () => query;
  query.limit = (n: number) => {
    cap = n;
    return query;
  };

  /** The insertion, with the partial unique index of `project_invitations`. */
  const runInsert = (payload: Payload) => {
    if (name === "project_invitations") return insertInvitationRow(payload);
    // The defects of the MIN-197 migration, posed by the base.
    const row: Row = {
      id: newId(),
      created_at: new Date().toISOString(),
      token: `tok-${newId()}`,
      expires_at: new Date(Date.now() + 30 * 86_400_000).toISOString(),
      ...payload,
    };
    rows().push(row);
    return { data: row, error: null };
  };

  const resolve = () => {
    if (staged?.kind === "insert") return runInsert(staged.payload);
    if (staged?.kind === "update") {
      const touched = matching();
      for (const row of touched) Object.assign(row, staged.patch);
      return { data: touched, error: null };
    }
    if (staged?.kind === "delete") {
      const doomed = new Set(matching());
      const kept = rows().filter((row) => !doomed.has(row));
      rows().length = 0;
      rows().push(...kept);
      return { data: [...doomed], error: null };
    }
    const data = matching();
    return counted ? { data, count: data.length, error: null } : { data, error: null };
  };

  query.single = async () => resolve();
  query.maybeSingle = async () => {
    const result = resolve();
    const data = Array.isArray(result.data) ? (result.data[0] ?? null) : result.data;
    return { ...result, data };
  };
  query.then = (onFulfilled: (value: unknown) => unknown) =>
    Promise.resolve(resolve()).then(onFulfilled);

  return query;
}

const TABLES: Record<string, () => Row[]> = {
  projects: () => projectRows,
  project_members: () => memberRows,
  project_invitations: () => invitationRows,
};

vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    from: (name: string) => table(name, TABLES[name] ?? (() => [])),
    rpc: async (name: string, args: Record<string, unknown>) => {
      rpcCalls.push({ name, args });
      if (name in permissionRpcResults) return permissionRpcResults[name]!;
      if (name === "remove_project_member_guarded") {
        // The removal itself; the issue, objective and link cleanup is SQL.
        memberRows = memberRows.filter((row) =>
          !(row.project_id === args.p_project_id && row.user_id === args.p_user_id));
        return { data: { removed: true }, error: null };
      }
      if (name !== "create_project_invitation_role_guarded") {
        return { data: null, error: { message: "unknown RPC" } };
      }
      const project = projectRows.find(
        (row) => row.id === args.p_project_id && row.deleted_at == null
      );
      // `guard_project_actor(..., false)`: the owner, or a member whose role
      // is `member` (MIN-1105).
      const actorIsWriter = project && (project.owner_id === args.p_actor_id ||
        memberRows.some((row) => row.project_id === args.p_project_id &&
          row.user_id === args.p_actor_id && row.role === "member"));
      if (!project || !actorIsWriter) {
        return {
          data: null,
          error: { code: "42501", message: "tenant_guard_forbidden" },
        };
      }
      invitationRows = invitationRows.filter(
        (row) =>
          !(
            row.project_id === args.p_project_id &&
            row.invited_email === args.p_invited_email &&
            row.status === "pending" &&
            Date.parse(String(row.expires_at)) <= Date.now()
          )
      );
      const used =
        memberRows.filter((row) => row.project_id === args.p_project_id).length +
        invitationRows.filter(
          (row) =>
            row.project_id === args.p_project_id &&
            row.status === "pending" &&
            Date.parse(String(row.expires_at)) > Date.now()
        ).length;
      if (typeof args.p_member_limit === "number" && used >= args.p_member_limit) {
        return {
          data: null,
          error: { code: "P0001", message: "member_limit_reached" },
        };
      }
      return insertInvitationRow({
        project_id: args.p_project_id,
        invited_email: args.p_invited_email,
        invited_user_id: args.p_invited_user_id,
        invited_by: args.p_actor_id,
        status: "pending",
        role: args.p_role,
        can_comment: args.p_can_comment,
      });
    },
  }),
}));

/** The accounts that the admin API renders, by id — what `fetchAuthUsersById`.
 sees Empty = we fall back on the generic account of the invitation tests, which does not have
 a confirmed email (he does not need one: he is the INVITER, not the guest). */
let adminAccounts = new Map<string, Record<string, unknown>>();
/** How many times the admin API was hit — the catchup probe exists
 so that this counter remains at zero when there is nothing to claim. */
let adminLookups = 0;

vi.mock("@/lib/server/auth-users", () => ({
  findAuthUserByEmail: async (_service: unknown, email: string) =>
    accounts.get(email) ?? null,
  fetchAuthUsersById: async (_service: unknown, ids: string[]) => {
    adminLookups += 1;
    return new Map(
      ids.map((id) => [
        id,
        adminAccounts.get(id) ?? { id, email: `${id}@example.test` },
      ])
    );
  },
  toNamed: (user: { email?: string } | undefined) => ({
    email: user?.email ?? null,
    full_name: null,
  }),
}));

vi.mock("@/lib/server/avatar-seeds", () => ({
  fetchAvatarSeeds: async (_service: unknown, ids: string[]) =>
    new Map(ids.map((id) => [id, `seed-${id}`])),
  findAvatarSeed: async (_service: unknown, id: string) => `seed-${id}`,
}));

/** Whose plan each invitation was counted against. */
let memberLimitAccounts: string[] = [];
vi.mock("@/lib/server/entitlements", () => ({
  getMemberLimit: async (userId: string) => {
    memberLimitAccounts.push(userId);
    return memberLimit;
  },
}));

// Push notification is off topic here: cut, `pushInvitation` does nothing.
vi.mock("@/lib/server/push/vapid", () => ({ isPushConfigured: () => false }));
vi.mock("@/lib/server/push/send", () => ({ sendPushToDevices: async () => undefined }));
vi.mock("@/lib/server/push/routing", () => ({ notificationDevicesOf: async () => [] }));

const sendInvitationEmail = vi.fn(async (_params: Record<string, unknown>) => true);
vi.mock("@/lib/server/invitation-email", () => ({
  sendInvitationEmail: (params: Record<string, unknown>) => sendInvitationEmail(params),
}));
const projectIconImage = { contentId: "project-icon", filename: "project-icon.png",
  contentType: "image/png", content: Buffer.from("png") };
const loadInvitationProjectIcon = vi.fn(async (..._args: unknown[]) => projectIconImage);
vi.mock("@/lib/server/invitation-email-icon", () => ({
  loadInvitationProjectIcon: (...args: unknown[]) => loadInvitationProjectIcon(...args),
}));

// The background hook, made observable: we keep the promise for
// be able to wait for it — without ever detaching it, like the real `afterOrNow`.
const interruptGuestCodeSessions = vi.hoisted(() => vi.fn(async () => {}));
vi.mock("@/lib/server/code-sessions/sharing", () => ({ interruptGuestCodeSessions }));
vi.mock("@/lib/server/after-safe", () => ({
  afterOrNow: (work: () => void | Promise<void>) => {
    background.push(Promise.resolve(work()));
  },
}));

import {
  attachPendingInvitations,
  cancelInvitation,
  claimPendingInvitationsLate,
  inviteMember,
  removeMember,
  resendInvitation,
  transferProjectOwnership,
  updateInvitationRole,
  updateMemberRole,
} from "./members";
import { listCollaborators } from "./collaborators";
import { getServiceClient } from "@/lib/supabase-service";

const OWNER = "11111111-1111-4111-8111-111111111111";
const PROJECT = "22222222-2222-4222-8222-222222222222";
const MEMBER = "33333333-3333-4333-8333-333333333333";

const settle = () => Promise.all(background.splice(0));

beforeEach(() => {
  vi.unstubAllEnvs();
  interruptGuestCodeSessions.mockClear();
  vi.stubEnv("EMAIL_PROVIDER", "resend");
  vi.stubEnv("RESEND_API_KEY", "resend-key");
  vi.stubEnv("FEEDBACK_EMAIL_FROM", "feedback@example.test");
  vi.stubEnv("INVITATION_EMAIL_FROM", "invites@example.test");
  projectRows = [
    { id: PROJECT, owner_id: OWNER, name: "Atlas", deleted_at: null },
  ];
  memberRows = [];
  invitationRows = [];
  memberLimit = null;
  memberLimitAccounts = [];
  rpcCalls = [];
  permissionRpcResults = {};
  accounts = new Map();
  adminAccounts = new Map();
  adminLookups = 0;
  background = [];
  sendInvitationEmail.mockClear();
});

describe("inviteMember — an instance only this computer opens (MIN-1166)", () => {
  it("refuses to invite anyone, and sends nothing", async () => {
    vi.stubEnv("MINDDY_EDITION", "self-hosted");
    vi.stubEnv("MINDDY_PUBLIC_APP_URL", "http://localhost:3000");
    await expect(inviteMember({ projectId: PROJECT, actorId: OWNER, email: "nouvelle@example.test" }))
      .resolves.toMatchObject({ ok: false, status: 403, errorKey: "localInstanceCannotInvite" });
    await settle();
    expect(invitationRows).toHaveLength(0);
    expect(sendInvitationEmail).not.toHaveBeenCalled();
  });

  it("still invites on an instance the local network reaches", async () => {
    vi.stubEnv("MINDDY_EDITION", "self-hosted");
    vi.stubEnv("MINDDY_PUBLIC_APP_URL", "http://192.168.1.50:3000");
    const result = await inviteMember({ projectId: PROJECT, actorId: OWNER, email: "nouvelle@example.test" });
    expect(result.ok).toBe(true);
    expect(invitationRows).toHaveLength(1);
  });
});

describe("inviteMember — an address without an account", () => {
  it("retains an invitation when application email is disabled", async () => {
    vi.stubEnv("EMAIL_PROVIDER", "");

    const result = await inviteMember({
      projectId: PROJECT,
      actorId: OWNER,
      email: "nouvelle@example.test",
    });

    expect(result.ok).toBe(true);
    expect(invitationRows).toHaveLength(1);
    expect(invitationRows[0]).toMatchObject({
      invited_email: "nouvelle@example.test",
      invited_user_id: null,
      status: "pending",
    });
    await settle();
    expect(sendInvitationEmail).not.toHaveBeenCalled();
  });

  it("crée quand même l'invitation, sans invited_user_id", async () => {
    const result = await inviteMember({
      projectId: PROJECT,
      actorId: OWNER,
      email: "Nouvelle@Example.test",
    });

    expect(result.ok).toBe(true);
    expect(invitationRows).toHaveLength(1);
    expect(invitationRows[0].invited_email).toBe("nouvelle@example.test");
    expect(invitationRows[0].invited_user_id).toBeNull();
  });

  it("envoie l'email d'invitation avec le token de la ligne", async () => {
    await inviteMember({
      projectId: PROJECT,
      actorId: OWNER,
      email: "nouvelle@example.test",
      locale: "fr",
      origin: "http://localhost:3000",
    });
    await settle();

    expect(sendInvitationEmail).toHaveBeenCalledTimes(1);
    expect(sendInvitationEmail.mock.calls[0][0]).toMatchObject({
      to: "nouvelle@example.test",
      projectName: "Atlas",
      token: invitationRows[0].token,
      locale: "fr",
      origin: "http://localhost:3000",
    });
    // The inviter's avatar comes along, for the mention-style title.
    expect(sendInvitationEmail.mock.calls[0][0].inviterAvatar).toMatch(/^seed-/);
    // The protected icon travels inside the email (MIN-1066).
    expect(loadInvitationProjectIcon.mock.calls[0][0]).toBe(PROJECT);
    expect(sendInvitationEmail.mock.calls[0][0].projectIconImage).toBe(projectIconImage);
  });

  it("ne rend PAS le token à qui invite", async () => {
    const result = await inviteMember({
      projectId: PROJECT,
      actorId: OWNER,
      email: "nouvelle@example.test",
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.invitation).not.toHaveProperty("token");
  });

  // The account enumeration: `invited_user_id` returned to the client would say, for
  // any address you enter, if she has a minddy account. Both
  // cases are checked — the unknown address AND the one which has an account, since
  // it is precisely the DIFFERENCE between the two answers that would be the oracle.
  it("ne rend PAS invited_user_id, compte ou pas", async () => {
    const unknown = await inviteMember({
      projectId: PROJECT,
      actorId: OWNER,
      email: "inconnue@example.test",
    });
    const account = "55555555-5555-4555-8555-555555555555";
    accounts.set("connue@example.test", { id: account });
    const known = await inviteMember({
      projectId: PROJECT,
      actorId: OWNER,
      email: "connue@example.test",
    });

    expect(unknown.ok && known.ok).toBe(true);
    if (!unknown.ok || !known.ok) return;
    expect(unknown.invitation).not.toHaveProperty("invited_user_id");
    expect(known.invitation).not.toHaveProperty("invited_user_id");
    // The column is well written in base: it is the RESPONSE which silences it.
    expect(invitationRows[1].invited_user_id).toBe(account);
  });

  it("refuse la seconde invitation vers la même adresse (index unique)", async () => {
    await inviteMember({ projectId: PROJECT, actorId: OWNER, email: "a@example.test" });
    const second = await inviteMember({
      projectId: PROJECT,
      actorId: OWNER,
      email: "a@example.test",
    });

    expect(second).toMatchObject({
      ok: false,
      status: 409,
      errorKey: "invitationAlreadyPending",
    });
    expect(invitationRows).toHaveLength(1);
  });

  it("allows only one concurrent invitation to consume the final guest slot", async () => {
    memberLimit = 1;

    const results = await Promise.all([
      inviteMember({ projectId: PROJECT, actorId: OWNER, email: "a@example.test" }),
      inviteMember({ projectId: PROJECT, actorId: OWNER, email: "b@example.test" }),
    ]);

    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect(results.find((result) => !result.ok)).toMatchObject({
      ok: false,
      status: 403,
      errorKey: "memberLimitReached",
      errorParams: { limit: 1 },
    });
    expect(invitationRows).toHaveLength(1);
  });

  // The counterpart of 409 above. The partial unique index only knows
  // `status = 'pending'`, and nothing passes an expired invitation to another
  // status: without the cleaning done before insertion, an address remained banned
  // of the project between its expiration (30 days) and the purge of `retention.ts` (90 days).
  it("réinvite une adresse dont l'invitation a expiré", async () => {
    await inviteMember({ projectId: PROJECT, actorId: OWNER, email: "a@example.test" });
    invitationRows[0].expires_at = new Date(Date.now() - 86_400_000).toISOString();
    const mort = invitationRows[0].id;

    const again = await inviteMember({
      projectId: PROJECT,
      actorId: OWNER,
      email: "a@example.test",
    });

    expect(again.ok).toBe(true);
    expect(invitationRows).toHaveLength(1);
    expect(invitationRows[0].id).not.toBe(mort);
  });

  it("refuse toujours une adresse qui n'en est pas une", async () => {
    const result = await inviteMember({
      projectId: PROJECT,
      actorId: OWNER,
      email: "pas-un-email",
    });
    expect(result).toMatchObject({ ok: false, status: 400, errorKey: "invalidEmail" });
    expect(invitationRows).toHaveLength(0);
  });
});

describe("inviteMember — une adresse qui a déjà un compte", () => {
  beforeEach(() => {
    accounts.set("connu@example.test", { id: MEMBER });
  });

  it("rattache tout de suite l'invitation au compte, et envoie l'email", async () => {
    const result = await inviteMember({
      projectId: PROJECT,
      actorId: OWNER,
      email: "connu@example.test",
    });
    await settle();

    expect(result.ok).toBe(true);
    expect(invitationRows[0].invited_user_id).toBe(MEMBER);
    expect(sendInvitationEmail).toHaveBeenCalledTimes(1);
  });

  it("leaves the invitation on the address of an account created without mail (MIN-855)", async () => {
    // This instance sends application email, so the typed address can be proven.
    accounts.set("connu@example.test", { id: MEMBER, app_metadata: { address_unverified: true } });
    const result = await inviteMember({ projectId: PROJECT, actorId: OWNER, email: "connu@example.test" });
    await settle();

    expect(result.ok).toBe(true);
    expect(invitationRows[0].invited_user_id).toBeNull();
    expect(sendInvitationEmail).toHaveBeenCalledTimes(1);
  });

  it("refuse le propriétaire et un membre déjà présent", async () => {
    accounts.set("owner@example.test", { id: OWNER });
    await expect(
      inviteMember({ projectId: PROJECT, actorId: OWNER, email: "owner@example.test" })
    ).resolves.toMatchObject({ ok: false, status: 409, errorKey: "alreadyOwner" });

    memberRows = [{ id: "m1", project_id: PROJECT, user_id: MEMBER }];
    await expect(
      inviteMember({ projectId: PROJECT, actorId: OWNER, email: "connu@example.test" })
    ).resolves.toMatchObject({ ok: false, status: 409, errorKey: "alreadyMember" });

    expect(invitationRows).toHaveLength(0);
  });
});

describe("attachPendingInvitations", () => {
  const NEWCOMER = "44444444-4444-4444-8444-444444444444";
  const CONFIRMED = { id: NEWCOMER, email: "Nouvelle@Example.test", email_confirmed_at: "2026-08-06T10:00:00Z" };

  const seed = (patch: Partial<Row> = {}) => {
    invitationRows = [
      {
        id: "inv-1",
        project_id: PROJECT,
        invited_email: "nouvelle@example.test",
        invited_user_id: null,
        invited_by: OWNER,
        status: "pending",
        expires_at: new Date(Date.now() + 86_400_000).toISOString(),
        ...patch,
      },
    ];
  };

  it("réclame l'invitation laissée sur son adresse", async () => {
    seed();
    await attachPendingInvitations(CONFIRMED);
    expect(invitationRows[0].invited_user_id).toBe(NEWCOMER);
  });

  it("ne touche à rien tant que l'email n'est pas confirmé", async () => {
    seed();
    await attachPendingInvitations({ ...CONFIRMED, email_confirmed_at: null });
    expect(invitationRows[0].invited_user_id).toBeNull();
  });

  it("ne réclame pas une invitation expirée", async () => {
    seed({ expires_at: new Date(Date.now() - 86_400_000).toISOString() });
    await attachPendingInvitations(CONFIRMED);
    expect(invitationRows[0].invited_user_id).toBeNull();
  });

  it("ne vole pas une invitation déjà rattachée à quelqu'un d'autre", async () => {
    seed({ invited_user_id: MEMBER });
    await attachPendingInvitations(CONFIRMED);
    expect(invitationRows[0].invited_user_id).toBe(MEMBER);
  });

  it("laisse les invitations déjà répondues où elles sont", async () => {
    seed({ status: "rejected" });
    await attachPendingInvitations(CONFIRMED);
    expect(invitationRows[0].invited_user_id).toBeNull();
  });
});

/**
 * Catch-up for sessions that do not go through /auth/callback — a
 * password connection. What we particularly note is that the
 * email confirmation is REVERIFIED on the service side: the object passed here comes from the
 * claims of the JWT and does not carry `email_confirmed_at`, so believing what we give it
 * would amount to no longer having custody of the all.
 */
describe("claimPendingInvitationsLate", () => {
  const LATE = "66666666-6666-4666-8666-666666666666";
  /** What `getAuthedUser` renders: an id, an email, and nothing verifiable. */
  const SESSION = { id: LATE, email: "Tardive@Example.test" };

  const seed = (patch: Partial<Row> = {}) => {
    invitationRows = [
      {
        id: "inv-late",
        project_id: PROJECT,
        invited_email: "tardive@example.test",
        invited_user_id: null,
        invited_by: OWNER,
        status: "pending",
        expires_at: new Date(Date.now() + 86_400_000).toISOString(),
        ...patch,
      },
    ];
  };

  it("rattache l'invitation restée orpheline, compte confirmé", async () => {
    seed();
    adminAccounts.set(LATE, {
      id: LATE,
      email: "tardive@example.test",
      email_confirmed_at: "2026-08-06T10:00:00Z",
    });

    await expect(claimPendingInvitationsLate(SESSION)).resolves.toBe(true);
    expect(invitationRows[0].invited_user_id).toBe(LATE);
  });

  // The custody cannot come from the session: the account is authentic.
  it("ne rattache rien si le compte n'a pas d'email confirmé", async () => {
    seed();
    adminAccounts.set(LATE, {
      id: LATE,
      email: "tardive@example.test",
      email_confirmed_at: null,
    });

    await expect(claimPendingInvitationsLate(SESSION)).resolves.toBe(true);
    expect(invitationRows[0].invited_user_id).toBeNull();
  });

  it("ne touche pas l'API admin quand il n'y a rien à réclamer", async () => {
    seed({ invited_user_id: MEMBER });
    await expect(claimPendingInvitationsLate(SESSION)).resolves.toBe(false);
    expect(adminLookups).toBe(0);
  });

  it("ignore une invitation périmée, sans aller chercher le compte", async () => {
    seed({ expires_at: new Date(Date.now() - 86_400_000).toISOString() });
    await expect(claimPendingInvitationsLate(SESSION)).resolves.toBe(false);
    expect(adminLookups).toBe(0);
  });

  it("ne fait rien pour une session sans email", async () => {
    seed();
    await expect(claimPendingInvitationsLate({ id: LATE })).resolves.toBe(false);
    expect(invitationRows[0].invited_user_id).toBeNull();
  });
});

describe("project roles (MIN-693)", () => {
  const READER = "44444444-4444-4444-8444-444444444444";

  beforeEach(() => {
    memberRows = [
      { id: "m1", project_id: PROJECT, user_id: MEMBER, role: "member", can_comment: false },
      { id: "m2", project_id: PROJECT, user_id: READER, role: "reader", can_comment: false },
    ];
  });

  it("stores the invited role and the reader comment option", async () => {
    const result = await inviteMember({
      projectId: PROJECT,
      actorId: OWNER,
      email: "lecteur@example.test",
      role: "reader",
      canComment: true,
    });
    expect(result).toMatchObject({
      ok: true,
      invitation: { role: "reader", can_comment: true },
    });
    expect(invitationRows[0]).toMatchObject({ role: "reader", can_comment: true });
  });

  it("never grants the comment option to an invited member", async () => {
    const result = await inviteMember({
      projectId: PROJECT,
      actorId: OWNER,
      email: "membre@example.test",
      role: "member",
      canComment: true,
    });
    expect(result).toMatchObject({ ok: true, invitation: { role: "member", can_comment: false } });
  });

  it("rejects an unknown invitation role before any write", async () => {
    const result = await inviteMember({
      projectId: PROJECT,
      actorId: OWNER,
      email: "x@example.test",
      role: "owner",
    });
    expect(result).toMatchObject({ ok: false, status: 400, errorKey: "invalidRole" });
    expect(invitationRows).toHaveLength(0);
  });

  it("lets only the owner change a role", async () => {
    for (const actorId of [MEMBER, READER]) {
      await expect(
        updateMemberRole({ projectId: PROJECT, actorId, userId: MEMBER, role: "reader" })
      ).resolves.toMatchObject({ ok: false, status: 403, errorKey: "ownerOnly" });
    }
    // A reader cannot promote themselves either.
    await expect(
      updateMemberRole({ projectId: PROJECT, actorId: READER, userId: READER, role: "member" })
    ).resolves.toMatchObject({ ok: false, status: 403, errorKey: "ownerOnly" });
    expect(rpcCalls).toHaveLength(0);
  });

  it("refuses to change the owner's role outside a transfer", async () => {
    await expect(
      updateMemberRole({ projectId: PROJECT, actorId: OWNER, userId: OWNER, role: "reader" })
    ).resolves.toMatchObject({ ok: false, status: 400, errorKey: "cannotChangeOwner" });
  });

  it("passes the change to the guarded RPC and reports unassigned issues", async () => {
    permissionRpcResults.update_project_member_role_guarded = {
      data: { role: "reader", can_comment: false, unassigned: 3 },
      error: null,
    };
    const result = await updateMemberRole({
      projectId: PROJECT,
      actorId: OWNER,
      userId: MEMBER,
      role: "reader",
    });
    expect(result).toEqual({ ok: true, role: "reader", canComment: false, unassigned: 3 });
    // Their agents stop on the project's shared runners (MIN-1275).
    expect(interruptGuestCodeSessions).toHaveBeenCalledExactlyOnceWith(PROJECT, { memberId: MEMBER });
    expect(rpcCalls).toEqual([{
      name: "update_project_member_role_guarded",
      args: {
        p_project_id: PROJECT,
        p_actor_id: OWNER,
        p_user_id: MEMBER,
        p_role: "reader",
        // Omitted means "keep the current reader option", decided in SQL.
        p_can_comment: null,
      },
    }]);
  });

  it("maps a lost race on the target to memberNotFound", async () => {
    permissionRpcResults.update_project_member_role_guarded = {
      data: null,
      error: { code: "P0002", message: "member_not_found" },
    };
    await expect(
      updateMemberRole({ projectId: PROJECT, actorId: OWNER, userId: MEMBER, role: "reader" })
    ).resolves.toMatchObject({ ok: false, status: 404, errorKey: "memberNotFound" });
  });

  it("changes a pending invitation's role only while it is pending", async () => {
    permissionRpcResults.update_project_invitation_role_guarded = { data: false, error: null };
    await expect(
      updateInvitationRole({
        projectId: PROJECT,
        actorId: OWNER,
        invitationId: "inv-1",
        role: "reader",
        canComment: true,
      })
    ).resolves.toMatchObject({ ok: false, status: 404, errorKey: "invitationNotFound" });
    await expect(
      updateInvitationRole({
        projectId: PROJECT,
        actorId: MEMBER,
        invitationId: "inv-1",
        role: "member",
      })
    ).resolves.toMatchObject({ ok: false, status: 403, errorKey: "ownerOnly" });
  });

  it("transfers ownership through the guarded RPC, owner only", async () => {
    await expect(
      transferProjectOwnership({ projectId: PROJECT, actorId: MEMBER, newOwnerId: MEMBER })
    ).resolves.toMatchObject({ ok: false, status: 403, errorKey: "ownerOnly" });

    permissionRpcResults.transfer_project_ownership_guarded = {
      data: { owner_id: MEMBER, disabled_routines: 2 },
      error: null,
    };
    await expect(
      transferProjectOwnership({ projectId: PROJECT, actorId: OWNER, newOwnerId: MEMBER })
    ).resolves.toEqual({ ok: true, disabledRoutines: 2 });
  });

  it("explains why a transfer was refused", async () => {
    permissionRpcResults.transfer_project_ownership_guarded = {
      data: null,
      error: { code: "42501", message: "transfer_target_not_member" },
    };
    await expect(
      transferProjectOwnership({ projectId: PROJECT, actorId: OWNER, newOwnerId: READER })
    ).resolves.toMatchObject({ ok: false, status: 409, errorKey: "transferTargetNotMember" });

    permissionRpcResults.transfer_project_ownership_guarded = {
      data: null,
      error: { code: "P0001", message: "storage_quota_exceeded" },
    };
    await expect(
      transferProjectOwnership({ projectId: PROJECT, actorId: OWNER, newOwnerId: MEMBER })
    ).resolves.toMatchObject({ ok: false, status: 409, errorKey: "transferStorageQuota" });
  });

  it("still lets a reader leave the project", async () => {
    await expect(
      removeMember({ projectId: PROJECT, actorId: READER, userId: READER })
    ).resolves.toEqual({ ok: true });
    expect(memberRows.map((row) => row.user_id)).toEqual([MEMBER]);
  });

  it("removes through the guarded function that retires the invite link (MIN-1106)", async () => {
    await removeMember({ projectId: PROJECT, actorId: OWNER, userId: MEMBER });
    expect(rpcCalls).toEqual([{
      name: "remove_project_member_guarded",
      args: { p_project_id: PROJECT, p_actor_id: OWNER, p_user_id: MEMBER },
    }]);
    expect(interruptGuestCodeSessions).toHaveBeenCalledExactlyOnceWith(PROJECT, { memberId: MEMBER });
  });
});

describe("inviting a collaborator by account (MIN-689)", () => {
  const OTHER_PROJECT = "44444444-4444-4444-8444-444444444444";
  const STRANGER = "55555555-5555-4555-8555-555555555555";
  const FRIEND_OWNER = "66666666-6666-4666-8666-666666666666";
  const confirmed = (id: string, email: string, name?: string) =>
    adminAccounts.set(id, {
      id, email, email_confirmed_at: "2026-01-01T00:00:00Z",
      user_metadata: name ? { display_name: name } : {},
    });

  beforeEach(() => {
    projectRows.push({ id: OTHER_PROJECT, owner_id: OWNER, name: "Beacon", deleted_at: null });
    confirmed(MEMBER, "ana@example.test", "Ana");
    accounts.set("ana@example.test", { id: MEMBER });
  });

  it("invites someone who joined another of the owner's projects, at their verified address", async () => {
    memberRows = [{ id: "m1", project_id: OTHER_PROJECT, user_id: MEMBER, role: "member" }];
    const result = await inviteMember({ projectId: PROJECT, actorId: OWNER, userId: MEMBER });
    expect(result).toMatchObject({ ok: true, invitation: { invited_email: "ana@example.test" } });
    expect(invitationRows).toHaveLength(1);
    expect(invitationRows[0]).toMatchObject({ project_id: PROJECT, invited_user_id: MEMBER });
  });

  it("counts a reader as a collaborator", async () => {
    memberRows = [{ id: "m1", project_id: OTHER_PROJECT, user_id: MEMBER, role: "reader" }];
    await expect(inviteMember({ projectId: PROJECT, actorId: OWNER, userId: MEMBER }))
      .resolves.toMatchObject({ ok: true });
  });

  it("counts the owner of a project the inviter joined", async () => {
    projectRows.push({ id: "p-friend", owner_id: FRIEND_OWNER, name: "Friend", deleted_at: null });
    memberRows = [{ id: "m1", project_id: "p-friend", user_id: OWNER, role: "member" }];
    confirmed(FRIEND_OWNER, "friend@example.test");
    await expect(inviteMember({ projectId: PROJECT, actorId: OWNER, userId: FRIEND_OWNER }))
      .resolves.toMatchObject({ ok: true, invitation: { invited_email: "friend@example.test" } });
  });

  it("refuses someone who was only invited, never joined", async () => {
    invitationRows = [{
      id: "inv", project_id: OTHER_PROJECT, invited_email: "ana@example.test", invited_user_id: MEMBER,
      status: "pending", expires_at: new Date(Date.now() + 86_400_000).toISOString(),
    }];
    await expect(inviteMember({ projectId: PROJECT, actorId: OWNER, userId: MEMBER }))
      .resolves.toMatchObject({ ok: false, status: 404, errorKey: "collaboratorNotFound" });
    expect(invitationRows).toHaveLength(1);
  });

  it("refuses an account without a verified email", async () => {
    memberRows = [{ id: "m1", project_id: OTHER_PROJECT, user_id: MEMBER, role: "member" }];
    adminAccounts.set(MEMBER, { id: MEMBER, email: "ana@example.test" });
    await expect(inviteMember({ projectId: PROJECT, actorId: OWNER, userId: MEMBER }))
      .resolves.toMatchObject({ ok: false, status: 404, errorKey: "collaboratorNotFound" });
  });

  it("refuses a stranger and a membership in a trashed project the same way", async () => {
    confirmed(STRANGER, "stranger@example.test");
    memberRows = [{ id: "m1", project_id: "p-elsewhere", user_id: STRANGER, role: "member" }];
    await expect(inviteMember({ projectId: PROJECT, actorId: OWNER, userId: STRANGER }))
      .resolves.toMatchObject({ ok: false, status: 404, errorKey: "collaboratorNotFound" });

    projectRows.find((row) => row.id === OTHER_PROJECT)!.deleted_at = "2026-10-01T00:00:00Z";
    memberRows = [{ id: "m1", project_id: OTHER_PROJECT, user_id: MEMBER, role: "member" }];
    await expect(inviteMember({ projectId: PROJECT, actorId: OWNER, userId: MEMBER }))
      .resolves.toMatchObject({ ok: false, status: 404, errorKey: "collaboratorNotFound" });
    expect(invitationRows).toHaveLength(0);
  });

  it("refuses a reader of the target project before anything else", async () => {
    memberRows = [
      { id: "m1", project_id: OTHER_PROJECT, user_id: MEMBER, role: "member" },
      { id: "m2", project_id: PROJECT, user_id: MEMBER, role: "reader" },
    ];
    await expect(inviteMember({ projectId: PROJECT, actorId: MEMBER, userId: OWNER }))
      .resolves.toMatchObject({ ok: false, status: 403, errorKey: "readerCannotInvite" });
  });

  it("lists joined collaborators only, verified, without the caller, by name", async () => {
    confirmed(STRANGER, "zed@example.test", "Zed");
    adminAccounts.set(FRIEND_OWNER, { id: FRIEND_OWNER, email: "unverified@example.test" });
    memberRows = [
      { id: "m1", project_id: OTHER_PROJECT, user_id: STRANGER, role: "reader" },
      { id: "m2", project_id: PROJECT, user_id: MEMBER, role: "member" },
      { id: "m3", project_id: PROJECT, user_id: FRIEND_OWNER, role: "member" },
    ];
    invitationRows = [{
      id: "inv", project_id: PROJECT, invited_email: "pending@example.test", invited_user_id: "pending-user",
      status: "pending", expires_at: new Date(Date.now() + 86_400_000).toISOString(),
    }];
    confirmed("pending-user", "pending@example.test", "Pending");
    const list = await listCollaborators(getServiceClient(), OWNER);
    expect(list).toEqual([
      { user_id: MEMBER, email: "ana@example.test", full_name: null, avatar_seed: `seed-${MEMBER}` },
      { user_id: STRANGER, email: "zed@example.test", full_name: null, avatar_seed: `seed-${STRANGER}` },
    ]);
  });
});

describe("members invite (MIN-1105)", () => {
  const READER = "44444444-4444-4444-8444-444444444444";

  beforeEach(() => {
    memberRows = [
      { id: "m1", project_id: PROJECT, user_id: MEMBER, role: "member" },
      { id: "m2", project_id: PROJECT, user_id: READER, role: "reader" },
    ];
  });

  it("lets a member invite, counted against the owner's plan", async () => {
    const result = await inviteMember({ projectId: PROJECT, actorId: MEMBER, email: "new@example.test" });
    expect(result).toMatchObject({ ok: true });
    expect(invitationRows).toEqual([expect.objectContaining({ invited_by: MEMBER })]);
    expect(memberLimitAccounts).toEqual([OWNER]);
  });

  it("refuses a reader without writing anything", async () => {
    await expect(inviteMember({ projectId: PROJECT, actorId: READER, email: "new@example.test" }))
      .resolves.toMatchObject({ ok: false, status: 403, errorKey: "readerCannotInvite" });
    expect(rpcCalls).toHaveLength(0);
    expect(invitationRows).toHaveLength(0);
  });

  it("lets a member cancel only the invitations they sent", async () => {
    await inviteMember({ projectId: PROJECT, actorId: OWNER, email: "owner-guest@example.test" });
    await inviteMember({ projectId: PROJECT, actorId: MEMBER, email: "member-guest@example.test" });
    const [byOwner, byMember] = invitationRows;

    await expect(cancelInvitation({ projectId: PROJECT, actorId: MEMBER, invitationId: byOwner!.id }))
      .resolves.toEqual({ ok: true });
    expect(byOwner!.status).toBe("pending");
    await cancelInvitation({ projectId: PROJECT, actorId: MEMBER, invitationId: byMember!.id });
    expect(byMember!.status).toBe("cancelled");
    await expect(cancelInvitation({ projectId: PROJECT, actorId: READER, invitationId: byOwner!.id }))
      .resolves.toMatchObject({ ok: false, errorKey: "readerCannotInvite" });
    await cancelInvitation({ projectId: PROJECT, actorId: OWNER, invitationId: byOwner!.id });
    expect(byOwner!.status).toBe("cancelled");
  });

  it("resends with 30 more days and a new link", async () => {
    await inviteMember({ projectId: PROJECT, actorId: MEMBER, email: "slow@example.test" });
    await settle();
    sendInvitationEmail.mockClear();
    const row = invitationRows[0]!;
    row.expires_at = new Date(Date.now() + 86_400_000).toISOString();
    const oldToken = row.token;

    const result = await resendInvitation({ projectId: PROJECT, actorId: MEMBER, invitationId: row.id });
    expect(result).toMatchObject({ ok: true, emailed: true });
    expect(Date.parse(String(row.expires_at))).toBeGreaterThan(Date.now() + 29 * 86_400_000);
    expect(row.token).not.toBe(oldToken);
    expect(sendInvitationEmail).toHaveBeenCalledTimes(1);
    expect(sendInvitationEmail.mock.calls[0]![0]).toMatchObject({ to: "slow@example.test", token: row.token });
  });

  it("does not revive an expired invitation (MIN-1106)", async () => {
    await inviteMember({ projectId: PROJECT, actorId: OWNER, email: "late@example.test" });
    const row = invitationRows[0]!;
    row.expires_at = new Date(Date.now() - 1000).toISOString();
    await expect(resendInvitation({ projectId: PROJECT, actorId: OWNER, invitationId: row.id }))
      .resolves.toMatchObject({ ok: false, status: 404, errorKey: "invitationNotFound" });
    expect(Date.parse(String(row.expires_at))).toBeLessThan(Date.now());
  });

  it("caps the invitations one account sends in a day, cancelled ones included (MIN-1106)", async () => {
    const recent = new Date().toISOString();
    for (let i = 0; i < 50; i++) {
      invitationRows.push({
        id: `old-${i}`, project_id: PROJECT, invited_by: OWNER, status: "cancelled",
        invited_email: null, created_at: recent, updated_at: recent,
      });
    }
    await expect(inviteMember({ projectId: PROJECT, actorId: OWNER, email: "one-more@example.test" }))
      .resolves.toMatchObject({ ok: false, status: 429, errorKey: "invitationDailyLimit" });
    for (const row of invitationRows) row.updated_at = new Date(Date.now() - 25 * 3_600_000).toISOString();
    await expect(inviteMember({ projectId: PROJECT, actorId: OWNER, email: "one-more@example.test" }))
      .resolves.toMatchObject({ ok: true });
  });

  it("refuses an address that is not one plain mailbox (MIN-1106)", async () => {
    for (const email of ["x <victim@example.test>", "a@example.test, b@example.test", "\"q\"@example.test", "nodomain@local"]) {
      await expect(inviteMember({ projectId: PROJECT, actorId: OWNER, email }))
        .resolves.toMatchObject({ ok: false, status: 400, errorKey: "invalidEmail" });
    }
    expect(invitationRows).toHaveLength(0);
  });

  it("does not resend someone else's invitation for a member", async () => {
    await inviteMember({ projectId: PROJECT, actorId: OWNER, email: "owner-guest@example.test" });
    const row = invitationRows[0]!;
    await expect(resendInvitation({ projectId: PROJECT, actorId: MEMBER, invitationId: row.id }))
      .resolves.toMatchObject({ ok: false, status: 404, errorKey: "invitationNotFound" });
    await expect(resendInvitation({ projectId: PROJECT, actorId: OWNER, invitationId: row.id }))
      .resolves.toMatchObject({ ok: true });
  });
});
