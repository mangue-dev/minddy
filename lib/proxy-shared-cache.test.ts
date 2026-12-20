import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { sharedCacheOverrides } from "@/lib/shared-cache";

/**
 * MIN-654: behind Cloudflare the proxy runs after the cache, and the cache
 * ignores `Vary`. Every answer the proxy decides for one visitor must say so,
 * or the first visitor's answer becomes everyone's. The real proxy runs; only
 * `@supabase/ssr`, its network boundary, is mocked.
 */

let session: { user: { id: string }; access_token?: string } | null = null;

vi.mock("@supabase/ssr", () => ({
  createServerClient: () => ({
    auth: { getSession: async () => ({ data: { session }, error: null }) },
  }),
}));

const { proxy } = await import("@/proxy");

const HOST = "www.minddy.app";

function request(pathname: string, headers: Record<string, string> = {}): NextRequest {
  return new NextRequest(`https://${HOST}${pathname}`, { headers: { host: HOST, ...headers } });
}

beforeEach(() => {
  vi.stubEnv("MINDDY_EDITION", "cloud");
  vi.stubEnv("MINDDY_PUBLIC_SUPABASE_URL", "https://project.supabase.co");
  vi.stubEnv("MINDDY_PUBLIC_SUPABASE_ANON_KEY", "anon-key");
  session = null;
});

describe("per-visitor answers stay out of a shared cache", () => {
  it.each([
    ["a French visitor on /", "/", { "accept-language": "fr-FR,fr;q=0.9" }],
    ["a language cookie on /", "/", { cookie: "NEXT_LOCALE=de" }],
    ["a German reader on /docs", "/docs", { "accept-language": "de" }],
  ])("keeps the language redirect of %s private", async (_case, pathname, headers) => {
    const response = await proxy(request(pathname, headers));
    expect(response.status).toBe(307);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(response.headers.get("cdn-cache-control")).toBe("no-store");
  });

  it("keeps the redirect of a signed-in visitor to the app private", async () => {
    session = { user: { id: "u1" } };
    const response = await proxy(request("/"));
    expect(new URL(response.headers.get("location")!).pathname).toBe("/home");
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });

  it.each(["/", "/docs"])("keeps the English page of %s out of a generic CDN", async (pathname) => {
    const response = await proxy(request(pathname));
    expect(response.headers.get("location")).toBeNull();
    expect(response.headers.get("cdn-cache-control")).toBe("no-store");
  });

  it.each([
    ["Markdown asked by an agent", { accept: "text/markdown" }],
    ["a React Server Component request", { rsc: "1" }],
  ])("keeps %s on a page URL out of a generic CDN", async (_case, headers) => {
    const response = await proxy(request("/pricing", headers));
    expect(response.headers.get("cdn-cache-control")).toBe("no-store");
  });

  it.each(["/pricing", "/fr", "/fr/tarifs", "/docs/numo"])("leaves %s cacheable for every visitor", async (pathname) => {
    const response = await proxy(request(pathname, { "accept-language": "fr-FR", cookie: "NEXT_LOCALE=fr" }));
    expect(response.headers.get("location")).toBeNull();
    expect(response.headers.get("cdn-cache-control")).toBeNull();
  });
});

describe("sharedCacheOverrides", () => {
  const base = { pathname: "/pricing", searchParams: new URLSearchParams(), headers: new Headers(), prefersMarkdown: false };

  it("keeps a permanent redirect cacheable: it is the same for everyone", () => {
    expect(sharedCacheOverrides(base, 308)).toBeNull();
  });

  it("serves the .md URLs to everyone", () => {
    expect(sharedCacheOverrides({ ...base, pathname: "/pricing.md", prefersMarkdown: true }, 200)).toBeNull();
  });

  it("keeps a page asked with an _rsc key out of a generic CDN", () => {
    const searchParams = new URLSearchParams("_rsc=abc");
    expect(sharedCacheOverrides({ ...base, searchParams }, 200)).toEqual({ "CDN-Cache-Control": "no-store" });
  });
});
