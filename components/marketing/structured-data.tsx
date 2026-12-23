import { APP_STORE_URL, MICROSOFT_STORE_URL } from "@/lib/desktop/install-prompt";
import { getLocale, getTranslations } from "next-intl/server";
import { BILLING_PLANS } from "@/lib/billing-plans";
import { CONTACT_EMAIL, MCP_ENDPOINT, SITE_URL } from "@/lib/site";
import {
  publicPathForLocale,
  routeByKey, type PublicRouteKey,
} from "@/lib/public-routes";
import type { Locale } from "@/i18n/config";
import { FAQ_KEYS, MCP_CLIENT_FAQ_KEYS, MCP_FAQ_KEYS, PRICING_FAQ_KEYS } from "./faq-keys";
import type { MessageKey } from "@/lib/i18n-keys";
import { MINDDY_LICENSE_URL, MINDDY_REPOSITORY_URL } from "@/lib/brand-constants";
import { breadcrumbList, comparisonSubjects, serializeJsonLd, softwareItemList, type ComparedProduct } from "@/lib/structured-data";
import { getPlanPrices } from "@/lib/server/plan-prices";
import { documentationPath } from "@/lib/documentation-core.mjs";
import type { DocumentationArticle } from "@/lib/documentation";
import { documentationOgImageUrl, ogImageUrl } from "@/lib/seo";
import { changelogVersionPath } from "@/lib/changelog-routes";
import type { ChangelogIndexEntry, ChangelogReleaseSummary } from "@/lib/changelog-types";
import { BLOG_ARTICLES, BLOG_DESCRIPTION, BLOG_ROOT, BLOG_TITLE, blogArticlePath, type BlogArticle } from "@/lib/blog";

/**
 * Structured data from the public site (schema.org, JSON-LD).
 *
 * The `<title>` and the wordmark of the nav are enough for a human to know on
 * which product it fell on; an analyzer must guess it. This graph
 * gives the name of the app and its object in unambiguous form — this is exactly
 * what Google checks when validating the branding of the screen of
 * OAuth consent ("the configured application name does not correspond to
 * that of your home page", "your home page does not explain not
 * the objective of your application).
 *
 * Nodes linked by `@id` rather than independent blocks: Google
 * then understands that it is a single entity seen from several angles —
 * the publisher, the site, the software.
 *
 * `inLanguage` and `url` follow the page served (MIN-88): `/` and `/fr` are
 * two URLs, the graph must say so, otherwise both declare
 * English and the hreflang describes a reality that structured data
 * contradicts. The `@id` remain stable: it is the same entity.
 *
 * The prices are DERIVED from `BILLING_PLANS`, never copied: `offers` is the
 * the only field that Google uses for a rich result price on a
 * `SoftwareApplication`, and the only way to signal that a free tier
 * exists. A hard copy would have gone out of sync at the first change of
 * price — the exact error that the landing has just corrected elsewhere.
 *
 * The `FAQPage` is built from the same keys as the accordion
 * (`faq-keys.ts`): a question declared here but absent from the page is a
 * Rich Results Test error, and this is the only way to avoid introducing it.
 *
 * Every page below the home page also declares a `BreadcrumbList` (MIN-673):
 * it is the structured data Google still turns into a visible result feature
 * for any site, and it tells an engine where the page sits without guessing
 * from the URL.
 */

/** The areas of the product, as the nav names them, in the order of the landing. */
const FEATURE_KEYS = ["agents", "ai", "tracker", "pages"] as const;

const LANG_TAG: Record<Locale, string> = { en: "en-US", fr: "fr-FR",
  de: "de-DE",
  "pt-BR": "pt-BR",
  it: "it-IT",
  es: "es-ES",
};

/** The page whose graph is rendered, by variant. */
const VARIANT_ROUTE: Record<StructuredDataVariant, PublicRouteKey> = {
  landing: "home",
  pricing: "pricing",
  mcp: "mcp",
};

type StructuredDataVariant = "landing" | "pricing" | "mcp";

function organizationNode() {
  return {
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: "minddy",
    url: SITE_URL,
    logo: `${SITE_URL}/logo.svg`,
    email: CONTACT_EMAIL,
    sameAs: [MINDDY_REPOSITORY_URL],
  };
}

/**
 * The site itself. Google reads the site name it prints above a result from this
 * node on the home page, before `og:site_name` and the title, and falls back to the
 * domain when it is not confident (MIN-1237): the URL is the canonical home page,
 * slash included, and the other casing of the brand is declared as an alternative.
 */
function webSiteNode() {
  return {
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name: "minddy",
    alternateName: "Minddy",
    url: `${SITE_URL}/`,
    publisher: { "@id": `${SITE_URL}/#organization` },
  };
}

/** The first breadcrumb level of every page: the home page of the locale. */
function homeCrumb(locale: Locale) {
  return { name: "minddy", url: `${SITE_URL}${publicPathForLocale(routeByKey("home"), locale)}` };
}

function JsonLd({ graph }: { graph: readonly unknown[] }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(graph) }} />;
}

export async function StructuredData({
  variant = "landing",
}: {
  /**
 * `pricing` and `mcp` replace the landing graph with that of their own
 * page. `mcp` returns a `TechArticle`: this is the type that Google expects
 * from integration documentation, and the only one that says that a page describes
 * a technical procedure rather than an argument (MIN-93).
 */
  variant?: StructuredDataVariant;
} = {}) {
  const locale = (await getLocale()) as Locale;
  const [t, tb, tp, tm, planPrices] = await Promise.all([
    getTranslations("Landing"),
    getTranslations("Billing"),
    getTranslations("Pricing"),
    getTranslations("Mcp"),
    getPlanPrices(),
  ]);

  const inLanguage = LANG_TAG[locale] ?? LANG_TAG.en;
  const route = routeByKey(VARIANT_ROUTE[variant]);
  const pageUrl = `${SITE_URL}${publicPathForLocale(route, locale)}`;
  const pricingUrl = `${SITE_URL}${publicPathForLocale(routeByKey("pricing"), locale)}`;

  const prices = BILLING_PLANS.map((plan) => planPrices[plan.id].month);
  const planNameKey = { free: "planFree", cloud: "planCloud" } as const;

  const offers = {
    "@type": "AggregateOffer",
    priceCurrency: "EUR",
    lowPrice: Math.min(...prices),
    highPrice: Math.max(...prices),
    offerCount: BILLING_PLANS.length,
    offers: BILLING_PLANS.map((plan) => ({
      "@type": "Offer",
      name: tb(planNameKey[plan.id]),
      price: planPrices[plan.id].month,
      priceCurrency: "EUR",
      url: pricingUrl,
      // Sans `billingDuration`, un prix mensuel se lit comme un prix unique :
      // P1M says that the price is recurring.
      priceSpecification: {
        "@type": "UnitPriceSpecification",
        price: planPrices[plan.id].month,
        priceCurrency: "EUR",
        // Stripe, the merchant of record, adds the buyer\'s tax at checkout.
        valueAddedTaxIncluded: false,
        billingDuration: 1,
        billingIncrement: 1,
        unitCode: "MON",
      },
    })),
  };

  const downloadUrl = `${SITE_URL}${publicPathForLocale(routeByKey("download"), locale)}`;
  const software = {
    "@type": "SoftwareApplication",
    "@id": `${SITE_URL}/#software`,
    name: "minddy",
    url: `${SITE_URL}${publicPathForLocale(routeByKey("home"), locale)}`,
    description: t("metaDescription"),
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Web, macOS, Windows, Linux, iOS, iPadOS",
    softwareRequirements:
      "Current web browser; iOS 16 or later for the App Store app; installable progressive web app on Android",
    downloadUrl,
    sameAs: [APP_STORE_URL, MICROSOFT_STORE_URL],
    codeRepository: MINDDY_REPOSITORY_URL,
    license: MINDDY_LICENSE_URL,
    isAccessibleForFree: true,
    publisher: { "@id": `${SITE_URL}/#organization` },
    offers,
  };

  // Each variant has its questions AND its namespace: a declared question
  // here but missing from the page is a Rich Results Test error.
  const faqKeys: ReadonlyArray<string> =
    variant === "pricing" ? PRICING_FAQ_KEYS : variant === "mcp" ? MCP_FAQ_KEYS : FAQ_KEYS;
  const tFaq =
    variant === "pricing" ? tp : variant === "mcp" ? tm : t;

  const faq = {
    "@type": "FAQPage",
    "@id": `${pageUrl}#faq`,
    inLanguage,
    mainEntity: faqKeys.map((key) => ({
      "@type": "Question",
      name: tFaq(`faq_${key}_q` as MessageKey<"Landing">),
      acceptedAnswer: { "@type": "Answer", text: tFaq(`faq_${key}_a` as MessageKey<"Landing">) },
    })),
  };

  const organization = organizationNode();
  // The landing is the root of the trail and declares none.
  const breadcrumb = breadcrumbList(pageUrl, [
    homeCrumb(locale),
    { name: variant === "mcp" ? t("navMenu_mcp_title") : tp("heroTitle"), url: pageUrl },
  ]);

  /**
 * `/mcp`: a `TechArticle` which has the software as its subject, and a
 * `EntryPoint` which gives the URL of the MCP server. This is the only page on the site
 * whose content is a PROCEDURE — describing it as an ordinary `WebPage`
 * would be classifying it with the legal pages.
 */
  const mcpGraph = [
    organization,
    {
      "@type": "TechArticle",
      "@id": `${pageUrl}#article`,
      url: pageUrl,
      headline: tm("metaTitle"),
      description: tm("metaDescription"),
      inLanguage,
      // The `lastModified` of the routes table is valid everywhere else
      // (sitemap included): two different dates for the same page are one
      // contradictory signal, and this is the one that Google matches.
      dateModified: route.lastModified,
      about: { "@id": `${SITE_URL}/#software` },
      isPartOf: { "@id": `${SITE_URL}/#website` },
      publisher: { "@id": `${SITE_URL}/#organization` },
      proficiencyLevel: "Beginner",
      potentialAction: {
        "@type": "ConsumeAction",
        target: {
          "@type": "EntryPoint",
          urlTemplate: MCP_ENDPOINT,
          actionPlatform: "https://modelcontextprotocol.io",
        },
      },
    },
    software,
    faq,
    breadcrumb,
  ];

  const graph =
    variant === "mcp"
      ? mcpGraph
      : variant === "pricing"
      ? [
          organization,
          {
            "@type": "WebPage",
            "@id": `${pageUrl}#webpage`,
            url: pageUrl,
            name: tp("metaTitle"),
            description: tp("metaDescription"),
            inLanguage,
            isPartOf: { "@id": `${SITE_URL}/#website` },
            publisher: { "@id": `${SITE_URL}/#organization` },
            // The same offers as the landing, on the page which details them.
            mainEntity: software,
          },
          faq,
          breadcrumb,
        ]
      : [
          organization,
          { ...webSiteNode(), inLanguage },
          {
            ...software,
            url: pageUrl,
            inLanguage,
            // The areas of the product, named only once: the menu
            // “Product” from the nav reads the same keys.
            featureList: FEATURE_KEYS.map((key) => t(`navMenu_${key}_title`)),
          },
          faq,
        ];

  return <JsonLd graph={graph} />;
}

const DOWNLOAD_PLATFORM_SCHEMA = {
  downloadMobile: {
    operatingSystem: "iOS, iPadOS, Android",
    applicationSubCategory: "Mobile app",
    sameAs: [APP_STORE_URL],
  },
} as const satisfies Partial<Record<PublicRouteKey, {
  operatingSystem: string;
  applicationSubCategory: string;
  sameAs: readonly string[];
}>>;

type DownloadPlatformRouteKey = keyof typeof DOWNLOAD_PLATFORM_SCHEMA;

/** Software and page entities for a dedicated platform discovery page. */
export async function DownloadPlatformStructuredData({
  routeKey,
}: {
  routeKey: DownloadPlatformRouteKey;
}) {
  const locale = (await getLocale()) as Locale;
  const route = routeByKey(routeKey);
  const [t, td] = await Promise.all([getTranslations(route.namespace), getTranslations("Download")]);
  const pageUrl = `${SITE_URL}${publicPathForLocale(route, locale)}`;
  const platform = DOWNLOAD_PLATFORM_SCHEMA[routeKey];
  const graph = [
    organizationNode(),
    webSiteNode(),
    {
      "@type": "WebPage",
      "@id": `${pageUrl}#webpage`,
      url: pageUrl,
      name: t("metaTitle"),
      description: t("metaDescription"),
      inLanguage: LANG_TAG[locale],
      isPartOf: { "@id": `${SITE_URL}/#website` },
      mainEntity: { "@id": `${pageUrl}#software` },
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${pageUrl}#software`,
      name: "minddy",
      url: pageUrl,
      downloadUrl: pageUrl,
      description: t("metaDescription"),
      applicationCategory: "DeveloperApplication",
      applicationSubCategory: platform.applicationSubCategory,
      operatingSystem: platform.operatingSystem,
      sameAs: platform.sameAs,
      codeRepository: MINDDY_REPOSITORY_URL,
      license: MINDDY_LICENSE_URL,
      isAccessibleForFree: true,
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    breadcrumbList(pageUrl, [
      homeCrumb(locale),
      { name: td("heroTitle"), url: `${SITE_URL}${publicPathForLocale(routeByKey("download"), locale)}` },
      { name: t("heroTitle"), url: pageUrl },
    ]),
  ];

  return <JsonLd graph={graph} />;
}

/**
 * Page entity and breadcrumb for a public page that has no richer graph of
 * its own: comparisons, the self-hosting guide, the download hub, the
 * changelog and the documentation home.
 *
 * `dateModified` is the hand-held date of the route table, the same one the
 * sitemap publishes: two dates for one page would contradict each other.
 */
export async function PageStructuredData({
  routeKey,
  breadcrumbName,
  compared,
  listed,
}: {
  routeKey: PublicRouteKey;
  /** Short visible name of the page, when its metadata title is a sentence. */
  breadcrumbName?: string;
  /**
   * On a comparison page, the other product. The page is then about both, and
   * the graph carries minddy's own facts (license, repository, free tier) so
   * an engine that reads only this page does not have to guess them.
   */
  compared?: ComparedProduct;
  /** On a tool list page, the products it names, in display order. */
  listed?: readonly ComparedProduct[];
}) {
  const locale = (await getLocale()) as Locale;
  const route = routeByKey(routeKey);
  const [t, tl] = await Promise.all([getTranslations(route.namespace), getTranslations("Landing")]);
  const pageUrl = `${SITE_URL}${publicPathForLocale(route, locale)}`;
  const softwareId = `${SITE_URL}/#software`;
  const subjects = compared ? comparisonSubjects(pageUrl, softwareId, compared) : null;
  const graph = [
    organizationNode(),
    {
      "@type": "WebPage",
      "@id": `${pageUrl}#webpage`,
      url: pageUrl,
      name: t("metaTitle"),
      description: t("metaDescription"),
      inLanguage: LANG_TAG[locale],
      dateModified: route.lastModified,
      isPartOf: { "@id": `${SITE_URL}/#website` },
      about: subjects?.about ?? { "@id": softwareId },
      ...(listed ? { mainEntity: { "@id": `${pageUrl}#tools` } } : {}),
      publisher: { "@id": `${SITE_URL}/#organization` },
      breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
    },
    ...(subjects
      ? [
          {
            "@type": "SoftwareApplication",
            "@id": softwareId,
            name: "minddy",
            url: `${SITE_URL}${publicPathForLocale(routeByKey("home"), locale)}`,
            description: tl("metaDescription"),
            applicationCategory: "DeveloperApplication",
            operatingSystem: "Web, macOS, Windows, Linux, iOS, iPadOS",
            codeRepository: MINDDY_REPOSITORY_URL,
            license: MINDDY_LICENSE_URL,
            isAccessibleForFree: true,
            publisher: { "@id": `${SITE_URL}/#organization` },
          },
          subjects.node,
        ]
      : []),
    ...(listed ? [softwareItemList(pageUrl, listed)] : []),
    breadcrumbList(pageUrl, [homeCrumb(locale), { name: breadcrumbName ?? t("metaTitle"), url: pageUrl }]),
  ];

  return <JsonLd graph={graph} />;
}

/**
 * The changelog (MIN-1136): its page, every published release as an `ItemList`
 * of the version pages, newest first, and its breadcrumb.
 */
export async function ChangelogStructuredData({ releases }: { releases: readonly ChangelogIndexEntry[] }) {
  const locale = (await getLocale()) as Locale;
  const route = routeByKey("changelog");
  const t = await getTranslations("Changelog");
  const pageUrl = `${SITE_URL}${publicPathForLocale(route, locale)}`;
  const graph = [
    organizationNode(),
    {
      "@type": "CollectionPage",
      "@id": `${pageUrl}#webpage`,
      url: pageUrl,
      name: t("metaTitle"),
      description: t("metaDescription"),
      inLanguage: LANG_TAG[locale],
      ...(releases[0] ? { dateModified: releases[0].publishedAt } : {}),
      isPartOf: { "@id": `${SITE_URL}/#website` },
      about: { "@id": `${SITE_URL}/#software` },
      mainEntity: { "@id": `${pageUrl}#releases` },
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@type": "ItemList",
      "@id": `${pageUrl}#releases`,
      itemListOrder: "https://schema.org/ItemListOrderDescending",
      numberOfItems: releases.length,
      itemListElement: releases.map((release, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: `minddy ${release.version}: ${release.copy[locale].title}`,
        url: `${SITE_URL}${changelogVersionPath(release.version, locale)}`,
      })),
    },
    breadcrumbList(pageUrl, [homeCrumb(locale), { name: t("heroTitle"), url: pageUrl }]),
  ];

  return <JsonLd graph={graph} />;
}

/**
 * One release's page (MIN-1136), as a dated `BlogPosting` about minddy, under
 * the changelog in its breadcrumb. Its date is the production publication
 * time that the sitemap and the feed also give.
 */
export async function ChangelogVersionStructuredData({ release, modifiedAt }: {
  release: ChangelogReleaseSummary;
  modifiedAt: string;
}) {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("Changelog");
  const pageUrl = `${SITE_URL}${changelogVersionPath(release.version, locale)}`;
  const changelogUrl = `${SITE_URL}${publicPathForLocale(routeByKey("changelog"), locale)}`;
  const headline = `minddy ${release.version}: ${release.title}`;
  const graph = [
    organizationNode(),
    {
      "@type": "BlogPosting",
      "@id": `${pageUrl}#article`,
      url: pageUrl,
      mainEntityOfPage: pageUrl,
      headline,
      description: release.summary,
      inLanguage: LANG_TAG[locale],
      datePublished: release.publishedAt,
      dateModified: modifiedAt,
      image: ogImageUrl("changelog", locale),
      about: { "@id": `${SITE_URL}/#software` },
      isPartOf: { "@id": `${changelogUrl}#webpage` },
      author: { "@id": `${SITE_URL}/#organization` },
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    breadcrumbList(pageUrl, [
      homeCrumb(locale),
      { name: t("heroTitle"), url: changelogUrl },
      { name: headline, url: pageUrl },
    ]),
  ];

  return <JsonLd graph={graph} />;
}

/**
 * One MCP client's setup page (MIN-1136), as a `TechArticle` about minddy, with
 * the FAQ it renders and a trail through the `/mcp` overview. Like `/mcp`, its
 * entry point is the server address, the one thing every client is given.
 */
export async function McpClientStructuredData({ routeKey, name }: { routeKey: PublicRouteKey; name: string }) {
  const locale = (await getLocale()) as Locale;
  const route = routeByKey(routeKey);
  const [t, tm, tc, tl] = await Promise.all([
    getTranslations(route.namespace),
    getTranslations("Mcp"),
    getTranslations("McpClient"),
    getTranslations("Landing"),
  ]);
  const inLanguage = LANG_TAG[locale];
  const pageUrl = `${SITE_URL}${publicPathForLocale(route, locale)}`;
  const overviewUrl = `${SITE_URL}${publicPathForLocale(routeByKey("mcp"), locale)}`;
  const graph = [
    organizationNode(),
    {
      "@type": "TechArticle",
      "@id": `${pageUrl}#article`,
      url: pageUrl,
      headline: t("metaTitle"),
      description: t("metaDescription"),
      inLanguage,
      dateModified: route.lastModified,
      about: { "@id": `${SITE_URL}/#software` },
      isPartOf: { "@id": `${SITE_URL}/#website` },
      publisher: { "@id": `${SITE_URL}/#organization` },
      proficiencyLevel: "Beginner",
      potentialAction: {
        "@type": "ConsumeAction",
        target: {
          "@type": "EntryPoint",
          urlTemplate: MCP_ENDPOINT,
          actionPlatform: "https://modelcontextprotocol.io",
        },
      },
    },
    {
      "@type": "FAQPage",
      "@id": `${pageUrl}#faq`,
      inLanguage,
      mainEntity: MCP_CLIENT_FAQ_KEYS.map((key) => ({
        "@type": "Question",
        name: tm(`faq_${key}_q`),
        acceptedAnswer: { "@type": "Answer", text: tm(`faq_${key}_a`) },
      })),
    },
    breadcrumbList(pageUrl, [
      homeCrumb(locale),
      { name: tl("navMenu_mcp_title"), url: overviewUrl },
      { name: tc("heroTitle", { client: name }), url: pageUrl },
    ]),
  ];

  return <JsonLd graph={graph} />;
}

/**
 * A published guide of the manual, as a `TechArticle` under the documentation
 * home. Its date is the article's own `updatedAt`, which the sitemap reads too.
 */
export async function DocumentationStructuredData({ article }: { article: DocumentationArticle }) {
  const locale = article.locale;
  const t = await getTranslations({ locale, namespace: "Documentation" });
  const pageUrl = `${SITE_URL}${documentationPath(article.id, locale)}`;
  const rootUrl = `${SITE_URL}${documentationPath(null, locale)}`;
  const graph = [
    organizationNode(),
    {
      "@type": "TechArticle",
      "@id": `${pageUrl}#article`,
      url: pageUrl,
      headline: article.title,
      description: article.summary,
      inLanguage: LANG_TAG[locale],
      dateModified: article.updatedAt,
      image: documentationOgImageUrl(article.id, locale),
      about: { "@id": `${SITE_URL}/#software` },
      isPartOf: { "@id": `${SITE_URL}/#website` },
      author: { "@id": `${SITE_URL}/#organization` },
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    breadcrumbList(pageUrl, [
      homeCrumb(locale),
      { name: t("title"), url: rootUrl },
      { name: article.title, url: pageUrl },
    ]),
  ];

  return <JsonLd graph={graph} />;
}

/**
 * The blog's index (MIN-1177): a `Blog` whose posts are the articles, newest
 * first, under the home page. The blog is English only.
 */
export async function BlogIndexStructuredData() {
  const pageUrl = `${SITE_URL}${BLOG_ROOT}`;
  const graph = [
    organizationNode(),
    {
      "@type": "Blog",
      "@id": `${pageUrl}#blog`,
      url: pageUrl,
      name: BLOG_TITLE,
      description: BLOG_DESCRIPTION,
      inLanguage: LANG_TAG.en,
      isPartOf: { "@id": `${SITE_URL}/#website` },
      publisher: { "@id": `${SITE_URL}/#organization` },
      blogPost: BLOG_ARTICLES.map((article) => ({ "@id": `${SITE_URL}${blogArticlePath(article.slug)}#article` })),
    },
    breadcrumbList(pageUrl, [homeCrumb("en"), { name: BLOG_TITLE, url: pageUrl }]),
  ];
  return <JsonLd graph={graph} />;
}

/** One article of the blog, as a `BlogPosting` with its own dates. */
export async function BlogArticleStructuredData({ article }: { article: BlogArticle }) {
  const pageUrl = `${SITE_URL}${blogArticlePath(article.slug)}`;
  const graph = [
    organizationNode(),
    {
      "@type": "BlogPosting",
      "@id": `${pageUrl}#article`,
      url: pageUrl,
      mainEntityOfPage: pageUrl,
      headline: article.title,
      description: article.description,
      inLanguage: LANG_TAG.en,
      datePublished: article.publishedAt,
      dateModified: article.updatedAt,
      image: ogImageUrl("home", "en"),
      isPartOf: { "@id": `${SITE_URL}${BLOG_ROOT}#blog` },
      author: { "@id": `${SITE_URL}/#organization` },
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    breadcrumbList(pageUrl, [
      homeCrumb("en"),
      { name: BLOG_TITLE, url: `${SITE_URL}${BLOG_ROOT}` },
      { name: article.title, url: pageUrl },
    ]),
  ];
  return <JsonLd graph={graph} />;
}
