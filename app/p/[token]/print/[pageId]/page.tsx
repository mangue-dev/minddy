import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { SharePrintShell } from "@/components/pages/share-print-shell";
import { getPublicPageBundle } from "@/lib/server/page-publication";
import { isShareUnlocked } from "@/lib/server/share-unlock";
import { publishedPageMetadata } from "../../published-page";

// Unlock cookie and link state read on each request.
export const dynamic = "force-dynamic";


type PageProps = {
  params: Promise<{ token: string; pageId: string }>;
  searchParams: Promise<{ scope?: string }>;
};

/**
 * `/p/[token]/print/[pageId]` — the print view of a shared page (MIN-1060),
 * what makes a guest's PDF. The application's own print view sits behind the
 * sign-in; this one mounts the same document under the link.
 *
 * A link that is locked, disabled or does not reach the page answers 404: the
 * guest opens this address from a page they are already reading.
 */
/** The shared page's own title, which also names the PDF; never indexed. */
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { token, pageId } = await params;
  return publishedPageMetadata(token, pageId);
}

export default async function SharedPagePrintRoute({ params, searchParams }: PageProps) {
  const [{ token, pageId }, { scope }] = await Promise.all([params, searchParams]);
  const bundle = await getPublicPageBundle(token, pageId);
  if (!bundle || !(await isShareUnlocked(bundle.share))) notFound();
  return (
    <SharePrintShell
      share={{
        token,
        projectId: bundle.project.id,
        rootPageId: bundle.root.id,
        includeChildren: bundle.share.include_children,
        // Printing reads, whatever the link grants.
        access: "read",
        guest: null,
        liveTopic: null,
      }}
      pageId={bundle.page.id}
      branch={scope === "branch" && bundle.share.include_children}
    />
  );
}
