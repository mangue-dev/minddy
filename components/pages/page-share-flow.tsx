"use client";

import { useEffect, useState, type ComponentProps } from "react";
import { useQuery } from "@tanstack/react-query";

import { PagePublishDialog, pageShareKey } from "@/components/pages/page-publish-dialog";
import { PageShareWizard } from "@/components/pages/page-share-wizard";
import { fetchPageShareApi } from "@/lib/pages-api";

/**
 * What "Share…" opens on a page or a database (MIN-1065): the wizard when it
 * has no link yet, the dialog that manages the link when it has one.
 *
 * The choice is made once per opening, when the link's state is known. It
 * does not change under an open surface: the wizard keeps its last step after
 * it created the link, and the dialog closes itself when it stops the share.
 */
export function PageShareFlow(props: ComponentProps<typeof PagePublishDialog>) {
  const { projectId, pageId, open } = props;
  const { data, isPending } = useQuery({
    queryKey: pageShareKey(pageId),
    queryFn: () => fetchPageShareApi(projectId, pageId),
    enabled: open,
    staleTime: 30_000,
  });
  const [surface, setSurface] = useState<"wizard" | "dialog" | null>(null);
  const shared = data?.share != null;
  useEffect(() => {
    if (!open) setSurface(null);
    else if (!isPending) setSurface((current) => current ?? (shared ? "dialog" : "wizard"));
  }, [open, isPending, shared, pageId]);

  if (surface === "wizard") return <PageShareWizard {...props} />;
  if (surface === "dialog") return <PagePublishDialog {...props} />;
  return null;
}
