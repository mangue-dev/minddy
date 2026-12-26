import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const rpc = vi.fn();
const sessionInsert = vi.fn();

vi.mock("@/lib/server/api-auth", () => ({
  getAuthedUser: async () => ({
    ok: true,
    user: { id: "owner-1" },
    supabase: { from: () => ({ insert: sessionInsert }) },
  }),
  getAuthedUserWithRlsReads: vi.fn(),
}));
vi.mock("@/lib/supabase-service", () => ({ getServiceClient: () => ({ rpc }) }));
vi.mock("@/lib/server/entitlements", () => ({
  canUseSmartAssign: async () => true,
  ensureProjectLimit: async () => {},
  getProjectLimit: async () => 3,
}));
vi.mock("@/lib/server/project-content", () => ({
  encodeProject: async (project: Record<string, unknown>) => ({
    ...project, encrypted_content: null, encryption_version: 0,
  }),
  decodeProject: async (project: unknown) => project,
  projectForClient: (project: unknown) => project,
}));
vi.mock("@/lib/server/categories", () => ({ seedDefaultCategories: vi.fn(async () => {}) }));
vi.mock("next-intl/server", () => ({ getTranslations: async () => (key: string) => key, getLocale: async () => "en" }));

const { POST } = await import("@/app/api/projects/route");

function create(): Promise<Response> {
  return POST(new NextRequest("https://www.minddy.app/api/projects", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name: "Atlas", key: "ATL" }),
  })) as unknown as Promise<Response>;
}

beforeEach(() => {
  rpc.mockReset();
  sessionInsert.mockReset();
});

describe("POST /api/projects (MIN-1106)", () => {
  it("creates through the guarded function with the owner's limit, never a session insert", async () => {
    rpc.mockResolvedValue({ data: { id: "p1", owner_id: "owner-1", key: "ATL" }, error: null });
    const response = await create();
    expect(response.status).toBe(201);
    expect(sessionInsert).not.toHaveBeenCalled();
    expect(rpc).toHaveBeenCalledWith("create_project_guarded", expect.objectContaining({
      p_owner_id: "owner-1",
      p_project_limit: 3,
      p_project: expect.objectContaining({ name: "Atlas", key: "ATL" }),
    }));
    expect(rpc.mock.calls[0]![1].p_project).not.toHaveProperty("owner_id");
  });

  it("answers the plan refusal the function raises under its lock", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "P0001", message: "project_limit_reached" } });
    const response = await create();
    expect(response.status).toBe(403);
  });
});
