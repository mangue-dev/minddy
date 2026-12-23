import type { Metadata } from "next";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowUpRight01Icon } from "@hugeicons/core-free-icons";
import { BlogIllustration } from "@/components/blog/blog-illustration";
import { BAND_TONES } from "@/components/marketing/card-tones";
import { BlogIndexStructuredData } from "@/components/marketing/structured-data";
import { BLOG_ARTICLES, BLOG_DESCRIPTION, BLOG_LEDE, BLOG_ROOT, BLOG_TITLE, blogArticlePath } from "@/lib/blog";
import { blogPageMetadata } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const metadata: Metadata = blogPageMetadata({ title: BLOG_TITLE, description: BLOG_DESCRIPTION, path: BLOG_ROOT });

export default function BlogIndexPage() {
  return (
    <>
      <BlogIndexStructuredData />
      {/* The blog is English only (lib/blog.ts). */}
      <section lang="en" className="mx-auto w-full max-w-[1440px] px-3 pt-14 pb-16 sm:px-6 sm:pt-24 sm:pb-20 lg:px-10">
        <header className="px-3 sm:px-0 lg:px-15">
          <h1 className="text-[clamp(3.25rem,6.7vw,6rem)] leading-none font-medium tracking-[-0.055em]">Blog</h1>
          <p className="mt-5 max-w-[470px] text-lg leading-[1.5] tracking-[-0.015em] text-muted-foreground lg:mt-7 lg:text-[21px]">{BLOG_LEDE}</p>
        </header>
        <ul className="mt-10 grid gap-3 sm:mt-14 md:grid-cols-2 lg:gap-6">
          {BLOG_ARTICLES.map((article) => (
            <li
              key={article.slug}
              className={cn("group relative flex h-[500px] flex-col overflow-hidden rounded-[32px] lg:h-[580px] lg:rounded-[40px]", BAND_TONES[article.tone])}
            >
              <div className="flex items-start justify-between gap-4 px-6 pt-7 text-foreground lg:gap-10 lg:px-11 lg:pt-11">
                <h2 className="max-w-[500px] text-[26px] leading-[1.19] font-medium tracking-[-0.03em] text-pretty lg:min-h-[78px] lg:text-[33px]">
                  <Link href={blogArticlePath(article.slug)} className="after:absolute after:inset-0 after:rounded-[inherit] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-4 focus-visible:after:outline-ring">
                    {article.title}
                  </Link>
                </h2>
                <HugeiconsIcon icon={ArrowUpRight01Icon} aria-hidden className="mt-1 size-6 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none lg:mt-2" />
              </div>
              <BlogIllustration name={article.illustration} className="mt-10 min-h-0 flex-1 px-6 lg:mt-[90px] lg:px-15" />
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
