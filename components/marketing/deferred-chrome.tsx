"use client";

import dynamic from "next/dynamic";

/**
 * The public header and footer for the root 404 page. Next.js loads what
 * `app/not-found.tsx` imports on every route, the application's included, so
 * a static import would add the marketing chrome to each of them. Both are
 * still rendered on the server.
 */
export const DeferredMarketingNav = dynamic(() =>
  import("./marketing-nav").then((module) => module.MarketingNav));

export const DeferredMarketingFooter = dynamic(() =>
  import("./marketing-footer").then((module) => module.MarketingFooter));
