import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

/**
 * The "Set up your instance" step (MIN-1167): offered to the administrators
 * of a self-hosted instance only, and closed for all of them by the first
 * one who finishes or puts it off.
 */

vi.mock("server-only", () => ({}));

const { getAuthedUser, getAdminAccess, getAppConfigValue, insertAppConfigValueIfAbsent } = vi.hoisted(() => ({
  getAuthedUser: vi.fn(),
  getAdminAccess: vi.fn(),
  getAppConfigValue: vi.fn(),
  insertAppConfigValueIfAbsent: vi.fn(),
}));

vi.mock("@/lib/server/api-auth", () => ({ getAuthedUser }));
vi.mock("@/lib/server/admin", () => ({ getAdminAccess }));
vi.mock("@/lib/server/app-config", () => ({ getAppConfigValue, insertAppConfigValueIfAbsent }));

const { GET, POST } = await import("@/app/api/me/instance-setup/route");
const { INSTANCE_SETUP_CONFIG_KEY } = await import("@/lib/server/instance-setup");

const request = (method: "GET" | "POST") =>
  new NextRequest("http://localhost/api/me/instance-setup", { method });

async function step(): Promise<unknown> {
  const res = await GET(request("GET"));
  expect(res.status).toBe(200);
  return ((await res.json()) as { step: unknown }).step;
}

beforeEach(() => {
  vi.stubEnv("MINDDY_EDITION", "self-hosted");
  getAuthedUser.mockReset().mockResolvedValue({ ok: true, user: { id: "admin-1" }, claims: {} });
  getAdminAccess.mockReset().mockResolvedValue("admin");
  getAppConfigValue.mockReset().mockResolvedValue(null);
  insertAppConfigValueIfAbsent.mockReset().mockResolvedValue(undefined);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("GET /api/me/instance-setup", () => {
  it("offers the step to an administrator of an instance not set up yet", async () => {
    expect(await step()).toBe("pending");
  });

  it("reports it closed once an administrator closed it", async () => {
    getAppConfigValue.mockResolvedValue("2026-12-15T08:00:00.000Z");
    expect(await step()).toBe("done");
    expect(getAppConfigValue).toHaveBeenCalledWith(INSTANCE_SETUP_CONFIG_KEY);
  });

  it("offers it to an administrator who still has to enable two-factor authentication", async () => {
    getAdminAccess.mockResolvedValue("needsTwoFactor");
    expect(await step()).toBe("pending");
  });

  it("does not concern a member who is not an administrator", async () => {
    getAdminAccess.mockResolvedValue("none");
    expect(await step()).toBeNull();
    expect(getAppConfigValue).not.toHaveBeenCalled();
  });

  it("does not exist on minddy Cloud", async () => {
    vi.stubEnv("MINDDY_EDITION", "cloud");
    expect(await step()).toBeNull();
    expect(getAdminAccess).not.toHaveBeenCalled();
  });
});

describe("POST /api/me/instance-setup", () => {
  it("closes the step for the whole instance", async () => {
    const res = await POST(request("POST"));
    expect(res.status).toBe(200);
    expect(insertAppConfigValueIfAbsent).toHaveBeenCalledWith(INSTANCE_SETUP_CONFIG_KEY, expect.any(String));
  });

  it("keeps the first stamp when the step is already closed", async () => {
    getAppConfigValue.mockResolvedValue("2026-12-15T08:00:00.000Z");
    expect((await POST(request("POST"))).status).toBe(200);
    expect(insertAppConfigValueIfAbsent).not.toHaveBeenCalled();
  });

  it("refuses a member who is not an administrator", async () => {
    getAdminAccess.mockResolvedValue("none");
    expect((await POST(request("POST"))).status).toBe(403);
    expect(insertAppConfigValueIfAbsent).not.toHaveBeenCalled();
  });

  it("refuses on minddy Cloud", async () => {
    vi.stubEnv("MINDDY_EDITION", "cloud");
    expect((await POST(request("POST"))).status).toBe(403);
  });
});
