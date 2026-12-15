#!/usr/bin/env node
/**
 * Bring the checked-in changelog history up to the published catalog
 * (MIN-1181).
 *
 * An instance without the production catalog (development, self-hosting)
 * shows `content/changelog/index.json` and `releases/`. Publication writes
 * only to production storage, so after each release this copies the versions
 * published since, up to the version in `package.json`, verified exactly as
 * the server reads them. The next release then ships them.
 *
 *   node scripts/changelog-sync-history.mjs [--check] [--catalog <base-url>]
 *
 * `--check` changes nothing and fails when the history lags the catalog.
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  isSupportedChangelogVersion, mergeIndex, MAX_RELEASE_BYTES, releasesUpTo, toIndexEntry, validateIndex, validateRelease,
} from "./changelog-lib.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const folder = path.join(root, "content/changelog");
/** The production catalog's public bucket, behind its custom API domain. */
export const PRODUCTION_CATALOG = "https://auth.minddy.app/storage/v1/object/public/changelog";

/**
 * The history once every published release up to `upTo` joined it. A version
 * already in the history must match the catalog exactly: published content is
 * immutable, so a difference means one of the two is wrong.
 */
export async function syncHistory({ localIndex, remoteIndex, readRelease, upTo }) {
  let index = validateIndex(localIndex);
  const releases = [];
  const published = releasesUpTo(validateIndex(remoteIndex), upTo).filter(r => isSupportedChangelogVersion(r.version));
  for (const entry of published) {
    const local = index.find(r => r.version === entry.version);
    if (local) {
      if (JSON.stringify(local) !== JSON.stringify(entry)) throw new Error(`v${entry.version} differs from its published entry`);
      continue;
    }
    const release = validateRelease(await readRelease(entry.version));
    if (JSON.stringify(toIndexEntry(release)) !== JSON.stringify(entry)) {
      throw new Error(`v${entry.version} disagrees with its publication record`);
    }
    index = mergeIndex(index, release);
    releases.push(release);
  }
  return { index, releases, metadata: { lastPublishedDate: index[0].publishedAt.slice(0, 10) } };
}

async function fetchJson(url, budget) {
  const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(`Cannot read ${url} (${response.status})`);
  const text = await response.text();
  if (Buffer.byteLength(text) > budget) throw new Error(`${url} exceeds its size budget`);
  return JSON.parse(text);
}

async function main() {
  const args = process.argv.slice(2);
  const check = args.includes("--check");
  const catalogAt = args.indexOf("--catalog");
  const base = (catalogAt >= 0 ? args[catalogAt + 1] : process.env.MINDDY_CHANGELOG_URL || PRODUCTION_CATALOG)?.replace(/\/$/, "");
  if (!base || args.some((arg, i) => arg.startsWith("--") && !["--check", "--catalog"].includes(arg) && args[i - 1] !== "--catalog")) {
    throw new Error("Usage: node scripts/changelog-sync-history.mjs [--check] [--catalog <base-url>]");
  }
  const upTo = JSON.parse(await readFile(path.join(root, "package.json"), "utf8")).version;
  const localIndex = JSON.parse(await readFile(path.join(folder, "index.json"), "utf8"));
  const result = await syncHistory({
    localIndex,
    remoteIndex: await fetchJson(`${base}/index.json`, 1024 * 1024),
    readRelease: version => fetchJson(`${base}/releases/${version}.json`, MAX_RELEASE_BYTES),
    upTo,
  });
  const added = result.releases.map(r => r.version);
  if (check) {
    if (added.length) throw new Error(`The checked-in history lacks ${added.map(v => `v${v}`).join(", ")}: run node scripts/changelog-sync-history.mjs`);
    console.log(`The checked-in history is up to date with the catalog, up to v${upTo}.`);
    return;
  }
  for (const release of result.releases) {
    await writeFile(path.join(folder, "releases", `${release.version}.json`), `${JSON.stringify(release, null, 2)}\n`);
  }
  await writeFile(path.join(folder, "index.json"), `${JSON.stringify(result.index, null, 2)}\n`);
  await writeFile(path.join(folder, "metadata.json"), `${JSON.stringify(result.metadata, null, 2)}\n`);
  console.log(added.length ? `Added ${added.map(v => `v${v}`).join(", ")} to the checked-in history.` : "Nothing to add.");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
