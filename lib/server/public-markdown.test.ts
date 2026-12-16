import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { createTranslator } from "next-intl";
import { loadMessages } from "@/i18n/messages";
import { locales, type Locale } from "@/i18n/config";
import { PUBLIC_ROUTES, publicPathForLocale } from "@/lib/public-routes";
import { publicMarkdownPath } from "@/lib/public-markdown-delivery";
import { SITE_URL } from "@/lib/site";
import MarkdownIt from "markdown-it";
import { createElement } from "react";
import { CookieTable } from "@/components/legal/prose";
import { legalProseMarkdown } from "@/lib/server/legal-markdown";
import { COMPARISONS, COMPARISON_FEATURE_GUIDES, type Comparison } from "@/lib/comparisons";
import { TOOL_LISTS, listTools, type ToolList } from "@/lib/tool-lists";
import { routeByKey } from "@/lib/public-routes";
import { documentationPath } from "@/lib/documentation-core.mjs";
import { getDocumentationArticle } from "@/lib/server/documentation";
import { IMPORT_GUIDES } from "@/lib/import-guides";
import { MCP_CLIENT_PAGES } from "@/lib/mcp-client-pages";
import { getMcpAgent } from "@/lib/mcp-agents";
import { MCP_ENDPOINT } from "@/lib/site";

vi.mock("next-intl/server", () => ({
  getTranslations: async ({ locale, namespace }: { locale: Locale; namespace: string }) =>
    createTranslator({ locale, messages: await loadMessages(locale), namespace,
      onError: error => { throw error; } }),
  getLocale: () => { throw new Error("Text exports must use an explicit locale"); },
}));
const { GET } = await import("@/app/md/route");
afterEach(() => vi.unstubAllEnvs());
// Each case below renders several pages of a locale through the route: about 1.5 s here, but a busy CI shard
// went past the 5 s default (it failed on main too).
const PAGE_LOOP_TIMEOUT_MS = 30_000;

describe("public site Markdown content", () => {
  it.each(locales)("renders every %s page with the requested content and canonical language", async locale => {
    vi.stubEnv("MINDDY_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("MINDDY_CHANGELOG_URL", "");
    for (const route of PUBLIC_ROUTES.filter(item => item.key !== "documentation")) {
      const path = publicPathForLocale(route, locale);
      const response = await GET(new NextRequest(`${SITE_URL}${publicMarkdownPath(path)}?route=home&locale=fr`));
      expect(response.status).toBe(200);
      expect(response.headers.get("Content-Type")).toBe("text/markdown; charset=utf-8");
      expect(response.headers.get("Content-Language")).toBe(locale);
      expect(response.headers.get("Link")).toContain(`<${SITE_URL}${path}>; rel="canonical"`);
      expect(response.headers.get("X-Robots-Tag")).toBe("noindex, follow");
      const body = await response.text();
      expect(body.startsWith("# ")).toBe(true);
      expect(body.length, route.key).toBeGreaterThan(400);
      expect(body, route.key).toContain("## ");
    }
  }, PAGE_LOOP_TIMEOUT_MS);

  it("preserves complete legal bodies, links, definitions and cookie tables", async () => {
    const terms = await (await GET(new NextRequest(`${SITE_URL}/terms.md`))).text();
    const privacy = await (await GET(new NextRequest(`${SITE_URL}/privacy.md`))).text();
    const cookies = await (await GET(new NextRequest(`${SITE_URL}/cookies.md`))).text();
    const messages = await loadMessages("en");
    const termsCopy = messages.Terms as Record<string, string>;
    const text = new MarkdownIt().parse(terms, {}).flatMap(token => token.children ?? [])
      .map(token => token.content).join("\n");
    for (const [key, value] of Object.entries(termsCopy)) {
      if (/P\d$|I\d$|Title$/.test(key) && key !== "metaTitle") {
        expect(text).toContain(value);
      }
    }
    expect(terms).toContain("mailto:");
    expect(privacy).toContain("https://www.cnil.fr");
    expect(privacy).toContain("- Account data:");
    const tokens = new MarkdownIt().parse(cookies, {});
    expect(tokens.filter(token => token.type === "table_open")).toHaveLength(3);
    expect(tokens.filter(token => token.type === "td_open")).toHaveLength(33);
    expect(cookies).toContain("minddy-tz");
    expect(cookies).toContain("minddy-analytics-declined");
  });

  it("gives the installer its own choices and released procedures", async () => {
    const body = await (await GET(new NextRequest(`${SITE_URL}/self-hosting/install.md`))).text();
    expect(body).toContain("/docs/install-locally.md");
    expect(body).toContain("/docs/install-a-server.md");
    expect(body).toContain("/docs/workspace-encryption.md");
    expect(body).toContain("version-specific");
    expect(body).not.toContain("MINDDY_RELEASE_TAG");
  });

  it.each(locales)("links %s comparisons to pricing, MCP and the published feature guides", async locale => {
    const t = createTranslator({ locale, messages: await loadMessages(locale), namespace: "Alternatives" });
    const page = (key: "pricing" | "mcp") => `${SITE_URL}${publicPathForLocale(routeByKey(key), locale)}`;
    for (const comparison of COMPARISONS) {
      const path = publicPathForLocale(routeByKey(comparison.routeKey), locale);
      const body = await (await GET(new NextRequest(`${SITE_URL}${publicMarkdownPath(path)}`))).text();
      expect(body, comparison.slug).toContain(`[${t("seePricing")}](${page("pricing")})`);
      expect(body, comparison.slug).toContain(`[${t("seeMcp")}](${page("mcp")})`);
      expect(body, comparison.slug).toContain(t("guidesLabel"));
      for (const id of Object.values(COMPARISON_FEATURE_GUIDES)) {
        const article = getDocumentationArticle(id, locale);
        const link = `(${SITE_URL}${documentationPath(id, locale)})`;
        if (article) expect(body, `${comparison.slug} ${id}`).toContain(`[${article.title}]${link}`);
        else expect(body, `${comparison.slug} ${id}`).not.toContain(link);
      }
      // The sourced table and its official links stay in the export.
      expect(body).toContain(comparison.pricingUrl);
      expect(body).toContain(comparison.docsUrl);
      // A product with an import guide gets its export steps; the others do not.
      const importGuide = (comparison as Comparison).importGuide;
      const guide = IMPORT_GUIDES.find((item) => item.id === importGuide);
      if (guide) {
        // The loaded catalog is untyped, so the translator does not know this message's placeholder.
        const title = (t as unknown as (key: string, values: Record<string, string>) => string)("importTitle", { name: guide.label });
        expect(body, comparison.slug).toContain(`## ${title}`);
        if (guide.command) expect(body, comparison.slug).toContain(guide.command);
      } else {
        expect(body, comparison.slug).not.toContain(t("importBody"));
      }
    }
  }, PAGE_LOOP_TIMEOUT_MS);

  it.each(locales)("gives each %s MCP client page its exact setup artifact", async locale => {
    for (const page of MCP_CLIENT_PAGES) {
      const path = publicPathForLocale(routeByKey(page.routeKey), locale);
      const body = await (await GET(new NextRequest(`${SITE_URL}${publicMarkdownPath(path)}`))).text();
      expect(body, page.slug).toContain(getMcpAgent(page.agent).build(MCP_ENDPOINT));
      expect(body, page.slug).toContain(publicPathForLocale(routeByKey("listAgentTrackers"), locale));
    }
    // The overview links each client to its own page.
    const overview = await (await GET(new NextRequest(`${SITE_URL}${publicMarkdownPath(publicPathForLocale(routeByKey("mcp"), locale))}`))).text();
    for (const page of MCP_CLIENT_PAGES) {
      expect(overview, page.slug).toContain(`(${SITE_URL}${publicPathForLocale(routeByKey(page.routeKey), locale)})`);
    }
  }, PAGE_LOOP_TIMEOUT_MS);

  it("serves a published changelog version and refuses an unknown one", async () => {
    vi.stubEnv("MINDDY_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("MINDDY_CHANGELOG_URL", "");
    const response = await GET(new NextRequest(`${SITE_URL}/fr/nouveautes/0.11.0.md`));
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Language")).toBe("fr");
    expect(response.headers.get("Link")).toContain(`<${SITE_URL}/fr/nouveautes/0.11.0>; rel="canonical"`);
    expect(await response.text()).toMatch(/^# minddy 0\.11\.0: /);
    expect((await GET(new NextRequest(`${SITE_URL}/changelog/9.9.9.md`))).status).toBe(404);
    // The changelog index links each release to its page.
    const index = await (await GET(new NextRequest(`${SITE_URL}/changelog.md`))).text();
    expect(index).toContain(`(${SITE_URL}/changelog/0.11.0)`);
  });

  it.each(locales)("keeps every %s tool list's tools and sources in the export", async locale => {
    const t = createTranslator({ locale, messages: await loadMessages(locale), namespace: "Alternatives" });
    for (const list of TOOL_LISTS) {
      const path = publicPathForLocale(routeByKey(list.routeKey), locale);
      const body = await (await GET(new NextRequest(`${SITE_URL}${publicMarkdownPath(path)}`))).text();
      const rows = new MarkdownIt().parse(body, {}).filter(token => token.type === "tr_open");
      expect(rows, list.slug).toHaveLength(listTools(list).length + 1);
      for (const tool of listTools(list)) {
        expect(body, `${list.slug} ${tool.id}`).toContain(`### ${tool.name}`);
        for (const column of list.columns) {
          const source = tool.sources[column];
          if (source && !source.startsWith("/")) expect(body, `${list.slug} ${tool.id} ${column}`).toContain(`](${source})`);
        }
      }
      // A list about leaving Jira or Linear ends with that tool's export steps.
      const guide = IMPORT_GUIDES.find((item) => item.id === (list as ToolList).importGuide);
      if (guide?.command) expect(body, list.slug).toContain(guide.command);
      else if (guide) expect(body, list.slug).toContain(t("importBody"));
      else expect(body, list.slug).not.toContain(t("importBody"));
    }
  }, PAGE_LOOP_TIMEOUT_MS);

  it("preserves literal punctuation and column boundaries in legal tables", async () => {
    const body = await legalProseMarkdown(createElement(CookieTable, {
      caption: "Storage", description: "Literal values",
      headers: { name: "Name | key", purpose: "Purpose", duration: "Duration" },
      rows: [{ name: String.raw`path\|name`, purpose: "[required] *literal*", duration: "line\nbreak" }],
    }));
    const tokens = new MarkdownIt().parse(body, {});
    expect(tokens.filter(token => token.type === "th_open")).toHaveLength(3);
    expect(tokens.filter(token => token.type === "td_open")).toHaveLength(3);
    const cells = tokens.filter(token => token.type === "inline").slice(-6)
      .map(token => token.children?.map(child => child.content).join(""));
    expect(cells).toEqual(["Name | key", "Purpose", "Duration", String.raw`path\|name`, "[required] *literal*", "line break"]);
  });

  it.each([0, 1, 2, 3, 4])("preserves %i backslashes before table delimiters without injecting columns", async count => {
    const literal = "\\".repeat(count) + "|value|" + "\\".repeat(count);
    const body = await legalProseMarkdown(createElement(CookieTable, {
      caption: "Storage", description: "Literal values",
      headers: { name: literal, purpose: "Purpose", duration: "Duration" },
      rows: [{ name: literal, purpose: "first\r\nsecond\rthird", duration: literal }],
    }));
    const tokens = new MarkdownIt().parse(body, {});
    expect(tokens.filter(token => token.type === "th_open")).toHaveLength(3);
    expect(tokens.filter(token => token.type === "td_open")).toHaveLength(3);
    const cells = tokens.filter(token => token.type === "inline").slice(-6)
      .map(token => token.children?.map(child => child.content).join(""));
    expect(cells).toEqual([literal, "Purpose", "Duration", literal, "first second third", literal]);
  });

  it("preserves direct legacy /md query access, including the documentation index", async () => {
    const query = await GET(new NextRequest(`${SITE_URL}/md?route=privacy&locale=de`));
    expect(await query.text()).toBe(await (await GET(new NextRequest(`${SITE_URL}/de/datenschutz.md`))).text());
    const index = await GET(new NextRequest(`${SITE_URL}/md?route=documentation&locale=fr`));
    expect(index.headers.get("Content-Language")).toBe("fr");
    expect(await index.text()).toContain("/fr/documentation/issues.md");
  });
});
