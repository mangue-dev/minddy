import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "@/proxy";

beforeEach(() => {
  vi.stubEnv("MINDDY_PUBLIC_APP_URL", "https://tickets.example.test");
  vi.stubEnv("MINDDY_PUBLIC_SUPABASE_URL", "https://project.supabase.co");
  vi.stubEnv("MINDDY_PUBLIC_SUPABASE_ANON_KEY", "anon-key");
  vi.stubGlobal("fetch", vi.fn(() => { throw new Error("Unexpected network request"); }));
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

function request(host: string, path: string) {
  return new NextRequest(`https://${host}${path}`, { headers: { host } });
}

describe("application host routing", () => {
  it.each(["/docs", "/fr/documentation/first-project", "/de/dokumentation/create-a-database", "/pt-br/documentacao/restore-and-roll-back"])(
    "serves official documentation at %s anonymously without reading Supabase",
    async path => {
      const response = await proxy(request("tickets.example.test", path));
      expect(response.status).toBe(200);
      expect(response.headers.get("x-middleware-request-x-minddy-public")).toBe("1");
      expect(response.headers.get("x-robots-tag")).toBeNull();
      expect(fetch).not.toHaveBeenCalled();
    },
  );

  it("keeps a preview server's pages out of search indexes", async () => {
    vi.stubEnv("MINDDY_APP_ENV", "preview");
    const response = await proxy(request("tickets.example.test", "/docs"));
    expect(response.status).toBe(200);
    expect(response.headers.get("x-robots-tag")).toBe("noindex, nofollow");
  });

  it.each(["/", "/f/board-token", "/share/view-token", "/p/page-token"])(
    "rejects an unconfigured host at %s without a database lookup or rewrite",
    async (path) => {
      const response = await proxy(request("feedback.example.test", path));
      expect(response.status).toBe(404);
      expect(response.headers.get("x-middleware-rewrite")).toBeNull();
      expect(response.headers.get("cache-control")).toBe("private, no-store");
      expect(fetch).not.toHaveBeenCalled();
    },
  );

  it.each(["tickets.example.test", "www.minddy.app", "feedback.minddy.app"])(
    "serves public token paths on application host %s without a rewrite",
    async (host) => {
      for (const path of ["/f/board-token", "/share/view-token", "/p/page-token"]) {
        const response = await proxy(request(host, path));
        expect(response.status).toBe(200);
        expect(response.headers.get("x-middleware-rewrite")).toBeNull();
        expect(response.headers.get("x-robots-tag")).toBe("noindex");
      }
      expect(fetch).not.toHaveBeenCalled();
    },
  );
});
