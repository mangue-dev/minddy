"use client";

import { useState, type ReactNode } from "react";

/** A custom MCP connection's site favicon (MIN-1036), served by the same-origin
 * proxy. `fallback` replaces it when the site has none (the proxy's 404). */
export function McpSiteFavicon({
  src,
  className,
  fallback,
}: {
  src: string;
  className?: string;
  fallback: ReactNode;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (failedSrc === src) return fallback;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      aria-hidden
      loading="lazy"
      decoding="async"
      className={className}
      onError={() => setFailedSrc(src)}
    />
  );
}
