import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { BlogIllustration } from "@/components/blog/blog-illustration";
import { BlogMarkdown } from "@/components/blog/blog-markdown";
import { BAND_TONES } from "@/components/marketing/card-tones";
import { ContentsLayout } from "@/components/marketing/contents-layout";
import { HairlineList } from "@/components/marketing/hairline-list";
import { BackLink } from "@/components/marketing/page-header";
import { BlogArticleStructuredData } from "@/components/marketing/structured-data";
import { BLOG_ARTICLES, BLOG_ROOT, MINDDY_ONE_LINER, blogArticlePath, blogSections } from "@/lib/blog";
import { getBlogArticle } from "@/lib/server/blog";
import { blogPageMetadata } from "@/lib/seo";
import { MINDDY_REPOSITORY_URL } from "@/lib/site";
import { signupHref } from "@/lib/env";
import { cn } from "@/lib/utils";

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
      <article lang="en" className="mx-auto w-full max-w-[1440px] px-3 pt-8 pb-16 sm:px-6 sm:pt-12 sm:pb-24 lg:px-10">
        <header className="px-3 sm:px-0 lg:px-15">
          <nav aria-label={tDocs("breadcrumb")} className="[&_a]:mb-4 lg:[&_a]:mb-9">
            <BackLink href={BLOG_ROOT}>Blog</BackLink>
          </nav>
          <h1 className="max-w-[1120px] text-[clamp(2.375rem,5.2vw,4.625rem)] leading-[1.03] font-medium tracking-[-0.05em] text-pretty">{article.title}</h1>
          <p className="mt-4 text-base tracking-[-0.008em] text-muted-foreground lg:mt-6 lg:text-lg">
            Updated <time dateTime={article.updatedAt}>{formatDate(article.updatedAt)}</time>
          </p>
        </header>

        <div className={cn("mt-7 flex h-[330px] overflow-hidden rounded-[32px] lg:mt-10 lg:h-[400px] lg:rounded-[40px]", BAND_TONES[article.tone])}>
          <BlogIllustration name={article.illustration} className="w-full px-6 pt-7 lg:pt-16" />
        </div>

        <div className="px-3 pt-9 sm:px-0 lg:px-15 lg:pt-23">
          <ContentsLayout sections={blogSections(article.markdown)} label={tDocs("contents")}>
            <BlogMarkdown markdown={article.markdown} className="max-w-[720px]" />
          </ContentsLayout>

          <aside aria-labelledby="about-minddy" className="mt-20 flex flex-col gap-6 border-y border-border py-10 lg:mt-24 lg:flex-row lg:items-center lg:justify-between lg:py-12">
            <div>
              <h2 id="about-minddy" className="text-[26px] leading-tight font-medium tracking-[-0.03em] lg:text-[28px]">Try it with minddy</h2>
              <p className="mt-2 max-w-[560px] text-base leading-normal text-pretty text-muted-foreground lg:text-[17px]">{MINDDY_ONE_LINER}</p>
            </div>
            <div className="flex shrink-0 flex-col gap-2.5 lg:flex-row-reverse lg:gap-3">
              <Link href={signupHref()} className="inline-flex min-h-13 items-center justify-center rounded-full bg-foreground px-8 text-base font-medium text-background transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">{t("heroCtaPrimary")}</Link>
              <a href={MINDDY_REPOSITORY_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-13 items-center justify-center rounded-full bg-control px-8 text-base font-medium transition-colors hover:bg-control-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">{t("heroCtaSecondary")}</a>
            </div>
          </aside>

          {others.length > 0 && (
            <nav aria-labelledby="more-articles" className="mt-20 grid gap-7 lg:mt-32 lg:grid-cols-[minmax(0,520fr)_minmax(0,720fr)] lg:gap-0">
              <h2 id="more-articles" className="text-[34px] leading-none font-medium tracking-[-0.045em] lg:text-[54px]">More answers</h2>
              <HairlineList>
                {others.map((other) => (
                  <li key={other.slug}>
                    <Link href={blogArticlePath(other.slug)} className="flex min-h-[72px] items-start justify-between gap-6 py-6 text-lg leading-[1.35] font-medium tracking-[-0.015em] transition-colors hover:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring lg:text-[19px]">
                      {other.title}
                      <HugeiconsIcon icon={ArrowRight01Icon} aria-hidden className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
                    </Link>
                  </li>
                ))}
              </HairlineList>
            </nav>
          )}
        </div>
      </article>
    </>
  );
}
