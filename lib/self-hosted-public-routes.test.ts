import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

import { PUBLIC_ROUTES, publicRouteVariants } from "@/lib/public-routes";
import { selfHostedPublicRedirect } from "@/lib/self-hosted-public-routes";

vi.mock("@supabase/ssr", () => ({
  createServerClient: () => ({
    auth: { getSession: async () => ({ data: { session: null }, error: null }) },
  }),
}));

const { proxy } = await import("@/proxy");

const HOST = "minddy.example.test";
const request = (path: string) =>
  new NextRequest(`https://${HOST}${path}`, { headers: { host: HOST } });

describe("selfHostedPublicRedirect (MIN-1158)", () => {
  it("opens the app at the root and every other page of minddy's site on www.minddy.app", () => {
    expect(selfHostedPublicRedirect("/")).toBe("/home");
    expect(selfHostedPublicRedirect("/fr")).toBe("/home");
    expect(selfHostedPublicRedirect("/pricing", "?period=yearly")).toBe("https://www.minddy.app/pricing?period=yearly");
    expect(selfHostedPublicRedirect("/fr/tarifs")).toBe("https://www.minddy.app/fr/tarifs");
    expect(selfHostedPublicRedirect("/terms")).toBe("https://www.minddy.app/terms");
    expect(selfHostedPublicRedirect("/index.md")).toBe("https://www.minddy.app/index.md");
    expect(selfHostedPublicRedirect("/pricing.md")).toBe("https://www.minddy.app/pricing.md");
    expect(selfHostedPublicRedirect("/blog")).toBe("https://www.minddy.app/blog");
    expect(selfHostedPublicRedirect("/blog/is-github-issues-enough.md")).toBe("https://www.minddy.app/blog/is-github-issues-enough.md");
  });

  it("covers every registered public page except the documentation", () => {
    for (const route of PUBLIC_ROUTES) {
      for (const { path } of publicRouteVariants(route)) {
        const target = selfHostedPublicRedirect(path);
        if (route.key === "documentation") expect(target, path).toBeNull();
        else expect(target, path).not.toBeNull();
      }
    }
  });

  it("leaves the app, sign-in and shared capabilities alone", () => {
    for (const path of ["/home", "/login", "/signup", "/f/board", "/p/page", "/admin", "/api/health"]) {
      expect(selfHostedPublicRedirect(path), path).toBeNull();
    }
  });
});

describe("proxy on a self-hosted instance", () => {
  beforeEach(() => {
    vi.stubEnv("MINDDY_EDITION", "self-hosted");
    vi.stubEnv("MINDDY_PUBLIC_APP_URL", `https://${HOST}`);
    vi.stubEnv("MINDDY_PUBLIC_SUPABASE_URL", "https://project.supabase.co");
    vi.stubEnv("MINDDY_PUBLIC_SUPABASE_ANON_KEY", "anon-key");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("never serves the Cloud landing, pricing or terms", async () => {
    expect((await proxy(request("/"))).headers.get("location")).toBe(`https://${HOST}/home`);
    expect((await proxy(request("/pricing"))).headers.get("location")).toBe("https://www.minddy.app/pricing");
    expect((await proxy(request("/terms"))).headers.get("location")).toBe("https://www.minddy.app/terms");
  });

  it("keeps serving the documentation", async () => {
    const response = await proxy(request("/docs"));
    expect(response.headers.get("location")).toBeNull();
  });
});
