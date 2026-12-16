"use client";

// The icon of a page or a database wherever it is shown (MIN-1153): its emoji
// as text, a Hugeicons drawing or an image. The drawing and the image take
// the surrounding font size (`1em`), as an emoji does, so a place that showed
// the emoji in a sized span shows the other kinds at the same size.

import { lazy, Suspense, useState, type ReactNode } from "react";
import { pageIconValue } from "@/lib/page-icon";
import { cn } from "@/lib/utils";

// The drawings load with the first page that shows one.
const PageIconDrawing = lazy(() => import("./page-icon-drawing"));

const BOX = "inline-block size-[1em] shrink-0 align-[-0.125em]";

export function PageIconGlyph({
  icon,
  className,
  fallback = null,
}: {
  icon: string | null | undefined;
  /** Applies to a drawing or an image; an emoji takes its parent's style. */
  className?: string;
  /** What shows when the page has no icon, or its image no longer loads. */
  fallback?: ReactNode;
}) {
  const value = pageIconValue(icon);
  const [failed, setFailed] = useState<string | null>(null);
  if (!value) return <>{fallback}</>;
  if (value.kind === "emoji") return <>{value.emoji}</>;
  if (value.kind === "icon") {
    return (
      <Suspense fallback={<span className={cn(BOX, className)} aria-hidden />}>
        <PageIconDrawing name={value.name} className={cn(BOX, className)} />
      </Suspense>
    );
  }
  if (failed === value.src) return <>{fallback}</>;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- an icon at 1em, served by a redirect to a signed URL
    <img
      src={value.src}
      alt=""
      aria-hidden
      draggable={false}
      loading="lazy"
      className={cn(BOX, "rounded-[0.2em] object-cover", className)}
      onError={() => setFailed(value.src)}
    />
  );
}
