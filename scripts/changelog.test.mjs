import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { CHANGELOG_CATEGORIES, CHANGELOG_LOCALES, compareChangelogVersions, revisionMatches, validateDraft, validateNewDraft, validateRevision, validateRelease, validateIndex, toIndexEntry, isSupportedChangelogVersion } from "./changelog-lib.mjs";
import { publishRelease, createStorage, serverProof } from "./changelog-publish.mjs";
import { syncHistory } from "./changelog-sync-history.mjs";
const read = file => JSON.parse(readFileSync(new URL(`../content/changelog/${file}`, import.meta.url), "utf8"));
const seed = read("releases/0.11.0.json");
const everyLocale = value => Object.fromEntries(CHANGELOG_LOCALES.map(locale => [locale, structuredClone(value)]));
const draft = () => ({
  version: "0.12.0",
  copy: everyLocale({ title: "Invite your team", summary: "Your project opens to the right people." }),
  features: [{ id: "invite-link", illustration: { kind: "code", name: "invite" },
    copy: everyLocale({ title: "Invite by link", summary: "Each project has its own.", details: ["Reset it at any time."] }) }],
  changes: [{ id: "larger-files", category: "pages", copy: everyLocale({ title: "Larger files", summary: "Up to 20 MB each." }) }],
  evidence: { commits: ["c".repeat(40)], issues: ["MIN-1"] },
});
const sha = "a".repeat(40);
const proof = { sha, deploymentId: 123, state: "success", environment: "Production", publishedAt: "2026-10-03T12:00:00Z" };

// Promote production validates the draft of the release it promotes and stops
// on an invalid one (0.45.1 shipped features without details). Checking every
// committed draft here finds that in the pull request instead.
test("every committed draft is valid", () => {
  for (const file of readdirSync(new URL("../content/changelog/drafts/", import.meta.url))) {
    assert.doesNotThrow(() => validateDraft(read(`drafts/${file}`)), file);
  }
});

test("historical migration retains every feature since 0.11.0 and preserves its translations", () => {
  const index = validateIndex(read("index.json"));
  const legacy = read("legacy.json");
  const releases = index.map(r => validateRelease(read(`releases/${r.version}.json`)));
  const evidence = read("backfill-evidence.json");
  const retainedIds = new Set(evidence.mappings.filter(m => isSupportedChangelogVersion(m.version)).map(m => m.id));
  // Versions after 0.11.0 come from publication (`changelog-sync-history.mjs`), not the backfill.
  const backfilled = releases.filter(r => r.version === "0.11.0");
  const features = backfilled.flatMap(r => r.features);
  assert.equal(index.at(-1).version, "0.11.0");
  assert.equal(features.length, retainedIds.size);
  assert.equal(new Set(features.map(f => f.id)).size, retainedIds.size);
  for (const original of legacy.filter(f => retainedIds.has(f.id))) {
    const feature = features.find(f => f.id === original.id);
    for (const locale of CHANGELOG_LOCALES) {
      assert.equal(feature.copy[locale].title, original.copy[locale].title);
      assert.ok(feature.copy[locale].details.includes(original.copy[locale].body));
    }
  }
  assert.equal(read("backfill-report.json").excludedCount, legacy.length - retainedIds.size);
  assert.equal(read("backfill-report.json").uncertainties.length, 0);
});

test("backfill is deterministic and safe to rerun", () => {
  const output = execFileSync(process.execPath, ["scripts/changelog-backfill.mjs", "--dry-run"], {
    encoding: "utf8",
    // A small clone or a developer's preference must not alter binary fingerprints.
    env: { ...process.env, GIT_CONFIG_COUNT: "1", GIT_CONFIG_KEY_0: "core.abbrev", GIT_CONFIG_VALUE_0: "4" },
  });
  assert.match(output, /63\/63 features/);
  assert.match(output, /0 changed files/);
});

test("backfill reruns without rewritten Git objects and rejects inconsistent recorded evidence", () => {
  const root = mkdtempSync(path.join(tmpdir(), "minddy-changelog-"));
  try {
    mkdirSync(path.join(root, "scripts"));
    for (const name of ["changelog-backfill.mjs", "changelog-lib.mjs"]) {
      cpSync(new URL(name, import.meta.url), path.join(root, "scripts", name));
    }
    cpSync(new URL("../content/changelog", import.meta.url), path.join(root, "content/changelog"), { recursive: true });
    execFileSync("git", ["init", "-q"], { cwd: root });
    const run = (...args) => execFileSync(process.execPath, ["scripts/changelog-backfill.mjs", ...args], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    assert.match(run("--dry-run"), /0 changed files/);
    assert.match(run(), /0 changed files/);
    // A stale local release must be removed by regeneration and stay excluded on reruns.
    const obsolete = path.join(root, "content/changelog/releases/0.10.0.json");
    writeFileSync(obsolete, "{}");
    assert.match(run("--dry-run"), /1 changed files/);
    assert.match(run(), /1 changed files/);
    assert.match(run(), /0 changed files/);
    assert.throws(() => run("--verify-git"), /Historical Git objects are unavailable/);
    const file = path.join(root, "content/changelog/backfill-evidence.json");
    const evidence = JSON.parse(readFileSync(file, "utf8"));
    evidence.mappings[0].sourceStablePatchId = "0".repeat(40);
    writeFileSync(file, JSON.stringify(evidence));
    assert.throws(run, /Unverified historical mapping/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("the public version cutoff uses numeric SemVer components", () => {
  for (const version of ["0.11.0", "0.11.1", "0.100.0", "1.0.0"]) assert.equal(isSupportedChangelogVersion(version), true);
  for (const version of ["0.9.99", "0.10.100", "0.11.0-beta", "invalid"]) assert.equal(isSupportedChangelogVersion(version), false);
});

test("publication removes obsolete index entries and cannot reintroduce old versions", async () => {
  const old = structuredClone(seed);
  old.version = "0.10.0"; old.publishedAt = "2026-09-01T12:00:00Z";
  old.features.forEach(f => { f.id = `old-${f.id}`; });
  const uploads = [];
  const result = await publishRelease({ draft: draft(), sha, proof, index: [toIndexEntry(seed), toIndexEntry(old)], upload: async (...args) => uploads.push(args) });
  assert.deepEqual(result.index.map(r => r.version), ["0.12.0", "0.11.0"]);
  assert.deepEqual(uploads[1][1], result.index);
  await assert.rejects(publishRelease({ draft: { ...draft(), version: "0.10.1" }, sha, proof, index: [], upload: async () => {} }), /predates/);
});

test("drafts reject missing locales, bundled images, invalid dates, and oversized content", () => {
  const missing = draft(); delete missing.copy.fr;
  assert.throws(() => validateDraft(missing), /six supported locales/);
  const image = draft(); image.features[0].illustration = { kind: "image", url: "/bundled.png", width: 400, height: 300 };
  assert.throws(() => validateDraft(image));
  const details = draft(); details.features[0].copy.en.details = ["x".repeat(401)];
  assert.throws(() => validateDraft(details), /400/);
  assert.throws(() => validateRelease({ ...draft(), sha, deploymentId: 123, publishedAt: "invalid" }), /timestamp/);
  const extra = draft(); extra.copy.en.internalNotes = "Private issue text";
  assert.throws(() => validateDraft(extra), /unknown fields/);
});

test("a new release has a few illustrated highlights and sorts the rest by category", () => {
  assert.deepEqual(toIndexEntry({ ...draft(), sha, publishedAt: proof.publishedAt, deploymentId: 1 }).featureIds, ["invite-link", "larger-files"]);
  const small = draft(); small.features = [];
  assert.doesNotThrow(() => validateNewDraft(small));
  const crowded = draft(); crowded.features = Array.from({ length: 5 }, (_, i) => ({ ...draft().features[0], id: `highlight-${i}` }));
  assert.throws(() => validateNewDraft(crowded), /at most 4 highlights/);
  const unsorted = draft(); unsorted.changes[0].category = "misc";
  assert.throws(() => validateNewDraft(unsorted), /unknown change category/);
  const drawing = draft(); drawing.features[0].illustration.name = "shield";
  assert.throws(() => validateNewDraft(drawing), /unknown illustration name/);
  const repeated = draft(); repeated.changes[0].id = "invite-link";
  assert.throws(() => validateNewDraft(repeated), /unique/);
  // The retired format stays readable, for the records already published in it, and unusable for a new release.
  const { publishedAt, sha: _, deploymentId, ...retired } = structuredClone(seed);
  assert.doesNotThrow(() => validateDraft(retired));
  assert.throws(() => validateNewDraft(retired), /everything else in changes/);
});

test("every revision rewrites a published release without losing or renaming a feature", () => {
  const index = validateIndex(read("index.json"));
  const files = readdirSync(new URL("../content/changelog/revisions/", import.meta.url));
  for (const file of files) {
    const revision = validateRevision(read(`revisions/${file}`));
    assert.equal(file, `${revision.version}.json`);
    const entry = index.find(r => r.version === revision.version);
    assert.ok(entry && revisionMatches(revision, entry), `${file} must announce the published features of the same SHA`);
    const order = revision.changes.map(c => CHANGELOG_CATEGORIES.indexOf(c.category));
    assert.deepEqual(order, [...order].sort((a, b) => a - b), `${file} lists its changes by category`);
  }
});

test("a failed or preview deployment cannot publish anything", async () => {
  for (const altered of [{ ...proof, state: "failure" }, { ...proof, environment: "Preview" }, { ...proof, sha: "b".repeat(40) }]) {
    const uploads = [];
    await assert.rejects(publishRelease({ draft: draft(), sha, proof: altered, index: [], upload: async (...args) => uploads.push(args) }));
    assert.equal(uploads.length, 0);
  }
});

test("on the production server, the public address proves the deployment", async () => {
  const serving = commit => async url => {
    assert.equal(url, "https://www.minddy.app/api/version");
    return Response.json({ commit });
  };
  const now = new Date("2026-12-30T10:00:00Z");
  assert.deepEqual(await serverProof(sha, { runId: "42", fetcher: serving(sha), now }),
    { ...proof, deploymentId: 42, publishedAt: now.toISOString() });
  await assert.rejects(serverProof(sha, { runId: "42", fetcher: serving("b".repeat(40)), now }), /serves b/);
  await assert.rejects(serverProof(sha, { runId: "42", fetcher: async () => new Response("", { status: 503 }), now }), /no commit/);
  await assert.rejects(serverProof(sha, { runId: undefined, fetcher: serving(sha), now }), /exact SHA is required/);
  // The release file of an interrupted publication cannot change: a retry signs the same one.
  const uploaded = { ...draft(), sha, deploymentId: 7, publishedAt: "2026-12-29T10:00:00Z" };
  assert.deepEqual(await serverProof(sha, { runId: "42", uploaded, fetcher: serving(sha), now }),
    { ...proof, deploymentId: 7, publishedAt: uploaded.publishedAt });
  assert.equal((await serverProof(sha, { runId: "42", uploaded: { ...uploaded, sha: "b".repeat(40) }, fetcher: serving(sha), now })).deploymentId, 42);
});

test("publication uploads release content before advancing the index", async () => {
  const uploads = [];
  const result = await publishRelease({ draft: draft(), sha, proof, index: [], upload: async (...args) => uploads.push(args) });
  assert.deepEqual(uploads.map(u => u[0]), ["releases/0.12.0.json", "index.json"]);
  assert.equal(result.index[0].publishedAt, proof.publishedAt);
  assert.equal(result.index[0].sha, sha);
  assert.equal(result.published, true);
});

test("a partial content upload failure does not advance the index", async () => {
  const uploads = [];
  await assert.rejects(publishRelease({ draft: draft(), sha, proof, index: [], upload: async file => {
    uploads.push(file); throw new Error("Storage unavailable");
  } }), /Storage unavailable/);
  assert.deepEqual(uploads, ["releases/0.12.0.json"]);
});

test("retries and same-version redeployments preserve the original entry", async () => {
  const release = { ...draft(), sha, publishedAt: proof.publishedAt, deploymentId: proof.deploymentId };
  const index = [toIndexEntry(release)];
  const uploads = [];
  const result = await publishRelease({ draft: { ...draft(), copy: { ...draft().copy, en: { title: "Changed", summary: "Changed" } } },
    sha, proof: { ...proof, deploymentId: 456, publishedAt: "2026-10-04T12:00:00Z" }, index, upload: async file => uploads.push(file) });
  assert.equal(result.published, false);
  assert.deepEqual(result.index, index);
  assert.deepEqual(uploads, []);
});

test("a retry verifies an immutable object left behind by an interrupted publication", async () => {
  const value = { version: "0.12.0" };
  const calls = [];
  const storage = createStorage({ base: "https://storage.example.test", token: "test" }, async (url, options) => {
    calls.push(options.method ?? "GET");
    return options.method === "POST" ? new Response("exists", { status: 409 }) : Response.json(value);
  });
  await storage.upload("releases/0.12.0.json", value, false);
  assert.deepEqual(calls, ["POST", "GET"]);
  await assert.rejects(storage.upload("releases/0.12.0.json", { version: "0.13.0" }, false), /Cannot upload/);
});


test("the storage API's wrapped not-found responses are safe during first publication", async () => {
  const storage = createStorage({ base: "https://storage.example.test", token: "test" }, async () =>
    Response.json({ statusCode: "404", error: "not_found", message: "Object not found" }, { status: 400 }));
  assert.equal(await storage.index(), null);
});

test("history sync adds published releases up to the package version, verified (MIN-1181)", async () => {
  const release = (version, publishedAt, id) => {
    const value = structuredClone(seed);
    Object.assign(value, { version, publishedAt, layout: "compact" });
    value.features = [{ ...structuredClone(seed.features[0]), id }];
    return value;
  };
  const next = release("0.12.0", "2026-10-10T12:00:00Z", "sync-next");
  const later = release("0.13.0", "2026-10-20T12:00:00Z", "sync-later");
  const local = [toIndexEntry(seed)];
  const remote = [later, next, seed].map(toIndexEntry);
  const readRelease = async version => [next, later].find(r => r.version === version);
  const result = await syncHistory({ localIndex: local, remoteIndex: remote, readRelease, upTo: "0.12.0" });
  assert.deepEqual(result.index.map(r => r.version), ["0.12.0", "0.11.0"]);
  assert.deepEqual(result.releases.map(r => r.version), ["0.12.0"]);
  assert.deepEqual(result.metadata, { lastPublishedDate: "2026-10-10" });
  // Content that disagrees with its publication record is refused.
  const tampered = async () => ({ ...next, copy: { ...next.copy, en: { title: "Other", summary: "Other" } } });
  await assert.rejects(syncHistory({ localIndex: local, remoteIndex: remote, readRelease: tampered, upTo: "0.12.0" }), /publication record/);
  // A checked-in version that differs from the catalog is refused too.
  const diverged = [{ ...toIndexEntry(seed), deploymentId: 1 }];
  await assert.rejects(syncHistory({ localIndex: diverged, remoteIndex: remote, readRelease, upTo: "0.13.0" }), /differs/);
});

test("the checked-in history covers every version published before the package version", () => {
  const index = validateIndex(read("index.json"));
  const version = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).version;
  for (const entry of index) {
    assert.deepEqual(toIndexEntry(validateRelease(read(`releases/${entry.version}.json`))), entry, entry.version);
  }
  // The package version's own draft is unpublished until its release goes out:
  // the release pull request adds it, the next one finds it in the history.
  const drafts = readdirSync(new URL("../content/changelog/drafts/", import.meta.url)).map(file => file.replace(/\.json$/, ""));
  for (const drafted of drafts.filter(drafted => compareChangelogVersions(drafted, version) < 0)) {
    assert.ok(index.some(r => r.version === drafted),
      `v${drafted} has a draft but is missing from the history: run node scripts/changelog-sync-history.mjs after publication`);
  }
});
