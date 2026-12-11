/**
 * Table of public pages on the site (MIN-88) — the only one.
 *
 * Four things needed to know this list, and each had its own copy: the proxy (what to let pass without a session), the sitemap, the
 * metadata for each page, and the navigation links and footer. Four
 * lists that desynchronize on first page addition. They read
 * now this one.
 *
 * **Localized URLs, canonical English.** English lives at the root. Every other
 * locale has translated slugs under its language prefix. One URL represents one
 * language, which gives search engines stable,
 * independently measurable content instead of cookie-dependent variants.
 *
 * There are no duplicate locale route files: the proxy rewrites a localized
 * path to its canonical English route and sets `x-minddy-locale`, which
 * `i18n/request.ts` reads. One page implementation serves every explicit URL.
 *
 * The internal app (behind the authentication) does NOT follow this model: it
 * stays on the `NEXT_LOCALE` cookie. Its URLs do not have to be indexed, so
 * nothing requires them to be split.
 */

/**
 * `lastModified` is the only one of the three sitemap fields that Google actually reads
 * (`priority` and `changeFrequency` have been ignored for a long time;
 * Bing still considers them): it is the signal that triggers another crawler
 * pass. It is therefore maintained by hand, page by page. A build date updated
 * on every deployment would claim that everything changed every time, and
 * search engines quickly learn to ignore it. Update it when page content
 * changes, not on every deployment.
 */
import { CHANGELOG_LAST_MODIFIED } from "@/lib/changelog";
import type { Namespace } from "@/lib/i18n-keys";
import { locales, type Locale } from "@/i18n/config";
import { documentationRoots, resolveDocumentationPath } from "@/lib/documentation-core.mjs";

export interface PublicRoute {
  /** Stable key, used by `publicPageMetadata` and links. */
  key: string;
  /** Canonical English URL. */
  en: string;
  /** French URL. */
  fr: string;
  /** Explicit paths for locales other than English and French. */
  localized: Record<Exclude<Locale, "en" | "fr">, string>;
  /** Namespace i18n where `metaTitle` and `metaDescription` live. */
  namespace: Namespace;
  /**
   * Is the title already branded? The landing is called “minddy,…”:
   * the “%s · minddy” template of the root layout would repeat it.
   */
  titleIsAbsolute?: boolean;
  /** Last actual modification of the content, in short ISO. */
  lastModified: string;
  /** Relative weight in the sitemap. */
  priority: number;
}

export const PUBLIC_ROUTES = [
  {
    key: "documentation",
    en: documentationRoots.en,
    fr: documentationRoots.fr,
    localized: { de: documentationRoots.de, es: documentationRoots.es,
      it: documentationRoots.it, "pt-BR": documentationRoots["pt-BR"] },
    namespace: "Documentation",
    lastModified: "2026-10-08",
    priority: 0.9,
  },
  {
    key: "home",
    en: "/",
    fr: "/fr",
    localized: { de: "/de", "pt-BR": "/pt-br", it: "/it", es: "/es" },
    namespace: "Landing",
    titleIsAbsolute: true,
    lastModified: "2026-12-08",
    priority: 1,
  },
  {
    key: "pricing",
    en: "/pricing",
    fr: "/fr/tarifs",
    localized: {
      de: "/de/preise",
      "pt-BR": "/pt-br/precos",
      it: "/it/prezzi",
      es: "/es/precios",
    },
    namespace: "Pricing",
    lastModified: "2026-11-30",
    priority: 0.8,
  },
  {
    key: "mcp",
    en: "/mcp",
    fr: "/fr/mcp",
    localized: {
      de: "/de/mcp",
      "pt-BR": "/pt-br/mcp",
      it: "/it/mcp",
      es: "/es/mcp",
    },
    namespace: "Mcp",
    lastModified: "2026-10-22",
    priority: 0.9,
  },
  // One setup page per MCP client (MIN-1136), under `/mcp`. Client names are
  // proper nouns and `mcp` is not translated, so only the locale prefix changes.
  // See `lib/mcp-client-pages.ts`.
  {
    key: "mcpClaudeCode",
    en: "/mcp/claude-code",
    fr: "/fr/mcp/claude-code",
    localized: {
      de: "/de/mcp/claude-code",
      "pt-BR": "/pt-br/mcp/claude-code",
      it: "/it/mcp/claude-code",
      es: "/es/mcp/claude-code",
    },
    namespace: "McpClaudeCode",
    lastModified: "2026-12-11",
    priority: 0.7,
  },
  {
    key: "mcpClaudeDesktop",
    en: "/mcp/claude-desktop",
    fr: "/fr/mcp/claude-desktop",
    localized: {
      de: "/de/mcp/claude-desktop",
      "pt-BR": "/pt-br/mcp/claude-desktop",
      it: "/it/mcp/claude-desktop",
      es: "/es/mcp/claude-desktop",
    },
    namespace: "McpClaudeDesktop",
    lastModified: "2026-12-11",
    priority: 0.7,
  },
  {
    key: "mcpCodex",
    en: "/mcp/codex",
    fr: "/fr/mcp/codex",
    localized: {
      de: "/de/mcp/codex",
      "pt-BR": "/pt-br/mcp/codex",
      it: "/it/mcp/codex",
      es: "/es/mcp/codex",
    },
    namespace: "McpCodex",
    lastModified: "2026-12-11",
    priority: 0.7,
  },
  {
    key: "mcpCursor",
    en: "/mcp/cursor",
    fr: "/fr/mcp/cursor",
    localized: {
      de: "/de/mcp/cursor",
      "pt-BR": "/pt-br/mcp/cursor",
      it: "/it/mcp/cursor",
      es: "/es/mcp/cursor",
    },
    namespace: "McpCursor",
    lastModified: "2026-12-11",
    priority: 0.7,
  },
  {
    key: "mcpGeminiCli",
    en: "/mcp/gemini-cli",
    fr: "/fr/mcp/gemini-cli",
    localized: {
      de: "/de/mcp/gemini-cli",
      "pt-BR": "/pt-br/mcp/gemini-cli",
      it: "/it/mcp/gemini-cli",
      es: "/es/mcp/gemini-cli",
    },
    namespace: "McpGeminiCli",
    lastModified: "2026-12-11",
    priority: 0.7,
  },
  {
    key: "mcpOpencode",
    en: "/mcp/opencode",
    fr: "/fr/mcp/opencode",
    localized: {
      de: "/de/mcp/opencode",
      "pt-BR": "/pt-br/mcp/opencode",
      it: "/it/mcp/opencode",
      es: "/es/mcp/opencode",
    },
    namespace: "McpOpencode",
    lastModified: "2026-12-11",
    priority: 0.7,
  },
  {
    key: "mcpVsCode",
    en: "/mcp/vs-code",
    fr: "/fr/mcp/vs-code",
    localized: {
      de: "/de/mcp/vs-code",
      "pt-BR": "/pt-br/mcp/vs-code",
      it: "/it/mcp/vs-code",
      es: "/es/mcp/vs-code",
    },
    namespace: "McpVsCode",
    lastModified: "2026-12-11",
    priority: 0.7,
  },
  {
    key: "mcpWindsurf",
    en: "/mcp/windsurf",
    fr: "/fr/mcp/windsurf",
    localized: {
      de: "/de/mcp/windsurf",
      "pt-BR": "/pt-br/mcp/windsurf",
      it: "/it/mcp/windsurf",
      es: "/es/mcp/windsurf",
    },
    namespace: "McpWindsurf",
    lastModified: "2026-12-11",
    priority: 0.7,
  },
  {
    key: "selfHosting",
    en: "/self-hosting",
    fr: "/fr/auto-hebergement",
    localized: {
      de: "/de/selbst-hosten",
      "pt-BR": "/pt-br/auto-hospedagem",
      it: "/it/hosting-autonomo",
      es: "/es/autoalojamiento",
    },
    namespace: "SelfHosting",
    lastModified: "2026-10-22",
    priority: 0.7,
  },
  // The installation wizard. A tool page rather than an argument page: it is
  // listed so the proxy serves it (sessionless, FR rewrite) and the metadata
  // factory can title it, but it carries a lower weight than the guide above,
  // which is the page engines should land on.
  {
    key: "selfHostingInstall",
    en: "/self-hosting/install",
    fr: "/fr/auto-hebergement/installer",
    localized: {
      de: "/de/selbst-hosten/installieren",
      "pt-BR": "/pt-br/auto-hospedagem/instalar",
      it: "/it/hosting-autonomo/installa",
      es: "/es/autoalojamiento/instalar",
    },
    namespace: "SelfHostingInstall",
    lastModified: "2026-11-17",
    priority: 0.5,
  },
  // Platform hub: desktop apps, the iOS App Store app and the Android web app.
  {
    key: "download",
    en: "/download",
    fr: "/fr/telecharger",
    localized: {
      de: "/de/herunterladen",
      "pt-BR": "/pt-br/baixar",
      it: "/it/scarica",
      es: "/es/descargar",
    },
    namespace: "Download",
    lastModified: "2026-12-10",
    priority: 0.9,
  },
  {
    key: "downloadMobile",
    en: "/download/mobile-pwa",
    fr: "/fr/telecharger/pwa-mobile",
    localized: {
      de: "/de/herunterladen/mobile-pwa",
      "pt-BR": "/pt-br/baixar/pwa-movel",
      it: "/it/scarica/pwa-mobile",
      es: "/es/descargar/pwa-movil",
    },
    namespace: "DownloadMobile",
    lastModified: "2026-12-10",
    priority: 0.8,
  },
  // Only page whose `lastModified` is NOT hand-held: here,
  // “content has changed” and “an entry has been added” are the same
  // event, and freshness is what Perplexity looks at first.
  {
    key: "changelog",
    en: "/changelog",
    fr: "/fr/nouveautes",
    localized: {
      de: "/de/neuigkeiten",
      "pt-BR": "/pt-br/novidades",
      it: "/it/novita",
      es: "/es/novedades",
    },
    namespace: "Changelog",
    lastModified: CHANGELOG_LAST_MODIFIED,
    priority: 0.6,
  },
  // A comparison = an entry, like any page (MIN-93). The competitor's name is a
  // proper noun, so only the `alternatives` segment is translated. See
  // `lib/comparisons.ts` for the catalog.
  {
    key: "alternativeLinear",
    en: "/alternatives/linear",
    fr: "/fr/alternatives/linear",
    localized: {
      de: "/de/alternativen/linear",
      "pt-BR": "/pt-br/alternativas/linear",
      it: "/it/alternative/linear",
      es: "/es/alternativas/linear",
    },
    namespace: "AlternativeLinear",
    lastModified: "2026-12-11",
    priority: 0.7,
  },
  {
    key: "alternativeNotion",
    en: "/alternatives/notion",
    fr: "/fr/alternatives/notion",
    localized: {
      de: "/de/alternativen/notion",
      "pt-BR": "/pt-br/alternativas/notion",
      it: "/it/alternative/notion",
      es: "/es/alternativas/notion",
    },
    namespace: "AlternativeNotion",
    lastModified: "2026-12-11",
    priority: 0.7,
  },
  {
    key: "alternativeJira",
    en: "/alternatives/jira",
    fr: "/fr/alternatives/jira",
    localized: {
      de: "/de/alternativen/jira",
      "pt-BR": "/pt-br/alternativas/jira",
      it: "/it/alternative/jira",
      es: "/es/alternativas/jira",
    },
    namespace: "AlternativeJira",
    lastModified: "2026-12-11",
    priority: 0.7,
  },
  {
    key: "alternativeGithubIssues",
    en: "/alternatives/github-issues",
    fr: "/fr/alternatives/github-issues",
    localized: {
      de: "/de/alternativen/github-issues",
      "pt-BR": "/pt-br/alternativas/github-issues",
      it: "/it/alternative/github-issues",
      es: "/es/alternativas/github-issues",
    },
    namespace: "AlternativeGithubIssues",
    lastModified: "2026-12-11",
    priority: 0.7,
  },
  {
    key: "alternativeShortcut",
    en: "/alternatives/shortcut",
    fr: "/fr/alternatives/shortcut",
    localized: {
      de: "/de/alternativen/shortcut",
      "pt-BR": "/pt-br/alternativas/shortcut",
      it: "/it/alternative/shortcut",
      es: "/es/alternativas/shortcut",
    },
    namespace: "AlternativeShortcut",
    lastModified: "2026-12-02",
    priority: 0.7,
  },
  {
    key: "alternativePlane",
    en: "/alternatives/plane",
    fr: "/fr/alternatives/plane",
    localized: {
      de: "/de/alternativen/plane",
      "pt-BR": "/pt-br/alternativas/plane",
      it: "/it/alternative/plane",
      es: "/es/alternativas/plane",
    },
    namespace: "AlternativePlane",
    lastModified: "2026-11-17",
    priority: 0.7,
  },
  {
    key: "alternativeOpenProject",
    en: "/alternatives/openproject",
    fr: "/fr/alternatives/openproject",
    localized: {
      de: "/de/alternativen/openproject",
      "pt-BR": "/pt-br/alternativas/openproject",
      it: "/it/alternative/openproject",
      es: "/es/alternativas/openproject",
    },
    namespace: "AlternativeOpenProject",
    lastModified: "2026-12-02",
    priority: 0.7,
  },
  {
    key: "alternativeTaiga",
    en: "/alternatives/taiga",
    fr: "/fr/alternatives/taiga",
    localized: {
      de: "/de/alternativen/taiga",
      "pt-BR": "/pt-br/alternativas/taiga",
      it: "/it/alternative/taiga",
      es: "/es/alternativas/taiga",
    },
    namespace: "AlternativeTaiga",
    lastModified: "2026-11-17",
    priority: 0.7,
  },
  // Tool lists (MIN-1052): several products for one buyer question. Each
  // locale has a translated slug; see `lib/tool-lists.ts` for the catalog.
  {
    key: "listSelfHostedJira",
    en: "/best/self-hosted-jira-alternatives",
    fr: "/fr/comparatifs/alternatives-jira-auto-hebergees",
    localized: {
      de: "/de/vergleiche/selbst-gehostete-jira-alternativen",
      "pt-BR": "/pt-br/comparativos/alternativas-jira-auto-hospedadas",
      it: "/it/confronti/alternative-jira-self-hosted",
      es: "/es/comparativas/alternativas-jira-autoalojadas",
    },
    namespace: "ListSelfHostedJira",
    lastModified: "2026-12-02",
    priority: 0.7,
  },
  {
    key: "listAgentTrackers",
    en: "/best/issue-trackers-for-ai-coding-agents",
    fr: "/fr/comparatifs/outils-de-tickets-pour-agents-de-code",
    localized: {
      de: "/de/vergleiche/ticket-tools-fuer-ki-coding-agenten",
      "pt-BR": "/pt-br/comparativos/ferramentas-de-tickets-para-agentes-de-codigo",
      it: "/it/confronti/ticket-tracker-per-agenti-di-codice",
      es: "/es/comparativas/gestores-de-incidencias-para-agentes-de-codigo",
    },
    namespace: "ListAgentTrackers",
    lastModified: "2026-12-02",
    priority: 0.7,
  },
  {
    key: "listNoPerSeat",
    en: "/best/linear-alternatives-without-per-seat-pricing",
    fr: "/fr/comparatifs/alternatives-linear-sans-prix-par-utilisateur",
    localized: {
      de: "/de/vergleiche/linear-alternativen-ohne-preis-pro-nutzer",
      "pt-BR": "/pt-br/comparativos/alternativas-linear-sem-preco-por-usuario",
      it: "/it/confronti/alternative-linear-senza-prezzo-per-utente",
      es: "/es/comparativas/alternativas-linear-sin-precio-por-usuario",
    },
    namespace: "ListNoPerSeat",
    lastModified: "2026-12-02",
    priority: 0.7,
  },
  {
    key: "legal",
    en: "/legal",
    fr: "/fr/mentions-legales",
    localized: {
      de: "/de/impressum",
      "pt-BR": "/pt-br/aviso-legal",
      it: "/it/note-legali",
      es: "/es/aviso-legal",
    },
    namespace: "Legal",
    lastModified: "2026-11-30",
    priority: 0.3,
  },
  {
    key: "terms",
    en: "/terms",
    fr: "/fr/cgu",
    localized: {
      de: "/de/nutzungsbedingungen",
      "pt-BR": "/pt-br/termos",
      it: "/it/termini",
      es: "/es/terminos",
    },
    namespace: "Terms",
    lastModified: "2026-11-30",
    priority: 0.3,
  },
  {
    key: "privacy",
    en: "/privacy",
    fr: "/fr/confidentialite",
    localized: {
      de: "/de/datenschutz",
      "pt-BR": "/pt-br/privacidade",
      it: "/it/privacy",
      es: "/es/privacidad",
    },
    namespace: "Privacy",
    lastModified: "2026-12-08",
    priority: 0.3,
  },
  {
    key: "cookies",
    en: "/cookies",
    fr: "/fr/cookies",
    localized: {
      de: "/de/cookies",
      "pt-BR": "/pt-br/cookies",
      it: "/it/cookie",
      es: "/es/cookies",
    },
    namespace: "Cookies",
    lastModified: "2026-11-17",
    priority: 0.3,
  },
] as const satisfies ReadonlyArray<PublicRoute>;

export type PublicRouteKey = (typeof PUBLIC_ROUTES)[number]["key"];

export interface PublicRouteVariant {
  locale: Locale;
  path: string;
}

/** Explicit, independently indexable locale variants for a public page. */
export function publicRouteVariants(
  route: PublicRoute,
): readonly PublicRouteVariant[] {
  return locales.flatMap((locale) => {
    const path = explicitPublicPathForLocale(route, locale);
    return path ? [{ locale, path }] : [];
  });
}

/** Localized path for every supported product locale. */
export function publicPathForLocale(
  route: PublicRoute,
  locale: Locale,
): string {
  return explicitPublicPathForLocale(route, locale);
}

function explicitPublicPathForLocale(
  route: PublicRoute,
  locale: Locale,
): string {
  if (locale === "en") return route.en;
  if (locale === "fr") return route.fr;
  return route.localized[locale];
}

/** All explicit public locale paths — what the proxy lets through. */
export const PUBLIC_ROUTE_PATHS: ReadonlySet<string> = new Set(
  PUBLIC_ROUTES.flatMap((route) =>
    publicRouteVariants(route).map(({ path }) => path),
  ),
);

/** The only FR paths, for the proxy rewrite branch. */
const FR_TO_EN = new Map<string, string>(
  PUBLIC_ROUTES.map((route) => [route.fr, route.en]),
);

/** English path equivalent to a public French URL, or `null`. */
export function englishPathForFrench(pathname: string): string | null {
  return FR_TO_EN.get(pathname) ?? null;
}

const PATH_TO_VARIANT = new Map<string, { route: PublicRoute; locale: Locale }>(
  PUBLIC_ROUTES.flatMap((route) =>
    publicRouteVariants(route).map(
      ({ path, locale }) => [path, { route, locale }] as const,
    ),
  ),
);

/** Locale declared by an explicit public URL, or `null` for a non-public path. */
export function localeForPublicPath(pathname: string): Locale | null {
  return PATH_TO_VARIANT.get(pathname)?.locale ?? resolveDocumentationPath(pathname)?.locale as Locale | null ?? null;
}

const BY_PATH = new Map<string, PublicRoute>(
  [...PATH_TO_VARIANT].map(([path, { route }]) => [path, route]),
);

/** The table entry that serves this path (EN or FR), or `null`. */
export function routeByPath(pathname: string): PublicRoute | null {
  return BY_PATH.get(pathname) ?? null;
}

const BY_KEY = new Map<string, PublicRoute>(
  PUBLIC_ROUTES.map((route) => [route.key, route as PublicRoute]),
);

export function routeByKey(key: PublicRouteKey): PublicRoute {
  const route = BY_KEY.get(key);
  // The key comes from a literal type: this case can only occur in pure JS.
  if (!route) throw new Error(`Unknown public route: ${key}`);
  return route;
}
