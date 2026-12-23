import type { MessageKey } from "@/lib/i18n-keys";
import type { NextRequest } from "next/server";
import { resolvePublicMarkdownDelivery } from "@/lib/public-markdown-delivery";
import { renderLegalContent, isLegalContentKey } from "@/lib/server/legal-markdown";
import { documentationMarkdownResponse } from "@/lib/server/documentation-markdown";
import { resolveDocumentationDelivery } from "@/lib/documentation-delivery";
import { documentationPath } from "@/lib/documentation-core.mjs";
import { selfHostingRelease } from "@/lib/self-hosting-release";
import { quickInstallCommand, verifiedInstallCommand } from "@/lib/self-hosting-install-command";
import { getTranslations } from "next-intl/server";
import { standaloneMobileInstallGuideCopy } from "@/components/marketing/mobile-install-guide-copy";
import { locales, defaultLocale, type Locale } from "@/i18n/config";
import { MARKDOWN_LOCALE_COPY } from "@/lib/markdown-locale-copy";
import { BILLING_PLANS } from "@/lib/billing-plans";
import { getPlanPrices } from "@/lib/server/plan-prices";
import { planFeatureLabels } from "@/lib/plan-features";
import { getChangelogIndex, getChangelogRelease } from "@/lib/server/changelog";
import { changelogVersionPath, resolveChangelogVersionPath } from "@/lib/changelog-routes";
import {
  COMPARISONS,
  COMPARISON_FEATURES,
  COMPARISON_POINTS,
  COMPARISON_ROWS,
  type Comparison,
} from "@/lib/comparisons";
import { TOOL_LISTS, listTools, toolCellKey, type ToolList } from "@/lib/tool-lists";
import { MCP_AGENTS, getMcpAgent, type McpAgent } from "@/lib/mcp-agents";
import { MCP_CLIENT_PAGES, mcpClientPageByAgent, type McpClientPage } from "@/lib/mcp-client-pages";
import { COMMAND_MENU_SHORTCUT_TEXT, IMPORT_GUIDES, type ImportGuide } from "@/lib/import-guides";
import { APP_STORE_URL } from "@/lib/desktop/install-prompt";
import { localizedHref } from "@/lib/locale-href";
import { comparisonGuides } from "@/lib/server/comparison-guides";
import { relatedLinks, type RelatedPages } from "@/lib/server/related-links";
import { MCP_RELATED, PRICING_RELATED, SELF_HOSTING_RELATED, comparisonRelatedPages } from "@/lib/related-pages";
import {
  PUBLIC_ROUTES,
  publicPathForLocale,
  routeByKey,
  type PublicRouteKey,
} from "@/lib/public-routes";
import { MCP_ENDPOINT, MINDDY_REPOSITORY_URL, SITE_URL } from "@/lib/site";
import {
  FAQ_KEYS,
  MCP_CLIENT_FAQ_KEYS,
  MCP_FAQ_KEYS,
  PRICING_FAQ_KEYS,
} from "@/components/marketing/faq-keys";

/**
 * Markdown version of public pages (MIN-88), served upon negotiation of
 * content: `Accept: text/markdown` on `/` or `/fr/tarifs` comes here, rewritten
 * by the proxy. Each HTML page also announces it with a header
 * `Link: <…>; rel="alternate"; type="text/markdown"`.
 *
 * **Why.** An agent that reads a page otherwise downloads 440 KB of HTML to
 * extract 4 KB of text and must infer the structure along the way. Markdown
 * provides the same hierarchical content without unnecessary markup. This is
 * one of the findings from Cloudflare's agentic auditor, and the only one on
 * that list that requires us to produce an additional representation.
 *
 * **What it is not.** It is not a byte-for-byte mirror of the HTML. The content
 * is rebuilt from the same i18n keys as the components, while its order and
 * grouping are adapted for a text reader. Legal bodies share their server
 * components with HTML, preserving the full text without a second source.
 */

const KEYS = new Set<string>(PUBLIC_ROUTES.map((route) => route.key));

/** The comparisons, found by the route key that the proxy gives us. */
const COMPARISON_BY_ROUTE = new Map<string, Comparison>(
  COMPARISONS.map((comparison) => [comparison.routeKey, comparison]),
);

/** The MCP client setup pages, found by their route key. */
const MCP_CLIENT_BY_ROUTE = new Map<string, McpClientPage>(MCP_CLIENT_PAGES.map((page) => [page.routeKey, page]));

/** The tool lists, found by their route key. */
const TOOL_LIST_BY_ROUTE = new Map<string, ToolList>(TOOL_LISTS.map((list) => [list.routeKey, list]));

const DOWNLOAD_PLATFORM_NAMESPACES = {
  downloadMobile: "DownloadMobile",
} as const;

type DownloadPlatformRouteKey = keyof typeof DOWNLOAD_PLATFORM_NAMESPACES;

function isDownloadPlatformRoute(key: PublicRouteKey): key is DownloadPlatformRouteKey {
  return key in DOWNLOAD_PLATFORM_NAMESPACES;
}

/**
 * Which page to render, and in what language — read in the HEADERS set by the
 * proxy, with the query as a backup.
 *
 * The proxy originally passed the information in the query
 * (`/md?route=pricing&locale=fr`). That did not work: after a middleware
 * rewrite, Next 16 gives the route handler the original URL (`request.nextUrl`
 * and `request.url` both equal `/pricing`), not the target. `route` was therefore
 * absent, `/md` used its default, and every page served the landing Markdown.
 * This was observed while building the Markdown version of the MIN-93 pages.
 *
 * Request headers survive the rewrite; `x-minddy-locale` already reaches
 * `i18n/request.ts` through this path.
 *
 * The query remains the fallback so `/md?route=…&locale=…` continues to work
 * when called directly, which is useful for inspecting a page.
 */
function requested(request: NextRequest): { rawKey: string; rawLocale: string } {
  const params = request.nextUrl.searchParams;
  const delivery = resolvePublicMarkdownDelivery(request.nextUrl.pathname);
  return {
    rawKey: delivery?.route.key ?? request.headers.get("x-minddy-route") ?? params.get("route") ?? "",
    rawLocale: delivery?.locale ?? request.headers.get("x-minddy-locale") ?? params.get("locale") ?? "",
  };
}

export async function GET(request: NextRequest): Promise<Response> {
  const { rawKey, rawLocale } = requested(request);

  const key = (KEYS.has(rawKey) ? rawKey : "home") as PublicRouteKey;
  const locale = ((locales as readonly string[]).includes(rawLocale)
    ? rawLocale
    : defaultLocale) as Locale;

  if (resolveDocumentationDelivery(request.nextUrl.pathname)) return documentationMarkdownResponse(request.url);
  // Changelog versions are not table rows: Next keeps the original URL through
  // the proxy's rewrite, so the version is read back from it (MIN-1136).
  const changelogVersion = resolveChangelogVersionPath(request.nextUrl.pathname.replace(/\.md$/, ""));
  if (changelogVersion) return renderChangelogVersion(changelogVersion.version, changelogVersion.locale);
  if (key === "documentation") {
    return documentationMarkdownResponse(new URL(documentationPath(null, locale) + ".md", request.url).href);
  }
  const route = routeByKey(key);
  const canonical = `${SITE_URL}${publicPathForLocale(route, locale)}`;

  let body: string;
  if (key === "home") body = await renderLanding(locale, canonical);
  else if (key === "pricing") body = await renderPricing(locale, canonical);
  else if (key === "mcp") body = await renderMcp(locale, canonical);
  else if (MCP_CLIENT_BY_ROUTE.has(key))
    body = await renderMcpClient(MCP_CLIENT_BY_ROUTE.get(key)!, locale, canonical);
  else if (key === "selfHosting") body = await renderSelfHosting(locale, canonical);
  else if (key === "selfHostingInstall") body = await renderSelfHostingInstall(locale, canonical);
  else if (key === "download") body = await renderDownload(locale, canonical);
  else if (isDownloadPlatformRoute(key))
    body = await renderDownloadPlatform(key, locale, canonical);
  else if (key === "changelog") body = await renderChangelog(locale, canonical);
  else if (COMPARISON_BY_ROUTE.has(key))
    body = await renderComparison(COMPARISON_BY_ROUTE.get(key)!, locale, canonical);
  else if (TOOL_LIST_BY_ROUTE.has(key))
    body = await renderToolList(TOOL_LIST_BY_ROUTE.get(key)!, locale, canonical);
  else if (isLegalContentKey(key)) body = await renderLegalContent(key, locale) + `\n${MARKDOWN_LOCALE_COPY[locale].canonical}: ${canonical}\n`;
  else throw new Error(`Missing public Markdown renderer: ${key}`);

  return markdownResponse(body, locale, canonical);
}

function markdownResponse(body: string, locale: Locale, canonical: string): Response {
  return new Response(body, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Language": locale,
      "X-Robots-Tag": "noindex, follow",
      Vary: "Accept",
      Link: `<${canonical}>; rel="canonical", <${SITE_URL}/llms.txt>; rel="describedby"`,
      "Cache-Control": "public, max-age=0, s-maxage=300, stale-while-revalidate=86400",
    },
  });
}

function header(
  title: string,
  description: string,
  canonical: string,
  locale: Locale,
): string {
  return `# ${title}\n\n> ${description}\n\n${MARKDOWN_LOCALE_COPY[locale].canonical}: ${canonical}\n`;
}

/** The "See also" links of the HTML page, or nothing when it has none. */
async function renderRelated(pages: RelatedPages, locale: Locale): Promise<string[]> {
  const related = await relatedLinks(locale, pages);
  if (related.length === 0) return [];
  const t = await getTranslations({ locale, namespace: "ToolLists" });
  return [`${t("seeAlso")}\n\n${related.map((link) => `- [${link.title}](${SITE_URL}${link.path})`).join("\n")}`];
}

async function renderLanding(locale: Locale, canonical: string): Promise<string> {
  const t = await getTranslations({ locale, namespace: "Landing" });

  // The landing's chapters, in page order: title, lede, then their points.
  type Key = MessageKey<"Landing">;
  // `stems` name each item's `<stem>_title` and `<stem>_body` keys: a figure's scenes, then its points.
  const chapter = (title: Key, lede: Key, stems: readonly string[]): [string, string, Array<[string, string]>] =>
    [t(title), t(lede), stems.map((k) => [t(`${k}_title` as Key), t(`${k}_body` as Key)])];
  const stems = (prefix: string, keys: readonly string[]) => keys.map((k) => `${prefix}_${k}`);

  const sections: Array<[string, string, Array<[string, string]>]> = [
    chapter("toolsTitle", "toolsLede", [
      ...stems("toolsScene", ["launch", "follow", "merge"]),
      ...stems("tools", ["runner", "devices", "share", "board", "mcp", "pr", "review", "apps", "api"]),
    ]),
    chapter("aiTitle", "aiLede", stems("ai", ["fill", "assign", "numo", "memory", "background", "reminders", "routines", "voice", "models"])),
    chapter("trackerTitle", "trackerLede", [
      "tracker_all",
      ...stems("tracker", ["views", "objectives", "dependencies", "triage", "stats", "import"]),
    ]),
    chapter("pagesHeadline", "pagesLede", [
      ...stems("pages", ["live", "mentions", "numo"]),
      ...stems("pages", ["wiki", "db", "history"]),
    ]),
    [t("speedHeadline"), [t("speedLede"), t("speedNote")].join(" "), [
      ...(["switch", "issue", "back"] as const).map((k, i): [string, string] =>
        [t("speedMs", { ms: [60, 85, 90][i] }), t(`speed_${k}`)]),
      [t("speedPlatforms"), "macOS, Windows, Linux, iPhone, Android"],
    ]],
    chapter("detailsTitle", "detailsLede", stems("details", ["scratchpad", "feedback", "share", "inbox", "openSource", "themes"])),
    [t("editionsTitle"), t("editionsSubtitle"), [
      [t("cloudTitle"), [t("cloudBody"), t("cloudPointOne"), t("cloudPointTwo"), t("cloudPointThree")].join(" ")],
      [t("selfHostedTitle"), [t("selfHostedBody"), t("selfHostedPointOne"), t("selfHostedPointTwo"), t("selfHostedPointThree")].join(" ")],
    ]],
    [t("pricingTitle"), t("pricingSubtitle"), []],
  ];

  return [
    header(t("metaTitle"), t("metaDescription"), canonical, locale),
    `## ${t("heroTitle")}`,
    t("heroLede"),
    ...sections.flatMap(([title, subtitle, items]) => [
      `## ${title}`,
      subtitle,
      ...(items.length
        ? [items.map(([name, body]) => (name ? `- **${name}**: ${body}` : `- ${body}`)).join("\n")]
        : []),
    ]),
    `## ${t("faqTitle")}`,
    FAQ_KEYS.map((k) => `### ${t(`faq_${k}_q`)}\n\n${t(`faq_${k}_a`)}`).join("\n\n"),
    links(locale),
  ].join("\n\n") + "\n";
}

async function renderPricing(locale: Locale, canonical: string): Promise<string> {
  const [t, tb, prices] = await Promise.all([
    getTranslations({ locale, namespace: "Pricing" }),
    getTranslations({ locale, namespace: "Billing" }),
    getPlanPrices(),
  ]);
  const planNameKey = { free: "planFree", cloud: "planCloud" } as const;

  return [
    header(t("metaTitle"), t("metaDescription"), canonical, locale),
    `## ${t("heroTitle")}`,
    t("heroSubtitle"),
    // Prices come from Stripe through getPlanPrices, never from a copy — same
    // rule as structured data.
    BILLING_PLANS.map(
      (plan) =>
        `### ${tb(planNameKey[plan.id])}\n\n${prices[plan.id].month} EUR / ${MARKDOWN_LOCALE_COPY[locale].perMonth}${prices[plan.id].month > 0 ? ` (${tb("priceBeforeTax")})` : ""}\n\n${planFeatureLabels(plan, tb).map(feature => `- ${feature}`).join("\n")}`,
    ).join("\n"),
    `## ${t("comparisonTitle")}`,
    t("comparisonSubtitle"),
    `## ${t("byokTitle")}`,
    t("byokSubtitle"),
    t("byokNote"),
    "## FAQ",
    PRICING_FAQ_KEYS.map((k) => `### ${t(`faq_${k}_q`)}\n\n${t(`faq_${k}_a`)}`).join("\n\n"),
    ...(await renderRelated(PRICING_RELATED, locale)),
    links(locale),
  ].join("\n\n") + "\n";
}

/**
 * `/mcp` in Markdown (MIN-93) — the only page on the site whose text version has
 * a chance to REALLY be read by a machine, since its subject is
 * plug in a machine.
 *
 * Unlike `/llms.txt`, which addresses the wizard currently writing
 * integration, this renders the page as it is read: the blocks of
 * configuration by agent, authorization, grouped tools, and especially the
 * three sentences that you type to your agent. Exactly same sources — the register
 * `MCP_AGENTS` and the tool catalog — so neither can describe
 * a server that minddy no longer exposes.
 */
/** A client's heading on `/mcp`, linked to its own setup page when it has one. */
function mcpClientHeading(agent: McpAgent, locale: Locale): string {
  const page = mcpClientPageByAgent(agent.id);
  return page ? `[${agent.label}](${SITE_URL}${publicPathForLocale(routeByKey(page.routeKey), locale)})` : agent.label;
}

/** One MCP client's setup page (MIN-1136), in the order of its HTML. */
async function renderMcpClient(page: McpClientPage, locale: Locale, canonical: string): Promise<string> {
  const client = getMcpAgent(page.agent);
  const name = client.label;
  const [t, tp, tm, tl] = await Promise.all([
    getTranslations({ locale, namespace: "McpClient" }),
    getTranslations({ locale, namespace: page.namespace }),
    getTranslations({ locale, namespace: "Mcp" }),
    getTranslations({ locale, namespace: "Landing" }),
  ]);
  const path = (key: PublicRouteKey) => `${SITE_URL}${publicPathForLocale(routeByKey(key), locale)}`;

  return [
    header(tp("metaTitle"), tp("metaDescription"), canonical, locale),
    `## ${t("heroTitle", { client: name })}`,
    t("heroSubtitle", { client: name }),

    `## ${t("setupTitle", { client: name })}`,
    // A configuration client's own text already says which file to paste into.
    client.kind === "command" ? `${tm("kind_command")} ${tp("setupBody")}` : tp("setupBody"),
    `\`\`\`\n${client.build(MCP_ENDPOINT)}\n\`\`\``,
    tm("heroNote"),

    `## ${t("workTitle", { client: name })}`,
    tm("flowsSubtitle"),
    (["plan", "track", "create"] as const).map((key) =>
      `### ${tm(`flow_${key}_title`)}\n\n${tm(`flow_${key}_body`)}\n\n> ${tm(`flow_${key}_prompt`)}`,
    ).join("\n\n"),
    `### ${t("trackTitle", { client: name })}`,
    t("trackBody", { client: name }),
    (["read", "plan", "track", "create", "comment", "wiki", "review"] as const)
      .map((key) => `- ${tl(`agentsCapability_${key}`)}`).join("\n"),
    `[${t("compareLink")}](${path("listAgentTrackers")})`,

    `## ${tl("faqTitle")}`,
    MCP_CLIENT_FAQ_KEYS.map((key) => `### ${tm(`faq_${key}_q`)}\n\n${tm(`faq_${key}_a`)}`).join("\n\n"),
    `[${t("overviewLink")}](${path("mcp")})`,
    links(locale),
  ].join("\n\n") + "\n";
}

async function renderMcp(locale: Locale, canonical: string): Promise<string> {
  const [t, tl] = await Promise.all([
    getTranslations({ locale, namespace: "Mcp" }),
    getTranslations({ locale, namespace: "Landing" }),
  ]);

  return [
    header(t("metaTitle"), t("metaDescription"), canonical, locale),
    `## ${t("heroTitle")}`,
    t("heroSubtitle"),
    t("heroNote"),
    [
      `- **${t("factEndpoint")}**: \`${MCP_ENDPOINT}\``,
      `- **${t("factAuth")}**: ${t("factAuthValue")}`,
    ].join("\n"),

    `## ${t("connectTitle")}`,
    t("connectSubtitle"),
    // The prompt first: a reader which IS a machine does not need the
    // seven configuration blocks, it needs the instruction.
    `### ${t("assistantTitle")}`,
    t("assistantBody"),
    `> ${t("assistantPrompt", { endpoint: MCP_ENDPOINT, guide: `${SITE_URL}/llms.txt` })}`,
    MCP_AGENTS.map((agent) =>
      [
        `### ${mcpClientHeading(agent, locale)}`,
        t(`kind_${agent.kind}`),
        // A closed block rather than an online `code`: the configuration of
        // Windsurf is five lines, and an agent who rereads this file must
        // be able to copy it as it is.
        `\`\`\`\n${agent.build(MCP_ENDPOINT)}\n\`\`\``,
      ].join("\n\n"),
    ).join("\n\n"),

    `## ${t("authTitle")}`,
    t("authSubtitle"),
    (["who", "consent", "revoke"] as const)
      .map((key) => `- **${t(`auth_${key}_title`)}**: ${t(`auth_${key}_body`)}`)
      .join("\n"),

    `## ${t("toolsTitle")}`,
    t("toolsSubtitle"),
    // The same sentences as the page and the landing. The complete reference of
    // tools lives in `/llms-full.txt`, which is for machines — the
    // duplicating it here would help nobody.
    ([
      "read",
      "plan",
      "track",
      "create",
      "comment",
      "wiki",
      "review",
      "beyond",
    ] as const)
      .map((key) => `- ${tl(`agentsCapability_${key}`)}`)
      .join("\n"),

    `## ${t("flowsTitle")}`,
    t("flowsSubtitle"),
    (["plan", "track", "create"] as const)
      .map((key) =>
        [
          `### ${t(`flow_${key}_title`)}`,
          t(`flow_${key}_body`),
          `> ${t(`flow_${key}_prompt`)}`,
        ].join("\n\n"),
      )
      .join("\n\n"),

    "## FAQ",
    MCP_FAQ_KEYS.map((key) => `### ${t(`faq_${key}_q`)}\n\n${t(`faq_${key}_a`)}`).join("\n\n"),
    ...(await renderRelated(MCP_RELATED, locale)),
    links(locale),
  ].join("\n\n") + "\n";
}

async function renderSelfHosting(locale: Locale, canonical: string): Promise<string> {
  const t = await getTranslations({ locale, namespace: "SelfHosting" });
  const foundations = ["app", "supabase", "data"] as const;
  const routes = [
    {
      title: t("localTitle"),
      body: t("localBody"),
      details: [t("localTime"), t("localFactUsers"), t("localFactNetwork"), t("localFactMemory")],
      cta: t("routeCtaLocal"),
    },
    {
      title: t("teamTitle"),
      body: t("teamBody"),
      details: [t("teamTime"), t("teamFactUsers"), t("teamFactNetwork"), t("teamFactMemory")],
      cta: t("routeCtaTeam"),
    },
  ];
  const operations = ["backup", "update", "diagnose"] as const;
  const installRoute = routeByKey("selfHostingInstall");
  const installUrl = `${SITE_URL}${publicPathForLocale(installRoute, locale)}`;

  return [
    header(t("metaTitle"), t("metaDescription"), canonical, locale),
    `## ${t("heroTitle")}`,
    t("heroSubtitle"),
    `- ${t("heroCtaPrimary")}: ${installUrl}`,
    `## ${t("promiseTitle")}`,
    t("promiseBody"),
    [t("promiseOne"), t("promiseTwo"), t("promiseThree")].map((item) => `- ${item}`).join("\n"),
    `## ${t("howTitle")}`,
    t("howBody"),
    foundations
      .map((key) => `- **${t(`foundation_${key}_title`)}**: ${t(`foundation_${key}_body`)}`)
      .join("\n"),
    `> ${t("howBoundary")}`,
    `## ${t("routesTitle")}`,
    t("routesBody"),
    routes
      .map(({ title, body, details, cta }) => [`### ${title}`, body, `- ${details.join("\n- ")}`, `_${cta}_`].join("\n\n"))
      .join("\n\n"),
    `## ${t("migrationTitle")}`,
    t("migrationBody"),
    `- **${t("migrationExportTitle")}**: ${t("migrationExportBody")}`,
    `- **${t("migrationImportTitle")}**: ${t("migrationImportBody")}`,
    `> ${t("migrationNote")}`,
    `## ${t("limitsTitle")}`,
    t("limitsBody"),
    t("limitsExcluded"),
    `## ${t("operationsTitle")}`,
    t("operationsSubtitle"),
    operations
      .map((key) => `- **${t(`operation_${key}_title`)}**: ${t(`operation_${key}_body`)}`)
      .join("\n"),
    ...(await renderRelated(SELF_HOSTING_RELATED, locale)),
    links(locale),
  ].join("\n\n") + "\n";
}

async function renderDownload(locale: Locale, canonical: string): Promise<string> {
  const t = await getTranslations({ locale, namespace: "Download" });
  const platformRoutes = [
    ["downloadMobile", "platformGuideMobile"],
  ] as const;

  return [
    header(t("metaTitle"), t("metaDescription"), canonical, locale),
    `## ${t("heroTitle")}`,
    t("heroSubtitle"),
    `## ${t("platformGuidesTitle")}`,
    t("platformGuidesSubtitle"),
    platformRoutes
      .map(([routeKey, labelKey]) => {
        const route = routeByKey(routeKey);
        return `- ${t(labelKey)}: ${SITE_URL}${publicPathForLocale(route, locale)}`;
      })
      .join("\n"),
    `## ${t("iosGuideEyebrow")}`,
    `${t("cardIosBody")} ${t("cardIosRequirement")} [App Store](${APP_STORE_URL})`,
    `## ${t("androidGuideTitle")}`,
    `[${t("platformGuideMobile")}](${SITE_URL}${publicPathForLocale(routeByKey("downloadMobile"), locale)})`,
    `## ${t("pointsTitle")}`,
    t("pointsSubtitle"),
    ...(["window", "notifications", "updates"] as const).flatMap(k => [
      `### ${t(`point_${k}_title`)}`, t(`point_${k}_body`),
    ]),
    `### ${t("noticeTitle")}`,
    t("noticeBody"),
    `### ${t("noticeCounterTitle")}`,
    t("noticeCounterBody"),
    links(locale),
  ].join("\n\n") + "\n";
}

async function renderDownloadPlatform(
  key: DownloadPlatformRouteKey,
  locale: Locale,
  canonical: string,
): Promise<string> {
  const t = await getTranslations({
    locale,
    namespace: DOWNLOAD_PLATFORM_NAMESPACES[key],
  });

  const td = await getTranslations({ locale, namespace: "Download" });
  const copy = standaloneMobileInstallGuideCopy(td, t);

  return [
    header(t("metaTitle"), t("metaDescription"), canonical, locale),
    `## ${t("heroTitle")}`,
    t("heroSubtitle"),
    `## ${td("iosGuideEyebrow")}`,
    `${t("iosBody")} [App Store](${APP_STORE_URL})`,
    `## ${t("availabilityTitle")}`,
    t("availabilityBody"),
    `## ${copy.androidTitle}`,
    copy.androidBody,
    [[copy.androidStepMenuTitle, copy.androidStepMenuBody], [copy.androidStepPromptTitle, copy.androidStepPromptBody]]
      .map(([title, body], index) => `${index + 1}. **${title}.** ${body}`).join("\n"),
    `## ${t("finishTitle")}`,
    t("finishBody"),
    `## ${t("noteTitle")}`,
    t("noteBody"),
    `## ${t("openSourceTitle")}`,
    t("openSourceBody"),
    links(locale),
  ].join("\n\n") + "\n";
}

/** Text equivalents of published releases, including each feature's full details. */
async function renderChangelog(locale: Locale, canonical: string): Promise<string> {
  const t = await getTranslations({ locale, namespace: "Changelog" });
  const index = (await getChangelogIndex()).slice(0, 50);
  const releases = await Promise.all(index.map(r => getChangelogRelease(r.version)));
  return [
    header(t("metaTitle"), t("metaDescription"), canonical, locale),
    ...index.map((entry, i) => [
      `## [v${entry.version} · ${entry.copy[locale].title}](${SITE_URL}${changelogVersionPath(entry.version, locale)})`,
      `*${entry.publishedAt.slice(0, 10)}*`,
      entry.copy[locale].summary,
      ...(releases[i]?.features.map(f => [
        `### ${f.copy[locale].title}`,
        ...f.copy[locale].details,
      ].join("\n\n")) ?? []),
    ].join("\n\n")),
    links(locale),
  ].join("\n\n") + "\n";
}

/** The comparison page's export steps, in the same order as its HTML section. */
async function renderImportGuide(guide: ImportGuide, locale: Locale): Promise<string[]> {
  const [t, to] = await Promise.all([
    getTranslations({ locale, namespace: "Alternatives" }),
    getTranslations({ locale, namespace: "Onboarding" }),
  ]);
  const shortcut = COMMAND_MENU_SHORTCUT_TEXT;
  return [
    `## ${t("importTitle", { name: guide.label })}`,
    t("importBody"),
    [
      `1. ${to(`importGuide_${guide.id}_1`, { shortcut })}`,
      `2. ${to(`importGuide_${guide.id}_2`, { shortcut })}`,
      `3. ${t("importStepFile", { guide: guide.id })}`,
    ].join("\n"),
    ...(guide.command ? ["```sh\n" + guide.command + "\n```"] : []),
    ...(guide.docUrl ? [`[${to("importGuideDoc", { name: guide.label })}](${guide.docUrl})`] : []),
  ];
}

/** One release's page (MIN-1136), with the same text as the changelog gives it. */
async function renderChangelogVersion(version: string, locale: Locale): Promise<Response> {
  const release = (await getChangelogIndex()).some((entry) => entry.version === version)
    ? await getChangelogRelease(version)
    : null;
  if (!release) return new Response("Not found\n", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  const t = await getTranslations({ locale, namespace: "Changelog" });
  const canonical = `${SITE_URL}${changelogVersionPath(version, locale)}`;
  const copy = release.copy[locale];
  const body = [
    header(`minddy ${version}: ${copy.title}`, copy.summary, canonical, locale),
    `*${release.publishedAt.slice(0, 10)}*`,
    ...release.features.map((feature) => [
      `## ${feature.copy[locale].title}`,
      ...feature.copy[locale].details,
    ].join("\n\n")),
    `[${t("allUpdates")}](${SITE_URL}${publicPathForLocale(routeByKey("changelog"), locale)})`,
    links(locale),
  ].join("\n\n") + "\n";
  return markdownResponse(body, locale, canonical);
}

/** Keep the comparison's evidence, capabilities, and reading order in Markdown. */
async function renderComparison(
  comparison: Comparison,
  locale: Locale,
  canonical: string,
): Promise<string> {
  const [t, tc] = await Promise.all([
    getTranslations({ locale, namespace: "Alternatives" }),
    getTranslations({ locale, namespace: comparison.namespace }),
  ]);
  const reviewedDate = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${comparison.reviewedAt}T12:00:00Z`));
  const page = (key: PublicRouteKey) => `${SITE_URL}${publicPathForLocale(routeByKey(key), locale)}`;
  const guides = comparisonGuides(locale);
  const importGuide = IMPORT_GUIDES.find((guide) => guide.id === comparison.importGuide) ?? null;
  const cell = (row: (typeof COMPARISON_ROWS)[number]) => [
    t(`minddy_${row}`),
    comparison.sources[row]
      ? `[${tc(`them_${row}`)}](${comparison.sources[row]})`
      : tc(`them_${row}`),
  ];

  return [
    header(tc("metaTitle"), tc("metaDescription"), canonical, locale),
    `## ${tc("heroTitle")}`,
    tc("heroSubtitle"),
    `### ${t("betterThemTitle", { name: comparison.name })}`,
    tc("verdictThem"),
    `### ${t("betterUsTitle")}`,
    tc("verdictUs"),

    `## ${t("compareTitle")}`,
    t("compareSubtitle"),
    [
      `| | ${t("columnUs")} | ${comparison.name} |`,
      "| --- | --- | --- |",
      ...COMPARISON_ROWS.map((row) => `| ${t(`row_${row}`)} | ${cell(row).join(" | ")} |`),
    ].join("\n"),
    `${t("billingNote")} [${t("seePricing")}](${page("pricing")})`,
    t("checkedNote", { date: reviewedDate }),
    `[${t("checkedDocsLink", { name: comparison.name })}](${comparison.docsUrl}) · [${t("checkedLink", { name: comparison.name })}](${comparison.pricingUrl})`,
    ...(importGuide ? await renderImportGuide(importGuide, locale) : []),

    `## ${t("productTitle")}`,
    t("productSubtitle"),
    ...COMPARISON_FEATURES.flatMap(feature => [
      `### ${t(`feature_${feature}_title`)}`,
      t(`feature_${feature}_body`),
    ]),
    t("aiNote"),
    ...(guides.length
      ? [`${t("guidesLabel")}\n\n${guides.map((guide) => `- [${guide.title}](${SITE_URL}${guide.path})`).join("\n")}`]
      : []),

    `## ${t("verdictTitle")}`,
    t("verdictSubtitle"),
    `### ${t("betterThemTitle", { name: comparison.name })}`,
    COMPARISON_POINTS.map((point) => `- ${tc(`betterThem_${point}`)}`).join("\n"),
    `### ${t("betterUsTitle")}`,
    COMPARISON_POINTS.map((point) => `- ${tc(`betterUs_${point}`)}`).join("\n"),

    `## ${t("migrationTitle")}`,
    importGuide ? t("migrationNext") : t("migrationBody", { name: comparison.name }),
    `[${t("seeMcp")}](${page("mcp")})`,
    ...(await renderRelated(comparisonRelatedPages(comparison), locale)),
    links(locale),
  ].join("\n\n") + "\n";
}

/** The list's sourced table and one paragraph per tool, in display order. */
async function renderToolList(list: ToolList, locale: Locale, canonical: string): Promise<string> {
  const [t, tl] = await Promise.all([
    getTranslations({ locale, namespace: "ToolLists" }),
    getTranslations({ locale, namespace: list.namespace }),
  ]);
  const reviewedDate = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${list.reviewedAt}T12:00:00Z`));
  const absolute = (url: string) => (url.startsWith("/") ? `${SITE_URL}${localizedHref(url, locale)}` : url);
  const tools = listTools(list);
  const cell = (tool: (typeof tools)[number], column: (typeof list.columns)[number]) => {
    const key = toolCellKey(tool, column);
    const text = key ? t(key as MessageKey<"ToolLists">) : tool.license;
    const source = tool.sources[column];
    return source ? `[${text}](${absolute(source)})` : text;
  };
  const name = (tool: (typeof tools)[number]) => (tool.ours ? `${tool.name} (${t("ours")})` : tool.name);
  const importGuide = IMPORT_GUIDES.find((guide) => guide.id === list.importGuide) ?? null;

  return [
    header(tl("metaTitle"), tl("metaDescription"), canonical, locale),
    `## ${tl("heroTitle")}`,
    tl("heroSubtitle"),
    [
      `| ${t("columnTool")} | ${list.columns.map((column) => t(`col_${column}`)).join(" | ")} |`,
      `| --- |${list.columns.map(() => " --- |").join("")}`,
      ...tools.map((tool) => `| ${name(tool)} | ${list.columns.map((column) => cell(tool, column)).join(" | ")} |`),
    ].join("\n"),
    tl("criteria"),
    t("checkedNote", { date: reviewedDate }),
    `## ${t("toolsTitle")}`,
    ...tools.flatMap((tool) => [
      `### ${name(tool)}`,
      [
        t(`tool_${tool.id}` as MessageKey<"ToolLists">),
        tool.ours ? null : `[${t("siteLink", { name: tool.name })}](${tool.siteUrl})`,
        tool.comparisonSlug ? `[${t("compareLink", { name: tool.name })}](${absolute(`/alternatives/${tool.comparisonSlug}`)})` : null,
      ].filter(Boolean).join(" "),
    ]),
    ...(importGuide ? await renderImportGuide(importGuide, locale) : []),
    links(locale),
  ].join("\n\n") + "\n";
}

const EXAMPLE_INSTALL = { mode: "managed", appOrigin: "https://tickets.example.com", adminEmail: "ops@example.com" } as const;

/** A static reading path through the wizard's choices and authoritative procedures. */
async function renderSelfHostingInstall(locale: Locale, canonical: string): Promise<string> {
  const t = await getTranslations({ locale, namespace: "SelfHostingInstall" });
  const guide = (id: string) => `${SITE_URL}${documentationPath(id, locale)}.md`;
  return [
    header(t("metaTitle"), t("metaDescription"), canonical, locale),
    `## ${t("routeTitle")}`, t("routeBody"),
    `### ${t("localTitle")}`, t("localBody"), t("localBoundary"), t("localMcpAccessHelp"),
    `#### ${t("localAppTitle")}`, t("localAppBody"),
    [t("localAppStepOpen"), t("localAppStepInstall"), t("localAppStepWait"), t("localAppStepOpened")].map((step, index) => `${index + 1}. ${step}`).join("\n"),
    t("localAppEncryption"),
    `[${t("releaseProcedureGuide")}](${guide("install-locally")})`,
    `### ${t("teamTitle")}`, t("teamBody"), t("privateMcpAccessHelp"),
    `[${t("releaseProcedureGuide")}](${guide("install-a-server")})`,
    `## ${t("installerTitle")}`, t("installerBody"),
    `\`\`\`bash\n${quickInstallCommand(SITE_URL, EXAMPLE_INSTALL)}\n\`\`\``, t("installerSafe"),
    `### ${t("installerVerifyTitle")}`, t("installerVerifyBody").replaceAll("MINDDY_RELEASE_TAG", selfHostingRelease.tag),
    `\`\`\`bash\n${verifiedInstallCommand(MINDDY_REPOSITORY_URL, selfHostingRelease.tag, EXAMPLE_INSTALL)}\n\`\`\``,
    t("releaseProcedureBody").replaceAll("MINDDY_RELEASE_TAG", selfHostingRelease.tag),
    `## ${t("methodTitle")}`, t("methodBody"),
    `### ${t("methodAgentTitle")}`, t("methodAgentBody"),
    `### ${t("methodManualTitle")}`, t("methodManualBody"),
    `## ${t("encryptionChoiceTitle")}`, t("encryptionChoiceBody"),
    t("encryptionReleaseBody").replaceAll("MINDDY_RELEASE_TAG", selfHostingRelease.tag), t("encryptionReleaseKeyNote"),
    `[${t("encryptionReleaseGuide")}](${guide("workspace-encryption")})`,
    `## ${t("featuresTitle")}`, t("featuresBody"),
    `### ${t("serviceEmailTitle")}`, t("serviceEmailBody"), t("serviceEmailSetup"),
    `### ${t("servicePushTitle")}`, t("servicePushBody"), t("servicePushSetup"), t("servicesExcluded"),
    `## ${t("migrateTitle")}`, t("migrateBody"),
    `### ${t("exportTitle")}`, t("exportGoal"), `1. ${t("exportOne")}\n2. ${t("exportTwo")}`, t("exportNote"),
    links(locale),
  ].join("\n\n") + "\n";
}

function links(locale: Locale): string {
  const copy = MARKDOWN_LOCALE_COPY[locale].links;
  const path = (key: PublicRouteKey) => {
    const route = routeByKey(key);
    return `${SITE_URL}${publicPathForLocale(route, locale)}`;
  };
  return [
    `## ${copy.title}`,
    `- ${copy.home}: ${path("home")}`,
    `- ${copy.pricing}: ${path("pricing")}`,
    `- ${copy.mcp}: ${path("mcp")}`,
    `- ${copy.selfHosting}: ${path("selfHosting")}`,
    `- ${copy.download}: ${path("download")}`,
    `- ${copy.repository}: ${MINDDY_REPOSITORY_URL}`,
    `- ${copy.changelog}: ${path("changelog")}`,
    `- ${copy.mcpGuide}: ${SITE_URL}/llms.txt`,
    `- ${copy.terms}: ${path("terms")}`,
    `- ${copy.privacy}: ${path("privacy")}`,
  ].join("\n");
}
