import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import Link from "next/link";
import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { INLINE_CODE_CLASS } from "@/components/inline-code";
import { CopyButton } from "@/components/marketing/copy-button";
import { blogHeadingId } from "@/lib/blog";
import { cn } from "@/lib/utils";

function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (node && typeof node === "object" && "props" in node) {
    return textOf((node as { props: { children?: ReactNode } }).props.children);
  }
  return "";
}

/** The labels of a code block's copy button. */
type CopyLabels = { copy: string; copied: string; copyFailed: string };

const components = (labels: CopyLabels): Components => ({
  h2: ({ children }) => (
    <h2 id={blogHeadingId(textOf(children))} className="mt-16 mb-4 scroll-mt-24 text-[26px] leading-[1.2] font-medium tracking-[-0.03em] text-balance text-foreground lg:mt-20 lg:mb-5 lg:text-[34px]">{children}</h2>
  ),
  h3: ({ children }) => (
    <h3 id={blogHeadingId(textOf(children))} className="mt-10 mb-3 scroll-mt-24 text-xl leading-snug font-medium tracking-[-0.02em] text-foreground lg:text-2xl">{children}</h3>
  ),
  a: ({ href = "", children }) => {
    const className = "text-foreground underline underline-offset-4 transition-colors hover:text-muted-foreground";
    // A link of this site stays in the tab; another site opens beside it.
    return href.startsWith("/") || href.startsWith("#")
      ? <Link href={href} className={className}>{children}</Link>
      : <a href={href} target="_blank" rel="noopener noreferrer" className={className}>{children}</a>;
  },
  // A comparison has too many columns for the text's width: it scrolls inside its own region.
  table: ({ children }) => (
    <div role="region" tabIndex={0} className="my-8 overflow-x-auto outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <table className="w-full min-w-[640px] border-collapse text-left text-base leading-relaxed">{children}</table>
    </div>
  ),
  th: ({ children }) => <th scope="col" className="border-b border-border py-3 pr-5 align-bottom text-sm font-normal text-muted-foreground last:pr-0">{children}</th>,
  td: ({ children }) => <td className="border-b border-border py-4 pr-5 align-top first:font-medium first:text-foreground last:pr-0">{children}</td>,
  strong: ({ children }) => <strong className="font-medium text-foreground">{children}</strong>,
  code: ({ children }) => <code className={INLINE_CODE_CLASS}>{children}</code>,
  pre: ({ children }) => (
    <div className="relative my-6 rounded-3xl bg-control lg:my-8">
      {/* The first line runs under the button, so the block keeps that side free on a phone. */}
      <pre className="overflow-x-auto px-5 pt-16 pb-6 text-[13px] leading-[1.7] sm:px-7 sm:pt-7 sm:pb-7 sm:text-[15px] text-foreground/85 [&_code]:[font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace]">{children}</pre>
      <CopyButton
        text={textOf(children).trimEnd()}
        label={labels.copy}
        copiedLabel={labels.copied}
        failedLabel={labels.copyFailed}
        iconOnly
        className="absolute top-3.5 right-3.5 size-11 rounded-full bg-background text-foreground [&_svg]:size-[18px]"
      />
    </div>
  ),
});

/** The body of a blog article: GitHub-flavored Markdown, no raw HTML. Its first paragraph is the answer, set larger. */
export async function BlogMarkdown({ markdown, className }: { markdown: string; className?: string }) {
  // English, like the articles, whatever the visitor's language.
  const t = await getTranslations({ locale: "en", namespace: "Common" });
  const labels = { copy: t("copy"), copied: t("copied"), copyFailed: t("copyFailed") };
  return (
    <div className={cn(
      "text-[17px] leading-[1.65] tracking-[-0.007em] break-words text-foreground/80 lg:text-[19px]",
      "[&_p]:my-5 [&_ul]:my-5 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:my-5 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:my-3 [&_li]:marker:text-muted-foreground/70",
      "[&_blockquote]:my-6 [&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-5 [&_blockquote]:text-muted-foreground",
      "[&>p:first-child]:mt-0 [&>p:first-child]:text-xl [&>p:first-child]:leading-[1.5] [&>p:first-child]:tracking-[-0.018em] [&>p:first-child]:text-foreground lg:[&>p:first-child]:text-[25px] lg:[&>p:first-child]:leading-[1.52]",
      className,
    )}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components(labels)}>{markdown}</ReactMarkdown>
    </div>
  );
}
