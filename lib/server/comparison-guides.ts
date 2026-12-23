import "server-only";
import type { Locale } from "@/i18n/config";
import { COMPARISON_GUIDES } from "@/lib/comparisons";
import { documentationPath } from "@/lib/documentation-core.mjs";
import { getDocumentationArticle } from "@/lib/server/documentation";

export interface ComparisonGuide {
  id: string;
  /** The guide's localized title, used as descriptive link text. */
  title: string;
  /** Site-relative canonical path of the guide in this locale. */
  path: string;
}

/**
 * The published guides behind a comparison page's claims about minddy. A guide
 * that is not published in this locale is left out, so a draft never becomes a
 * broken public link.
 */
export function comparisonGuides(locale: Locale): ComparisonGuide[] {
  return COMPARISON_GUIDES.flatMap((id) => {
    const article = getDocumentationArticle(id, locale);
    return article ? [{ id: article.id, title: article.title, path: documentationPath(article.id, locale) }] : [];
  });
}
