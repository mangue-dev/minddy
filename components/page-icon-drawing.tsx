"use client";

import { AppIcon } from "@/components/icon";
import { PAGE_ICON_DATA } from "@/components/page-icon-data";
import type { PageIconName } from "@/lib/page-icon-catalog";

/** A catalog drawing, in a chunk of its own with the catalog's data. */
export default function PageIconDrawing({ name, className }: { name: PageIconName; className?: string }) {
  return <AppIcon icon={PAGE_ICON_DATA[name]} className={className} aria-hidden />;
}
