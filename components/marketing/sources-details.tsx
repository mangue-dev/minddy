import type { ReactNode } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { LinkSquare01Icon } from "@hugeicons/core-free-icons";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

/**
 * The evidence of a sourced table, under the date it was checked. Folded, since
 * most readers only need the date, but always in the HTML.
 */
export async function SourcesDetails({ note, children }: { note: string; children: ReactNode }) {
  const t = await getTranslations("Alternatives");
  return (
    <details className="group">
      <summary className="flex cursor-pointer list-none flex-col gap-5 rounded-2xl py-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:flex-row md:items-center md:justify-between [&::-webkit-details-marker]:hidden">
        <span className="text-[15px] leading-normal font-medium text-pretty text-muted-foreground">{note}</span>
        <span className="flex h-12 shrink-0 items-center justify-center rounded-full bg-secondary px-5 text-[15px] font-medium transition-colors group-hover:bg-secondary/70 md:h-10">
          {t("seeSources")}
        </span>
      </summary>
      <div className="pt-5 pb-2 text-[15px] leading-relaxed">{children}</div>
    </details>
  );
}

/** One source: a page of this site, or an official page elsewhere. */
export function SourceLink({ href, children }: { href: string; children: ReactNode }) {
  const className = "inline-flex min-h-11 items-center gap-1.5 rounded-sm underline decoration-foreground/25 underline-offset-4 transition-colors hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:min-h-8";
  if (href.startsWith("/")) return <Link href={href} className={className}>{children}</Link>;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
      <HugeiconsIcon icon={LinkSquare01Icon} className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
    </a>
  );
}
