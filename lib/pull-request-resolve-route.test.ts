import { beforeEach, expect, it, vi } from "vitest";
import type { NextRequest } from "next/server";

const h = vi.hoisted(() => ({ visible: vi.fn(), find: vi.fn(), user: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/api-auth", () => ({ getAuthedUser: h.user }));
vi.mock("@/lib/server/agent/pull-requests", () => ({
  listVisibleRepos: h.visible,
  findPullRequestByNumber: h.find,
  repoSyncKey: (provider: string, name: string) => `${provider}:${name}`,
}));

import { POST } from "../app/api/pull-requests/resolve/route";

const post = (urls: unknown) => POST(new Request("https://minddy.test/api/pull-requests/resolve", {
  method: "POST", body: JSON.stringify({ urls }),
}) as NextRequest);

beforeEach(() => {
  vi.clearAllMocks();
  h.user.mockResolvedValue({ ok: true, user: { id: "user" }, supabase: {} });
  h.visible.mockResolvedValue([{ provider: "github", repoFullName: "Acme/web" }]);
  h.find.mockResolvedValue({ id: "pr", state: "merged" });
});

it("never looks up a pull request outside the viewer's repositories", async () => {
  const response = await post(["https://github.com/acme/web/pull/3", "https://github.com/other/secret/pull/3"]);
  expect(await response.json()).toEqual({ prIds: ["pr", null], states: ["merged", null] });
  expect(h.find).toHaveBeenCalledTimes(1);
  expect(h.find).toHaveBeenCalledWith({ provider: "github", repoFullName: "Acme/web", number: 3 });
});

it("refuses an oversized batch", async () => {
  expect((await post(Array(51).fill("https://github.com/acme/web/pull/3"))).status).toBe(400);
});
