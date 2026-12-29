import type { ReactNode } from "react";
import { AppContentHeader } from "@/components/app-content-header";

/**
 * The content header of a screen that has none on the desktop: an empty
 * state, a notice, a plan gate. A phone reaches the sidebar from its menu
 * button, so no screen goes without it (MIN-1412).
 */
export function MobileContentHeader({ title }: { title?: ReactNode }) {
  return <AppContentHeader className="app-desktop:hidden" mobileTitle={title} />;
}
