import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";

import {
  INDEXNOW_ENDPOINT,
  MAX_URLS_PER_REQUEST,
  buildSubmissions,
  parseArgs,
  parseSitemap,
  readIndexNowKey,
  selectChangedUrls,
  submitChangedUrls,
} from "./submit-indexnow.mjs";

// Built at runtime: a 32-character literal reads as an API key to the secret scanner.
const KEY = "0a".repeat(16);
const SITEMAP = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
<url>
<loc>https://www.minddy.app/changelog/0.46.0</loc>
<xhtml:link rel="alternate" hreflang="fr" href="https://www.minddy.app/fr/nouveautes/0.46.0" />
<lastmod>2026-12-11T09:30:00.000Z</lastmod>
</url>
<url>
<loc>https://www.minddy.app/mcp/claude-code</loc>
<lastmod>2026-12-10</lastmod>
</url>
<url>
<loc>https://www.minddy.app/pricing?plan=pro&amp;period=year</loc>
<lastmod>2026-12-12</lastmod>
</url>
<url>
<loc>https://www.minddy.app/terms</loc>
<lastmod>2026-11-02</lastmod>
</url>
<url>
<loc>https://www.minddy.app/no-date</loc>
</url>
<url>
<loc>https://elsewhere.example/page</loc>
<lastmod>2026-12-11</lastmod>
</url>
</urlset>`;

test("reads locations and dates from each sitemap entry, not its alternates", () => {
  const entries = parseSitemap(SITEMAP);
  assert.equal(entries.length, 6);
  assert.deepEqual(entries[0], { loc: "https://www.minddy.app/changelog/0.46.0", lastmod: "2026-12-11T09:30:00.000Z" });
  assert.equal(entries[2].loc, "https://www.minddy.app/pricing?plan=pro&period=year");
  assert.equal(entries[4].lastmod, null);
});

test("selects the site's URLs changed on or after the previous release day", () => {
  const urls = selectChangedUrls(parseSitemap(SITEMAP), { since: "2026-12-10T18:45:00Z", host: "www.minddy.app" });
  assert.deepEqual(urls, [
    "https://www.minddy.app/changelog/0.46.0",
    // Changed earlier the same day as the previous release: resubmitting is harmless.
    "https://www.minddy.app/mcp/claude-code",
    "https://www.minddy.app/pricing?plan=pro&period=year",
  ]);
  assert.throws(() => selectChangedUrls([], { since: "yesterday", host: "www.minddy.app" }), /Invalid --since/);
});

test("splits large submissions at the protocol limit", () => {
  const urls = Array.from({ length: MAX_URLS_PER_REQUEST + 1 }, (_, index) => `https://www.minddy.app/p/${index}`);
  const bodies = buildSubmissions(urls, { host: "www.minddy.app", key: KEY });
  assert.equal(bodies.length, 2);
  assert.equal(bodies[0].urlList.length, MAX_URLS_PER_REQUEST);
  assert.deepEqual(bodies[1].urlList, [`https://www.minddy.app/p/${MAX_URLS_PER_REQUEST}`]);
  assert.equal(bodies[0].keyLocation, `https://www.minddy.app/${KEY}.txt`);
});

test("finds the only key file whose content matches its name", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "indexnow-"));
  try {
    writeFileSync(path.join(dir, `${KEY}.txt`), `${KEY}\n`);
    writeFileSync(path.join(dir, "fedcba9876543210fedcba9876543210.txt"), "not a key\n");
    writeFileSync(path.join(dir, "robots.txt"), "User-agent: *\n");
    assert.equal(readIndexNowKey(dir), KEY);
    writeFileSync(path.join(dir, "fedcba9876543210fedcba9876543210.txt"), "fedcba9876543210fedcba9876543210");
    assert.throws(() => readIndexNowKey(dir), /found 2/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("requires a since date and rejects unknown arguments", () => {
  assert.deepEqual(parseArgs(["--since", "2026-12-10", "--dry-run"]), {
    site: "https://www.minddy.app",
    since: "2026-12-10",
    dryRun: true,
    settleSeconds: 0,
  });
  assert.equal(parseArgs(["--since", "2026-12-10", "--settle", "75"]).settleSeconds, 75);
  assert.throws(() => parseArgs([]), /Usage/);
  assert.throws(() => parseArgs(["--since", "2026-12-10", "--settle", "soon"]), /Usage/);
  assert.throws(() => parseArgs(["--since", "2026-12-10", "--all"]), /Unknown argument/);
});

function fakeFetch(indexNowStatus) {
  const calls = [];
  const fetcher = async (url, init = {}) => {
    calls.push({ url: String(url), init });
    if (String(url) === "https://www.minddy.app/sitemap.xml") return new Response(SITEMAP);
    if (String(url) === INDEXNOW_ENDPOINT) return new Response(null, { status: indexNowStatus });
    throw new Error(`Unexpected request to ${url}`);
  };
  return { calls, fetcher };
}

test("posts the changed URLs and reports what the endpoint accepted", async () => {
  const { calls, fetcher } = fakeFetch(202);
  const result = await submitChangedUrls({ site: "https://www.minddy.app", since: "2026-12-11", dryRun: false, key: KEY }, fetcher);
  assert.equal(result.ok, true);
  const post = calls.find((call) => call.url === INDEXNOW_ENDPOINT);
  assert.equal(post.init.method, "POST");
  assert.deepEqual(JSON.parse(post.init.body), {
    host: "www.minddy.app",
    key: KEY,
    keyLocation: `https://www.minddy.app/${KEY}.txt`,
    urlList: ["https://www.minddy.app/changelog/0.46.0", "https://www.minddy.app/pricing?plan=pro&period=year"],
  });
});

test("reports a rejected submission without throwing, and posts nothing in a dry run", async () => {
  const rejected = await submitChangedUrls(
    { site: "https://www.minddy.app", since: "2026-12-11", dryRun: false, key: KEY },
    fakeFetch(403).fetcher,
  );
  assert.deepEqual([rejected.ok, rejected.message], [false, "IndexNow returned HTTP 403"]);

  const dry = fakeFetch(200);
  const result = await submitChangedUrls({ site: "https://www.minddy.app", since: "2026-12-11", dryRun: true, key: KEY }, dry.fetcher);
  assert.equal(result.urls.length, 2);
  assert.equal(dry.calls.some((call) => call.url === INDEXNOW_ENDPOINT), false);
});

test("rereads the sitemap after two settle periods so a fresh release is listed", async () => {
  const { calls, fetcher } = fakeFetch(200);
  const waits = [];
  await submitChangedUrls(
    { site: "https://www.minddy.app", since: "2026-12-11", dryRun: true, key: KEY, settleSeconds: 75 },
    fetcher,
    async (seconds) => { waits.push(seconds); },
  );
  assert.deepEqual(waits, [75, 75]);
  assert.equal(calls.filter((call) => call.url === "https://www.minddy.app/sitemap.xml").length, 3);
});
