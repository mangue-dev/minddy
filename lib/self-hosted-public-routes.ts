import { PRODUCTION_SITE_ORIGIN } from "@/lib/env";
import { resolveChangelogVersionPath } from "@/lib/changelog-routes";
import { resolvePublicMarkdownDelivery } from "@/lib/public-markdown-delivery";
import { PUBLIC_ROUTE_PATHS, routeByPath } from "@/lib/public-routes";
import { BLOG_PATHS } from "@/lib/blog";

/**
 * Where a self-hosted instance sends a page of minddy's public site
 * (MIN-1158), or `null` for a page it serves.
 *
 * The landing, the pricing, the legal texts, the changelog and the other
 * pages of `lib/public-routes.ts` present minddy Cloud and bind minddy, not
 * the instance's operator: the instance never serves them as its own. Its
 * root opens the app (`/home`, which sends a visitor to sign in); every other
 * page, its text version included, opens on www.minddy.app, so a link to it
 * still leads somewhere. The documentation stays on the instance.
 */
export function selfHostedPublicRedirect(pathname: string, search = ""): string | null {
  const markdown = resolvePublicMarkdownDelivery(pathname);
  const route = markdown?.route ?? (PUBLIC_ROUTE_PATHS.has(pathname) ? routeByPath(pathname) : null);
  if (route) {
    if (route.key === "documentation") return null;
    if (route.key === "home" && !markdown) return "/home";
    return `${PRODUCTION_SITE_ORIGIN}${pathname}${search}`;
  }
  // The blog presents minddy as the public site does (MIN-1177).
  if (BLOG_PATHS.has(pathname.replace(/\.md$/, ""))) return `${PRODUCTION_SITE_ORIGIN}${pathname}${search}`;
  const versionPath = pathname.endsWith(".md") ? pathname.slice(0, -3) : pathname;
  if (resolveChangelogVersionPath(versionPath)) return `${PRODUCTION_SITE_ORIGIN}${pathname}${search}`;
  return null;
}
