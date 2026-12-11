#!/usr/bin/env node
/**
 * Tell IndexNow which public URLs changed in a production release.
 *
 * Bing, Yandex, Naver and Seznam read IndexNow; Google does not, and relies on
 * the sitemap `lastmod` instead. `Promote production` runs this script after the
 * deployment is verified and the changelog is published, with the date of the
 * commit production pointed to before the release. The script reads the live
 * sitemap and submits only the URLs whose `lastmod` falls on or after that day.
 *
 * The key file under `public/` is the protocol's proof of ownership, public by
 * design: anyone can read it, and the worst use of it is asking for a recrawl of
 * pages that are already public. Only Minddy Cloud's release workflow runs this
 * script; a self-hosted instance never submits anything.
 *
 * A failed submission prints a warning and exits successfully: a delayed recrawl
 * never justifies failing a production release.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";
export const DEFAULT_SITE = "https://www.minddy.app";
/** The protocol accepts at most 10,000 URLs per request. */
export const MAX_URLS_PER_REQUEST = 10_000;

const KEY_FILE = /^([0-9a-f]{32})\.txt$/;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** Return the key whose `public/<key>.txt` file contains exactly that key. */
export function readIndexNowKey(publicDir) {
  const keys = readdirSync(publicDir)
    .map((file) => KEY_FILE.exec(file)?.[1])
    .filter((key) => key && readFileSync(path.join(publicDir, `${key}.txt`), "utf8").trim() === key);
  if (keys.length !== 1) throw new Error(`Expected one IndexNow key file in ${publicDir}, found ${keys.length}`);
  return keys[0];
}

function decodeXml(text) {
  return text
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", "\"")
    .replaceAll("&apos;", "'")
    .replaceAll("&amp;", "&");
}

/** Read each `<url>` entry's `<loc>` and `<lastmod>`; alternate links are ignored. */
export function parseSitemap(xml) {
  return [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].flatMap(([, body]) => {
    const loc = /<loc>([^<]+)<\/loc>/.exec(body)?.[1];
    if (!loc) return [];
    const lastmod = /<lastmod>([^<]+)<\/lastmod>/.exec(body)?.[1] ?? null;
    return [{ loc: decodeXml(loc.trim()), lastmod: lastmod?.trim() ?? null }];
  });
}

/** Calendar day (UTC) of a date or timestamp, since route dates are hand-kept days. */
function utcDay(value) {
  const time = Date.parse(value);
  return Number.isFinite(time) ? new Date(time).toISOString().slice(0, 10) : null;
}

/**
 * Keep the site's URLs changed on or after the day of `since`. Comparing whole
 * days may resubmit a page changed earlier that day, which costs nothing; an
 * entry without a readable `lastmod` is skipped rather than guessed.
 */
export function selectChangedUrls(entries, { since, host }) {
  const sinceDay = utcDay(since);
  if (!sinceDay) throw new Error(`Invalid --since date: ${since}`);
  const urls = new Set();
  for (const { loc, lastmod } of entries) {
    const day = lastmod ? utcDay(lastmod) : null;
    if (!day || day < sinceDay) continue;
    let url;
    try { url = new URL(loc); } catch { continue; }
    if (url.protocol === "https:" && url.host === host) urls.add(url.href);
  }
  return [...urls];
}

/** Split the URLs into request bodies of at most `MAX_URLS_PER_REQUEST` entries. */
export function buildSubmissions(urls, { host, key }) {
  const bodies = [];
  for (let start = 0; start < urls.length; start += MAX_URLS_PER_REQUEST) {
    bodies.push({
      host,
      key,
      keyLocation: `https://${host}/${key}.txt`,
      urlList: urls.slice(start, start + MAX_URLS_PER_REQUEST),
    });
  }
  return bodies;
}

export function parseArgs(argv) {
  const options = { site: DEFAULT_SITE, since: null, dryRun: false, settleSeconds: 0 };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--dry-run") options.dryRun = true;
    else if (arg === "--since") options.since = argv[++index] ?? null;
    else if (arg === "--site") options.site = argv[++index] ?? DEFAULT_SITE;
    else if (arg === "--settle") options.settleSeconds = Number(argv[++index]);
    else throw new Error(`Unknown argument: ${arg}`);
  }
  if (!options.since || !(options.settleSeconds >= 0)) {
    throw new Error("Usage: submit-indexnow.mjs --since <date> [--site <origin>] [--settle <seconds>] [--dry-run]");
  }
  return options;
}

const sleep = (seconds) => new Promise((resolve) => setTimeout(resolve, seconds * 1000));

/**
 * Read the sitemap. The sitemap and the changelog index it lists are each
 * cached for 60 seconds and served stale while they refresh, so a release
 * published moments ago appears only after two requests spaced by that window:
 * `settleSeconds` waits twice before the read that counts.
 */
async function readSitemap(site, settleSeconds, fetcher, wait) {
  const url = new URL("/sitemap.xml", site);
  const read = () => fetcher(url, { signal: AbortSignal.timeout(30_000) });
  if (settleSeconds > 0) {
    for (let round = 0; round < 2; round += 1) {
      await read().then((response) => response.body?.cancel(), () => undefined);
      await wait(settleSeconds);
    }
  }
  return read();
}

/** Submit the changed URLs; returns a one-line report and never throws on HTTP failure. */
export async function submitChangedUrls({ site, since, dryRun, key, settleSeconds = 0 }, fetcher = fetch, wait = sleep) {
  const host = new URL(site).host;
  const sitemap = await readSitemap(site, settleSeconds, fetcher, wait);
  if (!sitemap.ok) return { ok: false, message: `Sitemap returned HTTP ${sitemap.status}` };
  const urls = selectChangedUrls(parseSitemap(await sitemap.text()), { since, host });
  if (urls.length === 0) return { ok: true, message: `No sitemap URL changed since ${utcDay(since)}`, urls };
  if (dryRun) return { ok: true, message: `Dry run: ${urls.length} URLs would be submitted`, urls };

  for (const body of buildSubmissions(urls, { host, key })) {
    const response = await fetcher(INDEXNOW_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30_000),
    });
    // 200 accepts the URLs; 202 accepts them while the key is being validated.
    if (response.status !== 200 && response.status !== 202) {
      return { ok: false, message: `IndexNow returned HTTP ${response.status}`, urls };
    }
  }
  return { ok: true, message: `IndexNow accepted ${urls.length} URLs changed since ${utcDay(since)}`, urls };
}

async function main() {
  try {
    const options = parseArgs(process.argv.slice(2));
    const key = readIndexNowKey(path.join(root, "public"));
    const result = await submitChangedUrls({ ...options, key });
    for (const url of result.urls ?? []) console.log(`- ${url}`);
    if (result.ok) console.log(result.message);
    else console.log(`::warning::${result.message}; skipping IndexNow submission`);
  } catch (error) {
    console.log(`::warning::IndexNow submission failed: ${error instanceof Error ? error.message : error}`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
