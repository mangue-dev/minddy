import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import type { Locale } from "@/i18n/config";
import { formatChangelogDate } from "@/lib/changelog";

/** One version on one line, leading to its page. `note` replaces the date. */
export function ReleaseRow({ version, publishedAt, title, locale, href, note }: {
  version: string; publishedAt: string; title: string; locale: Locale; href: string; note?: string;
}) {
  return (
    <Link href={href} className="group grid min-h-20 grid-cols-[1fr_auto] items-center gap-x-6 rounded-lg py-5 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:grid-cols-3">
      <span className="flex flex-col gap-x-6 gap-y-1 sm:flex-row lg:col-span-2">
        <span className="text-muted-foreground tabular-nums sm:w-16 sm:shrink-0">{version}</span>{" "}
        <span className="font-medium text-pretty">{title}</span>
      </span>
      <span className="flex items-center justify-between gap-4 text-muted-foreground">
        {note
          ? <span className="max-sm:hidden">{note}</span>
          : <time dateTime={publishedAt} className="max-sm:hidden">{formatChangelogDate(publishedAt.slice(0, 10), locale)}</time>}
        <HugeiconsIcon icon={ArrowRight01Icon} className="size-4.5 shrink-0 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden />
      </span>
    </Link>
  );
}
