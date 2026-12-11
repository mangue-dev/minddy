import { describe, expect, it } from "vitest";
import { locales } from "@/i18n/config";
import { publicPathForLocale, routeByKey } from "./public-routes";
import { changelogVersionPath, resolveChangelogVersionPath } from "./changelog-routes";
import { CHANGELOG_ROOTS } from "../next.config.mjs";

describe("changelog version paths", () => {
  it("resolves a version under the changelog of every locale", () => {
    for (const locale of locales) {
      const path = changelogVersionPath("0.45.1", locale);
      expect(path).toBe(`${publicPathForLocale(routeByKey("changelog"), locale)}/0.45.1`);
      expect(resolveChangelogVersionPath(path)).toEqual({ version: "0.45.1", locale, englishPath: "/changelog/0.45.1" });
    }
  });

  it("ignores the feed, malformed versions and other sections", () => {
    for (const path of [
      "/changelog",
      "/changelog/rss.xml",
      "/changelog/rss.css",
      "/changelog/0.45",
      "/changelog/v0.45.1",
      "/changelog/0.45.1/extra",
      "/changelog/00.45.1",
      "/fr/changelog/0.45.1",
      "/pricing/0.45.1",
      "/0.45.1",
    ]) {
      expect(resolveChangelogVersionPath(path), path).toBeNull();
    }
  });

  it("caches version pages under the same roots as the routes table", () => {
    expect([...CHANGELOG_ROOTS].sort()).toEqual(
      locales.map((locale) => publicPathForLocale(routeByKey("changelog"), locale)).sort(),
    );
  });
});
