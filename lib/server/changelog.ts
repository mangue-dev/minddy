import "server-only";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { cache } from "react";
import type { Locale } from "@/i18n/config";
import type { ChangelogAnnouncement, ChangelogFeatureLocation, ChangelogIndexEntry, ChangelogPageContent, ChangelogRelease, ChangelogReleaseSummary, ChangelogRevision } from "@/lib/changelog-types";
import { getDeploymentEdition } from "@/lib/env";
import { validateDraft, validateIndex, validateRelease, validateRevision, revisionMatches, toIndexEntry, isSupportedChangelogVersion, releasesUpTo, MAX_RELEASE_BYTES, MAX_PAGE_BYTES } from "@/scripts/changelog-lib.mjs";
import historicalIndex from "@/content/changelog/index.json";

export const CHANGELOG_PAGE_SIZE = 4;
const HISTORY_ROOT = path.join(process.cwd(), "content/changelog/releases");
const DRAFTS_ROOT = path.join(process.cwd(), "content/changelog/drafts");
const REVISIONS_ROOT = path.join(process.cwd(), "content/changelog/revisions");
const PUBLIC_CACHE = { next: { revalidate: 60 } };

function catalogBase(): string | null {
  const custom = process.env.MINDDY_CHANGELOG_URL;
  const supabase = process.env.MINDDY_PUBLIC_SUPABASE_URL;
  return custom?.replace(/\/$/, "") ?? (supabase ? `${supabase.replace(/\/$/, "")}/storage/v1/object/public/changelog` : null);
}

async function remoteJson(file: string, budget: number): Promise<unknown | null> {
  const base = catalogBase();
  if (!base) return null;
  try {
    const response = await fetch(`${base}/${file}`, { ...PUBLIC_CACHE, signal: AbortSignal.timeout(4000) });
    if (!response.ok) return null;
    // Bound streamed responses too: Content-Length is not required by HTTP.
    const reader = response.body?.getReader();
    if (!reader) return null;
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > budget) { await reader.cancel(); return null; }
      chunks.push(value);
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch { return null; }
}

/**
 * The checked-in history an instance announces without a catalog: every
 * published release up to its own version (MIN-1181), never one it does not
 * run. `scripts/changelog-sync-history.mjs` keeps it up to the last release.
 */
export function embeddedHistory(version = process.env.NEXT_PUBLIC_APP_VERSION): ChangelogIndexEntry[] {
  return releasesUpTo(validateIndex(historicalIndex).filter(r => isSupportedChangelogVersion(r.version)), version);
}

/**
 * The rewritten announcements shipped with this build, by version. They only
 * change how a published release reads: visibility, dates and feature IDs
 * still come from its publication record.
 */
async function readRevisions(): Promise<Map<string, ChangelogRevision>> {
  const revisions = new Map<string, ChangelogRevision>();
  const files = await readdir(REVISIONS_ROOT).catch(() => []);
  await Promise.all(files.filter(file => file.endsWith(".json")).map(async file => {
    try {
      const revision = validateRevision(JSON.parse(await readFile(path.join(REVISIONS_ROOT, file), "utf8")));
      revisions.set(revision.version, revision);
    } catch { /* The published record still announces this version. */ }
  }));
  return revisions;
}
let shippedRevisions: ReturnType<typeof readRevisions> | undefined;
/** The files are part of the build; only development rereads them. */
function revisions() {
  if (process.env.NODE_ENV === "development") return readRevisions();
  return shippedRevisions ??= readRevisions();
}
async function revisionOf(entry: ChangelogIndexEntry): Promise<ChangelogRevision | null> {
  const revision = (await revisions()).get(entry.version);
  return revision && revisionMatches(revision, entry) ? revision : null;
}

/**
 * What a self-hosted instance announces of the version it runs (MIN-1297).
 *
 * A release's publication record is written after it ships, so the history
 * inside an image always stops at the version before: right after an update,
 * the changelog said nothing about it. Its text is there all the same, as the
 * draft the release was prepared from, and an instance that runs the version
 * has nothing left to wait for: the date is the one the image was built on.
 *
 * minddy Cloud never reads a draft. There, only the publication index makes a
 * release visible, after the deployment was verified.
 */
interface OwnRelease { entry: ChangelogIndexEntry; announcement: ChangelogAnnouncement }
const getOwnRelease = cache(async (): Promise<OwnRelease | null> => {
  const version = process.env.NEXT_PUBLIC_APP_VERSION;
  const publishedAt = process.env.MINDDY_BUILD_DATE;
  if (getDeploymentEdition() === "cloud" || !version || !publishedAt || !isSupportedChangelogVersion(version)) return null;
  if (historicalIndex.some(r => r.version === version)) return null;
  try {
    const { copy, features, changes } = validateDraft(JSON.parse(await readFile(path.join(DRAFTS_ROOT, `${version}.json`), "utf8")));
    if (!changes) return null;
    return {
      entry: { version, copy, publishedAt, sha: "", deploymentId: 0, featureIds: [...features, ...changes].map(f => f.id) },
      announcement: { version, publishedAt, copy, features, changes },
    };
  } catch { return null; /* A build between two releases has no draft of its own. */ }
});

/**
 * The publication index makes a release visible. Without a catalog, the
 * checked-in history does, and a self-hosted instance adds its own version.
 */
const getPublishedIndex = cache(async (): Promise<ChangelogIndexEntry[]> => {
  const remote = await remoteJson("index.json", 1024 * 1024);
  if (remote) {
    try {
      const index = validateIndex(remote).filter(r => isSupportedChangelogVersion(r.version));
      if (index.length) return index;
    } catch { /* Keep verified history during a catalog outage. */ }
  }
  const own = await getOwnRelease();
  return own ? [own.entry, ...embeddedHistory()] : embeddedHistory();
});

/** The published releases, newest first, titled as readers see them. */
export const getChangelogIndex = cache(async (): Promise<ChangelogIndexEntry[]> =>
  Promise.all((await getPublishedIndex()).map(async entry => {
    const revision = await revisionOf(entry);
    return revision ? { ...entry, copy: revision.copy, revisedAt: revision.revisedAt } : entry;
  })));

/** The immutable record of a release, checked against its index entry. */
async function publishedRecord(entry: ChangelogIndexEntry): Promise<ChangelogRelease | null> {
  const { version } = entry;
  const remote = await remoteJson(`releases/${version}.json`, MAX_RELEASE_BYTES);
  const candidates: unknown[] = remote ? [remote] : [];
  if (historicalIndex.some(r => r.version === version)) {
    try { candidates.push(JSON.parse(await readFile(path.join(HISTORY_ROOT, `${version}.json`), "utf8"))); } catch { /* The live store can still serve this version. */ }
  }
  for (const value of candidates) {
    try {
      const release = validateRelease(value);
      if (JSON.stringify(toIndexEntry(release)) === JSON.stringify(entry)) return release;
    } catch { /* Never expose content that disagrees with its publication record. */ }
  }
  return null;
}

export const getChangelogRelease = cache(async (version: string): Promise<ChangelogAnnouncement | null> => {
  const entry = (await getPublishedIndex()).find(r => r.version === version);
  if (!entry) return null;
  // Every published entry names the commit it shipped from; only the
  // instance's own, unpublished version has none.
  if (!entry.sha) return (await getOwnRelease())?.announcement ?? null;
  const { publishedAt } = entry;
  const revision = await revisionOf(entry);
  if (revision) return { version, publishedAt, copy: revision.copy, features: revision.features, changes: revision.changes };
  const release = await publishedRecord(entry);
  if (!release) return null;
  // A record in the retired format ranked nothing: its features read as a plain list.
  return release.changes
    ? { version, publishedAt, copy: release.copy, features: release.features, changes: release.changes }
    : { version, publishedAt, copy: release.copy, features: [],
      changes: release.features.map(({ id, copy }) => ({ id, category: null, copy })) };
});

export function summarizeRelease(release: ChangelogAnnouncement, locale: Locale): ChangelogReleaseSummary {
  return {
    version: release.version, publishedAt: release.publishedAt,
    title: release.copy[locale].title, summary: release.copy[locale].summary,
    features: release.features.map(({ id, illustration, copy }) => ({ id, illustration,
      title: copy[locale].title, summary: copy[locale].summary, details: copy[locale].details })),
    changes: release.changes.map(({ id, category, copy }) => ({ id, category,
      title: copy[locale].title, summary: copy[locale].summary })),
  };
}

export async function getChangelogPage(locale: Locale, after?: string): Promise<ChangelogPageContent> {
  const index = await getChangelogIndex();
  const cursor = after ? index.findIndex(r => r.version === after) : -1;
  if (after && cursor === -1) throw new Error("Unknown changelog cursor");
  const entries = index.slice(cursor + 1, cursor + 1 + CHANGELOG_PAGE_SIZE);
  const content = await Promise.all(entries.map(r => getChangelogRelease(r.version)));
  // Do not silently skip a published release if its content is temporarily unavailable.
  if (content.some(r => !r)) throw new Error("Changelog content is temporarily unavailable");
  const page: ChangelogPageContent = { releases: [], next: null };
  for (const release of content) {
    const candidate = {
      releases: [...page.releases, summarizeRelease(release!, locale)],
      next: cursor + 2 + page.releases.length < index.length ? release!.version : null,
    };
    if (Buffer.byteLength(JSON.stringify(candidate)) > MAX_PAGE_BYTES) {
      if (!page.releases.length) throw new Error("Changelog page exceeds its content budget");
      break;
    }
    page.releases = candidate.releases;
    page.next = candidate.next;
  }
  return page;
}

/** How long a page that only mentions the changelog waits for it. */
const HIGHLIGHT_BUDGET_MS = 1000;

/**
 * The first illustrated highlight of the newest release that has one: a
 * patch release announces only fixes, so the last major change stays. Null when the
 * catalog does not answer in time, because the landing never waits for it.
 */
export async function getLatestHighlight(locale: Locale): Promise<ChangelogFeatureLocation | null> {
  const search = async () => {
    for (const { version } of (await getChangelogIndex()).slice(0, CHANGELOG_PAGE_SIZE)) {
      const highlight = (await getChangelogRelease(version))?.features[0];
      if (highlight) return { id: highlight.id, version, title: highlight.copy[locale].title };
    }
    return null;
  };
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>(resolve => { timer = setTimeout(() => resolve(null), HIGHLIGHT_BUDGET_MS); });
  try {
    return await Promise.race([search().catch(() => null), timeout]);
  } finally {
    clearTimeout(timer);
  }
}

export async function getChangelogFeature(id: string, locale: Locale): Promise<ChangelogFeatureLocation | null> {
  const entry = (await getChangelogIndex()).find(r => r.featureIds.includes(id));
  if (!entry) return null;
  const release = await getChangelogRelease(entry.version);
  const feature = release && [...release.features, ...release.changes].find(f => f.id === id);
  return feature ? { id, version: entry.version, title: feature.copy[locale].title } : null;
}
