import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const resolveFavicon = vi.fn();
vi.mock("@/lib/server/favicon", () => ({ resolveFavicon: (url: string) => resolveFavicon(url) }));
vi.mock("@/lib/server/session-rate-limit", () => ({ checkSessionRateLimit: () => ({ allowed: true }) }));

const { GET } = await import("@/app/api/markdown-link-icon/route");

const request = (query: string) => new NextRequest(`https://minddy.test/api/markdown-link-icon?${query}`);

describe("the link icon proxy", () => {
  beforeEach(() => {
    resolveFavicon.mockReset();
  });

  it("serves the site's favicon", async () => {
    resolveFavicon.mockResolvedValue({ bytes: Buffer.from([1, 2]), contentType: "image/png" });
    const response = await GET(request("url=https%3A%2F%2Facme.io&fallback=none"));
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/png");
  });

  it("draws the globe when a site has no favicon", async () => {
    resolveFavicon.mockImplementation(async () => { throw new Error("notFound"); });
    const response = await GET(request("url=https%3A%2F%2Facme.io"));
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("image/svg+xml");
  });

  it("answers 404 instead of the globe when the figure has its own fallback", async () => {
    resolveFavicon.mockImplementation(async () => { throw new Error("notFound"); });
    const missing = await GET(request("url=https%3A%2F%2Facme.io&fallback=none"));
    expect(missing.status).toBe(404);
    const empty = await GET(request("fallback=none"));
    expect(empty.status).toBe(404);
  });

  // MIN-1106: anyone could have the server fetch any page through this route.
  it("asks a site for its icon from its origin only", async () => {
    resolveFavicon.mockResolvedValue({ bytes: Buffer.from([1]), contentType: "image/png" });
    for (const url of ["https://acme.io/admin?token=1", "https://acme.io/#x", "https://u:p@acme.io", "ftp://acme.io"]) {
      const response = await GET(request(`url=${encodeURIComponent(url)}&fallback=none`));
      expect(response.status).toBe(404);
    }
    expect(resolveFavicon).not.toHaveBeenCalled();
    await GET(request(`url=${encodeURIComponent("https://acme.io/")}`));
    expect(resolveFavicon).toHaveBeenCalledWith("https://acme.io");
  });
});
