import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cachedLinkCard,
  isPreviewableLink,
  linkCardKey,
  loadLinkCard,
  resetLinkCardCache,
} from "./link-card";

const ORIGIN = "https://minddy.app";

describe("isPreviewableLink", () => {
  it.each([
    ["https://example.com/post", true],
    ["http://example.com/", true],
    ["https://minddy.app/projects/min-3f2a9c81", false],
    ["/projects/min-3f2a9c81", false],
    ["mailto:someone@example.test", false],
    ["https://user:pass@example.com/", false],
    [undefined, false],
  ])("%s → %s", (href, expected) => {
    expect(isPreviewableLink(href, ORIGIN)).toBe(expected);
  });
});

describe("loadLinkCard", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    resetLinkCardCache();
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const card = { url: "https://example.com/", title: "Example", description: null, image: null, site_name: null, favicon: null };

  it("shares one request between concurrent hovers and caches the card", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify(card), { status: 200 }));
    const key = linkCardKey("https://example.com/#top");
    const [first, second] = await Promise.all([loadLinkCard(key), loadLinkCard(key)]);
    expect(first).toEqual(card);
    expect(second).toEqual(card);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe(`/api/link-preview?url=${encodeURIComponent("https://example.com/")}`);
    expect(cachedLinkCard(key)).toEqual(card);
  });

  it("remembers a failure but retries after a rate limit", async () => {
    fetchMock.mockResolvedValueOnce(new Response("{}", { status: 400 }));
    expect(await loadLinkCard("https://dead.example.com/")).toBeNull();
    expect(cachedLinkCard("https://dead.example.com/")).toBeNull();

    fetchMock.mockResolvedValueOnce(new Response("{}", { status: 429 }));
    expect(await loadLinkCard("https://busy.example.com/")).toBeNull();
    expect(cachedLinkCard("https://busy.example.com/")).toBeUndefined();
  });

  it("stops asking once the reader is signed out", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 401 }));
    expect(await loadLinkCard("https://one.example.com/")).toBeNull();
    expect(await loadLinkCard("https://two.example.com/")).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
