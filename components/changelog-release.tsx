import Link from "next/link";
import type { Locale } from "@/i18n/config";
import { formatChangelogDate } from "@/lib/changelog";
import type { ChangelogLabels, ChangelogReleaseSummary } from "@/lib/changelog-types";
import { ChangelogFeatureCard } from "@/components/changelog-feature-card";
import styles from "./changelog-cards.module.css";

/**
 * One release as the changelog shows it: version, date, title, summary and its
 * feature cards. The list renders it under an `h2` linked to the version's own
 * page (MIN-1136); that page renders it under its `h1`.
 */
export function ChangelogRelease({ release, locale, labels, heading = "h2", href, reveal }: {
  release: ChangelogReleaseSummary;
  locale: Locale;
  labels: ChangelogLabels;
  heading?: "h1" | "h2";
  /** The version's own page, when the title should lead there. */
  href?: string;
  /** Feature to open, with a sequence that reopens it on a repeated link. */
  reveal?: { id: string; sequence: number } | null;
}) {
  const Heading = heading;
  const compact = release.layout === "compact";
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <span>v{release.version}</span><span aria-hidden>•</span>
        <time dateTime={release.publishedAt}>{formatChangelogDate(release.publishedAt.slice(0, 10), locale)}</time>
      </div>
      <Heading className={compact && heading === "h2" ? "mb-2 text-lg font-medium tracking-tight" : "mb-3 max-w-2xl text-2xl font-semibold tracking-tight text-balance sm:text-4xl"}>
        {href
          ? <Link href={href} className="rounded-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{release.title}</Link>
          : release.title}
      </Heading>
      <p className={compact ? "max-w-2xl text-sm leading-relaxed text-muted-foreground" : "mb-7 max-w-2xl leading-relaxed text-pretty text-muted-foreground"}>{release.summary}</p>
      <div className={compact ? "mt-3 border-b border-border pb-4" : styles.masonry}>
        {release.features.map(feature => <ChangelogFeatureCard
          key={feature.id} feature={feature} labels={labels} compact={compact}
          reveal={reveal?.id === feature.id ? reveal.sequence : undefined}
        />)}
      </div>
    </>
  );
}
