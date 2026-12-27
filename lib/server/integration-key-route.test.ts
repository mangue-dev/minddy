import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";

const auth = vi.fn();
const access = vi.fn();
const regenerate = vi.fn();

vi.mock("@/lib/server/api-auth", () => ({ getAuthedUser: () => auth() }));
vi.mock("next-intl/server", () => ({ getTranslations: async () => (key: string) => key }));
vi.mock("@/lib/server/project-access", () => ({ getProjectAccess: (...args: unknown[]) => access(...args) }));
vi.mock("@/lib/server/integrations", () => ({ regenerateIntegrationKey: (...args: unknown[]) => regenerate(...args) }));

const { POST } = await import("@/app/api/projects/[id]/integrations/[integrationId]/key/route");
const post = () => POST(
  new NextRequest("http://localhost/api/projects/p1/integrations/i1/key", { method: "POST" }),
  { params: Promise.resolve({ id: "p1", integrationId: "i1" }) },
);

beforeEach(() => {
  auth.mockReset().mockResolvedValue({ ok: true, user: { id: "user-1" } });
  access.mockReset().mockResolvedValue({ canWrite: true, isOwner: true });
  regenerate.mockReset().mockResolvedValue({ ok: true, integration: { id: "i1" }, key: "mdy_new" });
});

describe("POST /api/projects/[id]/integrations/[integrationId]/key", () => {
  it("returns the new key to the owner", async () => {
    const response = await post();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ integration: { id: "i1" }, key: "mdy_new" });
    expect(access).toHaveBeenCalledWith("user-1", "p1");
    expect(regenerate).toHaveBeenCalledWith({ projectId: "p1", integrationId: "i1" });
  });

  it.each([
    ["a person outside the project", null, 404],
    ["a member who is not the owner", { canWrite: true, isOwner: false }, 403],
  ])("refuses %s before touching the key", async (_who, granted, status) => {
    access.mockResolvedValue(granted);
    expect((await post()).status).toBe(status);
    expect(regenerate).not.toHaveBeenCalled();
  });

  it("refuses a signed-out request before touching the key", async () => {
    auth.mockResolvedValue({ ok: false, response: NextResponse.json({}, { status: 401 }) });
    expect((await post()).status).toBe(401);
    expect(regenerate).not.toHaveBeenCalled();
  });

  it("reports an integration that is revoked or missing", async () => {
    regenerate.mockResolvedValue({ ok: false, status: 404, errorKey: "integrationNotFound" });
    const response = await post();
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "integrationNotFound" });
  });
});
