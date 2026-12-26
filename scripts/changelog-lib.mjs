/** Shared validation for prepared releases, publication, backfill, and server reads. */
export const CHANGELOG_LOCALES = ["en", "fr", "de", "pt-BR", "it", "es"];
export const MAX_RELEASE_BYTES = 192 * 1024;
export const MAX_PAGE_BYTES = 48 * 1024;
/**
 * The interface fragments a highlight can show, one per name in
 * `components/changelog/figures.tsx`. A new highlight adds its fragment there
 * and its name here.
 */
export const CHANGELOG_FIGURES = ["invite", "guest-comment", "model-tiers", "agent-conversation",
  "commits", "mention-menu", "library", "numo-home", "phone", "open-in-agent", "database",
  "smart-fill", "pr-comments", "mention-card", "live-page", "search", "routine",
  "review", "usage", "objective", "tabs", "connections", "relations",
  "code-agent", "computers", "self-host", "side-chat", "sub-agents"];
/** Drawings named by releases published before `changes` existed. Nothing renders them anymore. */
const RETIRED_DRAWINGS = ["shield", "board", "assistant", "pages", "connections", "activity", "desktop",
  "smart-fill", "smart-assign", "microphone", "relations", "pull-request", "tabs",
  "triage", "providers", "performance", "merge", "deadline",
  "phone", "memory", "reminder", "inbox", "database", "search", "conversation",
  "routines", "graph", "sidebar", "coding-agent", "forecast",
  "invite", "share", "presence", "welcome", "router"];
/** The groups of a release's other changes, in display order. Their labels are in `Changelog.category_*`. */
export const CHANGELOG_CATEGORIES = ["collaboration", "code", "issues", "pages", "numo", "apps", "account", "self-hosting"];
/** A release shows at most this many illustrated highlights. */
export const MAX_HIGHLIGHTS = 4;
export const VERSION_PATTERN = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
export const MIN_CHANGELOG_VERSION = "0.11.0";

/** Negative, zero or positive as `a` is older than, equal to or newer than `b`. */
export function compareChangelogVersions(a, b) {
  const left = a.split(".").map(Number);
  const right = b.split(".").map(Number);
  for (let i = 0; i < 3; i++) {
    if (left[i] !== right[i]) return left[i] - right[i];
  }
  return 0;
}

/** Older announcements remain archived but are excluded from the public catalog. */
export function isSupportedChangelogVersion(version) {
  if (!VERSION_PATTERN.test(version)) return false;
  return compareChangelogVersions(version, MIN_CHANGELOG_VERSION) >= 0;
}

/**
 * The releases an instance of `version` may announce: none newer than itself
 * (MIN-1181). An unreadable version (a development build) bounds nothing.
 */
export function releasesUpTo(index, version) {
  if (!version || !VERSION_PATTERN.test(version)) return index;
  return index.filter(r => compareChangelogVersions(r.version, version) <= 0);
}

function assert(condition, message) {
  if (!condition) throw new Error(`Invalid changelog: ${message}`);
}
function keys(value, allowed, field) {
  assert(value && typeof value === "object" && !Array.isArray(value), `${field} must be an object`);
  assert(Object.keys(value).every(key => allowed.includes(key)), `${field} contains unknown fields`);
}
function text(value, max, field) {
  assert(typeof value === "string" && value.trim() && value.length <= max, `${field} must contain 1–${max} characters`);
  assert(!value.includes("—"), `${field} must not contain an em dash`);
}
/** Published before `changes` existed: every feature carried a drawing and full paragraphs. */
const RETIRED_LIMITS = { title: 90, summary: 320, details: 6, paragraph: 1200 };
const LIMITS = { title: 70, summary: 140, details: 3, paragraph: 400 };
function copy(value, detail = false, limits = RETIRED_LIMITS) {
  assert(value && typeof value === "object", "localized copy is required");
  assert(Object.keys(value).sort().join() === [...CHANGELOG_LOCALES].sort().join(), "provide exactly the six supported locales");
  for (const locale of CHANGELOG_LOCALES) {
    const c = value[locale];
    keys(c, detail ? ["title", "summary", "details"] : ["title", "summary"], `${locale} copy`);
    text(c.title, limits.title, `${locale}.title`);
    text(c.summary, limits.summary, `${locale}.summary`);
    if (detail) {
      assert(Array.isArray(c.details) && c.details.length >= 1 && c.details.length <= limits.details, `${locale}.details needs 1–${limits.details} paragraphs`);
      c.details.forEach(p => text(p, limits.paragraph, `${locale}.details`));
    }
  }
}
function publication(value) {
  assert(typeof value.publishedAt === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value.publishedAt)
    && Number.isFinite(Date.parse(value.publishedAt))
    && new Date(value.publishedAt).toISOString().replace(".000Z", "Z") === value.publishedAt.replace(".000Z", "Z"), "publication requires an ISO timestamp");
  assert(/^[a-f0-9]{40}$/.test(value.sha), "publication requires the production SHA");
  assert(Number.isSafeInteger(value.deploymentId) && value.deploymentId > 0, "publication requires a successful production deployment ID");
}
function featureId(value, ids) {
  assert(typeof value === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && !ids.has(value), "feature IDs must be unique stable slugs");
  ids.add(value);
}
function illustration(i, names) {
  assert(i && ["code", "icon", "image"].includes(i.kind), "feature illustration is required");
  keys(i, i.kind === "image" ? ["kind", "url", "width", "height"] : ["kind", "name"], "illustration");
  if (i.kind === "image") {
    const url = new URL(i.url);
    assert(url.protocol === "https:" && !url.username && !url.password, "images must use external HTTPS URLs");
    assert(Number.isSafeInteger(i.width) && i.width >= 200 && i.width <= 1600
      && Number.isSafeInteger(i.height) && i.height >= 100 && i.height <= 1600, "image dimensions must be bounded");
  } else assert(names.includes(i.name), "unknown illustration name");
}
/** A few illustrated highlights, then one line per remaining change, grouped by category. */
function highlightsAndChanges(value) {
  copy(value.copy, false, LIMITS);
  assert(Array.isArray(value.features) && value.features.length <= MAX_HIGHLIGHTS, `at most ${MAX_HIGHLIGHTS} highlights per release; list the rest in changes`);
  assert(Array.isArray(value.changes) && value.changes.length <= 64, "at most 64 other changes per release");
  assert(value.features.length + value.changes.length > 0, "a release announces at least one change");
  const ids = new Set();
  for (const f of value.features) {
    keys(f, ["id", "illustration", "copy"], "feature");
    featureId(f.id, ids);
    copy(f.copy, true, LIMITS);
    illustration(f.illustration, CHANGELOG_FIGURES);
    assert(f.illustration.kind !== "icon", "a highlight shows an interface fragment or an image");
  }
  for (const c of value.changes) {
    keys(c, ["id", "category", "copy"], "change");
    featureId(c.id, ids);
    assert(CHANGELOG_CATEGORIES.includes(c.category), "unknown change category");
    copy(c.copy, false, LIMITS);
  }
}
/** Releases published up to 0.50.0: every feature is a card. Kept to read their immutable records. */
function retiredFeatures(value) {
  assert(["compact", "bento"].includes(value.layout), "layout must be compact or bento");
  copy(value.copy);
  assert(Array.isArray(value.features) && value.features.length <= 64, "at most 64 features per release");
  assert(value.layout !== "bento" || value.features.length >= 2, "a bento needs at least two features");
  const ids = new Set();
  for (const f of value.features) {
    keys(f, ["id", "illustration", "copy"], "feature");
    featureId(f.id, ids);
    copy(f.copy, true);
    illustration(f.illustration, RETIRED_DRAWINGS);
  }
}
/** Accept both formats; `validateNewDraft` refuses the retired one. */
export function validateDraft(value) {
  const retired = value?.changes === undefined;
  keys(value, ["version", retired ? "layout" : "changes", "copy", "features", "evidence", "publishedAt", "sha", "deploymentId"], "release");
  assert(value && VERSION_PATTERN.test(value.version), "version must be stable SemVer");
  if (retired) retiredFeatures(value);
  else highlightsAndChanges(value);
  keys(value.evidence, ["commits", "issues"], "evidence");
  assert(value.evidence && Array.isArray(value.evidence.commits) && value.evidence.commits.length > 0
    && value.evidence.commits.every(c => /^[a-f0-9]{40}$/.test(c)), "record the shipped commit SHAs");
  assert(Array.isArray(value.evidence.issues) && value.evidence.issues.every(i => /^[A-Z]+-\d+$/.test(i)), "issue evidence must use identifiers");
  assert(Buffer.byteLength(JSON.stringify(value)) <= MAX_RELEASE_BYTES, "release exceeds the 192 KiB content budget");
  return value;
}
/** A release that is not published yet uses the current format. */
export function validateNewDraft(value) {
  validateDraft(value);
  assert(Array.isArray(value.changes), "a new release lists its highlights in features and everything else in changes");
  return value;
}
export function validateRelease(value) {
  validateDraft(value);
  publication(value);
  return value;
}
export function toIndexEntry(release) {
  const { version, layout, copy, publishedAt, sha, deploymentId, features, changes = [] } = validateRelease(release);
  return { version, ...(layout ? { layout } : {}), copy, publishedAt, sha, deploymentId,
    featureIds: [...features, ...changes].map(f => f.id) };
}
/**
 * A rewritten announcement of an already published release, shipped with the
 * application in `content/changelog/revisions/`. The published record stays
 * as it is: a revision names its SHA and announces exactly the same features,
 * under the same IDs, so every anchor and link keeps its target.
 */
export function validateRevision(value) {
  keys(value, ["version", "sha", "revisedAt", "copy", "features", "changes"], "revision");
  assert(VERSION_PATTERN.test(value.version), "version must be stable SemVer");
  assert(/^[a-f0-9]{40}$/.test(value.sha), "a revision names the published SHA");
  assert(typeof value.revisedAt === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value.revisedAt)
    && Number.isFinite(Date.parse(value.revisedAt)), "a revision is dated YYYY-MM-DD");
  highlightsAndChanges(value);
  return value;
}
/** Whether `revision` rewrites this publication record, feature for feature. */
export function revisionMatches(revision, entry) {
  const ids = [...revision.features, ...revision.changes].map(f => f.id).sort();
  return revision.version === entry.version && revision.sha === entry.sha
    && ids.join() === [...entry.featureIds].sort().join();
}
export function validateIndex(value) {
  assert(Array.isArray(value), "index must be an array");
  const versions = new Set();
  const features = new Set();
  let previous = Infinity;
  for (const r of value) {
    keys(r, ["version", "layout", "copy", "publishedAt", "sha", "deploymentId", "featureIds"], "index entry");
    assert(VERSION_PATTERN.test(r.version) && !versions.has(r.version), "duplicate or invalid index version");
    versions.add(r.version);
    publication(r);
    copy(r.copy);
    assert(r.layout === undefined || ["compact", "bento"].includes(r.layout), "invalid index layout");
    assert(Date.parse(r.publishedAt) <= previous, "index must be newest first");
    previous = Date.parse(r.publishedAt);
    assert(Array.isArray(r.featureIds) && r.featureIds.length <= 64, "index feature IDs are required");
    for (const id of r.featureIds) {
      assert(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) && !features.has(id), "feature slugs must be unique across releases");
      features.add(id);
    }
  }
  return value;
}
export function mergeIndex(index, release) {
  const entry = toIndexEntry(release);
  const existing = index.find(r => r.version === release.version);
  if (existing) {
    assert(existing.sha === entry.sha && existing.deploymentId === entry.deploymentId
      && JSON.stringify(existing) === JSON.stringify(entry), "a published version cannot be overwritten");
    return index;
  }
  return validateIndex([...index, entry].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt)));
}
