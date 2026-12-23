"use client";

import { useEffect } from "react";
import type { Locale } from "@/i18n/config";
import type { ChangelogFeatureLocation } from "@/lib/changelog-types";

/**
 * Follows the anchors of the changelog. Every published change keeps its ID,
 * but it can sit in a closed list, or on the page of an older version: the
 * list opens, or the visitor is taken there. An unknown anchor does nothing.
 */
export function ChangelogHashTarget({ locale, basePath }: {
  locale: Locale;
  /** Localized changelog path, above the version pages. */
  basePath: string;
}) {
  useEffect(() => {
    const request = new AbortController();
    const follow = async () => {
      const id = window.location.hash.slice(1);
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) return;
      const target = document.getElementById(id);
      if (target) {
        const list = target.closest("details");
        if (list && !list.open) {
          list.open = true;
          target.scrollIntoView();
        }
        return;
      }
      try {
        const response = await fetch(`/api/changelog?locale=${locale}&feature=${id}`, { signal: request.signal });
        if (!response.ok) return;
        const { version }: ChangelogFeatureLocation = await response.json();
        const path = `${basePath}/${version}`;
        if (window.location.pathname !== path) window.location.replace(`${path}#${id}`);
      } catch { /* The page stays readable without its anchor. */ }
    };
    void follow();
    window.addEventListener("hashchange", follow);
    return () => { request.abort(); window.removeEventListener("hashchange", follow); };
  }, [locale, basePath]);
  return null;
}
