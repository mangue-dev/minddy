import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { BlogMarkdown } from "@/components/blog/blog-markdown";
import { BlogArticleStructuredData } from "@/components/marketing/structured-data";
import { BLOG_ARTICLES, BLOG_ROOT, MINDDY_ONE_LINER, blogArticlePath } from "@/lib/blog";
import { getBlogArticle } from "@/lib/server/blog";
import { blogPageMetadata } from "@/lib/seo";
import { MINDDY_REPOSITORY_URL } from "@/lib/site";
import { signupHref } from "@/lib/env";

// The blog is English only (lib/blog.ts): its dates and labels are too.
const formatDate = (date: string) =>
  new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));

export function generateStaticParams() {
  return BLOG_ARTICLES.map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const article = getBlogArticle((await params).slug);
  if (!article) return {};
  return blogPageMetadata({
    title: article.title,
    description: article.description,
    path: blogArticlePath(article.slug),
    dates: { publishedAt: article.publishedAt, updatedAt: article.updatedAt },
  });
}

export default async function BlogArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const article = getBlogArticle((await params).slug);
  if (!article) notFound();
  const t = await getTranslations({ locale: "en", namespace: "Landing" });
  const tDocs = await getTranslations({ locale: "en", namespace: "Documentation" });
  const others = BLOG_ARTICLES.filter((other) => other.slug !== article.slug);

  return (
    <>
      <BlogArticleStructuredData article={article} />
      <article lang="en" className="px-4 pt-24 pb-16 sm:px-6 sm:pt-32 sm:pb-20">
        <div className="mx-auto max-w-3xl">
          <nav aria-label={tDocs("breadcrumb")} className="mb-6 text-sm text-muted-foreground">
            <Link href={BLOG_ROOT} className="inline-flex min-h-11 items-center underline-offset-4 hover:text-foreground hover:underline">Blog</Link>
          </nav>
          <h1 className="text-[clamp(2.25rem,4.6vw,3.5rem)] leading-[1.08] font-medium tracking-[-0.045em] text-balance">{article.title}</h1>
          <p className="mt-5 text-sm text-muted-foreground">
            Updated <time dateTime={article.updatedAt}>{formatDate(article.updatedAt)}</time>
          </p>
          <BlogMarkdown markdown={article.markdown} className="mt-8" />

          <aside aria-labelledby="about-minddy" className="mt-14 border-t border-border pt-8">
            <h2 id="about-minddy" className="text-lg font-medium">About minddy</h2>
            <p className="mt-2 text-base leading-7 text-muted-foreground">
              {MINDDY_ONE_LINER} It brings issues, project pages, objectives and a public feedback board together, runs on the web, desktop and iPhone, and you can host it yourself.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Button asChild className="rounded-full"><Link href={signupHref()}>{t("heroCtaPrimary")}</Link></Button>
              <a href={MINDDY_REPOSITORY_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center px-3 text-sm font-medium underline-offset-4 hover:underline">{t("heroCtaSecondary")}</a>
            </div>
          </aside>

          {others.length > 0 && (
            <nav aria-labelledby="more-articles" className="mt-14">
              <h2 id="more-articles" className="text-lg font-medium">More answers</h2>
              <ul className="mt-3 space-y-1">
                {others.map((other) => (
                  <li key={other.slug}>
                    <Link href={blogArticlePath(other.slug)} className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-muted-foreground">{other.title}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>
      </article>
    </>
  );
}
