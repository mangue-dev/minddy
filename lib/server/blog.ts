import "server-only";

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cache } from "react";
import {
  BLOG_ARTICLES, BLOG_DESCRIPTION, BLOG_ROOT, BLOG_TITLE, MINDDY_ONE_LINER,
  blogArticleBySlug, blogArticlePath, type BlogArticle,
} from "@/lib/blog";
import { SITE_URL } from "@/lib/site";

export interface BlogArticleContent extends BlogArticle {
  /** The Markdown body, without the title (the page renders it). */
  markdown: string;
}

const CONTENT_DIR = join(process.cwd(), "content", "blog");

/** The article and its body, or null for a slug the registry does not list. */
export const getBlogArticle = cache((slug: string): BlogArticleContent | null => {
  const article = blogArticleBySlug(slug);
  if (!article) return null;
  const markdown = readFileSync(join(CONTENT_DIR, `${article.slug}.md`), "utf8").trim();
  return { ...article, markdown };
});

/**
 * The text version of a blog page for agents (MIN-1177): `/blog.md`,
 * `/blog/<slug>.md`, or the HTML URL requested with `Accept: text/markdown`.
 * `requestUrl` is the public URL, which the proxy keeps through its rewrite.
 */
export function blogMarkdownResponse(requestUrl: string): Response {
  const pathname = new URL(requestUrl).pathname.replace(/\.md$/, "");
  const slug = pathname === BLOG_ROOT ? null : pathname.slice(BLOG_ROOT.length + 1);
  const article = slug === null ? null : getBlogArticle(slug);
  if (slug !== null && !article) return new Response("Not found", { status: 404 });
  const canonical = `${SITE_URL}${article ? blogArticlePath(article.slug) : BLOG_ROOT}`;
  const body = article
    ? `# ${article.title}\n\nUpdated ${article.updatedAt}. ${MINDDY_ONE_LINER}\n\n${article.markdown}\n`
    : `# ${BLOG_TITLE}\n\n${BLOG_DESCRIPTION}\n\n${BLOG_ARTICLES.map((item) =>
      `- [${item.title}](${SITE_URL}${blogArticlePath(item.slug)}.md): ${item.description}`).join("\n")}\n`;
  return new Response(body, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Language": "en",
      "Cache-Control": "public, max-age=0, s-maxage=300, stale-while-revalidate=86400",
      Link: `<${canonical}>; rel="canonical"`,
      Vary: "Accept",
      "X-Robots-Tag": "noindex, follow",
    },
  });
}
