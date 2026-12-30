// A project's secrets (MIN-1277): who gets what, the address an agent sends a
// value to, and the promise that a value or a name never leaves by another way.
import { randomBytes } from "node:crypto";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { McpServer } from "@modelcontextprotocol/server";
import { EncryptedStore, type DataKeyProvider } from "./encryption/store";
import type { ToolExtra, ToolResult } from "./mcp/tool-helpers";

const PROJECT = "11111111-1111-4111-8111-111111111111";
const OTHER_PROJECT = "11111111-1111-4111-8111-111111111112";
const OWNER = "22222222-2222-4222-8222-222222222221";
const WRITER = "22222222-2222-4222-8222-222222222222";
const READER = "22222222-2222-4222-8222-222222222223";
const MEMBER = "22222222-2222-4222-8222-222222222224";
const STRANGER = "22222222-2222-4222-8222-222222222225";
const NAME = "canary-name-7f3a";
const VALUE = "canary-value-91bd";

type Row = Record<string, unknown>;
interface Refusal { code: string; message: string }

const h = vi.hoisted(() => ({
  store: null as EncryptedStore | null,
  keys: null as DataKeyProvider | null,
  rootKey: true,
  secrets: [] as Row[],
  access: [] as Row[],
  values: new Map<string, string>(),
  calls: [] as Array<{ name: string; args: Row }>,
  refusal: null as Refusal | null,
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/encryption/registry", () => ({
  getEncryptedStore: () => h.store, getContentKeys: () => h.keys,
}));
vi.mock("@/lib/server/encryption/local-key-wrapper", () => ({ hasDataRootKey: () => h.rootKey }));
vi.mock("@/lib/server/posthog", () => ({ captureServerEvent: vi.fn(), captureServerEventAfter: vi.fn() }));

const roleOf = (userId: string, projectId: string) => projectId !== PROJECT ? null
  : userId === OWNER ? "owner" : userId === READER ? "reader" : userId === WRITER || userId === MEMBER ? "member" : null;
vi.mock("@/lib/server/project-access", async (original) => {
  const access = async (userId: string, projectId: string) => {
    const role = roleOf(userId, projectId);
    return role && {
      project: { id: projectId, key: "WEB" }, isOwner: role === "owner", isMember: role !== "owner", role,
      canWrite: role !== "reader", canComment: true,
    };
  };
  return {
    ...await original<typeof import("@/lib/server/project-access")>(),
    hasProjectAccess: access, getProjectAccess: access,
  };
});

function select(rows: Row[]) {
  let found = rows;
  const q = {
    select: () => q, order: () => q, limit: () => q,
    eq: (column: string, value: unknown) => { found = found.filter((row) => row[column] === value); return q; },
    in: (column: string, values: unknown[]) => { found = found.filter((row) => values.includes(row[column])); return q; },
    maybeSingle: async () => ({ data: found[0] ?? null, error: null }),
    then: (resolve: (value: unknown) => unknown) => resolve({ data: found, error: null }),
  };
  return q;
}

/** The database functions, reduced to what their callers depend on. */
function rpc(name: string, args: Row) {
  h.calls.push({ name, args });
  if (h.refusal) return { data: null, error: h.refusal };
  const id = String(args.p_secret_id);
  const row = h.secrets.find((secret) => secret.id === id);
  if (name === "create_project_secret") {
    h.secrets.push({
      id, project_id: args.p_project_id, details: args.p_details, revision: args.p_value ? 1 : 0,
      value_bytes: args.p_value_bytes, value_is_text: args.p_value_is_text, created_by: args.p_actor_id,
      created_at: "2026-12-30T10:00:00Z", updated_at: "2026-12-30T10:00:00Z",
    });
    if (args.p_value) h.values.set(id, String(args.p_value));
  } else if (name === "write_project_secret_value") {
    if (row!.revision !== args.p_expected_revision) return { data: null, error: { code: "40001", message: "project_secret_stale" } };
    Object.assign(row!, { revision: Number(row!.revision) + 1, value_bytes: args.p_value_bytes, value_is_text: args.p_value_is_text });
    h.values.set(id, String(args.p_value));
  } else if (name === "read_project_secret_value") {
    return { data: h.values.get(id), error: null };
  }
  return { data: null, error: null };
}
vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    from: (table: string) => select(table === "project_secrets" ? h.secrets : table === "project_secret_access" ? h.access : []),
    rpc: async (name: string, args: Row) => rpc(name, args),
  }),
}));

const secrets = await import("./project-secrets");
const { createSecretUpload, verifySecretUpload, SECRET_UPLOAD_TTL_SECONDS } = await import("./secret-uploads");
const { PUT } = await import("@/app/api/uploads/secret/route");
const { registerMinddyTools } = await import("./mcp/tools");
const { MAX_SECRET_BYTES } = await import("@/lib/project-secrets");

type Handler = (args: Row, extra: ToolExtra) => Promise<ToolResult>;
let createSecret!: Handler;
registerMinddyTools({
  registerTool(name: string, _config: unknown, handler: Handler) { if (name === "minddy_create_secret") createSecret = handler; },
} as unknown as McpServer);
async function callTool(userId: string, args: Row = {}, limitedTo?: string) {
  const extra = { http: { authInfo: { extra: { userId, projectId: limitedTo } } } } as unknown as ToolExtra;
  return JSON.parse((await createSecret({ project_id: PROJECT, name: NAME, ...args }, extra)).content[0].text);
}

const bytes = (text: string) => new TextEncoder().encode(text);
const create = (actorId: string, value?: Uint8Array) =>
  secrets.createProjectSecret({ projectId: PROJECT, actorId, details: { name: NAME, note: "Renew in May" }, value });
async function existing(value?: Uint8Array) {
  const made = await create(OWNER, value);
  if (!made.ok) throw new Error("The fixture was refused");
  h.calls.length = 0;
  return made.secret;
}
const send = (url: string, body: BodyInit) => PUT(new NextRequest(url, { method: "PUT", body }));

let logged: string[];
beforeEach(() => {
  const root = randomBytes(32);
  h.keys = {
    current: async () => ({ version: 1, bytes: Buffer.from(root) }),
    byVersion: async (_scope, version) => ({ version, bytes: Buffer.from(root) }),
  };
  h.store = new EncryptedStore(h.keys);
  h.rootKey = true;
  h.secrets = [];
  h.access = [WRITER, READER].map((user_id) => ({ project_id: PROJECT, user_id }));
  h.values.clear();
  h.calls = [];
  h.refusal = null;
  logged = [];
  for (const level of ["info", "log", "warn", "error"] as const) {
    vi.spyOn(console, level).mockImplementation((...args) => { logged.push(args.map(String).join(" ") + JSON.stringify(args)); });
  }
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("access to a project's secrets", () => {
  it("follows the owner's list, then the role", async () => {
    expect(await Promise.all([OWNER, WRITER, READER, MEMBER, STRANGER].map((user) => secrets.secretAccessOf(PROJECT, user))))
      .toEqual(["manage", "write", "read", "none", null]);
  });

  it("tells a member without access nothing about what is kept", async () => {
    await existing(bytes(VALUE));
    expect(await secrets.listProjectSecrets(PROJECT, MEMBER)).toEqual({ ok: true, view: { access: "none" } });
  });

  it("answers the same for a secret that is hidden, elsewhere or absent", async () => {
    const secret = await existing(bytes(VALUE));
    const absent = await secrets.getProjectSecret(PROJECT, "33333333-3333-4333-8333-333333333333", OWNER);
    expect(absent).toEqual({ ok: false, status: 404, errorKey: "secretNotFound" });
    expect(await secrets.getProjectSecret(PROJECT, secret.id, MEMBER)).toEqual(absent);
    expect(await secrets.getProjectSecret(PROJECT, secret.id, STRANGER)).toEqual(absent);
    expect(await secrets.getProjectSecret(OTHER_PROJECT, secret.id, OWNER)).toEqual(absent);
    expect(await secrets.listSecretEvents(PROJECT, secret.id, MEMBER)).toEqual(absent);
  });

  it("lets a reader open secrets and change none", async () => {
    const secret = await existing(bytes(VALUE));
    const read = await secrets.readSecretValue(PROJECT, secret.id, READER);
    expect(read.ok && read.bytes.toString()).toBe(VALUE);
    const refused = { ok: false, status: 403, errorKey: "secretReadOnly" };
    h.calls.length = 0;
    expect(await create(READER, bytes(VALUE))).toEqual(refused);
    expect(await secrets.updateSecretDetails({ projectId: PROJECT, secretId: secret.id, actorId: READER, name: "x", note: "" })).toEqual(refused);
    expect(await secrets.writeSecretValue({ projectId: PROJECT, secretId: secret.id, actorId: READER, revision: 1, value: bytes("x") })).toEqual(refused);
    expect(h.calls).toEqual([]);
  });

  it("keeps the list of people to the owner", async () => {
    expect(await secrets.setSecretAccess({ projectId: PROJECT, actorId: WRITER, userId: MEMBER, allowed: true }))
      .toEqual({ ok: false, status: 403, errorKey: "secretOwnerOnly" });
    expect(h.calls).toEqual([]);
    expect(await secrets.setSecretAccess({ projectId: PROJECT, actorId: OWNER, userId: MEMBER, allowed: true })).toEqual({ ok: true });
  });

  it("names a mentioned secret only to people with access", async () => {
    const secret = await existing(bytes(VALUE));
    expect((await secrets.secretsForMentions([secret.id, "not-an-id"], READER)).map((found) => found.name)).toEqual([NAME]);
    expect(await secrets.secretsForMentions([secret.id], MEMBER)).toEqual([]);
    expect(await secrets.secretsForMentions([secret.id], STRANGER)).toEqual([]);
  });
});

describe("a secret's content", () => {
  it("reaches the database sealed, and opens only under its own id", async () => {
    const secret = await existing(bytes(VALUE));
    const other = await existing(bytes("other"));
    const stored = JSON.stringify([h.secrets, [...h.values]]);
    expect(stored).not.toContain(NAME);
    expect(stored).not.toContain(VALUE);
    expect(stored).not.toContain("Renew in May");
    h.values.set(other.id, h.values.get(secret.id)!);
    await expect(secrets.readSecretValue(PROJECT, other.id, OWNER)).rejects.toThrow();
  });

  it("gives back a binary file byte for byte", async () => {
    const file = randomBytes(5000);
    file[10] = 0;
    const secret = await existing(file);
    expect(secret).toMatchObject({ bytes: 5000, isText: false, revision: 1 });
    const read = await secrets.readSecretValue(PROJECT, secret.id, OWNER);
    expect(read.ok && read.bytes.equals(file)).toBe(true);
  });

  it("refuses an empty value, one over the limit and an instance without its key", async () => {
    expect(await create(OWNER, new Uint8Array())).toMatchObject({ errorKey: "secretEmpty" });
    expect(await create(OWNER, new Uint8Array(MAX_SECRET_BYTES + 1))).toMatchObject({ errorKey: "secretTooLarge", status: 413 });
    h.rootKey = false;
    expect(await create(OWNER, bytes(VALUE))).toMatchObject({ errorKey: "secretUnavailable" });
    expect(h.calls).toEqual([]);
    expect(await secrets.listProjectSecrets(PROJECT, OWNER)).toMatchObject({ view: { ready: false, secrets: [] } });
  });
});

const CONNECTION = "eeeeeeee-0000-4000-8000-000000000001";

describe("the address an agent sends a value to", () => {
  it("fills the secret once, and says nothing of the value", async () => {
    const secret = await existing();
    const { url } = await createSecretUpload({ projectId: PROJECT, secretId: secret.id, userId: OWNER, connectionId: CONNECTION, revision: 0 });
    const first = await send(url, VALUE);
    expect(first.status).toBe(200);
    expect(await first.text()).toBe(JSON.stringify({ ok: true, bytes: VALUE.length }));
    // The history says that an agent sent it.
    expect(h.calls.at(-1)).toMatchObject({ name: "write_project_secret_value", args: { p_actor_id: OWNER, p_api_key_id: CONNECTION } });
    const read = await secrets.readSecretValue(PROJECT, secret.id, OWNER);
    expect(read.ok && read.bytes.toString()).toBe(VALUE);
    expect((await send(url, "another")).status).toBe(409);
    expect((await secrets.readSecretValue(PROJECT, secret.id, OWNER))).toMatchObject({ ok: true, bytes: Buffer.from(VALUE) });
  });

  it("is refused once any signed field changes, or its time is over", async () => {
    const upload = { projectId: PROJECT, secretId: PROJECT, userId: OWNER, connectionId: null, revision: 0 };
    const { url } = await createSecretUpload(upload);
    expect(await verifySecretUpload(new URL(url).searchParams)).toEqual(upload);
    for (const [field, value] of [
      ["project", OTHER_PROJECT], ["secret", OTHER_PROJECT], ["user", STRANGER], ["key", STRANGER], ["revision", "1"],
      ["expires", String(Number(new URL(url).searchParams.get("expires")) + 60)], ["sig", "A".repeat(43)],
    ]) {
      const changed = new URL(url);
      changed.searchParams.set(field, value);
      expect(await verifySecretUpload(changed.searchParams), field).toBeNull();
    }
    vi.useFakeTimers({ now: Date.now() + (SECRET_UPLOAD_TTL_SECONDS + 1) * 1000 });
    expect(await verifySecretUpload(new URL(url).searchParams)).toBeNull();
  });

  it("stops working when its person loses access", async () => {
    h.access.push({ project_id: PROJECT, user_id: MEMBER });
    const secret = await existing();
    const { url } = await createSecretUpload({ projectId: PROJECT, secretId: secret.id, userId: MEMBER, connectionId: null, revision: 0 });
    h.access = [];
    expect((await send(url, VALUE)).status).toBe(404);
    expect(h.values.size).toBe(0);
  });

  it("refuses a body over the limit", async () => {
    const secret = await existing();
    const { url } = await createSecretUpload({ projectId: PROJECT, secretId: secret.id, userId: OWNER, connectionId: null, revision: 0 });
    expect((await send(url, "a".repeat(MAX_SECRET_BYTES + 1))).status).toBe(413);
    expect(h.values.size).toBe(0);
  });
});

describe("minddy_create_secret", () => {
  it("returns an address that takes the value, and a mention without the name", async () => {
    const made = await callTool(WRITER);
    expect(made.mention).toBe(`[@Secret](mention:secret/${made.id})`);
    expect(made.command).toContain(made.upload_url);
    expect((await send(made.upload_url, VALUE)).status).toBe(200);
    expect(h.secrets[0]).toMatchObject({ revision: 1, created_by: WRITER });
  });

  it("refuses people without access, readers, strangers and an agent limited to one project", async () => {
    expect((await callTool(OWNER, {}, PROJECT)).error.code).toBe("forbidden");
    expect((await callTool(MEMBER)).error.code).toBe("forbidden");
    expect((await callTool(READER)).error.code).toBe("forbidden");
    expect((await callTool(STRANGER)).error.code).toBeTruthy();
    expect(h.secrets).toEqual([]);
  });

  it("gives a new address only for one's own secret, still empty", async () => {
    const mine = await callTool(WRITER);
    expect((await callTool(WRITER, { secret_id: mine.id })).id).toBe(mine.id);
    const refused = await callTool(OWNER, { secret_id: mine.id });
    expect(refused.error.code).toBe("secret_not_found");
    await send(mine.upload_url, VALUE);
    expect(await callTool(WRITER, { secret_id: mine.id })).toEqual(refused);
    expect(h.secrets).toHaveLength(1);
  });
});

it("never lets a name or a value into a log or a refusal", async () => {
  const secret = await existing(bytes(VALUE));
  await secrets.readSecretValue(PROJECT, secret.id, OWNER);
  const { url } = await createSecretUpload({ projectId: PROJECT, secretId: secret.id, userId: OWNER, connectionId: null, revision: 1 });
  // Postgres quotes the refused row in some of its messages.
  h.refusal = { code: "23514", message: `Failing row contains (${NAME}, ${VALUE})` };
  const answers = [
    await create(OWNER, bytes(VALUE)),
    await secrets.writeSecretValue({ projectId: PROJECT, secretId: secret.id, actorId: OWNER, revision: 1, value: bytes(VALUE) }),
    await secrets.readSecretValue(PROJECT, secret.id, OWNER),
    await secrets.deleteProjectSecret(PROJECT, secret.id, OWNER),
    await callTool(OWNER),
    await (await send(url, VALUE)).text(),
  ];
  expect(logged.join("\n")).toContain("23514");
  for (const text of [...logged, JSON.stringify(answers)]) {
    expect(text).not.toContain(NAME);
    expect(text).not.toContain(VALUE);
  }
});
