import { describe, expect, it } from "vitest";
import nextConfig, {
  PRIVATE_API_NO_STORE_SOURCE,
  STATIC_ASSET_CACHE_CONTROL,
  STATIC_ASSET_SOURCES,
  isPrivateApiNoStorePath,
} from "../next.config.mjs";

describe("private API cache policy", () => {
  it("covers the scratchpad and other dynamic user-data surfaces", () => {
    for (const path of [
      "/api/me/scratchpad",
      "/api/projects/project-id/pages/page-id",
      "/api/issues/issue-id",
      "/api/objectives/objective-id",
      "/api/account/agent-preferences",
      "/api/oauth/token",
      "/api/mcp",
    ]) {
      expect(isPrivateApiNoStorePath(path), path).toBe(true);
    }
  });

  it("preserves the explicit public caches", () => {
    expect(isPrivateApiNoStorePath("/api/avatars/user-id")).toBe(false);
    expect(isPrivateApiNoStorePath("/api/changelog")).toBe(false);
    expect(isPrivateApiNoStorePath("/api/changelog-private")).toBe(true);
    expect(
      isPrivateApiNoStorePath("/api/self-hosting/email-templates/invite")
    ).toBe(false);
  });

  it("sets browser and CDN no-store headers at the router boundary", async () => {
    const entry = (await nextConfig.headers!()).find(
      (candidate) => candidate.source === PRIVATE_API_NO_STORE_SOURCE
    );
    expect(entry).toBeDefined();
    expect(Object.fromEntries(entry!.headers.map(({ key, value }) => [key, value])))
      .toMatchObject({
        "Cache-Control": "private, no-store",
        "CDN-Cache-Control": "no-store",
        "Vercel-CDN-Cache-Control": "no-store",
        Pragma: "no-cache",
      });
  });

  it("keeps every React Server Component answer out of a generic CDN, Next's _rsc redirect included", async () => {
    const entry = (await nextConfig.headers!()).find(
      (candidate) => candidate.has?.some((condition) => condition.type === "header" && condition.key === "rsc"),
    );
    expect(entry?.source).toBe("/:path*");
    expect(entry?.headers).toEqual([{ key: "CDN-Cache-Control", value: "no-store" }]);
  });

  it("lets browsers keep the unhashed manual and landing images", async () => {
    const entries = await nextConfig.headers!();
    for (const source of STATIC_ASSET_SOURCES) {
      const entry = entries.find((candidate) => candidate.source === source);
      expect(entry, source).toBeDefined();
      expect(entry!.headers).toEqual([{ key: "Cache-Control", value: STATIC_ASSET_CACHE_CONTROL }]);
    }
    // Private API responses never match these sources.
    expect(STATIC_ASSET_SOURCES.some((source) => source.startsWith("/api"))).toBe(false);
  });
});
