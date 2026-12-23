import "server-only";
import { getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/config";
import { blogArticleBySlug, blogArticlePath, type BlogSlug } from "@/lib/blog";
import { localizedHref } from "@/lib/locale-href";
import { TOOL_LISTS, type ToolListSlug } from "@/lib/tool-lists";

/** What a public page sends its reader to next. */
export interface RelatedPages {
  lists?: readonly ToolListSlug[];
  /** Blog articles, which exist in English only: other locales leave them out. */
  articles?: readonly BlogSlug[];
}

export interface RelatedLink {
  /** The target's own title, used as descriptive link text. */
  title: string;
  /** Site-relative canonical path of the target in this locale. */
  path: string;
}

/** The links a page shows after "See also", in HTML and in its Markdown version. */
export async function relatedLinks(locale: Locale, { lists = [], articles = [] }: RelatedPages): Promise<RelatedLink[]> {
  const listLinks = await Promise.all(lists.map(async (slug) => {
    // The registry's literal type keeps the namespace narrow enough for a typed key.
    const { namespace } = TOOL_LISTS.find((list) => list.slug === slug)!;
    const t = await getTranslations({ locale, namespace });
    return { title: t("heroTitle"), path: localizedHref(`/best/${slug}`, locale) };
  }));
  const articleLinks = locale === "en"
    ? articles.map((slug) => ({ title: blogArticleBySlug(slug)!.title, path: blogArticlePath(slug) }))
    : [];
  return [...listLinks, ...articleLinks];
}
