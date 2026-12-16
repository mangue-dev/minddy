import { afterEach, describe, expect, it, vi } from "vitest";
import { locales } from "@/i18n/config";
import { PUBLIC_ROUTES, routeByKey } from "@/lib/public-routes";
import { BLOG_PATHS } from "@/lib/blog";
import de from "@/messages/de.json";
import en from "@/messages/en.json";
import es from "@/messages/es.json";
import fr from "@/messages/fr.json";
import itMessages from "@/messages/it.json";
import ptBR from "@/messages/pt-BR.json";
import sitemap from "@/app/sitemap";
import { getPublishedDocumentation } from "@/lib/server/documentation";
import { getChangelogIndex } from "@/lib/server/changelog";

const CATALOGS = { en, fr, de, "pt-BR": ptBR, it: itMessages, es } as const;


afterEach(() => vi.unstubAllEnvs());

describe("public SEO surface", () => {
  it("gives every indexable route a unique, search-sized title and description", () => {
    for (const locale of locales) {
      const catalog = CATALOGS[locale] as unknown as Record<string, Record<string, string>>;
      const metadata = PUBLIC_ROUTES.map((route) => {
        const namespace = catalog[route.namespace];
        expect(namespace, `${locale}.${route.namespace}`).toBeDefined();
        return {
          key: route.key,
          title: namespace.metaTitle,
          description: namespace.metaDescription,
        };
      });

      expect(new Set(metadata.map(({ title }) => title)).size).toBe(metadata.length);
      expect(new Set(metadata.map(({ description }) => description)).size).toBe(metadata.length);

      for (const item of metadata) {
        const route = routeByKey(item.key);
        const renderedTitle = route.titleIsAbsolute ? item.title : `${item.title} · minddy`;
        expect(renderedTitle.length, `${locale}.${item.key} title`).toBeGreaterThanOrEqual(8);
        expect(renderedTitle.length, `${locale}.${item.key} title`).toBeLessThanOrEqual(70);
        expect(item.description.length, `${locale}.${item.key} description`).toBeGreaterThanOrEqual(40);
        expect(item.description.length, `${locale}.${item.key} description`).toBeLessThanOrEqual(170);
      }
    }
  });

  it("uses the approved English positioning on core and platform pages", () => {
    expect(en.Landing.metaTitle).toContain("open-source project management");
    expect(en.Landing.metaDescription).toContain("connected AI agents");
    expect(en.SelfHosting.metaDescription).toContain("GNU AGPL v3.0");

    for (const namespace of [en.DownloadMacos, en.DownloadLinux, en.DownloadWindows]) {
      expect(namespace.metaTitle).toContain("native open-source issue tracker");
      expect(namespace.openSourceBody).toContain("GNU AGPL v3.0");
    }

    const mobileCopy = Object.values(en.DownloadMobile).join(" ");
    // The page installs the web app from the browser. It no longer says there
    // is no App Store app: the iOS app is on its way (MIN-907), and the page
    // must stay true once it ships.
    expect(mobileCopy).toContain("web app");
    expect(mobileCopy).not.toMatch(/no minddy application in the iOS App Store/);
  });

  it("keeps a mobile guide route and retires desktop guide pages", () => {
    const expected = {
      downloadMobile: "/download/mobile-pwa",
    } as const;

    expect(PUBLIC_ROUTES.some(route => ["downloadMacos", "downloadLinux", "downloadWindows"].includes(route.key))).toBe(false);

    for (const key of Object.keys(expected) as Array<keyof typeof expected>) {
      const route = routeByKey(key);
      expect(route.en).toBe(expected[key]);
      expect(Object.keys(route.localized)).toHaveLength(4);
    }
  });

  it("lists every locale variant once with reciprocal sitemap alternates", async () => {
    vi.stubEnv("MINDDY_EDITION", "cloud");
    const all = await sitemap();
    const isBlog = (url: string) => BLOG_PATHS.has(new URL(url).pathname);
    const entries = all.filter(({ url }) => !isBlog(url));
    const releases = (await getChangelogIndex()).length;
    expect(releases).toBeGreaterThan(0);
    expect(entries).toHaveLength((PUBLIC_ROUTES.length + getPublishedDocumentation("en").length + releases) * locales.length);
    expect(new Set(all.map(({ url }) => url)).size).toBe(all.length);

    for (const entry of entries) {
      const languages = entry.alternates?.languages;
      expect(languages).toBeDefined();
      expect(Object.keys(languages ?? {})).toHaveLength(locales.length + 1);
      expect(languages?.["x-default"]).toBeDefined();
    }
  });

  it("lists the English-only blog once per URL, with itself as x-default (MIN-1177)", async () => {
    vi.stubEnv("MINDDY_EDITION", "cloud");
    const blog = (await sitemap()).filter(({ url }) => BLOG_PATHS.has(new URL(url).pathname));
    expect(blog.map(({ url }) => new URL(url).pathname).sort()).toEqual([...BLOG_PATHS].sort());
    for (const entry of blog) {
      expect(entry.alternates?.languages).toEqual({ en: entry.url, "x-default": entry.url });
    }
  });

  it("lists only the documentation on a self-hosted instance (MIN-1158)", async () => {
    vi.stubEnv("MINDDY_EDITION", "self-hosted");
    const entries = await sitemap();
    const documentationRoutes = PUBLIC_ROUTES.filter((route) => route.key === "documentation").length;
    expect(entries).toHaveLength((documentationRoutes + getPublishedDocumentation("en").length) * locales.length);
    expect(entries.some(({ url }) => new URL(url).pathname === "/pricing")).toBe(false);
  });

  it("keeps every catalog in the supported locale set", () => {
    expect(Object.keys(CATALOGS).sort()).toEqual([...locales].sort());
  });
});
