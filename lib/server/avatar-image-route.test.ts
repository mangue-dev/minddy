import { NextRequest } from "next/server";
import { beforeEach, expect, it, vi } from "vitest";

const lookup = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: lookup }) }) }),
    storage: {
      from: () => ({
        getPublicUrl: (path: string) => ({ data: { publicUrl: `https://storage.example/${path}` } }),
      }),
    },
  }),
}));

import { GET } from "@/app/api/avatars/[userId]/route";

const USER_ID = "123e4567-e89b-12d3-a456-426614174000";
const get = (userId = USER_ID) =>
  GET(new NextRequest(`https://minddy.example/api/avatars/${userId}?v=1`), {
    params: Promise.resolve({ userId }),
  });

beforeEach(() => { vi.spyOn(console, "error").mockImplementation(() => {}); });

it("redirects to the stored image", async () => {
  lookup.mockResolvedValue({ data: { image_path: `users/${USER_ID}.webp` }, error: null });
  const response = await get();
  expect(response.status).toBe(302);
  expect(response.headers.get("location")).toBe(`https://storage.example/users/${USER_ID}.webp?v=1`);
  expect(response.headers.get("cache-control")).toBe("public, max-age=3600");
});

it("tells a failed lookup from a missing avatar, and caches neither", async () => {
  lookup.mockResolvedValue({ data: null, error: { message: "connection lost" } });
  const unavailable = await get();
  lookup.mockResolvedValue({ data: null, error: null });
  const missing = await get();
  const invalid = await get("not-a-user-id");
  expect([unavailable.status, missing.status, invalid.status]).toEqual([503, 404, 404]);
  for (const response of [unavailable, missing, invalid]) {
    expect(response.headers.get("cache-control")).toBe("no-store");
  }
});
