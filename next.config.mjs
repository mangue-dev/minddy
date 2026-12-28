import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import createNextIntlPlugin from "next-intl/plugin";
import { versionCommitsForBuild } from "./scripts/commits-since-version.mjs";
import { documentationRoots } from "./lib/documentation-core.mjs";

const dir = path.dirname(fileURLToPath(import.meta.url));
const appVersion = JSON.parse(readFileSync(path.join(dir, "package.json"), "utf8")).version;

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

/**
 * French slug redirects (MIN-88). Under `/fr`, only translated slugs
 * exist: `/fr/pricing` is not a valid second URL for the page
 * prices, that's an error — and two URLs for a page is exactly what
 * `canonical` and `hreflang` spend their time untangling.
 *
 * **Kept in line with `lib/public-routes.ts` by `lib/public-routes.test.ts`**:
 * a `.mjs` file cannot import the TypeScript table, so the list is
 * copied here and the test fails if the two diverge.
 */
export const LOCALIZED_SLUG_REDIRECTS = [
  ...Object.entries(documentationRoots).filter(([locale]) => locale !== "en")
    .map(([locale, destination]) => ({ source: `/${locale.toLowerCase()}/docs`, destination })),
  { source: "/fr/pricing", destination: "/fr/tarifs" },
  { source: "/fr/self-hosting", destination: "/fr/auto-hebergement" },
  {
    source: "/fr/self-hosting/install",
    destination: "/fr/auto-hebergement/installer",
  },
  { source: "/fr/download", destination: "/fr/telecharger" },
  { source: "/fr/download/mobile-pwa", destination: "/fr/telecharger/pwa-mobile" },
  { source: "/fr/changelog", destination: "/fr/nouveautes" },
  { source: "/fr/legal", destination: "/fr/mentions-legales" },
  { source: "/fr/terms", destination: "/fr/cgu" },
  { source: "/fr/privacy", destination: "/fr/confidentialite" },
  { source: "/de/pricing", destination: "/de/preise" },
  { source: "/de/self-hosting", destination: "/de/selbst-hosten" },
  {
    source: "/de/self-hosting/install",
    destination: "/de/selbst-hosten/installieren",
  },
  { source: "/de/download", destination: "/de/herunterladen" },
  { source: "/de/download/mobile-pwa", destination: "/de/herunterladen/mobile-pwa" },
  { source: "/de/changelog", destination: "/de/neuigkeiten" },
  { source: "/de/alternatives/linear", destination: "/de/alternativen/linear" },
  { source: "/de/alternatives/notion", destination: "/de/alternativen/notion" },
  { source: "/de/alternatives/jira", destination: "/de/alternativen/jira" },
  { source: "/de/alternatives/shortcut", destination: "/de/alternativen/shortcut" },
  { source: "/de/alternatives/github-issues", destination: "/de/alternativen/github-issues" },
  { source: "/de/alternatives/taiga", destination: "/de/alternativen/taiga" },
  { source: "/de/alternatives/openproject", destination: "/de/alternativen/openproject" },
  { source: "/de/alternatives/plane", destination: "/de/alternativen/plane" },
  { source: "/de/legal", destination: "/de/impressum" },
  { source: "/de/terms", destination: "/de/nutzungsbedingungen" },
  { source: "/de/privacy", destination: "/de/datenschutz" },
  { source: "/pt-br/pricing", destination: "/pt-br/precos" },
  { source: "/pt-br/self-hosting", destination: "/pt-br/auto-hospedagem" },
  {
    source: "/pt-br/self-hosting/install",
    destination: "/pt-br/auto-hospedagem/instalar",
  },
  { source: "/pt-br/download", destination: "/pt-br/baixar" },
  { source: "/pt-br/download/mobile-pwa", destination: "/pt-br/baixar/pwa-movel" },
  { source: "/pt-br/changelog", destination: "/pt-br/novidades" },
  {
    source: "/pt-br/alternatives/linear",
    destination: "/pt-br/alternativas/linear",
  },
  {
    source: "/pt-br/alternatives/notion",
    destination: "/pt-br/alternativas/notion",
  },
  { source: "/pt-br/alternatives/jira", destination: "/pt-br/alternativas/jira" },
  { source: "/pt-br/alternatives/shortcut", destination: "/pt-br/alternativas/shortcut" },
  { source: "/pt-br/alternatives/github-issues", destination: "/pt-br/alternativas/github-issues" },
  { source: "/pt-br/alternatives/taiga", destination: "/pt-br/alternativas/taiga" },
  { source: "/pt-br/alternatives/openproject", destination: "/pt-br/alternativas/openproject" },
  { source: "/pt-br/alternatives/plane", destination: "/pt-br/alternativas/plane" },
  { source: "/pt-br/legal", destination: "/pt-br/aviso-legal" },
  { source: "/pt-br/terms", destination: "/pt-br/termos" },
  { source: "/pt-br/privacy", destination: "/pt-br/privacidade" },
  { source: "/it/pricing", destination: "/it/prezzi" },
  { source: "/it/self-hosting", destination: "/it/hosting-autonomo" },
  {
    source: "/it/self-hosting/install",
    destination: "/it/hosting-autonomo/installa",
  },
  { source: "/it/download", destination: "/it/scarica" },
  { source: "/it/download/mobile-pwa", destination: "/it/scarica/pwa-mobile" },
  { source: "/it/changelog", destination: "/it/novita" },
  { source: "/it/alternatives/linear", destination: "/it/alternative/linear" },
  { source: "/it/alternatives/notion", destination: "/it/alternative/notion" },
  { source: "/it/alternatives/jira", destination: "/it/alternative/jira" },
  { source: "/it/alternatives/shortcut", destination: "/it/alternative/shortcut" },
  { source: "/it/alternatives/github-issues", destination: "/it/alternative/github-issues" },
  { source: "/it/alternatives/taiga", destination: "/it/alternative/taiga" },
  { source: "/it/alternatives/openproject", destination: "/it/alternative/openproject" },
  { source: "/it/alternatives/plane", destination: "/it/alternative/plane" },
  { source: "/it/legal", destination: "/it/note-legali" },
  { source: "/it/terms", destination: "/it/termini" },
  { source: "/it/cookies", destination: "/it/cookie" },
  { source: "/es/pricing", destination: "/es/precios" },
  { source: "/es/self-hosting", destination: "/es/autoalojamiento" },
  {
    source: "/es/self-hosting/install",
    destination: "/es/autoalojamiento/instalar",
  },
  { source: "/es/download", destination: "/es/descargar" },
  { source: "/es/download/mobile-pwa", destination: "/es/descargar/pwa-movil" },
  { source: "/es/changelog", destination: "/es/novedades" },
  { source: "/es/alternatives/linear", destination: "/es/alternativas/linear" },
  { source: "/es/alternatives/notion", destination: "/es/alternativas/notion" },
  { source: "/es/alternatives/jira", destination: "/es/alternativas/jira" },
  { source: "/es/alternatives/shortcut", destination: "/es/alternativas/shortcut" },
  { source: "/fr/best/self-hosted-jira-alternatives", destination: "/fr/comparatifs/alternatives-jira-auto-hebergees" },
  { source: "/de/best/self-hosted-jira-alternatives", destination: "/de/vergleiche/selbst-gehostete-jira-alternativen" },
  { source: "/pt-br/best/self-hosted-jira-alternatives", destination: "/pt-br/comparativos/alternativas-jira-auto-hospedadas" },
  { source: "/it/best/self-hosted-jira-alternatives", destination: "/it/confronti/alternative-jira-self-hosted" },
  { source: "/es/best/self-hosted-jira-alternatives", destination: "/es/comparativas/alternativas-jira-autoalojadas" },
  { source: "/fr/best/issue-trackers-for-ai-coding-agents", destination: "/fr/comparatifs/outils-de-tickets-pour-agents-de-code" },
  { source: "/de/best/issue-trackers-for-ai-coding-agents", destination: "/de/vergleiche/ticket-tools-fuer-ki-coding-agenten" },
  { source: "/pt-br/best/issue-trackers-for-ai-coding-agents", destination: "/pt-br/comparativos/ferramentas-de-tickets-para-agentes-de-codigo" },
  { source: "/it/best/issue-trackers-for-ai-coding-agents", destination: "/it/confronti/ticket-tracker-per-agenti-di-codice" },
  { source: "/es/best/issue-trackers-for-ai-coding-agents", destination: "/es/comparativas/gestores-de-incidencias-para-agentes-de-codigo" },
  { source: "/fr/best/linear-alternatives-without-per-seat-pricing", destination: "/fr/comparatifs/alternatives-linear-sans-prix-par-utilisateur" },
  { source: "/de/best/linear-alternatives-without-per-seat-pricing", destination: "/de/vergleiche/linear-alternativen-ohne-preis-pro-nutzer" },
  { source: "/pt-br/best/linear-alternatives-without-per-seat-pricing", destination: "/pt-br/comparativos/alternativas-linear-sem-preco-por-usuario" },
  { source: "/it/best/linear-alternatives-without-per-seat-pricing", destination: "/it/confronti/alternative-linear-senza-prezzo-per-utente" },
  { source: "/es/best/linear-alternatives-without-per-seat-pricing", destination: "/es/comparativas/alternativas-linear-sin-precio-por-usuario" },
  { source: "/es/alternatives/github-issues", destination: "/es/alternativas/github-issues" },
  { source: "/es/alternatives/taiga", destination: "/es/alternativas/taiga" },
  { source: "/es/alternatives/openproject", destination: "/es/alternativas/openproject" },
  { source: "/es/alternatives/plane", destination: "/es/alternativas/plane" },
  { source: "/es/legal", destination: "/es/aviso-legal" },
  { source: "/es/terms", destination: "/es/terminos" },
  { source: "/es/privacy", destination: "/es/privacidad" },
];

/**
 * The changelog in every locale — same copy, same non-divergence test. Its
 * version pages live under these paths, and all of them get the short CDN
 * lifetime, since publishing a release changes them.
 */
export const CHANGELOG_ROOTS = ["/changelog", "/fr/nouveautes", "/de/neuigkeiten", "/pt-br/novidades", "/it/novita", "/es/novedades"];
const isChangelogSource = (source) => CHANGELOG_ROOTS.some((root) => source === root || source.startsWith(`${root}/`));

/**
 * All explicit public locale URLs — same copy, same non-divergence test.
 * They are used here to set the CDN cache header (see
 * `headers()`).
 */
export const PUBLIC_ROUTE_PATHS = [
  ...Object.values(documentationRoots),
  "/",
  "/pricing",
  "/mcp",
  "/mcp/claude-code",
  "/mcp/claude-desktop",
  "/mcp/codex",
  "/mcp/cursor",
  "/mcp/gemini-cli",
  "/mcp/opencode",
  "/mcp/vs-code",
  "/mcp/windsurf",
  "/self-hosting",
  "/self-hosting/install",
  "/download",
  "/download/mobile-pwa",
  "/changelog",
  "/alternatives/linear",
  "/alternatives/notion",
  "/alternatives/jira",
  "/alternatives/shortcut",
  "/alternatives/github-issues",
  "/alternatives/plane",
  "/alternatives/openproject",
  "/alternatives/taiga",
  "/best/self-hosted-jira-alternatives",
  "/best/issue-trackers-for-ai-coding-agents",
  "/best/linear-alternatives-without-per-seat-pricing",
  "/legal",
  "/terms",
  "/privacy",
  "/cookies",
  "/fr",
  "/fr/tarifs",
  "/fr/mcp",
  "/fr/mcp/claude-code",
  "/fr/mcp/claude-desktop",
  "/fr/mcp/codex",
  "/fr/mcp/cursor",
  "/fr/mcp/gemini-cli",
  "/fr/mcp/opencode",
  "/fr/mcp/vs-code",
  "/fr/mcp/windsurf",
  "/fr/auto-hebergement",
  "/fr/auto-hebergement/installer",
  "/fr/telecharger",
  "/fr/telecharger/pwa-mobile",
  "/fr/nouveautes",
  "/fr/alternatives/linear",
  "/fr/alternatives/notion",
  "/fr/alternatives/jira",
  "/fr/alternatives/shortcut",
  "/fr/alternatives/github-issues",
  "/fr/alternatives/plane",
  "/fr/alternatives/openproject",
  "/fr/alternatives/taiga",
  "/fr/comparatifs/alternatives-jira-auto-hebergees",
  "/fr/comparatifs/outils-de-tickets-pour-agents-de-code",
  "/fr/comparatifs/alternatives-linear-sans-prix-par-utilisateur",
  "/fr/mentions-legales",
  "/fr/cgu",
  "/fr/confidentialite",
  "/fr/cookies",
  "/de",
  "/de/preise",
  "/de/mcp",
  "/de/mcp/claude-code",
  "/de/mcp/claude-desktop",
  "/de/mcp/codex",
  "/de/mcp/cursor",
  "/de/mcp/gemini-cli",
  "/de/mcp/opencode",
  "/de/mcp/vs-code",
  "/de/mcp/windsurf",
  "/de/selbst-hosten",
  "/de/selbst-hosten/installieren",
  "/de/herunterladen",
  "/de/herunterladen/mobile-pwa",
  "/de/neuigkeiten",
  "/de/alternativen/linear",
  "/de/alternativen/notion",
  "/de/alternativen/jira",
  "/de/alternativen/shortcut",
  "/de/alternativen/github-issues",
  "/de/alternativen/plane",
  "/de/alternativen/openproject",
  "/de/alternativen/taiga",
  "/de/vergleiche/selbst-gehostete-jira-alternativen",
  "/de/vergleiche/ticket-tools-fuer-ki-coding-agenten",
  "/de/vergleiche/linear-alternativen-ohne-preis-pro-nutzer",
  "/de/impressum",
  "/de/nutzungsbedingungen",
  "/de/datenschutz",
  "/de/cookies",
  "/pt-br",
  "/pt-br/precos",
  "/pt-br/mcp",
  "/pt-br/mcp/claude-code",
  "/pt-br/mcp/claude-desktop",
  "/pt-br/mcp/codex",
  "/pt-br/mcp/cursor",
  "/pt-br/mcp/gemini-cli",
  "/pt-br/mcp/opencode",
  "/pt-br/mcp/vs-code",
  "/pt-br/mcp/windsurf",
  "/pt-br/auto-hospedagem",
  "/pt-br/auto-hospedagem/instalar",
  "/pt-br/baixar",
  "/pt-br/baixar/pwa-movel",
  "/pt-br/novidades",
  "/pt-br/alternativas/linear",
  "/pt-br/alternativas/notion",
  "/pt-br/alternativas/jira",
  "/pt-br/alternativas/shortcut",
  "/pt-br/alternativas/github-issues",
  "/pt-br/alternativas/plane",
  "/pt-br/alternativas/openproject",
  "/pt-br/alternativas/taiga",
  "/pt-br/comparativos/alternativas-jira-auto-hospedadas",
  "/pt-br/comparativos/ferramentas-de-tickets-para-agentes-de-codigo",
  "/pt-br/comparativos/alternativas-linear-sem-preco-por-usuario",
  "/pt-br/aviso-legal",
  "/pt-br/termos",
  "/pt-br/privacidade",
  "/pt-br/cookies",
  "/it",
  "/it/prezzi",
  "/it/mcp",
  "/it/mcp/claude-code",
  "/it/mcp/claude-desktop",
  "/it/mcp/codex",
  "/it/mcp/cursor",
  "/it/mcp/gemini-cli",
  "/it/mcp/opencode",
  "/it/mcp/vs-code",
  "/it/mcp/windsurf",
  "/it/hosting-autonomo",
  "/it/hosting-autonomo/installa",
  "/it/scarica",
  "/it/scarica/pwa-mobile",
  "/it/novita",
  "/it/alternative/linear",
  "/it/alternative/notion",
  "/it/alternative/jira",
  "/it/alternative/shortcut",
  "/it/alternative/github-issues",
  "/it/alternative/plane",
  "/it/alternative/openproject",
  "/it/alternative/taiga",
  "/it/confronti/alternative-jira-self-hosted",
  "/it/confronti/ticket-tracker-per-agenti-di-codice",
  "/it/confronti/alternative-linear-senza-prezzo-per-utente",
  "/it/note-legali",
  "/it/termini",
  "/it/privacy",
  "/it/cookie",
  "/es",
  "/es/precios",
  "/es/mcp",
  "/es/mcp/claude-code",
  "/es/mcp/claude-desktop",
  "/es/mcp/codex",
  "/es/mcp/cursor",
  "/es/mcp/gemini-cli",
  "/es/mcp/opencode",
  "/es/mcp/vs-code",
  "/es/mcp/windsurf",
  "/es/autoalojamiento",
  "/es/autoalojamiento/instalar",
  "/es/descargar",
  "/es/descargar/pwa-movil",
  "/es/novedades",
  "/es/alternativas/linear",
  "/es/alternativas/notion",
  "/es/alternativas/jira",
  "/es/alternativas/shortcut",
  "/es/alternativas/github-issues",
  "/es/alternativas/plane",
  "/es/alternativas/openproject",
  "/es/alternativas/taiga",
  "/es/comparativas/alternativas-jira-autoalojadas",
  "/es/comparativas/gestores-de-incidencias-para-agentes-de-codigo",
  "/es/comparativas/alternativas-linear-sin-precio-por-usuario",
  "/es/aviso-legal",
  "/es/terminos",
  "/es/privacidad",
  "/es/cookies",
];

/**
 * Every route except the sign-in chain an OAuth popup walks through (MIN-999):
 * the consent screen and its API, sign-in, sign-up, password reset and the
 * `/auth/*` email and social-login callbacks. Segments are anchored on a slash
 * or the end so `/loginx` or `/authors` would still get COOP.
 */
export const COOP_SOURCE =
  "/((?!(?:oauth|login|signup|forgot-password|reset-password|auth|api/oauth|api/auth)(?:/|$)).*)";

export const ATTACHMENT_FILE_SOURCE = "/api/attachments/file";
export const ATTACHMENT_PREVIEW_CSP = [
  "sandbox",
  "default-src 'none'",
  "img-src data: blob:",
  "media-src data: blob:",
  "style-src 'unsafe-inline'",
  "font-src data:",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'self'",
].join("; ");

/**
 * API responses are dynamic and may contain account or project data. React
 * Query owns client-side freshness; HTTP intermediaries must never retain a
 * second, implicit copy. Only routes with an intentional public cache stay out.
 */
export const PRIVATE_API_NO_STORE_EXEMPT_PREFIXES = [
  "avatars",
  "changelog",
  // A redirect to a public GitHub bot avatar, cached privately by the route.
  "forge-avatars",
  // A link card (title, description, inline image), cached privately per reader.
  "link-preview",
  "self-hosting/email-templates",
];

const PRIVATE_API_EXEMPT_PATTERN = PRIVATE_API_NO_STORE_EXEMPT_PREFIXES
  .map((prefix) => `${prefix}(?:/|$)`)
  .join("|");

export const PRIVATE_API_NO_STORE_SOURCE =
  `/api/((?!${PRIVATE_API_EXEMPT_PATTERN}).*)`;

export function isPrivateApiNoStorePath(pathname) {
  if (!pathname.startsWith("/api/")) return false;
  const relative = pathname.slice("/api/".length);
  return !PRIVATE_API_NO_STORE_EXEMPT_PREFIXES.some(
    (prefix) => relative === prefix || relative.startsWith(`${prefix}/`),
  );
}

/**
 * Hosts that serve minddy itself, as a regular expression — the form
 * that `has: [{ type: "host" }]` expects from an entry of `headers()` (compared
 * anchored, port removed, lowercase).
 *
 * It exists to BOUND the CDN cache of public pages to these hosts
 * (MIN-337). On a client domain, `/` serves a personalized feedback board
 * per cookie: it fell under the same header, without `Vary`, and the CDN could
 * serve one visitor another's page.
 *
 * Voluntarily more narrow that `isPrimaryHost` (lib/public-hosts.ts), which
 * accepts all `*.minddy.app`: a minddy subdomain serving the app one day
 * would only have the cache less here, when the opposite — a client domain which
 * would pass the grid — is the default that we correct. `feedback.minddy.app`, the
 * domain of dogfooding, is precisely a `*.minddy.app` which is NOT primary.
 * `lib/public-routes.test.ts` keeps the two in phase.
 */
export const PRIMARY_HOST_PATTERN =
  "(?:www\\.|preview\\.)?minddy\\.app|localhost|[a-z0-9-]+\\.vercel\\.app";

/** Unhashed files of `public/` that change only with a release or a recapture. */
export const STATIC_ASSET_SOURCES = ["/captures/:path*", "/documentation/:path*", "/mcp-providers/:path*"];
export const STATIC_ASSET_CACHE_CONTROL = "public, max-age=86400, stale-while-revalidate=604800";

/** On Vercel, excluding production (preview, branch deploys). Not locally. */
const isVercelNonProduction =
  !!process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production";

/** Former desktop installation guides now lead straight to the download hub. */
export const DESKTOP_GUIDE_REDIRECTS = [
  "/download", "/fr/telecharger", "/de/herunterladen", "/pt-br/baixar", "/it/scarica", "/es/descargar",
].flatMap(destination => ["macos", "linux", "windows"].flatMap(platform => {
  const sources = new Set([`${destination}/${platform}`]);
  if (destination !== "/download") sources.add(`/${destination.split("/")[1]}/download/${platform}`);
  return [...sources].map(source => ({ source, destination, permanent: true }));
}));

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Emit Next's traced production server for self-hosted container builds. Vercel
  // packages functions through its adapter; combining its adapter with Next 16.3's
  // standalone finalizer omits the root trace manifest that the finalizer expects.
  output: process.env.VERCEL === "1" ? undefined : "standalone",
  // The build checks application code only. Tests import Electron sources, whose
  // dependencies live in `desktop/node_modules`, which Vercel does not install;
  // `npm run typecheck` still covers them with the root configuration.
  typescript: { tsconfigPath: "tsconfig.build.json" },
  // Pin the workspace root to this app so Turbopack doesn't walk up into a
  // parent directory that holds another lockfile.
  turbopack: {
    root: dir,
    // Since 4.5.1 the package's main entry holds every icon in one module, so
    // each route would load all the icons the app uses. The package sends only
    // webpack to the entry with one module per icon; send Turbopack there too.
    resolveAlias: {
      "@hugeicons/core-free-icons": "@hugeicons/core-free-icons/index.barrel",
    },
  },
  // `radix-ui` is a barrel on all Radix primitives, and it is through it that
  // the components of `components/ui/` import them (`import { Dialog } from
  // "radix-ui"`). Next rewrites these named imports to the module that really
  // exports them, instead of evaluating the whole barrel (MIN-100).
  experimental: {
    optimizePackageImports: ["radix-ui", "simple-icons"],
    // Vercel rejects this app's build cache once it exceeds 1.50 GB. Writing
    // Turbopack's cache then overlaps TypeScript checking without a reusable
    // result. Keep dependency and TypeScript caches small enough to restore.
    turbopackFileSystemCacheForBuild: process.env.VERCEL !== "1",
  },
  /**
   * Runtime files of the repository, embedded in the functions.
   *
   * The Markdown projection is produced by `prebuild`; the
   * product knowledge is versioned Markdown. All are read by path at runtime.
   * Next's tracer tracks imports, not arbitrary file reads, so these patterns
   * keep them in the deployed function.
   *
   * `.pages-md/` (MIN-295) — the markdown projection of the pages, output of the bundler
   * of Next because it substitutes `typeof window` → `"undefined"` and
   * thus reduces `elementFromString` of tiptap to one `throw` unconditional (see
   * scripts/build-pages-md.mjs, which carries the measure). Here the pattern is `/**`, and
   * not `/api/**`: the projection is called from API routes, but also
   * from page export, search and server actions — that is,
   * from page routes. Restricting the pattern would amount to keeping this
   * list by hand, to save a file that Vercel pools in any way
   * between traces.
   *
   * `content/knowledge/` — the articles Numo retrieves with `get_help`. They are
   * intentionally outside the source graph so product updates stay Markdown-only.
   *
   * `app/fonts/share-image/` — the static fonts of the sharing images, which
   * `lib/server/share-image/fonts.ts` reads from disk (MIN-1256).
   */
  outputFileTracingIncludes: {
    "/api/**": ["content/knowledge/**"],
    "/og": ["app/fonts/share-image/*.ttf"],
    "/og/documentation": ["app/fonts/share-image/*.ttf"],
    "/**": [".pages-md/**", "content/changelog/releases/*.json", "content/changelog/revisions/*.json", "content/changelog/drafts/*.json", "content/documentation/**/*.md", "content/blog/*.md"],
  },
  // Bridge Vercel's server-only VERCEL_ENV into a public var so client
  // components (e.g. the sidebar env badge) can tell prod/preview/local apart.
  // Unset locally → "development". Inlined at build time.
  env: {
    NEXT_PUBLIC_VERCEL_ENV: process.env.VERCEL_ENV ?? "development",
    // When this build was made: the date a self-hosted instance gives the
    // announcement of its own version (lib/server/changelog.ts). Kept in the
    // environment, so the build's worker processes inline the same one.
    MINDDY_BUILD_DATE: (process.env.MINDDY_BUILD_DATE ??= new Date().toISOString()),
    // The SHA of the commit that produced THIS bundle (MIN-157). Server-only at
    // Vercel like VERCEL_ENV, therefore bridged here — and inlined to the build, which is
    // exactly the point: the constant remains that of the version loaded in
    // the tab, when /api/version responds, that of the deployment which is used
    // traffic. Empty locally (and if “Automatically expose System Environment
    // Variables » is unchecked) → detection turns off by itself. A self-hosted
    // image gets MINDDY_GIT_COMMIT_SHA from the release workflow (Dockerfile).
    NEXT_PUBLIC_GIT_COMMIT_SHA: process.env.VERCEL_GIT_COMMIT_SHA || process.env.MINDDY_GIT_COMMIT_SHA || "",
    // The number of commits between the current version tag and the commit
    // built — the number displayed behind the version number (0.8.9-3).
    // Measured HERE because this is the only time the repository is there: runtime
    // Vercel sees neither `.git` nor the history. See the module for measurement,
    // and for the `VERCEL_DEEP_CLONE=1` that she requests from Vercel. A Docker
    // build has no history: its workflow passes MINDDY_VERSION_COMMITS.
    NEXT_PUBLIC_VERSION_COMMITS: String(versionCommitsForBuild(process.env, appVersion)),
    // Only the version string reaches client code: importing package.json from
    // a client module would serialize the whole manifest into its chunk.
    NEXT_PUBLIC_APP_VERSION: appVersion,
  },
  async redirects() {
    return [
      ...Object.entries(documentationRoots).filter(([locale]) => locale !== "en")
        .map(([locale, root]) => ({ source: `/${locale.toLowerCase()}/docs/:article`, destination: `${root}/:article`, permanent: true })),
      // The "Mes tickets" tabs merged into the tickets board as a system view —
      // old routes land there with it pre-selected (?view=my; extra query params
      // like ?issue= are preserved). Temporary (307): don't let browsers cache it.
      { source: "/my", destination: "/all?view=my", permanent: false },
      {
        source: "/projects/:id/my",
        destination: "/projects/:id?view=my",
        permanent: false,
      },
      ...DESKTOP_GUIDE_REDIRECTS,
      // `curl -fsSL https://www.minddy.app/install.sh | sudo sh` (MIN-1144). The
      // script itself is a signed release asset, never served from this site;
      // temporary so each run follows the latest release.
      {
        source: "/install.sh",
        destination: "https://github.com/mangue-dev/minddy/releases/latest/download/install.sh",
        permanent: false,
      },
      ...LOCALIZED_SLUG_REDIRECTS.map((rule) => ({ ...rule, permanent: true })),
    ];
  },
  async headers() {
    const headers = [];

    // Security headers for every route (MIN-118). HSTS applies only over HTTPS;
    // Vercel owns the HTTP redirect. The domain has not been submitted to the
    // browser preload list. The script policy (nonce + Trusted Types) is set
    // per request by `proxy.ts`, in report-only mode for now (MIN-999). The
    // assistant's dictation feature requires microphone access from this origin.
    //
    // Framing is limited to minddy itself rather than forbidden outright: a
    // blob document (the PDF preview of `components/file-viewer.tsx`) inherits
    // its creator's policy, and WebKit then refused to show it inside the page
    // with `frame-ancestors 'none'`. Other origins still cannot frame the app.
    const securityHeaders = (csp) => [
      {
        key: "Strict-Transport-Security",
        value: "max-age=31536000; includeSubDomains; preload",
      },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      {
        key: "Permissions-Policy",
        value: "camera=(), microphone=(self), geolocation=()",
      },
      { key: "Content-Security-Policy", value: csp },
    ];

    // `object-src 'none'` blocks plugin content (<object>, <embed>), which the
    // app never uses, without touching scripts.
    const BASE_CSP = "frame-ancestors 'self'; base-uri 'self'; object-src 'none'";

    // `/oauth/authorize` is excluded because multiple CSP headers intersect and
    // the stricter policy would win. Anchor exclusions on a slash or the end so
    // similarly prefixed future routes keep the catch-all headers.
    headers.push({
      source:
        "/((?!(?:oauth/authorize(?:/?$)|api/attachments/file(?:/?$))).*)",
      headers: securityHeaders(`${BASE_CSP}; form-action 'self'`),
    });

    // Active attachments are rendered in a same-origin iframe. The route sets
    // this sandbox too, but configured headers take precedence over route
    // headers in a production Next server. Keep this path out of the catch-all
    // CSP so uploaded markup cannot inherit the application's permissive policy.
    headers.push({
      source: ATTACHMENT_FILE_SOURCE,
      headers: securityHeaders(ATTACHMENT_PREVIEW_CSP),
    });

    // The OAuth consent screen alone omits `form-action`. Its form posts to the
    // same-origin authorization API, whose 303 targets the MCP client's allowed
    // redirect URI. Chrome and Safari apply `form-action` to that redirect, so a
    // self-only directive would break legitimate localhost, HTTPS, and custom
    // scheme callbacks. Every other CSP directive remains identical.
    headers.push({
      source: "/oauth/authorize",
      headers: securityHeaders(BASE_CSP),
    });

    // COOP keeps cross-origin windows from holding a handle on minddy's
    // (MIN-999). It stays off the whole sign-in chain: web MCP clients open
    // `/oauth/authorize` in a popup and read `window.opener` when it returns,
    // and a single COOP response along the way (sign-in, sign-up, password
    // reset, the email or social-login callbacks, the authorization API's
    // redirect) severs that link for good. `-allow-popups` keeps the handle the
    // app holds on the provider tab it opens (`lib/mcp-authorization.ts`).
    headers.push({
      source: COOP_SOURCE,
      headers: [
        { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
      ],
    });

    // The push notification service worker (MIN-183).
    //
    // Set Content-Type explicitly because a MIME rejection prevents service
    // worker registration before client code can recover.
    //
    // Disable caching so the browser can compare `/sw.js` bytes for updates.
    //
    // Do not add another CSP here. The catch-all already covers `/sw.js`, and
    // browsers enforce multiple CSP headers as an intersection.
    headers.push({
      source: "/sw.js",
      headers: [
        { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
      ],
    });

    // Manual figures, landing captures and provider logos (MIN-910): about
    // 66 MB under `public/`, which Next serves with `max-age=0`, so every
    // visit revalidated each image. Their names carry no content hash and a
    // recapture keeps the name, so the browser keeps them one day and then
    // revalidates in the background for a week.
    headers.push(
      ...STATIC_ASSET_SOURCES.map((source) => ({
        source,
        headers: [{ key: "Cache-Control", value: STATIC_ASSET_CACHE_CONTROL }],
      })),
    );

    // Dynamic API data is private by default. This covers the scratchpad,
    // pages, issues, objectives, account settings, OAuth tokens, and the MCP
    // transport. Route-specific Cache-Control headers may still allow a private
    // browser cache, but neither a generic CDN nor Vercel may store the result.
    headers.push({
      source: PRIVATE_API_NO_STORE_SOURCE,
      headers: [
        { key: "Cache-Control", value: "private, no-store" },
        { key: "CDN-Cache-Control", value: "no-store" },
        { key: "Vercel-CDN-Cache-Control", value: "no-store" },
        { key: "Pragma", value: "no-cache" },
      ],
    });

    // Public pages in both languages. Repeated from `lib/public-routes.ts`
    // because this file cannot import TypeScript; `lib/public-routes.test.ts`
    // checks that the two lists do not diverge.
    //
    // They responded `cache-control: private, no-cache, no-store` with
    // `x-vercel-cache: MISS` on EVERY call, because the landing was calling
    // `auth.getUser()` when rendered. This bounce is passed into the proxy (which
    // executes before the cache), nothing in these pages depends on a
    // cookie: the CDN can finally serve them.
    //
    // No `Vary: Cookie`: on the Vercel CDN it would drop the rate of
    // hit to zero (each combination of cookies becomes an entry), i.e.
    // exactly the opposite of what we are looking for. The language is carried by the URL
    // and not by a cookie from the localized URLs, and the session is
    // processed by the middleware — nothing remains to vary.
    //
    // ⚠ WHY TWO HEADERS, and not just `Cache-Control`.
    //
    // These pages are dynamically rendered (they read `headers()` to
    // resolve the locale), and Next sets HIMSELF `Cache-Control: private,
    // no-cache, no-store` on the response of a dynamic rendering. On Vercel, the
    // headers in this file are applied by the router BEFORE invoking
    // the function: this then overwrites `Cache-Control`. Measured on production
    // on first deployment — `private, no-store` and `x-vercel-cache: MISS`,
    // while `next start` locally gave the value here. (THE
    // `X-Robots-Tag` lower down works: Next never sets it, so
    // no one overwrites it.)
    //
    // `Vercel-CDN-Cache-Control` is the header intended for this case: it does not drive
    // THAT the cache of Vercel's Edge Network, Next does not touch it, and it is
    // removed from the response before it reaches the browser. We keep
    // `Cache-Control` next to it: it stays just outside Vercel (and locally), and
    // the browser will continue to receive the `private, no-store` from Next
    // — which is very good, we want a shared CDN cache, not a cache
    // browser that would freeze the page of a visitor who has just connected.
    //
    // Cache marketing pages only on configured application hosts.
    headers.push(
      ...[
        ...PUBLIC_ROUTE_PATHS,
        ...Object.values(documentationRoots).map(root => `${root}/:article`),
        // One page per changelog version (MIN-1136). The pattern keeps the
        // feed routes next to them (`rss.xml`, `rss.css`) out of the match.
        ...CHANGELOG_ROOTS.map(root => `${root}/:version(\\d+\\.\\d+\\.\\d+)`),
        // The English blog (MIN-1177, lib/blog.ts).
        "/blog",
        "/blog/:slug",
      ].map((source) => ({
        source,
        has: [{ type: "host", value: PRIMARY_HOST_PATTERN }],
        headers: [
          {
            key: "Cache-Control",
            value: isChangelogSource(source)
              ? "public, max-age=0, s-maxage=60, stale-while-revalidate=300"
              : "public, max-age=0, s-maxage=300, stale-while-revalidate=86400",
          },
          {
            key: "Vercel-CDN-Cache-Control",
            value: isChangelogSource(source)
              ? "max-age=60, stale-while-revalidate=300"
              : "max-age=300, stale-while-revalidate=86400",
          },
        ],
      })),
    );

    // React Server Component requests share their page's URL (MIN-654). Next
    // answers one without a valid `_rsc` key with a redirect, before the proxy
    // runs, and that redirect inherits the page's cacheable headers above. A
    // CDN that ignores `Vary` (Cloudflare) would then redirect every visitor;
    // lib/shared-cache.ts covers the requests the proxy sees. Vercel ranks its
    // own header first and varies on `rsc` itself.
    headers.push({
      source: "/:path*",
      has: [{ type: "header", key: "rsc" }],
      headers: [{ key: "CDN-Cache-Control", value: "no-store" }],
    });

    // Preview and branch deploys: a complete, duplicate site that responded
    // so far `Allow: /` to `preview.minddy.app/robots.txt` (MIN-88). THE
    // robots.txt only protects DISCOVERY: a URL already known to a
    // crawler is visited anyway, and only this header prevents it
    // to land in the index — where it would compete with the real one.
    if (isVercelNonProduction) {
      headers.push({
        source: "/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      });
    }

    return headers;
  },
};

export default withNextIntl(nextConfig);
