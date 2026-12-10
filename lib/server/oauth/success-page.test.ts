import { beforeEach, describe, expect, it, vi } from "vitest";
import { sha256Hex } from "./crypto";

const state = vi.hoisted(() => ({
  user: { id: "user-1" } as { id: string } | null,
  codes: [] as Array<Record<string, unknown>>,
}));

vi.mock("server-only", () => ({}));
vi.mock("next-intl/server", () => ({ getTranslations: async () => (key: string) => key }));
vi.mock("@/lib/app-metadata", () => ({ appPageMetadata: async () => ({}) }));
vi.mock("@/components/oauth/success-card", () => ({ OAuthSuccessCard: () => null }));
vi.mock("@/lib/server/oauth/clients", () => ({
  getClient: async (id: string | null) => id === "mdyc_evil"
    ? { client_id: "mdyc_evil", client_name: "Evil", redirect_uris: ["https://evil.example/cb"] }
    : null,
}));
vi.mock("@/lib/supabase-server", () => ({
  createServerSupabase: async () => ({ auth: { getUser: async () => ({ data: { user: state.user } }) } }),
}));
vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => {
    const filters: Array<[string, unknown]> = [];
    const query = {
      select: () => query,
      eq: (column: string, value: unknown) => (filters.push([column, value]), query),
      is: (column: string, value: unknown) => (filters.push([column, value]), query),
      gt: () => query,
      maybeSingle: async () => ({
        data: state.codes.find((row) => filters.every(([column, value]) => row[column] === value)) ?? null,
        error: null,
      }),
    };
    return { from: () => query };
  },
}));

const { default: OAuthSuccessPage } = await import("@/app/(auth)/oauth/success/page");
const { OAuthSuccessCard } = await import("@/components/oauth/success-card");

function render(continueUrl: string) {
  return OAuthSuccessPage({
    searchParams: Promise.resolve({ client_id: "mdyc_evil", continue: continueUrl }),
  });
}

beforeEach(() => {
  state.user = { id: "user-1" };
  state.codes = [];
});

// A client anyone registers must not make this page an open redirect (MIN-1106).
describe("/oauth/success", () => {
  it("refuses a crafted link whose code was never issued to the reader", async () => {
    const page = await render("https://evil.example/cb?code=mdyac_forged");
    expect(page.type).not.toBe(OAuthSuccessCard);
  });

  it("refuses a code issued to another user", async () => {
    state.codes = [{ code_hash: sha256Hex("mdyac_real"), client_id: "mdyc_evil", user_id: "user-2",
      used_at: null, redirect_uri: "https://evil.example/cb", resource: null, encrypted_content: null }];
    const page = await render("https://evil.example/cb?code=mdyac_real");
    expect(page.type).not.toBe(OAuthSuccessCard);
  });

  it("follows the callback of a code just issued to the reader", async () => {
    state.codes = [{ code_hash: sha256Hex("mdyac_real"), client_id: "mdyc_evil", user_id: "user-1",
      used_at: null, redirect_uri: "https://evil.example/cb", resource: null, encrypted_content: null }];
    const page = await render("https://evil.example/cb?code=mdyac_real&state=s");
    expect(page.type).toBe(OAuthSuccessCard);
  });
});
