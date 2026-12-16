import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { decodeHtmlEntities, isSensitiveLinkUrl, parseLinkCardMeta } = await import("./link-card-meta");

const PAGE = "https://example.com/blog/post";

function page(head: string): string {
  return `<!doctype html><html><head>${head}</head><body><p>Body</p></body></html>`;
}

describe("parseLinkCardMeta", () => {
  it("reads the Open Graph tags", () => {
    const meta = parseLinkCardMeta(page(`
      <title>Fallback title</title>
      <meta property="og:title" content="Launch notes">
      <meta property="og:description" content="What shipped this week.">
      <meta property="og:site_name" content="Example">
      <meta property="og:image" content="https://cdn.example.com/card.png">
    `), PAGE);
    expect(meta).toEqual({
      title: "Launch notes",
      description: "What shipped this week.",
      image: "https://cdn.example.com/card.png",
      siteName: "Example",
    });
  });

  it("falls back to the Twitter card when Open Graph is missing", () => {
    const meta = parseLinkCardMeta(page(`
      <title>Fallback title</title>
      <meta name="twitter:title" content="From the card">
      <meta name="twitter:description" content="Card description">
      <meta name="twitter:image" content="/images/card.jpg">
    `), PAGE);
    expect(meta.title).toBe("From the card");
    expect(meta.description).toBe("Card description");
    expect(meta.image).toBe("https://example.com/images/card.jpg");
  });

  it("falls back to <title> and the description meta tag", () => {
    const meta = parseLinkCardMeta(page(`
      <title>
        Plain   page &amp; more
      </title>
      <meta name="description" content="Described the old way.">
    `), PAGE);
    expect(meta.title).toBe("Plain page & more");
    expect(meta.description).toBe("Described the old way.");
    expect(meta.image).toBeNull();
    expect(meta.siteName).toBeNull();
  });

  it("resolves a relative og:image against the page address", () => {
    const meta = parseLinkCardMeta(page(`<meta property="og:image" content="../assets/og.png">`), PAGE);
    expect(meta.image).toBe("https://example.com/assets/og.png");
  });

  it("resolves against the final address after redirects, not the link", () => {
    const meta = parseLinkCardMeta(
      page(`<meta property="og:image" content="og.png">`),
      new URL("https://www.example.org/docs/"),
    );
    expect(meta.image).toBe("https://www.example.org/docs/og.png");
  });

  it.each([
    ["a data URL", "data:image/png;base64,AAAA"],
    ["a javascript URL", "javascript:alert(1)"],
    ["an FTP address", "ftp://example.com/og.png"],
    ["an address with credentials", "https://user:pass@example.com/og.png"],
    ["an address too long to be one", `https://example.com/${"a".repeat(3000)}.png`],
  ])("rejects %s as the image", (_label, content) => {
    const meta = parseLinkCardMeta(page(`<meta property="og:image" content="${content}">`), PAGE);
    expect(meta.image).toBeNull();
  });

  it("moves on to the next image tag when the first one is unusable", () => {
    const meta = parseLinkCardMeta(page(`
      <meta property="og:image" content="javascript:alert(1)">
      <meta name="twitter:image" content="https://cdn.example.com/ok.webp">
    `), PAGE);
    expect(meta.image).toBe("https://cdn.example.com/ok.webp");
  });

  it("decodes entities and caps a very long description", () => {
    const meta = parseLinkCardMeta(page(`
      <meta property="og:title" content="It&#8217;s &quot;here&quot; &#x2014; finally">
      <meta property="og:description" content="${"word ".repeat(200)}">
    `), PAGE);
    expect(meta.title).toBe("It’s \"here\" — finally");
    expect(meta.description!.length).toBeLessThanOrEqual(500);
    expect(meta.description!.endsWith("…")).toBe(true);
  });

  it("returns empty fields for a page that describes nothing", () => {
    expect(parseLinkCardMeta("not html at all", PAGE)).toEqual({
      title: null,
      description: null,
      image: null,
      siteName: null,
    });
  });
});

describe("decodeHtmlEntities", () => {
  it("leaves unknown entities and control characters as written", () => {
    expect(decodeHtmlEntities("a &unknown; b &#1; c")).toBe("a &unknown; b &#1; c");
  });
});

describe("isSensitiveLinkUrl", () => {
  it.each([
    "https://app.example.com/login?token=abc",
    "https://example.com/auth/callback?code=123",
    "https://bucket.example.com/file.pdf?X-Amz-Signature=abc",
    "https://news.example.com/unsubscribe?id=4",
    "https://example.com/account/confirm/abc",
    "https://example.com/logout",
  ])("treats %s as an action, not a page", (href) => {
    expect(isSensitiveLinkUrl(new URL(href))).toBe(true);
  });

  it.each([
    "https://example.com/blog/post",
    "https://github.com/mangue-dev/minddy/pull/42?tab=files",
    "https://www.youtube.com/watch?v=abc",
  ])("reads %s", (href) => {
    expect(isSensitiveLinkUrl(new URL(href))).toBe(false);
  });
});
