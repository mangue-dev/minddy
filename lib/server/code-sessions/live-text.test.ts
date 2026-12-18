import { randomBytes } from "node:crypto";

import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  codeLiveEnvelopeSchema, importCodeLiveKey, openCodeLiveEnvelope, type CodeLiveEnvelope, type CodeLiveItem,
} from "@/lib/code-agent/live-text";

vi.mock("server-only", () => ({}));

/**
 * MIN-1213: the text an agent writes reaches its owner's other devices sealed
 * under a key derived from the owner's own, and nobody else's.
 */

const OWNER = "11111111-1111-4111-8111-111111111111";
const MEMBER = "22222222-2222-4222-8222-222222222222";
const SESSION = "33333333-3333-4333-8333-333333333333";
const DEVICE = "44444444-4444-4444-8444-444444444444";
const OTHER_DEVICE = "55555555-5555-4555-8555-555555555555";

const userKeys = new Map<string, Buffer>([[OWNER, randomBytes(32)], [MEMBER, randomBytes(32)]]);

const state = {
  actor: OWNER,
  runner: null as string | null,
  access: { ok: true, row: { id: SESSION, user_id: OWNER, device_id: DEVICE } } as
    { ok: true; row: { id: string; user_id: string; device_id: string } } | { ok: false; status: 403 | 404 },
  broadcasts: [] as Array<{ url: string; body: { p_topic: string; p_event: string; p_payload: CodeLiveEnvelope } }>,
};

vi.mock("@/lib/server/encryption/registry", () => ({
  getContentKeys: () => ({
    current: async (scope: { id: string }) => ({ version: 1, bytes: Buffer.from(userKeys.get(scope.id)!) }),
    byVersion: async (scope: { id: string }, version: number) => {
      if (version !== 1) throw new Error("Unknown data key version");
      return { version: 1, bytes: Buffer.from(userKeys.get(scope.id)!) };
    },
  }),
}));
vi.mock("@/lib/server/supabase-fetch", () => ({
  supabaseServerFetchWithTimeout: async (url: string, init: RequestInit) => {
    state.broadcasts.push({ url, body: JSON.parse(String(init.body)) });
    return new Response(null, { status: 204 });
  },
}));
vi.mock("@/lib/server/code-sessions/repository", () => ({
  authorizeCodeSession: async () => state.access,
}));
vi.mock("@/lib/server/code-sessions/runner-auth", async (original) => ({
  ...(await original<typeof import("@/lib/server/code-sessions/runner-auth")>()),
  getCodeActor: async () => ({
    ok: true as const,
    actor: state.runner
      ? { kind: "runner" as const, userId: state.actor, deviceId: state.runner }
      : { kind: "person" as const, userId: state.actor },
  }),
}));
vi.mock("@/lib/server/api-auth", () => ({
  getAuthedUser: async () => ({ ok: true as const, user: { id: state.actor } }),
}));

const route = await import("@/app/api/code-sessions/[id]/live/route");

const url = `https://minddy.test/api/code-sessions/${SESSION}/live`;
const context = { params: Promise.resolve({ id: SESSION }) };
const items: CodeLiveItem[] = [{
  messageId: "m1", seq: 4, at: "2026-12-18T10:00:00.000Z", start: 0, text: "Reading the repository",
}];

const publish = (body: unknown = { items }) => route.POST(new NextRequest(url, {
  method: "POST", body: JSON.stringify(body),
}), context);

async function liveKey(version?: number): Promise<Response> {
  return route.GET(new NextRequest(version ? `${url}?version=${version}` : url), context);
}

beforeEach(() => {
  state.actor = OWNER;
  state.runner = null;
  state.access = { ok: true, row: { id: SESSION, user_id: OWNER, device_id: DEVICE } };
  state.broadcasts = [];
  vi.stubEnv("MINDDY_DATA_ROOT_KEY", "configured");
  vi.stubEnv("MINDDY_PUBLIC_SUPABASE_URL", "https://supabase.test");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service-role");
});

describe("live text of a code session (MIN-1213)", () => {
  it("broadcasts the runner's text sealed on its owner's topic, and the owner's key opens it", async () => {
    state.runner = DEVICE;
    const response = await publish();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ live: true, sent: true });

    expect(state.broadcasts).toHaveLength(1);
    const message = state.broadcasts[0].body;
    expect(state.broadcasts[0].url).toBe("https://supabase.test/rest/v1/rpc/broadcast_private_realtime");
    expect(message).toMatchObject({ p_topic: `user:${OWNER}`, p_event: "code_live" });
    // Nothing in clear leaves the server.
    expect(JSON.stringify(message)).not.toContain("Reading the repository");
    const envelope = codeLiveEnvelopeSchema.parse(message.p_payload);

    state.runner = null;
    const { key } = await (await liveKey()).json() as { key: string };
    const opened = await openCodeLiveEnvelope(await importCodeLiveKey(key), envelope, OWNER);
    expect(opened).toEqual(items);
  });

  it("does not open for another owner or another session", async () => {
    await publish();
    const envelope = codeLiveEnvelopeSchema.parse(state.broadcasts[0].body.p_payload);
    const { key } = await (await liveKey()).json() as { key: string };
    const imported = await importCodeLiveKey(key);

    expect(await openCodeLiveEnvelope(imported, envelope, MEMBER)).toBeNull();
    expect(await openCodeLiveEnvelope(imported, { ...envelope, sessionId: "66666666-6666-4666-8666-666666666666" }, OWNER))
      .toBeNull();
    const tampered = `${envelope.data.slice(0, -2)}${envelope.data.endsWith("AA") ? "BB" : "AA"}`;
    expect(await openCodeLiveEnvelope(imported, { ...envelope, data: tampered }, OWNER)).toBeNull();
  });

  it("gives each session its own key", async () => {
    const first = await (await liveKey()).json() as { key: string; version: number };
    state.access = { ok: true, row: { id: "77777777-7777-4777-8777-777777777777", user_id: OWNER, device_id: DEVICE } };
    const second = await (await route.GET(new NextRequest(url), context)).json() as { key: string };
    expect(first.version).toBe(1);
    expect(second.key).not.toBe(first.key);
  });

  it("refuses the key to another member, and for a session they cannot read", async () => {
    state.actor = MEMBER;
    expect((await liveKey()).status).toBe(404);

    state.actor = OWNER;
    state.access = { ok: false, status: 404 };
    expect((await liveKey()).status).toBe(404);
  });

  it("refuses text from another account or another machine", async () => {
    state.access = { ok: false, status: 403 };
    expect((await publish()).status).toBe(403);

    state.access = { ok: true, row: { id: SESSION, user_id: OWNER, device_id: DEVICE } };
    state.runner = OTHER_DEVICE;
    expect((await publish()).status).toBe(404);
    expect(state.broadcasts).toHaveLength(0);
  });

  it("refuses a malformed or oversized batch", async () => {
    expect((await publish({ items: [] })).status).toBe(400);
    expect((await publish({ items: [{ ...items[0], text: "x".repeat(40_000) }] })).status).toBe(400);
    const huge = await route.POST(new NextRequest(url, { method: "POST", body: "x".repeat(300_000) }), context);
    expect(huge.status).toBe(413);
  });

  it("says live text is off where the instance has no key to seal it", async () => {
    vi.stubEnv("MINDDY_DATA_ROOT_KEY", "");
    vi.stubEnv("MINDDY_CONTENT_ENCRYPTION_ENABLED", "false");
    expect(await (await publish()).json()).toEqual({ live: false });
    expect(state.broadcasts).toHaveLength(0);
    expect((await liveKey()).status).toBe(404);
  });
});
