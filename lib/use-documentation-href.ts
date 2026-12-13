"use client";

import { useLocale } from "next-intl";
import { documentationHref } from "@/lib/documentation-core.mjs";
import { useOptionalRuntimeConfig } from "@/lib/runtime-config-provider";

/**
 * A link from the app to the manual, in the reader's language (MIN-866):
 * relative on minddy Cloud, the official manual on www.minddy.app on a
 * self-hosted instance. Open it in a new tab. Outside the runtime
 * configuration (an isolated test tree) it stays relative.
 */
export function useDocumentationHref(id: string | null = null, section?: string): string {
  const locale = useLocale();
  const edition = useOptionalRuntimeConfig()?.edition ?? "cloud";
  return documentationHref(id, locale, { edition, section });
}
