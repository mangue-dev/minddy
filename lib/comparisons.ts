import type { ImportGuideId } from "@/lib/import-guides";
import type { Namespace } from "@/lib/i18n-keys";

import type { PublicRouteKey } from "@/lib/public-routes";

/**
 * The public comparison catalog: five closed-source products (Linear, Notion,
 * Jira, GitHub Issues, Shortcut) and three open-source ones (Plane,
 * OpenProject, Taiga).
 * Compare documented workflows and billing models, acknowledge each product's
 * strengths, and keep current Minddy capabilities separate from competitor claims.
 * Each entry carries its own review date; refresh it only after checking that
 * entry's linked official sources.
 */

/** The reasons to choose minddy, shared by the comparisons they apply to. */
export type PickReason = "small" | "agent" | "host" | "feedback" | "pages" | "price" | "track" | "statuses";

export interface Comparison {
  /** URL segment for `/alternatives/<slug>`. */
  slug: string;
  /** Proper name of the competitor — never translated, never in the i18n catalog. */
  name: string;
  /** Its official product site, named in the page's structured data. */
  siteUrl: string;
  /** Day its official sources were last checked, in short ISO. */
  reviewedAt: string;
  /** `lib/public-routes.ts` entry that serves this page. */
  routeKey: PublicRouteKey;
  /** Namespace i18n of texts specific to this comparison. */
  namespace: Namespace;
  /** Its public pricing page: the reader should be able to check for themselves. */
  pricingUrl: string;
  /** Its official product documentation, used to substantiate feature claims. */
  docsUrl: string;
  /** The three reasons to choose minddy over it: `Alternatives.pickMinddy_<reason>`. */
  pickMinddy: readonly [PickReason, PickReason, PickReason];
  /** Official evidence for the corresponding comparison row. */
  sources: Partial<Record<ComparisonRow, string>>;
  /**
   * The import guide for this product's CSV export, when minddy has one. The
   * page then shows the export steps next to the comparison; products without
   * a guide keep the generic closing section only.
   */
  importGuide?: ImportGuideId;
}

export const COMPARISONS = [
  {
    slug: "linear",
    name: "Linear",
    siteUrl: "https://linear.app",
    reviewedAt: "2026-12-23",
    routeKey: "alternativeLinear",
    namespace: "AlternativeLinear",
    pricingUrl: "https://linear.app/pricing",
    docsUrl: "https://linear.app/docs",
    importGuide: "linear",
    pickMinddy: ["small", "price", "host"],
    sources: {
      teammate: "https://linear.app/pricing",
      agents: "https://linear.app/docs/workbench",
      pages: "https://linear.app/docs/documents",
      feedback: "https://linear.app/docs/customer-requests",
      builtFor: "https://linear.app/docs/initiatives",
    },
  },
  {
    slug: "notion",
    name: "Notion",
    siteUrl: "https://www.notion.com",
    reviewedAt: "2026-12-23",
    routeKey: "alternativeNotion",
    namespace: "AlternativeNotion",
    pricingUrl: "https://www.notion.com/pricing",
    docsUrl: "https://www.notion.com/help",
    importGuide: "notion",
    pickMinddy: ["track", "feedback", "agent"],
    sources: {
      source: "https://notion.notion.site/Master-Subscription-Agreement-4e1c5dd3e3de45dfa4a8ed60f1a43da0",
      teammate: "https://www.notion.com/help/add-members-admins-guests-and-groups",
      agents: "https://www.notion.com/help/use-claude-agents-in-notion",
      pages: "https://www.notion.com/help/guides/getting-started-with-projects-and-tasks",
      feedback: "https://www.notion.com/pricing",
    },
  },
  {
    slug: "jira",
    name: "Jira",
    siteUrl: "https://www.atlassian.com/software/jira",
    reviewedAt: "2026-12-23",
    routeKey: "alternativeJira",
    namespace: "AlternativeJira",
    pricingUrl: "https://www.atlassian.com/software/jira/pricing",
    docsUrl: "https://support.atlassian.com/jira-software-cloud/",
    importGuide: "jira",
    pickMinddy: ["small", "price", "host"],
    sources: {
      source: "https://www.atlassian.com/legal/atlassian-customer-agreement",
      teammate: "https://www.atlassian.com/software/jira/pricing",
      agents: "https://www.atlassian.com/software/jira/features",
      pages: "https://support.atlassian.com/jira-software-cloud/docs/pages-for-next-gen-projects/",
      feedback: "https://www.atlassian.com/software/jira/product-discovery",
      hosting: "https://www.atlassian.com/licensing/data-center-end-of-life",
      builtFor: "https://www.atlassian.com/software/jira/features",
    },
  },
  {
    slug: "github-issues",
    name: "GitHub Issues",
    siteUrl: "https://github.com/platform",
    reviewedAt: "2026-12-23",
    routeKey: "alternativeGithubIssues",
    namespace: "AlternativeGithubIssues",
    pricingUrl: "https://github.com/pricing",
    docsUrl: "https://docs.github.com/en/issues",
    importGuide: "github",
    pickMinddy: ["pages", "feedback", "price"],
    sources: {
      source: "https://docs.github.com/en/site-policy/github-terms/github-terms-of-service",
      teammate: "https://github.com/pricing",
      agents: "https://docs.github.com/en/copilot/concepts/agent-capabilities/about-agents/about-third-party-coding-agents",
      pages: "https://github.com/pricing",
      feedback: "https://docs.github.com/en/discussions/collaborating-with-your-community-using-discussions/participating-in-a-discussion",
      hosting: "https://docs.github.com/en/enterprise-server@latest/admin/overview/about-github-enterprise-server",
      builtFor: "https://github.com/platform",
    },
  },
  {
    slug: "shortcut",
    name: "Shortcut",
    siteUrl: "https://www.shortcut.com/",
    reviewedAt: "2026-12-23",
    routeKey: "alternativeShortcut",
    namespace: "AlternativeShortcut",
    pricingUrl: "https://www.shortcut.com/pricing/",
    docsUrl: "https://www.shortcut.com/help/",
    pickMinddy: ["feedback", "price", "host"],
    sources: {
      source: "https://www.shortcut.com/terms/",
      teammate: "https://www.shortcut.com/pricing/",
      agents: "https://www.shortcut.com/release-notes/",
      pages: "https://www.shortcut.com/help/docs/docs-overview/",
      feedback: "https://www.shortcut.com/help/integrations/savio/",
      hosting: "https://www.shortcut.com/security/",
      builtFor: "https://www.shortcut.com/",
    },
  },
  {
    slug: "plane",
    name: "Plane",
    siteUrl: "https://plane.so",
    reviewedAt: "2026-12-23",
    routeKey: "alternativePlane",
    namespace: "AlternativePlane",
    pricingUrl: "https://plane.so/pricing",
    docsUrl: "https://docs.plane.so",
    pickMinddy: ["small", "price", "feedback"],
    sources: {
      source: "https://developers.plane.so/self-hosting/editions-and-versions",
      teammate: "https://plane.so/pricing",
      agents: "https://docs.plane.so/ai/agents/overview",
      pages: "https://plane.so/pricing",
      feedback: "https://docs.plane.so/intake/overview",
      hosting: "https://developers.plane.so/self-hosting/editions-and-versions",
    },
  },
  {
    slug: "openproject",
    name: "OpenProject",
    siteUrl: "https://www.openproject.org",
    reviewedAt: "2026-12-23",
    routeKey: "alternativeOpenProject",
    namespace: "AlternativeOpenProject",
    pricingUrl: "https://www.openproject.org/pricing/",
    docsUrl: "https://www.openproject.org/docs/",
    pickMinddy: ["track", "agent", "feedback"],
    sources: {
      source: "https://www.openproject.org/docs/enterprise-guide/",
      teammate: "https://www.openproject.org/pricing/",
      agents: "https://www.openproject.org/docs/release-notes/18-0-0/",
      pages: "https://www.openproject.org/docs/user-guide/",
      feedback: "https://www.openproject.org/docs/user-guide/forums/",
      hosting: "https://www.openproject.org/docs/installation-and-operations/installation/",
      builtFor: "https://www.openproject.org/",
    },
  },
  {
    slug: "taiga",
    name: "Taiga",
    siteUrl: "https://taiga.io",
    reviewedAt: "2026-12-23",
    routeKey: "alternativeTaiga",
    namespace: "AlternativeTaiga",
    pricingUrl: "https://taiga.io/deployment-pricing-options/",
    docsUrl: "https://docs.taiga.io/",
    pickMinddy: ["small", "statuses", "agent"],
    sources: {
      source: "https://github.com/taigaio/taiga-back",
      teammate: "https://taiga.io/deployment-pricing-options/",
      agents: "https://github.com/taigaio/taiga-back/tree/main/taiga/hooks",
      pages: "https://taiga.io/",
      feedback: "https://taiga.io/",
      hosting: "https://docs.taiga.io/setup-production.html",
      builtFor: "https://taiga.io/",
    },
  },
] as const satisfies ReadonlyArray<Comparison>;

/**
 * The table rows, in order. i18n keys: `Alternatives.row_<key>` for
 * the label, `Alternatives.minddy_<key>` for minddy's cell, and
 * `<competitorNamespace>.them_<key>` for theirs.
 *
 * Only TEXT cells, no checkboxes: a cross in a competitor's
 * column reads like an accusation, and asks one to be sure of an absent
 * — which one cannot be.
 */
export const COMPARISON_ROWS = [
  "builtFor",
  "hosting",
  "source",
  "teammate",
  "agents",
  "pages",
  "feedback",
] as const;

export type ComparisonRow = (typeof COMPARISON_ROWS)[number];

/** The three reasons to choose the other product: `<competitorNamespace>.betterThem_<n>`. */
export const COMPARISON_POINTS = [1, 2, 3] as const;

/**
 * The public guides behind minddy's column, by documentation ID. Comparison
 * pages list them among their sources, so a claim about minddy can be checked
 * against the manual the way the other product's are against its own site.
 */
export const COMPARISON_GUIDES = [
  "minddy-mcp",
  "pages",
  "numo",
  "scheduled-routines",
  "objectives",
  "feedback",
] as const;

export function comparisonBySlug(slug: string): Comparison | null {
  return COMPARISONS.find((entry) => entry.slug === slug) ?? null;
}
