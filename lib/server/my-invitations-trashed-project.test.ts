import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

type Row = Record<string, unknown>;
let invitations: Row[] = [];
let projects: Row[] = [];

function query(rows: () => Row[]) {
  const filters: ((row: Row) => boolean)[] = [];
  const chain = {
    select: () => chain,
    eq: (column: string, value: unknown) => (filters.push((row) => row[column] === value), chain),
    is: (column: string, value: unknown) => (filters.push((row) => (row[column] ?? null) === value), chain),
    in: (column: string, values: unknown[]) => (filters.push((row) => values.includes(row[column])), chain),
    gt: () => chain,
    order: () => chain,
    then: (resolve: (value: unknown) => unknown) =>
      Promise.resolve({ data: rows().filter((row) => filters.every((f) => f(row))), error: null }).then(resolve),
  };
  return chain;
}

vi.mock("@/lib/server/api-auth", () => ({
  getAuthedUser: async () => ({ ok: true, user: { id: "guest" } }),
}));
vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    from: (name: string) => query(() => (name === "projects" ? projects : invitations)),
  }),
}));
vi.mock("@/lib/server/members", () => ({ claimPendingInvitationsLate: async () => false }));
vi.mock("@/lib/server/auth-users", () => ({
  fetchAuthUsersById: async () => new Map(),
  toNamed: () => ({ email: null }),
}));
vi.mock("@/lib/server/avatar-seeds", () => ({ fetchAvatarSeeds: async () => new Map() }));
vi.mock("@/lib/server/project-content", () => ({
  decodeProjectName: async (project: Row) => project.name,
}));
vi.mock("@/lib/server/invitation-response", () => ({ respondToInvitation: vi.fn() }));
vi.mock("next-intl/server", () => ({ getTranslations: async () => (key: string) => key }));

const { GET } = await import("@/app/api/projects/invitations/route");

beforeEach(() => {
  projects = [
    { id: "live", name: "Live", key: "LIV", deleted_at: null },
    { id: "trashed", name: "Trashed", key: "TRA", deleted_at: "2026-12-01T00:00:00Z" },
  ];
  invitations = [
    { id: "a", project_id: "live", invited_by: "owner", invited_user_id: "guest", status: "pending", created_at: "2026-12-02" },
    { id: "b", project_id: "trashed", invited_by: "owner", invited_user_id: "guest", status: "pending", created_at: "2026-12-02" },
  ];
});

describe("GET /api/projects/invitations (MIN-1106)", () => {
  it("does not list an invitation to a project in the trash", async () => {
    const response = await GET(new NextRequest("https://www.minddy.app/api/projects/invitations"));
    const body = (await response.json()) as Array<{ id: string }>;
    expect(body.map((row) => row.id)).toEqual(["a"]);
  });
});
