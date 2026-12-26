import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { embeddedHistory, getChangelogFeature, getChangelogIndex, getChangelogPage, getChangelogRelease, getLatestHighlight } from "./changelog";
import index from "@/content/changelog/index.json";
const release = JSON.parse(readFileSync("content/changelog/releases/0.11.0.json", "utf8"));
const revision = JSON.parse(readFileSync("content/changelog/revisions/0.11.0.json", "utf8"));
/** The checked-in index, titled by the revision of each release that needs one. */
const revisedIndex = index.map((entry) => {
  const file = `content/changelog/revisions/${entry.version}.json`;
  // Only the releases in the retired format, up to 0.50.0, need a revision.
  if (!("layout" in entry) && !existsSync(file)) return entry;
  const { copy, revisedAt } = JSON.parse(readFileSync(file, "utf8"));
  return { ...entry, copy, revisedAt };
});
/** A release in the current format: one highlight, the rest in `changes`. */
const highlighted = (version: string, day: number) => {
  const { layout: _layout, ...value } = structuredClone(release);
  const [highlight] = structuredClone(revision.features);
  highlight.id = `new-${version.replaceAll(".", "-")}`;
  return { ...value, version, publishedAt: `2026-10-0${day}T12:00:00Z`, copy: structuredClone(revision.copy), features: [highlight], changes: [] as unknown[] };
};

beforeEach(() => { vi.stubEnv("MINDDY_CHANGELOG_URL", "https://catalog.example.test"); });
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
const unavailable = () => vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 404 })));

describe("public changelog content", () => {
  it("uses verified history if the remote index is unavailable", async () => {
    unavailable();
    expect(await getChangelogIndex()).toEqual(revisedIndex);
  });
  it("includes ready-to-open details in one locale and omits private evidence", async () => {
    unavailable();
    const pages = [];
    let after: string | undefined;
    do {
      const page = await getChangelogPage("fr", after);
      pages.push(page);
      after = page.next ?? undefined;
    } while (after);
    const oldest = pages.at(-1)!.releases.at(-1)!;
    expect(oldest.version).toBe("0.11.0");
    expect(oldest.title).toBe(revision.copy.fr.title);
    expect(oldest.features[0]).not.toHaveProperty("copy");
    expect(oldest.features[0].details).toEqual(revision.features[0].copy.fr.details);
    expect(oldest.changes[0]).not.toHaveProperty("copy");
    expect(oldest).not.toHaveProperty("evidence");
    for (const page of pages) expect(Buffer.byteLength(JSON.stringify(page))).toBeLessThan(48 * 1024);
    await expect(getChangelogPage("fr", "99.0.0")).rejects.toThrow("Unknown changelog cursor");
  });
  it("shows every release published up to the instance's version without a catalog (MIN-1181)", async () => {
    unavailable();
    expect(index.map(r => r.version)).toContain("0.50.0");
    expect((await getChangelogIndex()).map(r => r.version)).toEqual(index.map(r => r.version));
    expect(embeddedHistory("0.30.1").map(r => r.version)).toEqual(["0.30.1", "0.30.0", "0.20.1", "0.20.0", "0.11.1", "0.11.0"]);
    expect(embeddedHistory("0.11.0").map(r => r.version)).toEqual(["0.11.0"]);
    // A development build has no stable version to bound the history by.
    expect(embeddedHistory("").map(r => r.version)).toEqual(index.map(r => r.version));
  });
  describe("the version a self-hosted instance runs (MIN-1297)", () => {
    // Published releases keep their draft: the history stops before this one, so
    // that later releases joining it leave these cases unchanged.
    const own = "0.60.1";
    const before = index.slice(index.findIndex(r => r.version === own) + 1);
    const builtAt = "2026-12-28T09:30:00.000Z";
    const load = async (edition: string, version = own) => {
      vi.stubEnv("MINDDY_EDITION", edition);
      vi.stubEnv("NEXT_PUBLIC_APP_VERSION", version);
      vi.stubEnv("MINDDY_BUILD_DATE", builtAt);
      vi.resetModules();
      vi.doMock("@/content/changelog/index.json", () => ({ default: before }));
      return import("./changelog");
    };
    afterEach(() => { vi.doUnmock("@/content/changelog/index.json"); vi.resetModules(); });

    it("is announced from its draft, dated from the build", async () => {
      unavailable();
      const changelog = await load("self-hosted");
      const draft = JSON.parse(readFileSync(`content/changelog/drafts/${own}.json`, "utf8"));
      const [newest] = (await changelog.getChangelogPage("fr")).releases;
      expect(newest).toMatchObject({ version: own, publishedAt: builtAt, title: draft.copy.fr.title });
      expect(newest.changes.map(({ id }) => id)).toEqual(draft.changes.map(({ id }: { id: string }) => id));
      expect(newest).not.toHaveProperty("evidence");
      expect((await changelog.getChangelogIndex())[1].version).toBe("0.60.0");
    });

    it("stays unannounced on minddy Cloud until it is published", async () => {
      unavailable();
      const changelog = await load("cloud");
      expect((await changelog.getChangelogIndex())[0].version).toBe("0.60.0");
      expect(await changelog.getChangelogRelease(own)).toBeNull();
    });

    it("gives way to a catalog, and to a build without a draft", async () => {
      unavailable();
      expect((await (await load("self-hosted", "0.60.99")).getChangelogIndex())[0].version).toBe("0.60.0");
      const { toIndexEntry } = await import("@/scripts/changelog-lib.mjs");
      vi.stubGlobal("fetch", vi.fn(async () => Response.json([toIndexEntry(release)])));
      expect((await (await load("self-hosted")).getChangelogIndex()).map(r => r.version)).toEqual(["0.11.0"]);
    });
  });
  it("points the landing at the newest highlight, past a release of fixes", async () => {
    unavailable();
    // A patch release announces fixes alone, and has no highlight to point at.
    const newest = (await Promise.all(index.map(async ({ version }) => (await getChangelogRelease(version))!)))
      .find(({ features }) => features.length > 0)!.version;
    const latest = await getLatestHighlight("fr");
    const [first] = (await getChangelogRelease(newest))!.features;
    expect(latest).toEqual({ id: first.id, version: newest, title: first.copy.fr.title });
    const { toIndexEntry } = await import("@/scripts/changelog-lib.mjs");
    const major = highlighted("1.0.0", 1);
    const patch = { ...highlighted("1.0.1", 2), features: [], changes: structuredClone(revision.changes).map((change: { id: string }, i: number) => ({ ...change, id: `fix-${i}` })) };
    const files: Record<string, unknown> = { "index.json": [patch, major].map(toIndexEntry), "releases/1.0.1.json": patch, "releases/1.0.0.json": major };
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      const file = files[url.replace("https://catalog.example.test/", "")];
      return file ? Response.json(file) : new Response("", { status: 404 });
    }));
    expect(await getLatestHighlight("de")).toMatchObject({ id: major.features[0].id, version: "1.0.0" });
  });
  it("does not make the landing wait for a slow catalog", async () => {
    vi.useFakeTimers();
    try {
      vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {})));
      const latest = getLatestHighlight("en");
      await vi.advanceTimersByTimeAsync(1000);
      expect(await latest).toBeNull();
    } finally { vi.useRealTimers(); }
  });
  it("preserves retained feature anchors and rejects retired features and releases", async () => {
    unavailable();
    for (const { version, featureIds } of index) {
      for (const id of featureIds) expect(await getChangelogFeature(id, "de")).toMatchObject({ id, version });
    }
    expect(await getChangelogFeature("notebook-agent", "de")).toBeNull();
    expect(await getChangelogRelease("0.10.25")).toBeNull();
  });
  it("filters obsolete remote versions while retaining later releases and localized pagination", async () => {
    const old = { ...structuredClone(release), version: "0.10.100", publishedAt: "2026-09-01T12:00:00Z", layout: "compact", features: [] };
    const future = [4, 3, 2, 1].map(n => highlighted(`0.11.${n}`, n));
    const { toIndexEntry } = await import("@/scripts/changelog-lib.mjs");
    const catalog = [...future, release, old];
    vi.stubGlobal("fetch", vi.fn(async (url: string) => Response.json(url.endsWith("index.json")
      ? catalog.map(toIndexEntry) : catalog.find(r => url.endsWith(`/releases/${r.version}.json`)))));
    expect((await getChangelogIndex()).map(r => r.version)).toEqual(["0.11.4", "0.11.3", "0.11.2", "0.11.1", "0.11.0"]);
    const first = await getChangelogPage("de");
    expect(first.releases).toHaveLength(4);
    expect(first.releases[0].features[0].details).toEqual(revision.features[0].copy.de.details);
    const second = await getChangelogPage("de", first.next!);
    expect(second.releases.map(r => r.version)).toEqual(["0.11.0"]);
    expect(second.next).toBeNull();
    expect(await getChangelogRelease(old.version)).toBeNull();
    await expect(getChangelogPage("de", old.version)).rejects.toThrow("Unknown changelog cursor");
  });
  it("never exposes a version outside the publication index", async () => {
    unavailable();
    expect(await getChangelogRelease("99.0.0")).toBeNull();
    expect(await getChangelogFeature("unpublished-feature", "en")).toBeNull();
  });
  it("uses shorter pages when ready-to-open details would exceed the payload budget", async () => {
    const future = [2, 1].map(n => {
      const value = highlighted(`0.11.${n}`, n);
      value.changes = Array.from({ length: 60 }, (_, i) => ({
        id: `large-${n}-${i}`, category: "apps",
        copy: Object.fromEntries(Object.keys(release.copy).map(locale => [locale, { title: "é".repeat(70), summary: "é".repeat(140) }])),
      }));
      return value;
    });
    const { toIndexEntry } = await import("@/scripts/changelog-lib.mjs");
    const catalog = [...future, release];
    vi.stubGlobal("fetch", vi.fn(async (url: string) => Response.json(url.endsWith("index.json")
      ? catalog.map(toIndexEntry) : catalog.find(r => url.endsWith(`/releases/${r.version}.json`)))));
    const first = await getChangelogPage("en");
    expect(first.releases.map(r => r.version)).toEqual(["0.11.2"]);
    expect(first.next).toBe("0.11.2");
    const second = await getChangelogPage("en", first.next!);
    expect(second.releases.map(r => r.version)).toEqual(["0.11.1", "0.11.0"]);
    expect(second.next).toBeNull();
    for (const page of [first, second]) expect(Buffer.byteLength(JSON.stringify(page))).toBeLessThan(48 * 1024);
  });
  it("reads a record in the retired format as a plain list when no revision ships with it", async () => {
    const retired = { ...structuredClone(release), version: "0.11.2", publishedAt: "2026-10-08T12:00:00Z" };
    retired.features.forEach((feature: { id: string }) => { feature.id = `${feature.id}-retired`; });
    const { toIndexEntry } = await import("@/scripts/changelog-lib.mjs");
    vi.stubGlobal("fetch", vi.fn(async (url: string) => Response.json(url.endsWith("index.json") ? [toIndexEntry(retired)] : retired)));
    const announced = (await getChangelogRelease("0.11.2"))!;
    expect(announced.features).toEqual([]);
    expect(announced.changes.map(({ id, category }) => ({ id, category }))).toEqual(retired.features.map(({ id }: { id: string }) => ({ id, category: null })));
  });
  it("ignores remote content whose publication metadata disagrees with its index", async () => {
    const historical = JSON.parse(readFileSync("content/changelog/releases/0.11.0.json", "utf8"));
    const mismatch = { ...historical, sha: "f".repeat(40), copy: { ...historical.copy, en: { title: "Wrong release", summary: "Wrong" } } };
    vi.stubGlobal("fetch", vi.fn(async (url: string) => Response.json(url.endsWith("index.json") ? index : mismatch)));
    expect((await getChangelogRelease("0.11.0"))!.copy.en.title).toBe(revision.copy.en.title);
  });
  it("rejects remote duplicate versions without losing verified history", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json([index[0], index[0]])));
    expect(await getChangelogIndex()).toEqual(revisedIndex);
  });
  it("keeps every historical page under the bounded payload budget", async () => {
    unavailable();
    for (const locale of ["en", "fr", "de", "pt-BR", "it", "es"] as const) {
      let after: string | undefined;
      do {
        const page = await getChangelogPage(locale, after);
        expect(Buffer.byteLength(JSON.stringify(page))).toBeLessThan(48 * 1024);
        after = page.next ?? undefined;
      } while (after);
    }
  });
});
