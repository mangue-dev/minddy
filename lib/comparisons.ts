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

/**
 * What a comparison table can compare. Each page picks the rows its own reader
 * decides on. i18n keys: `Alternatives.row_<key>` for the label,
 * `Alternatives.minddy_<key>` for minddy's cell, and
 * `<competitorNamespace>.them_<key>` for theirs.
 *
 * Only TEXT cells, no checkboxes: a cross in a competitor's
 * column reads like an accusation, and asks one to be sure of an absent
 * — which one cannot be.
 */
export type ComparisonRow =
  | "account" | "agents" | "docs" | "fill" | "free" | "planning" | "price"
  | "selfhost" | "setup" | "status" | "storage";

/** The picture of minddy a comparison shows (`components/marketing/comparison-figure.tsx`). */
export type ComparisonFigureKind = "board" | "database" | "fill" | "history" | "review" | "status" | "wiki";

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
  /** The picture under the page's title. */
  figure: ComparisonFigureKind;
  /**
   * The page's own arguments, in reading order: `<namespace>.reason_<id>_title`
   * and `_body`. Each one is about this product, never a line that would fit
   * another comparison.
   */
  reasons: readonly string[];
  /** A picture under one of the reasons, keyed by its id. */
  reasonFigures?: Record<string, ComparisonFigureKind>;
  /** The per-user price to work out for a few team sizes, where it separates the two products. */
  seats?: { plan: string; usdPerUser: number };
  /** The rows of the page's table, in order. */
  rows: readonly ComparisonRow[];
  /** How many situations the other product suits better: `<namespace>.stay_<n>`. */
  stays: number;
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
    figure: "fill",
    reasons: ["fill", "host", "flat"],
    seats: { plan: "Basic", usdPerUser: 10 },
    rows: ["price", "free", "fill", "docs", "selfhost", "agents"],
    stays: 3,
    sources: {
      price: "https://linear.app/pricing",
      free: "https://linear.app/docs/billing-and-plans",
      fill: "https://linear.app/docs/triage-intelligence",
      docs: "https://linear.app/docs/documents",
      agents: "https://linear.app/docs/workbench",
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
    figure: "board",
    reasons: ["ready", "status", "docs"],
    reasonFigures: { docs: "wiki" },
    rows: ["setup", "status", "fill", "docs", "price"],
    stays: 3,
    sources: {
      setup: "https://www.notion.com/help/guides/getting-started-with-projects-and-tasks",
      status: "https://www.notion.com/connections/github",
      fill: "https://www.notion.com/pricing",
      docs: "https://www.notion.com/help/formulas",
      price: "https://www.notion.com/pricing",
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
    figure: "board",
    reasons: ["admin", "products", "host"],
    reasonFigures: { products: "wiki" },
    rows: ["setup", "docs", "selfhost", "price", "agents"],
    stays: 3,
    sources: {
      setup: "https://support.atlassian.com/jira-cloud-administration/docs/work-with-issue-workflows/",
      docs: "https://support.atlassian.com/jira-software-cloud/docs/pages-for-next-gen-projects/",
      selfhost: "https://www.atlassian.com/licensing/data-center-end-of-life",
      price: "https://www.atlassian.com/software/jira/pricing",
      agents: "https://www.atlassian.com/software/jira/features",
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
    figure: "history",
    reasons: ["sync", "people", "project"],
    reasonFigures: { project: "wiki" },
    rows: ["account", "docs", "status", "planning", "price"],
    stays: 3,
    sources: {
      account: "https://docs.github.com/en/get-started/learning-about-github/types-of-github-accounts",
      docs: "https://docs.github.com/en/communities/documenting-your-project-with-wikis/about-wikis",
      status: "https://github.blog/changelog/2026-11-23-issue-statuses-and-repository-boards-are-in-public-preview",
      planning: "https://docs.github.com/en/issues/planning-and-tracking-with-projects/learning-about-projects/about-projects",
      price: "https://github.com/pricing",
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
    figure: "fill",
    reasons: ["pace"],
    rows: ["planning", "docs", "agents", "selfhost", "price"],
    stays: 2,
    sources: {
      planning: "https://www.shortcut.com/",
      docs: "https://www.shortcut.com/help/docs/docs-overview/",
      agents: "https://www.shortcut.com/release-notes/",
      selfhost: "https://www.shortcut.com/security/",
      price: "https://www.shortcut.com/pricing/",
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
    figure: "database",
    reasons: ["edition", "daily"],
    reasonFigures: { daily: "fill" },
    rows: ["selfhost", "docs", "planning", "agents", "price"],
    stays: 3,
    sources: {
      selfhost: "https://developers.plane.so/self-hosting/editions-and-versions",
      docs: "https://plane.so/pricing",
      planning: "https://docs.plane.so/core-concepts/cycles",
      agents: "https://docs.plane.so/ai/agents/overview",
      price: "https://plane.so/pricing",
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
    figure: "review",
    reasons: ["software"],
    rows: ["planning", "docs", "agents", "selfhost", "price"],
    stays: 2,
    sources: {
      planning: "https://www.openproject.org/docs/user-guide/gantt-chart/",
      docs: "https://www.openproject.org/docs/user-guide/",
      agents: "https://www.openproject.org/docs/release-notes/18-0-0/",
      selfhost: "https://www.openproject.org/docs/enterprise-guide/",
      price: "https://www.openproject.org/pricing/",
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
    figure: "status",
    reasons: ["scrum"],
    rows: ["planning", "agents", "selfhost", "storage", "price"],
    stays: 2,
    sources: {
      planning: "https://taiga.io/",
      agents: "https://github.com/taigaio/taiga-back/tree/main/taiga/hooks",
      selfhost: "https://docs.taiga.io/setup-production.html",
      storage: "https://taiga.io/deployment-pricing-options/",
      price: "https://taiga.io/deployment-pricing-options/",
    },
  },
] as const satisfies ReadonlyArray<Comparison>;

/**
 * The public guides behind minddy's column, by documentation ID. Comparison
 * pages list them among their sources, so a claim about minddy can be checked
 * against the manual the way the other product's are against its own site.
 */
export const COMPARISON_GUIDES = [
  "issues",
  "ai-settings-and-usage",
  "git",
  "pages",
  "objectives",
  "minddy-mcp",
] as const;

export function comparisonBySlug(slug: string): Comparison | null {
  return COMPARISONS.find((entry) => entry.slug === slug) ?? null;
}
