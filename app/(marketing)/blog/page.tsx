import type { Metadata } from "next";
import Link from "next/link";
import { BlogIndexStructuredData } from "@/components/marketing/structured-data";
import { BLOG_ARTICLES, BLOG_DESCRIPTION, BLOG_ROOT, BLOG_TITLE, blogArticlePath } from "@/lib/blog";
import { blogPageMetadata } from "@/lib/seo";

export const metadata: Metadata = blogPageMetadata({ title: BLOG_TITLE, description: BLOG_DESCRIPTION, path: BLOG_ROOT });

// The blog is English only (lib/blog.ts), its dates included.
const formatDate = (date: string) =>
  new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));

export default function BlogIndexPage() {
  return (
    <>
      <BlogIndexStructuredData />
      <section lang="en" className="px-4 pt-24 pb-16 sm:px-6 sm:pt-32 sm:pb-20">
        <div className="mx-auto max-w-3xl">
          <h1 className="text-[clamp(2.5rem,5.8vw,4.5rem)] leading-[1.06] font-medium tracking-[-0.055em]">Blog</h1>
          <p className="mt-6 max-w-2xl text-base leading-relaxed text-pretty text-muted-foreground sm:text-lg">{BLOG_DESCRIPTION}</p>
          <ul className="mt-12 divide-y divide-border border-y border-border">
            {BLOG_ARTICLES.map((article) => (
              <li key={article.slug} className="py-6">
                <h2 className="text-xl leading-snug font-medium tracking-tight">
                  <Link href={blogArticlePath(article.slug)} className="underline-offset-4 hover:underline">{article.title}</Link>
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{article.description}</p>
                <p className="mt-2 text-xs text-muted-foreground"><time dateTime={article.updatedAt}>{formatDate(article.updatedAt)}</time></p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
