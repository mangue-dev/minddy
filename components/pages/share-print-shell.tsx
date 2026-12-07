"use client";

import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { PagePrintView } from "@/components/pages/page-print-view";
import { ShareContext, type ShareViewer } from "@/lib/share-context";
import { useShareRequestScope } from "@/lib/use-share-request-scope";

/**
 * The print view of a share's guest (MIN-1060): the application's own
 * `PagePrintView`, with the share named on its requests.
 */
export function SharePrintShell({ share, pageId, branch }: {
  share: ShareViewer;
  pageId: string;
  branch: boolean;
}) {
  useShareRequestScope(share.token);
  const [client] = useState(() => new QueryClient({
    defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
  }));
  return (
    <QueryClientProvider client={client}>
      <ShareContext.Provider value={share}>
        <PagePrintView projectId={share.projectId} pageId={pageId} branch={branch} />
      </ShareContext.Provider>
    </QueryClientProvider>
  );
}
