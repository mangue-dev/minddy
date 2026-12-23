import type { Namespace } from "@/lib/i18n-keys";
import type { PublicRouteKey } from "@/lib/public-routes";
import type { ImportGuideId } from "@/lib/import-guides";

/**
 * The public tool lists (MIN-1052): pages that answer "which tools do X" with
 * several products, minddy among them, the way buyers ask AI assistants.
 *
 * Like `lib/comparisons.ts`, every cell about another product is a fact from
 * its official site, documentation or repository, with the page that shows it.
 * Cells are text from a small set of values, never ticks or crosses, so the
 * pages state what each product offers instead of asserting an absence. Tools
 * are listed alphabetically and minddy is labeled as our product; it is not
 * ranked first.
 *
 * Huly is deliberately absent: its README says the hosted service has shut
 * down and the repository is frozen, so it is no longer a maintained option.
 */

export type ToolLicense = "AGPL-3.0" | "GPL-3.0" | "GPL-2.0" | "MPL-2.0" | "MIT" | "proprietary";

/** How the product can run on your own servers. Catalog key `ToolLists.selfHost_<value>`. */
export type ToolSelfHost = "free" | "freeUpTo10" | "paidOnly" | "endOfSale" | "vendorCloud";

/** How you pay. Catalog key `ToolLists.pricing_<value>`. */
export type ToolPricing = "perUser" | "flat" | "free" | "ownerPlan";

/** Whether the vendor publishes an MCP server. Catalog key `ToolLists.mcp_<value>`. */
export type ToolMcp = "official" | "community";

export type ToolColumn = "license" | "selfHost" | "pricing" | "mcp";

export interface Tool {
  /** Stable id; its description is the catalog key `ToolLists.tool_<id>`. */
  id: string;
  /** Proper name, never translated. */
  name: string;
  /** Official site. A path starting with `/` is a page of this site. */
  siteUrl: string;
  license: ToolLicense;
  selfHost: ToolSelfHost;
  pricing: ToolPricing;
  mcp: ToolMcp;
  /** Official page supporting each column, where one was found. */
  sources: Partial<Record<ToolColumn, string>>;
  /** `lib/comparisons.ts` slug of the minddy comparison with this product, if any. */
  comparisonSlug?: string;
  /** The tool is minddy itself. */
  ours?: true;
}

export const TOOLS = [
  {
    id: "github",
    name: "GitHub Issues",
    siteUrl: "https://github.com/platform",
    license: "proprietary",
    selfHost: "paidOnly",
    pricing: "perUser",
    mcp: "official",
    sources: {
      selfHost: "https://github.com/pricing",
      pricing: "https://github.com/pricing",
      mcp: "https://github.com/github/github-mcp-server",
    },
    comparisonSlug: "github-issues",
  },
  {
    id: "itsaplan",
    name: "It's a Plan",
    siteUrl: "https://itsaplan.dev",
    license: "AGPL-3.0",
    selfHost: "free",
    pricing: "flat",
    mcp: "official",
    sources: {
      license: "https://github.com/croffasia/itsaplan",
      selfHost: "https://github.com/croffasia/itsaplan",
      pricing: "https://itsaplan.dev/pro",
      mcp: "https://github.com/croffasia/itsaplan",
    },
  },
  {
    id: "jira",
    name: "Jira",
    siteUrl: "https://www.atlassian.com/software/jira",
    license: "proprietary",
    selfHost: "endOfSale",
    pricing: "perUser",
    mcp: "official",
    sources: {
      selfHost: "https://www.atlassian.com/licensing/data-center-end-of-life",
      pricing: "https://www.atlassian.com/licensing/jira",
      mcp: "https://developer.atlassian.com/cloud/rovo-mcp/",
    },
    comparisonSlug: "jira",
  },
  {
    id: "kaneo",
    name: "Kaneo",
    siteUrl: "https://kaneo.app",
    license: "MIT",
    selfHost: "free",
    pricing: "perUser",
    mcp: "official",
    sources: {
      license: "https://github.com/usekaneo/kaneo",
      selfHost: "https://kaneo.app/docs/core/installation",
      pricing: "https://kaneo.app/pricing",
      mcp: "https://github.com/usekaneo/kaneo",
    },
  },
  {
    id: "linear",
    name: "Linear",
    siteUrl: "https://linear.app",
    license: "proprietary",
    selfHost: "vendorCloud",
    pricing: "perUser",
    mcp: "official",
    sources: {
      pricing: "https://linear.app/pricing",
      mcp: "https://linear.app/docs/mcp",
    },
    comparisonSlug: "linear",
  },
  {
    id: "minddy",
    name: "minddy",
    siteUrl: "/",
    license: "AGPL-3.0",
    selfHost: "free",
    pricing: "ownerPlan",
    mcp: "official",
    sources: {
      license: "https://github.com/mangue-dev/minddy/blob/main/LICENSE",
      selfHost: "/self-hosting",
      pricing: "/pricing",
      mcp: "/mcp",
    },
    ours: true,
  },
  {
    id: "openproject",
    name: "OpenProject",
    siteUrl: "https://www.openproject.org",
    license: "GPL-3.0",
    selfHost: "free",
    pricing: "perUser",
    mcp: "official",
    sources: {
      license: "https://github.com/opf/openproject",
      selfHost: "https://www.openproject.org/download-and-installation/",
      pricing: "https://www.openproject.org/pricing/",
      mcp: "https://www.openproject.org/docs/release-notes/18-0-0/",
    },
    comparisonSlug: "openproject",
  },
  {
    id: "plane",
    name: "Plane",
    siteUrl: "https://plane.so",
    license: "AGPL-3.0",
    selfHost: "free",
    pricing: "perUser",
    mcp: "official",
    sources: {
      license: "https://github.com/makeplane/plane",
      selfHost: "https://developers.plane.so/self-hosting/editions-and-versions",
      pricing: "https://plane.so/pricing",
      mcp: "https://developers.plane.so/dev-tools/mcp-server",
    },
    comparisonSlug: "plane",
  },
  {
    id: "redmine",
    name: "Redmine",
    siteUrl: "https://www.redmine.org",
    license: "GPL-2.0",
    selfHost: "free",
    pricing: "free",
    mcp: "community",
    sources: {
      license: "https://www.redmine.org",
      selfHost: "https://www.redmine.org/projects/redmine/wiki/download",
      mcp: "https://www.redmine.org/plugins/redmine_mcp_plugin",
    },
  },
  {
    id: "shortcut",
    name: "Shortcut",
    siteUrl: "https://www.shortcut.com",
    license: "proprietary",
    selfHost: "vendorCloud",
    pricing: "perUser",
    mcp: "official",
    sources: {
      license: "https://www.shortcut.com/terms/",
      pricing: "https://www.shortcut.com/pricing/",
      mcp: "https://www.shortcut.com/help/integrations/mcp-server/",
    },
    comparisonSlug: "shortcut",
  },
  {
    id: "taiga",
    name: "Taiga",
    siteUrl: "https://taiga.io",
    license: "MPL-2.0",
    selfHost: "free",
    pricing: "flat",
    mcp: "community",
    sources: {
      license: "https://github.com/taigaio/taiga-back",
      selfHost: "https://community.taiga.io/t/paid-plans-are-coming-back-to-taiga/8534",
      pricing: "https://taiga.io/deployment-pricing-options/",
      mcp: "https://community.taiga.io/t/taiga-mcp-server/8553",
    },
    comparisonSlug: "taiga",
  },
  {
    id: "youtrack",
    name: "YouTrack",
    siteUrl: "https://www.jetbrains.com/youtrack/",
    license: "proprietary",
    selfHost: "freeUpTo10",
    pricing: "perUser",
    mcp: "official",
    sources: {
      selfHost: "https://blog.jetbrains.com/youtrack/2025/06/new-youtrack-prices-starting-from-october-2025/",
      pricing: "https://blog.jetbrains.com/youtrack/2025/06/new-youtrack-prices-starting-from-october-2025/",
      mcp: "https://www.jetbrains.com/help/youtrack/cloud/model-context-protocol-server.html",
    },
  },
] as const satisfies ReadonlyArray<Tool>;

export type ToolId = (typeof TOOLS)[number]["id"];

export interface ToolList {
  /** URL segment for `/best/<slug>`. */
  slug: string;
  routeKey: PublicRouteKey;
  /** Namespace with the page's own text: metaTitle, metaDescription, heroTitle, heroSubtitle, criteria. */
  namespace: Namespace;
  /** Day the facts were last checked, in short ISO. */
  reviewedAt: string;
  /** The columns shown, in order: two or three. */
  columns: readonly ToolColumn[];
  /**
   * What every listed tool has in common, so what the list is about: it needs
   * no column, but its sources are still given.
   */
  criterion?: ToolColumn;
  /** Where the page's button leads: sign-up, unless the list is about connecting an agent. */
  action?: "mcp";
  /** The tools listed, by id; displayed alphabetically. */
  tools: readonly ToolId[];
  /** The tool readers are leaving, when the list is about replacing one: its export steps follow the list (MIN-1136). */
  importGuide?: ImportGuideId;
}

export const TOOL_LISTS = [
  {
    slug: "self-hosted-jira-alternatives",
    routeKey: "listSelfHostedJira",
    namespace: "ListSelfHostedJira",
    reviewedAt: "2026-12-23",
    columns: ["license", "selfHost", "mcp"],
    tools: ["itsaplan", "kaneo", "minddy", "openproject", "plane", "redmine", "taiga", "youtrack"],
    importGuide: "jira",
  },
  {
    slug: "issue-trackers-for-ai-coding-agents",
    routeKey: "listAgentTrackers",
    namespace: "ListAgentTrackers",
    reviewedAt: "2026-12-23",
    columns: ["selfHost", "pricing"],
    criterion: "mcp",
    action: "mcp",
    tools: ["github", "itsaplan", "jira", "kaneo", "linear", "minddy", "plane", "shortcut", "youtrack"],
  },
  {
    slug: "linear-alternatives-without-per-seat-pricing",
    routeKey: "listNoPerSeat",
    namespace: "ListNoPerSeat",
    reviewedAt: "2026-12-23",
    columns: ["pricing", "selfHost", "license"],
    tools: ["itsaplan", "kaneo", "minddy", "plane", "redmine", "taiga"],
    importGuide: "linear",
  },
] as const satisfies ReadonlyArray<ToolList>;

export type ToolListSlug = (typeof TOOL_LISTS)[number]["slug"];

export function toolListBySlug(slug: string): ToolList | null {
  return TOOL_LISTS.find((list) => list.slug === slug) ?? null;
}

export function toolById(id: ToolId): Tool {
  return TOOLS.find((tool) => tool.id === id)!;
}

/** The list's tools, alphabetically by name, case-insensitive. */
export function listTools(list: ToolList): Tool[] {
  return list.tools
    .map((id) => toolById(id as ToolId))
    .sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
}

/** The facts a list states about its tools, each with its source: the columns, then the criterion. */
export function listFacts(list: ToolList): ToolColumn[] {
  return list.criterion ? [...list.columns, list.criterion] : [...list.columns];
}

/** The catalog key of a cell: `license_proprietary`, `selfHost_free`… or null for a license name. */
export function toolCellKey(tool: Tool, column: ToolColumn): string | null {
  if (column === "license") return tool.license === "proprietary" ? "license_proprietary" : null;
  return `${column}_${tool[column]}`;
}
