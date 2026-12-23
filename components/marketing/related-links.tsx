import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/config";
import { relatedLinks, type RelatedPages } from "@/lib/server/related-links";
import { cn } from "@/lib/utils";

/** The public pages that answer the reader's next question. */
export async function RelatedLinks({ pages, className }: { pages: RelatedPages; className?: string }) {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("ToolLists")]);
  const links = await relatedLinks(locale as Locale, pages);
  if (links.length === 0) return null;
  return (
    <nav aria-labelledby="related-links" className={cn("text-sm leading-relaxed text-muted-foreground", className)}>
      <p id="related-links">{t("seeAlso")}</p>
      <ul className="mt-1 flex flex-wrap gap-x-5">
        {links.map(link => (
          <li key={link.path}>
            <Link href={link.path} className="inline-flex min-h-11 items-center rounded-sm font-medium text-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{link.title}</Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
