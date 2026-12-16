import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** The anchor of a heading, from its text: "Is it enough?" → "is-it-enough". */
export function blogHeadingId(text: string): string {
  return text.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (node && typeof node === "object" && "props" in node) {
    return textOf((node as { props: { children?: ReactNode } }).props.children);
  }
  return "";
}

const COMPONENTS: Components = {
  h2: ({ children }) => (
    <h2 id={blogHeadingId(textOf(children))} className="mt-12 scroll-mt-24 text-2xl leading-tight font-medium tracking-tight">{children}</h2>
  ),
  h3: ({ children }) => (
    <h3 id={blogHeadingId(textOf(children))} className="mt-8 scroll-mt-24 text-lg font-medium">{children}</h3>
  ),
  a: ({ href = "", children }) => {
    const className = "font-medium underline underline-offset-4 hover:text-muted-foreground";
    // A link of this site stays in the tab; another site opens beside it.
    return href.startsWith("/") || href.startsWith("#")
      ? <Link href={href} className={className}>{children}</Link>
      : <a href={href} target="_blank" rel="noopener noreferrer" className={className}>{children}</a>;
  },
  table: ({ children }) => (
    <div role="region" tabIndex={0} className="my-6 overflow-x-auto rounded-lg border border-border outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <table className="w-full min-w-[640px] border-collapse text-left text-sm">{children}</table>
    </div>
  ),
  th: ({ children }) => <th scope="col" className="border-b border-border bg-muted/50 px-3 py-2 align-bottom font-medium">{children}</th>,
  td: ({ children }) => <td className="border-t border-border px-3 py-2 align-top leading-relaxed">{children}</td>,
  code: ({ children }) => <code className="rounded bg-muted px-1 py-0.5 font-mono text-[0.9em]">{children}</code>,
  pre: ({ children }) => <pre className="my-6 overflow-x-auto rounded-lg bg-muted p-4 text-sm leading-relaxed [&_code]:bg-transparent [&_code]:p-0">{children}</pre>,
};

/** The body of a blog article: GitHub-flavored Markdown, no raw HTML. */
export function BlogMarkdown({ markdown, className }: { markdown: string; className?: string }) {
  return (
    <div className={cn(
      "text-base leading-7 break-words [&_p]:my-4 [&_ul]:my-4 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:my-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:my-1.5",
      "[&_blockquote]:my-6 [&_blockquote]:border-l-4 [&_blockquote]:border-border [&_blockquote]:pl-4 [&_blockquote]:text-muted-foreground",
      className,
    )}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={COMPONENTS}>{markdown}</ReactMarkdown>
    </div>
  );
}
