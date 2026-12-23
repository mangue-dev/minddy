import type { ReactNode } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon, MinusSignIcon } from "@hugeicons/core-free-icons";
import type { Locale } from "@/i18n/config";
import { HighlightDisclosure, HighlightLink } from "@/components/changelog/highlight";
import { formatChangelogDate } from "@/lib/changelog";
import type { ChangelogCategory, ChangelogChangeSummary, ChangelogReleaseSummary } from "@/lib/changelog-types";
import { cn } from "@/lib/utils";

/**
 * How a release reads, on the public site and in the app's window: a sentence,
 * a few illustrated highlights, then everything else in one list grouped by
 * category. The columns follow the width of the container (`@container`, set
 * by `ChangelogRelease` and by the version page), not the window's.
 */

/** Version and date, beside a release's title. */
export function ReleaseDate({ release, locale, className }: {
  release: Pick<ChangelogReleaseSummary, "version" | "publishedAt">; locale: Locale; className?: string;
}) {
  const t = useTranslations("Changelog");
  return (
    <p className={cn("flex justify-between gap-x-4 text-base leading-relaxed", className)}>
      <span className="font-medium">{t("version", { version: release.version })}</span>{" "}
      <time dateTime={release.publishedAt} className="text-muted-foreground">
        {formatChangelogDate(release.publishedAt.slice(0, 10), locale)}
      </time>
    </p>
  );
}

function ChangeItem({ change, heading: Heading, className }: {
  change: ChangelogChangeSummary; heading: "h3" | "h4"; className?: string;
}) {
  return (
    <li id={change.id} className={cn("scroll-mt-28", className)}>
      <Heading className="text-base font-medium text-pretty">{change.title}</Heading>
      <p className="mt-1 max-w-xs text-base leading-relaxed text-pretty text-muted-foreground">{change.summary}</p>
    </li>
  );
}

/** Changes in the order of the record, which sorts them by category. */
function byCategory(changes: ChangelogChangeSummary[]) {
  const groups = new Map<ChangelogCategory | null, ChangelogChangeSummary[]>();
  for (const change of changes) groups.set(change.category, [...(groups.get(change.category) ?? []), change]);
  return [...groups];
}

/** A category per row: its name in the first column, its changes in the two others. */
export function ChangesByCategory({ changes }: { changes: ChangelogChangeSummary[] }) {
  const t = useTranslations("Changelog");
  return (
    <div className="space-y-10 @5xl:space-y-9">
      {byCategory(changes).map(([category, items]) => (
        <section key={category} className="grid gap-x-6 gap-y-4 @5xl:grid-cols-3">
          {category && <h3 className="text-base text-muted-foreground">{t(`category_${category}`)}</h3>}
          <ul className={cn("grid gap-x-6 gap-y-7 @2xl:grid-cols-2", category ? "@5xl:col-span-2" : "@5xl:col-span-3")}>
            {items.map((change) => <ChangeItem key={change.id} change={change} heading={category ? "h4" : "h3"} />)}
          </ul>
        </section>
      ))}
    </div>
  );
}

function OtherChanges({ changes }: { changes: ChangelogChangeSummary[] }) {
  const t = useTranslations("Changelog");
  const icon = "size-5 shrink-0 text-muted-foreground";
  return (
    <div className="faq-accordion mt-14 border-y border-border">
      <details className="group">
        <summary className="flex min-h-20 cursor-pointer list-none items-center justify-between gap-6 rounded-lg text-lg font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:text-xl [&::-webkit-details-marker]:hidden">
          <span>
            <span className="@max-2xl:hidden">{t("otherChanges")}</span>
            <span className="@2xl:hidden">{t("otherChangesShort")}</span>{" "}
            <span className="ml-1 font-normal text-muted-foreground tabular-nums">{changes.length}</span>
          </span>
          <HugeiconsIcon icon={Add01Icon} className={cn(icon, "group-open:hidden")} aria-hidden />
          <HugeiconsIcon icon={MinusSignIcon} className={cn(icon, "hidden group-open:block")} aria-hidden />
        </summary>
        <div className="pt-5 pb-14"><ChangesByCategory changes={changes} /></div>
      </details>
    </div>
  );
}

/** Where each highlight sits, by how many there are: four alternate wide and narrow. */
const SPANS: Record<number, (string | undefined)[]> = {
  1: ["@2xl:col-span-2 @5xl:col-span-3"],
  2: [undefined, "@5xl:col-span-2"],
  3: ["@2xl:col-span-2 @5xl:col-span-1"],
  4: ["@5xl:col-span-2", undefined, undefined, "@5xl:col-span-2"],
};

/**
 * One release in a list. `href` is its page on the public site, where its
 * title and highlights lead; without it (the app's window) highlights open in
 * place.
 */
export function ChangelogRelease({ release, locale, href }: { release: ChangelogReleaseSummary; locale: Locale; href?: string }) {
  const highlights = release.features;
  const title: ReactNode = href
    ? <Link href={href} className="rounded-sm underline-offset-8 hover:underline hover:decoration-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">{release.title}</Link>
    : release.title;
  return (
    <div className="@container">
      <div className="grid gap-x-6 gap-y-5 @5xl:grid-cols-3">
        <ReleaseDate release={release} locale={locale} className="@5xl:order-last @5xl:flex-col @5xl:justify-start @5xl:pt-2" />
        <div className="@5xl:col-span-2">
          <h2 className={cn("font-medium text-balance", highlights.length
            ? "max-w-3xl text-4xl leading-[1.06] tracking-[-0.045em] @2xl:text-5xl @5xl:text-[56px]"
            : "text-[28px] leading-tight tracking-[-0.035em] @2xl:text-[32px]")}>{title}</h2>
          {highlights.length > 0 && <p className="mt-5 max-w-xl text-lg leading-relaxed text-pretty text-muted-foreground sm:text-xl">{release.summary}</p>}
        </div>
      </div>
      {highlights.length > 0 ? (
        <>
          <ul className="mt-12 grid gap-x-6 gap-y-10 @2xl:grid-cols-2 @5xl:mt-14 @5xl:grid-cols-3">
            {highlights.map((feature, index) => (
              <li key={feature.id} id={feature.id} className={cn("scroll-mt-28", SPANS[highlights.length]?.[index])}>
                {href ? <HighlightLink feature={feature} href={`${href}#${feature.id}`} /> : <HighlightDisclosure feature={feature} />}
              </li>
            ))}
          </ul>
          {release.changes.length > 0 && <OtherChanges changes={release.changes} />}
        </>
      ) : (
        <ul className="mt-9 grid gap-x-6 gap-y-7 @2xl:grid-cols-2 @5xl:grid-cols-3">
          {release.changes.map((change, index) => (
            // Two columns: the third stays empty under the version and its date.
            <ChangeItem key={change.id} change={change} heading="h3" className={index % 2 === 0 ? "@5xl:col-start-1" : undefined} />
          ))}
        </ul>
      )}
    </div>
  );
}
