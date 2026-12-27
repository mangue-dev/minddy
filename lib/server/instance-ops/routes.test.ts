import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * `/api/admin/instance/status` and `/api/admin/instance/operations`
 * (MIN-1146) against a real ops folder: the live admin check, a recent second
 * factor for every operation, the closed list, one request at a time, and
 * the history entry each request leaves.
 */

const h = vi.hoisted(() => ({
  auth: vi.fn(),
  admin: vi.fn(),
  edition: vi.fn(),
  config: new Map<string, string>(),
}));
vi.mock("server-only", () => ({}));
vi.mock("next-intl/server", () => ({ getTranslations: async () => (key: string) => key }));
vi.mock("@/lib/server/admin", async () => {
  const { hasFreshAal2Verification } = await vi.importActual<typeof import("@/lib/server/reauth")>("@/lib/server/reauth");
  return {
    getAuthedAdmin: async (request: unknown) => {
      const auth = await h.auth(request);
      if (!auth.ok) return auth;
      if (!(await h.admin(auth.user))) {
        const { NextResponse } = await import("next/server");
        return { ok: false, response: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
      }
      return auth;
    },
    hasFreshAdminFactor: (claims: Record<string, unknown>) => hasFreshAal2Verification(claims),
  };
});
vi.mock("@/lib/env", () => ({ getDeploymentEdition: h.edition }));
vi.mock("@/lib/server/instance-admin-email", () => ({ instanceEmailConfigured: () => false }));
vi.mock("@/lib/server/app-config", () => ({
  getAppConfigValue: async (key: string) => h.config.get(key) ?? null,
  setAppConfigValue: async (key: string, value: string) => void h.config.set(key, value),
}));
vi.mock("@/lib/server/instance-variables", () => ({
  actorNames: async (ids: Set<string>) => new Map([...ids].map((id) => [id, `Name of ${id}`])),
}));

const { GET } = await import("@/app/api/admin/instance/status/route");
const { POST } = await import("@/app/api/admin/instance/operations/route");
const { GET: getMeasures } = await import("@/app/api/admin/instance/measures/route");

const now = Math.floor(Date.now() / 1000);
const freshClaims = { aal: "aal2", amr: [{ method: "totp", timestamp: now - 60 }] };
const staleClaims = { aal: "aal2", amr: [{ method: "totp", timestamp: now - 3600 }] };
const user = { id: "admin-1", email: "ops@example.test", app_metadata: {} };

let dir: string;

function writeState(overrides: Record<string, unknown> = {}): void {
  writeFileSync(path.join(dir, "state/status.json"), JSON.stringify({
    schema: 1,
    generatedAt: new Date().toISOString(),
    release: "0.51.0",
    mode: "full",
    services: [{ Service: "minddy", State: "running", Health: "healthy" }],
    operations: [],
    ...overrides,
  }));
}

const post = (body: unknown) =>
  POST(new NextRequest("http://localhost/api/admin/instance/operations", { method: "POST", body: JSON.stringify(body) }));
const status = async () => (await GET(new NextRequest("http://localhost/api/admin/instance/status"))).json();
const requests = () => readdirSync(path.join(dir, "requests"));

beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), "instance-ops-routes-"));
  mkdirSync(path.join(dir, "state"));
  mkdirSync(path.join(dir, "requests"));
  vi.stubEnv("MINDDY_OPS_DIR", dir);
  h.config.clear();
  h.auth.mockResolvedValue({ ok: true, user, claims: freshClaims });
  h.admin.mockResolvedValue(true);
  h.edition.mockReturnValue("self-hosted");
});
afterEach(() => {
  vi.unstubAllEnvs();
  rmSync(dir, { recursive: true, force: true });
});

describe("instance status route", () => {
  it("forbids a non-admin", async () => {
    h.admin.mockResolvedValue(false);
    expect((await GET(new NextRequest("http://localhost/api/admin/instance/status"))).status).toBe(403);
  });

  it("reads the agent's state and allows operations while it is fresh", async () => {
    writeState({ backup: { ok: false, error: "the disk is full", finishedAt: "2026-12-12T03:31:00.000Z" } });
    const view = await status();
    expect(view).toMatchObject({ transport: "agent", release: "0.51.0", canOperate: true });
    expect(view.services).toEqual([{ name: "minddy", state: "running", health: "healthy" }]);
    expect(view.backup).toMatchObject({ ok: false, error: "the disk is full" });
  });

  it("shows the commands, not the buttons, without an agent or with a stale one", async () => {
    expect(await status()).toMatchObject({ transport: "none", canOperate: false });
    writeState({ generatedAt: new Date(Date.now() - 10 * 60_000).toISOString() });
    expect(await status()).toMatchObject({ transport: "agent-stale", canOperate: false, release: "0.51.0" });
    vi.stubEnv("MINDDY_OPS_DIR", "");
    expect(await status()).toMatchObject({ transport: "none", canOperate: false });
  });

  it("is read-only on minddy Cloud", async () => {
    h.edition.mockReturnValue("cloud");
    writeState();
    expect(await status()).toMatchObject({ transport: "cloud", canOperate: false });
  });
});

describe("instance measures route", () => {
  const measures = (query: string) => getMeasures(new NextRequest(`http://localhost/api/admin/instance/measures${query}`));

  it("forbids a non-admin and refuses an unknown range", async () => {
    expect((await measures("?range=year")).status).toBe(400);
    h.admin.mockResolvedValue(false);
    expect((await measures("?range=day")).status).toBe(403);
  });

  it("returns the history the agent wrote", async () => {
    expect(await (await measures("")).json()).toEqual({ measures: null });
    writeFileSync(path.join(dir, "state/measures"), `${now - 60} 100 50 1 2 1 4\n`);
    expect((await (await measures("?range=week")).json()).measures).toMatchObject({ readings: 1, highest: { cpu: null, memory: 0.5, disk: 0.75 } });
  });
});

describe("instance operations route", () => {
  it("forbids a non-admin before writing anything", async () => {
    writeState();
    h.admin.mockResolvedValue(false);
    expect((await post({ operation: "backup" })).status).toBe(403);
    expect(requests()).toEqual([]);
  });

  it("asks for a recent second factor for every operation", async () => {
    writeState();
    h.auth.mockResolvedValue({ ok: true, user, claims: staleClaims });
    for (const operation of ["backup", "restart", "doctor"]) {
      const response = await post({ operation });
      expect(response.status).toBe(403);
      await expect(response.json()).resolves.toMatchObject({ code: "reauth_required" });
    }
    expect(requests()).toEqual([]);
  });

  it("leaves one request for the agent and records who asked", async () => {
    writeState();
    const response = await post({ operation: "backup" });
    expect(response.status).toBe(202);
    const { id } = await response.json() as { id: string };
    expect(requests()).toEqual([`${id}.json`]);
    expect(JSON.parse(readFileSync(path.join(dir, "requests", `${id}.json`), "utf8"))).toMatchObject({ id, operation: "backup" });

    const view = await status();
    expect(view.operations).toEqual([expect.objectContaining({ id, operation: "backup", state: "pending", actorName: "Name of admin-1", via: "agent" })]);

    // The agent picks it up, then reports it done.
    rmSync(path.join(dir, "requests", `${id}.json`));
    writeState({ operations: [{ id, operation: "backup", state: "succeeded", startedAt: new Date().toISOString(), finishedAt: new Date().toISOString() }] });
    expect((await status()).operations[0]).toMatchObject({ id, state: "succeeded" });
  });

  it("refuses an operation outside the list and any extra parameter path", async () => {
    writeState();
    for (const body of [{ operation: "restore" }, { operation: "upgrade" }, { operation: "backup; reboot" }, { operation: ["backup"] }, {}]) {
      const response = await post(body);
      expect(response.status).toBe(400);
      await expect(response.json()).resolves.toMatchObject({ code: "unknown_operation" });
    }
    // Extra fields never reach the agent: the request line is rebuilt from the operation alone.
    expect((await post({ operation: "doctor", args: "--output /", command: "rm -rf /" })).status).toBe(202);
    const [file] = requests();
    expect(readFileSync(path.join(dir, "requests", file), "utf8")).not.toMatch(/args|command|output/);
  });

  it("refuses a second operation while one waits or runs", async () => {
    writeState();
    expect((await post({ operation: "doctor" })).status).toBe(202);
    const busy = await post({ operation: "restart" });
    expect(busy.status).toBe(409);
    await expect(busy.json()).resolves.toMatchObject({ code: "busy" });

    for (const file of requests()) rmSync(path.join(dir, "requests", file));
    writeState({ operations: [{ id: "0f8b7a52-6c1c-4e7e-9a34-2e1f0d9c8b7a", operation: "backup", state: "running" }] });
    expect((await post({ operation: "restart" })).status).toBe(409);

    // An update started with `sudo minddyctl update` shows only in its own status.
    writeState({ update: { from: "0.51.0", to: "0.52.0", state: "running", step: "pull", startedAt: new Date().toISOString(), finishedAt: null, error: null, archive: null } });
    expect((await post({ operation: "restart" })).status).toBe(409);
    expect(requests()).toEqual([]);
  });

  it("sends nothing without an agent that answers", async () => {
    const response = await post({ operation: "backup" });
    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toMatchObject({ code: "agent_unavailable" });
    writeState({ generatedAt: new Date(Date.now() - 10 * 60_000).toISOString() });
    expect((await post({ operation: "backup" })).status).toBe(409);
    expect(requests()).toEqual([]);
  });

  it("records an operation the desktop app runs, without writing a request", async () => {
    const response = await post({ operation: "restart", via: "desktop" });
    expect(response.status).toBe(202);
    expect(requests()).toEqual([]);
    expect((await status()).operations[0]).toMatchObject({ operation: "restart", via: "desktop", state: "sent" });
  });

  it("asks for an update only when the agent names a next release, and never through the desktop app", async () => {
    writeState({ nextRelease: null });
    const upToDate = await post({ operation: "update" });
    expect(upToDate.status).toBe(409);
    await expect(upToDate.json()).resolves.toMatchObject({ code: "up_to_date" });
    expect((await post({ operation: "update", via: "desktop" })).status).toBe(400);
    expect(requests()).toEqual([]);
    writeState({ nextRelease: "0.52.0" });
    const response = await post({ operation: "update" });
    expect(response.status).toBe(202);
    const { id } = await response.json();
    // The request carries no version: the agent updates to the release it named itself.
    expect(readFileSync(path.join(dir, "requests", `${id}.json`), "utf8")).toMatch(/^\{"id":"[0-9a-f-]{36}","operation":"update","requestedAt":"[^"]+"\}\n$/);
    expect((await status()).nextRelease).toBe("0.52.0");
  });

  it("shows the update minddyctl reports, with its step while it runs", async () => {
    writeState({
      nextRelease: "0.52.0",
      update: { from: "0.51.0", to: "0.52.0", state: "running", step: "migrate", startedAt: new Date().toISOString(), finishedAt: null, error: null, archive: "minddy-20261212.tar.gz.enc" },
    });
    expect((await status()).update).toMatchObject({ from: "0.51.0", to: "0.52.0", state: "running", step: "migrate", archive: "minddy-20261212.tar.gz.enc" });
  });

  it("runs nothing on minddy Cloud", async () => {
    h.edition.mockReturnValue("cloud");
    writeState();
    for (const via of [undefined, "desktop"]) {
      const response = await post({ operation: "backup", via });
      expect(response.status).toBe(409);
      await expect(response.json()).resolves.toMatchObject({ code: "cloud" });
    }
    expect(requests()).toEqual([]);
  });
});
