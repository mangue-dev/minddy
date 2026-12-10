import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

/**
 * MIN-1106: only the `mfa_enabled` flag turns 2FA on. A factor verified
 * without it (GoTrue allows that at AAL1) is an enrollment waiting for its
 * activation; once stale, it is deleted so the owner can enroll their own.
 */

type Factor = { id: string; status: string; updated_at: string };
let factors: Factor[] = [];
let appMetadata: Record<string, unknown> = {};
const deleteFactor = vi.fn(async ({ id }: { userId: string; id: string }) => {
  factors = factors.filter((f) => f.id !== id);
  return { error: null };
});

vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    auth: {
      admin: {
        getUserById: async () => ({ data: { user: { app_metadata: appMetadata } }, error: null }),
        mfa: {
          listFactors: async () => ({ data: { factors }, error: null }),
          deleteFactor,
        },
      },
    },
    from: () => ({
      select: () => ({ eq: () => ({ is: async () => ({ count: 0, error: null }) }) }),
    }),
  }),
}));

const { getMfaStatus, UNFINISHED_ENROLLMENT_MS } = await import("./mfa");

const ago = (ms: number) => new Date(Date.now() - ms).toISOString();

beforeEach(() => {
  factors = [];
  appMetadata = {};
  deleteFactor.mockClear();
});

describe("getMfaStatus", () => {
  it("does not report 2FA on for a factor verified without the flag", async () => {
    factors = [{ id: "f1", status: "verified", updated_at: ago(1000) }];
    expect(await getMfaStatus("user-1")).toMatchObject({ enabled: false, verifiedFactors: 1 });
    expect(deleteFactor).not.toHaveBeenCalled();
  });

  it("deletes an enrollment never activated", async () => {
    factors = [{ id: "f1", status: "verified", updated_at: ago(UNFINISHED_ENROLLMENT_MS + 1000) }];
    expect(await getMfaStatus("user-1")).toMatchObject({ enabled: false, verifiedFactors: 0 });
    expect(deleteFactor).toHaveBeenCalledWith({ userId: "user-1", id: "f1" });
  });

  it("keeps an activated factor, however old", async () => {
    appMetadata = { mfa_enabled: true };
    factors = [{ id: "f1", status: "verified", updated_at: ago(30 * 86_400_000) }];
    expect(await getMfaStatus("user-1")).toMatchObject({ enabled: true, verifiedFactors: 1 });
    expect(deleteFactor).not.toHaveBeenCalled();
  });
});
