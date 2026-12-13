import { randomBytes } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { EncryptedStore, type DataKeyProvider } from "@/lib/server/encryption/store";

import {
  FakeQuery,
  setFakeTable,
} from "../../../test/forge-relay/fake-supabase";

/**
 * `GET /api/relay/github/claim` — the Cloud browser entry of the installation
 * claim flow (docs/managed-forge-relay-plan.md). Pinned: the kill switch cuts
 * the route like every other relay route, and a well-formed claim for an
 * active instance redirects to the GitHub App installation page.
 */

const INSTANCE_ID = "0f0e0d0c-0b0a-4948-8272-6d6f64656c79";
const CODE = "c".repeat(64);

vi.stubEnv("GIT_STATE_SECRET", "state-secret-0123456789abcdef0123456789abcdef");

const sealing = vi.hoisted(() => ({ store: null as EncryptedStore | null }));
vi.mock("@/lib/server/encryption/registry", () => ({
  getEncryptedStore: () => sealing.store,
}));

let forgeEnabled = true;
vi.mock("@/lib/managed-services", () => ({
  isManagedForgeEnabled: () => forgeEnabled,
}));
vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({ from: (name: string) => new FakeQuery(name) }),
}));
vi.mock("@/lib/server/git/github-app", () => ({
  getGithubAppSlug: () => "minddy",
}));

const { GET: claim, POST: confirm } = await import("@/app/api/relay/github/claim/route");
const { NextRequest } = await import("next/server");
const { createPendingRelayClaim } = await import("@/lib/server/forge-relay/claims");
const { encodeRelayInstance } = await import("@/lib/server/forge-relay/instance-content");

function claimRequest() {
  return new NextRequest(
    `http://localhost/api/relay/github/claim?instance=${INSTANCE_ID}&code=${CODE}`,
  );
}

beforeEach(() => {
  forgeEnabled = true;
  setFakeTable("forge_relay_instances", [
    {
      id: INSTANCE_ID,
      name: "on-prem",
      status: "active",
    },
  ]);
  setFakeTable("forge_relay_claims", []);
});

describe("GET /api/relay/github/claim", () => {
  it("names the instance and asks for confirmation before GitHub (MIN-1106)", async () => {
    await createPendingRelayClaim({ instanceId: INSTANCE_ID, code: CODE });
    const response = await claim(claimRequest());
    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
    expect(response.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
    expect(await response.text()).toContain("Connect GitHub to on-prem?");
    expect(response.headers.get("set-cookie")).toMatch(/minddy_relay_claim=[0-9a-f]{64}.*SameSite=strict/i);
  });

  it("escapes the instance name its operator chose", async () => {
    setFakeTable("forge_relay_instances", [
      { id: INSTANCE_ID, name: "<script>alert(1)</script>", status: "active" },
    ]);
    await createPendingRelayClaim({ instanceId: INSTANCE_ID, code: CODE });
    const html = await (await claim(claimRequest())).text();
    expect(html).not.toContain("<script>");
    expect(html).toContain("&#60;script&#62;");
  });

  it("reads the name of an instance whose label Cloud keeps sealed (MIN-854)", async () => {
    const root = randomBytes(32);
    const keys: DataKeyProvider = {
      current: async () => ({ version: 2, bytes: Buffer.from(root) }),
      byVersion: async (_scope, version) => ({ version, bytes: Buffer.from(root) }),
    };
    sealing.store = new EncryptedStore(keys);
    const sealed = await encodeRelayInstance(
      { id: INSTANCE_ID, name: "sealed-instance", webhook_url: null, webhook_secret_encrypted: null },
      { force: true },
    );
    expect(sealed.name).toBeNull();
    setFakeTable("forge_relay_instances", [{ ...sealed, status: "active" }]);
    await createPendingRelayClaim({ instanceId: INSTANCE_ID, code: CODE });
    const response = await claim(claimRequest());
    expect(response.status).toBe(200);
    expect(await response.text()).toContain("Connect GitHub to sealed-instance?");
  });

  function confirmation(nonce: string, cookie: string | null) {
    const body = new URLSearchParams({ instance: INSTANCE_ID, code: CODE, nonce });
    return new NextRequest("http://localhost/api/relay/github/claim", {
      method: "POST",
      body,
      headers: {
        "content-type": "application/x-www-form-urlencoded",
        ...(cookie ? { cookie: `minddy_relay_claim=${cookie}` } : {}),
      },
    });
  }

  it("redirects to the GitHub App installation page once confirmed", async () => {
    await createPendingRelayClaim({ instanceId: INSTANCE_ID, code: CODE });
    const nonce = "a".repeat(64);
    const response = await confirm(confirmation(nonce, nonce));
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toContain(
      "https://github.com/apps/minddy/installations/new",
    );
  });

  it("refuses a confirmation posted without the page's cookie", async () => {
    await createPendingRelayClaim({ instanceId: INSTANCE_ID, code: CODE });
    const nonce = "a".repeat(64);
    expect((await confirm(confirmation(nonce, null))).status).toBe(403);
    expect((await confirm(confirmation(nonce, "b".repeat(64)))).status).toBe(403);
  });

  it("refuses a syntactically valid code that the instance did not register", async () => {
    const response = await claim(claimRequest());
    expect(response.status).toBe(400);
    expect(await response.text()).toContain("not registered");
  });

  it("stays closed by the kill switch (GA runbook commitment)", async () => {
    forgeEnabled = false;
    const response = await claim(claimRequest());
    expect(response.status).toBe(503);
    expect(await response.text()).toContain("not configured");
  });
});
