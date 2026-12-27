import type { ReactNode } from "react";
import { FullCatalogMessages } from "@/components/full-catalog-messages";

/**
 * A shared workflow (MIN-1284). As for a shared page, its messages are outside
 * the namespaces the root layout sends to the public site.
 */
export default function SharedWorkflowLayout({ children }: { children: ReactNode }) {
  return <FullCatalogMessages>{children}</FullCatalogMessages>;
}
