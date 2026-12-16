import { Readable } from "node:stream";
import sharp from "sharp";
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The hover card of a Markdown link makes the server read a page someone else
 * wrote the link to. The same guards as link resources apply (MIN-184,
 * MIN-336): the request goes through `safeFetch`, mocked here at
 * `pinnedRequest` so DNS resolution, redirects and byte caps still run.
 */

const lookup = vi.hoisted(() => vi.fn());
const pinnedRequest = vi.hoisted(() => vi.fn());
vi.mock("node:dns/promises", () => ({ lookup }));
vi.mock("server-only", () => ({}));
vi.mock("./pinned-request", () => ({ pinnedRequest }));

const { LinkCardUrlError, resolveLinkCard } = await import("./link-card");

function response(body: string | Buffer, headers: Record<string, string>, status = 200) {
  const stream = Readable.from([Buffer.from(body as never)]);
  return { status, headers: new Headers(headers), stream, destroy: () => stream.destroy() };
}

function serve(routes: Record<string, () => ReturnType<typeof response>>) {
  pinnedRequest.mockImplementation(async (url: URL) => {
    const route = routes[url.toString()];
    return route ? route() : response("", {}, 404);
  });
}

beforeEach(() => {
  pinnedRequest.mockReset();
  lookup.mockReset();
  lookup.mockResolvedValue([{ address: "93.184.216.34" }]);
});

describe("resolveLinkCard", () => {
  it("describes a page and re-encodes its social image as WebP", async () => {
    const png = await sharp({
      create: { width: 1200, height: 630, channels: 3, background: { r: 20, g: 120, b: 200 } },
    }).png().toBuffer();
    serve({
      "https://example.com/post": () => response(
        `<html><head><title>Post</title>
          <meta property="og:description" content="A short summary.">
          <meta property="og:site_name" content="Example">
          <meta property="og:image" content="/og.png"></head></html>`,
        { "content-type": "text/html; charset=utf-8" },
      ),
      "https://example.com/og.png": () => response(png, { "content-type": "image/png" }),
    });

    const card = await resolveLinkCard(new URL("https://example.com/post"));
    expect(card).toMatchObject({
      url: "https://example.com/post",
      title: "Post",
      description: "A short summary.",
      site_name: "Example",
      favicon: `/api/markdown-link-icon?url=${encodeURIComponent("https://example.com")}`,
    });
    expect(card.image).toMatch(/^data:image\/webp;base64,/);
    const decoded = await sharp(Buffer.from(card.image!.split(",")[1], "base64")).metadata();
    expect(decoded.width).toBeLessThanOrEqual(640);
  });

  it("drops an image that is not a raster image, whatever its declared type", async () => {
    serve({
      "https://example.com/": () => response(
        `<meta property="og:title" content="Home"><meta property="og:image" content="/og.png">`,
        { "content-type": "text/html" },
      ),
      "https://example.com/og.png": () => response("<svg xmlns='http://www.w3.org/2000/svg'/>", { "content-type": "image/png" }),
    });
    const card = await resolveLinkCard(new URL("https://example.com/"));
    expect(card.title).toBe("Home");
    expect(card.image).toBeNull();
  });

  it("refuses a private address without making a request", async () => {
    await expect(resolveLinkCard(new URL("http://192.168.1.50/admin"))).rejects.toBeInstanceOf(LinkCardUrlError);
    expect(pinnedRequest).not.toHaveBeenCalled();
  });

  it("never requests a link that could spend a token or act", async () => {
    const card = await resolveLinkCard(new URL("https://app.example.com/login?token=abc"));
    expect(card.title).toBeNull();
    expect(pinnedRequest).not.toHaveBeenCalled();
  });

  it("gives an empty card for a file that is not HTML", async () => {
    serve({
      "https://example.com/report.pdf": () => response("%PDF-1.7 <title>no</title>", { "content-type": "application/pdf" }),
    });
    const card = await resolveLinkCard(new URL("https://example.com/report.pdf"));
    expect(card).toMatchObject({ title: null, description: null, image: null });
  });

  it("gives an empty card when the site does not answer", async () => {
    pinnedRequest.mockRejectedValue(new Error("ECONNREFUSED"));
    const card = await resolveLinkCard(new URL("https://down.example.com/"));
    expect(card).toMatchObject({ url: "https://down.example.com/", title: null, image: null });
  });
});
