import { HugeiconsIcon } from "@hugeicons/react";
import { File02Icon } from "@hugeicons/core-free-icons";
import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/config";
import { appPageMetadata } from "@/lib/app-metadata";
import { publicTokenMetadata } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";
import { getPublicPageBundle, type PublicPageBundle } from "@/lib/server/page-publication";
import { cookies, headers } from "next/headers";
import { isShareUnlocked } from "@/lib/server/share-unlock";
import { resolveShareGuest, shareGuestCookieName } from "@/lib/server/share-guests";
import { recordShareVisit } from "@/lib/server/share-stats";
import { clientIpFromHeaders } from "@/lib/server/request-ip";
import { shareLiveTopic } from "@/lib/server/share-live";
import { ShareShell } from "@/components/pages/share-shell";
import { getPublicSiteTabs } from "@/lib/server/feedback/public-nav";
import { PublicPageShell } from "@/components/public-page-shell";
import { ProjectOrb } from "@/components/project-orb";
import { projectOrbSeed } from "@/lib/project-orb-colors";
import { PublicPageBody } from "@/components/public-page-body";
import { PagePasswordForm } from "./password-form";
import { TruncatedText } from "@/components/ui/truncated-text";

/**
 * A PUBLISHED PAGE (MIN-283), rendered for someone who does not have an account.
 *
 * Two routes rely on this file: `/p/[token]` (the page that the link
 * designates) and `/p/[token]/[pageId]` (a page of its branch, when the
 * publication includes subpages). A single rendering for both — the
 * The difference lies in an identifier, not in a screen.
 *
 * **Nothing to add to `lib/public-routes.ts`, and this is deliberate**: one page
 * published is not a public page of the SITE. It does not have content held by
 * us, no `lastModified` in hand, no space for the sitemap, and it carries
 * `noindex` unless expressly requested. The question therefore does not arise.
 */

/** Deduplicated between `generateMetadata` and rendering. */
const bundleOf = cache(getPublicPageBundle);

export async function publishedPageMetadata(
  token: string,
  pageId?: string
): Promise<Metadata> {
  const [bundle, t, locale] = await Promise.all([
    bundleOf(token, pageId),
    getTranslations("PublicPage"),
    getLocale(),
  ]);
  if (!bundle) {
    return {
      ...(await appPageMetadata("notFound")),
      robots: { index: false, follow: false },
    };
  }
  // Locked, the page says neither its title nor the name of the project — only
  // that it is locked, which the visitor already sees.
  if (!(await isShareUnlocked(bundle.share))) {
    const tShare = await getTranslations("PublicShare");
    return publicTokenMetadata({
      title: t("protectedTitle"),
      description: tShare("metaProtectedDescription"),
      locale: locale as Locale,
    });
  }

  const title = bundle.page.title || t("untitled");
  // `publicTokenMetadata` sets `noindex`, and nothing removes it: publishing is not
  // not reference, and it is not even an option (see the migration
  // `page_shares_no_indexing`). An index removal is not undone with a click.
  return publicTokenMetadata({
    title: `${title} · ${bundle.project.name}`,
    description: t("metaDescription", { project: bundle.project.name }),
    canonical: `${SITE_URL}/p/${token}${pageId ? `/${pageId}` : ""}`,
    locale: locale as Locale,
  });
}

export async function PublishedPage({
  token,
  pageId,
}: {
  token: string;
  pageId?: string;
}) {
  const bundle = await bundleOf(token, pageId);
  if (!bundle) notFound();

  // The public project site: Feedback tab, shared views and published pages.
  // A protected page reveals nothing about itself, but the site navigation
  // remains (its own token never enters the list: only `public` shares do).
  const [t, tFeedback, tPages, unlocked] = await Promise.all([
    getTranslations("PublicPage"),
    getTranslations("PublicFeedback"),
    getTranslations("Pages"),
    isShareUnlocked(bundle.share),
  ]);
  const tabs = await getPublicSiteTabs({
    projectId: bundle.project.id,
    feedbackLabel: tFeedback("title"),
    untitledLabel: t("untitled"),
    current: { kind: "page", shareToken: token },
  });

  if (!unlocked) {
    return (
      <PublicPageShell tabs={tabs}>
        <main className="flex flex-1 items-center justify-center p-6">
          <PagePasswordForm token={token} />
        </main>
      </PublicPageShell>
    );
  }

  // One rendered view of the link, counted after the response (MIN-1065).
  recordShareVisit(bundle.share.id, clientIpFromHeaders(await headers()));

  // A link that grants commenting or editing opens the page surface itself,
  // the one members use, as a guest (MIN-1065). A read-only link keeps the
  // static rendering below: nothing to run, nothing to sign in to.
  if (bundle.share.level === "password" && bundle.share.access !== "read") {
    const session = await resolveShareGuest(bundle.share,
      (await cookies()).get(shareGuestCookieName(token))?.value);
    return (
      // Full height: the page surface scrolls inside its own frame, as in the
      // application, whose document never scrolls.
      <PublicPageShell fullHeight tabs={tabs} heading={<ShareProjectHeading project={bundle.project} />}>
        <ShareShell
          share={{
            token,
            projectId: bundle.project.id,
            rootPageId: bundle.root.id,
            includeChildren: bundle.share.include_children,
            access: bundle.share.access,
            guest: session ? { id: session.id, name: session.name } : null,
            liveTopic: shareLiveTopic(bundle.share),
          }}
          pageId={bundle.page.id}
        />
      </PublicPageShell>
    );
  }

  const title = bundle.page.title || t("untitled");
  const href = (id: string) =>
    id === bundle.root.id ? `/p/${token}` : `/p/${token}/${id}`;

  return (
    <PublicPageShell
      contained
      tabs={tabs}
      // The project logo and name, as on the feedback board: one page
      // published is circulating far from minddy, and it is the only thing that says where
      // it came from.
      heading={<ShareProjectHeading project={bundle.project} />}
    >
      {/* The column of the document, at the same width as in the application: this
 that we publish must read like what we wrote. */}
      <main className="mx-auto w-full max-w-3xl px-6 py-10 print:px-0 print:py-0">
        {/* The breadcrumb NEVER goes back above the published page: it
 says nothing about the wiki it comes from (cf. page-publication.ts). */}
        {bundle.trail.length > 0 && (
          <nav aria-label={tPages("breadcrumb")} className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            {bundle.trail.map((node) => (
              <span key={node.id} className="flex items-center gap-1.5">
                <a href={href(node.id)} className="truncate hover:text-foreground">
                  {node.icon ? `${node.icon} ` : ""}
                  {node.title || t("untitled")}
                </a>
                <span aria-hidden>/</span>
              </span>
            ))}
          </nav>
        )}

        <h1 className="content-selectable flex items-start gap-3 text-4xl leading-tight font-bold tracking-tight">
          {bundle.page.icon ? (
            <span aria-hidden className="shrink-0 leading-tight">
              {bundle.page.icon}
            </span>
          ) : (
            <HugeiconsIcon icon={File02Icon} aria-hidden className="mt-2 size-7 shrink-0 text-muted-foreground" />
          )}
          <span className="min-w-0">{title}</span>
        </h1>

        <div className="mt-6">
          <PublicPageBody
            content={bundle.content}
            pages={bundle.pages}
            token={token}
            rootId={bundle.root.id}
            missingLabel={t("subpageNotPublished")}
          />
        </div>
      </main>
    </PublicPageShell>
  );
}

/** The project a shared page comes from: its mark and its name. */
function ShareProjectHeading({ project }: { project: PublicPageBundle["project"] }) {
  return (
    <div className="flex min-w-0 items-center gap-2">
      <ProjectOrb
        seed={projectOrbSeed(project)}
        iconUrl={project.icon_url}
        className="size-5 rounded-[6px]"
      />
      <TruncatedText text={project.name} className="min-w-0 truncate text-sm font-semibold" />
    </div>
  );
}
