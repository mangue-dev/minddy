import type { ReactNode } from "react";

/** The navigation and footer around every public page. */
export function MarketingChrome({ children, navigation, footer }: { children: ReactNode; navigation: ReactNode; footer: ReactNode }) {
  // Product images on the public pages are pictures, not content to drag or select.
  return <>{navigation}<main className="flex-1 [&_img]:select-none [&_img]:[-webkit-user-drag:none]">{children}</main>{footer}</>;
}
