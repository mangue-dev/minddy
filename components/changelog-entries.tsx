"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Locale } from "@/i18n/config";
import { mergeChangelogReleases } from "@/lib/changelog";
import type { ChangelogFeatureDetail, ChangelogLabels, ChangelogPageContent, ChangelogReleaseSummary } from "@/lib/changelog-types";
import { ChangelogRelease } from "@/components/changelog-release";
import styles from "./changelog-cards.module.css";

export function releaseAnchor(version: string) { return `v${version.replaceAll(".", "-")}`; }

async function load<T>(locale: Locale, query = ""): Promise<T> {
  const response = await fetch(`/api/changelog?locale=${encodeURIComponent(locale)}${query}`);
  if (!response.ok) throw new Error("Changelog request failed");
  return response.json();
}

/** Each bounded page includes its locale's details for immediate native disclosure. */
export function ChangelogEntries({ initial, locale, labels, versionBasePath }: {
  initial?: ChangelogPageContent; locale: Locale; labels: ChangelogLabels;
  /** Localized changelog path on the public site, whose version pages the titles open. */
  versionBasePath?: string;
}) {
  const [page, setPage] = useState<ChangelogPageContent | undefined>(initial);
  const [busy, setBusy] = useState(!initial);
  const [error, setError] = useState(false);
  const [reveal, setReveal] = useState<{ id: string; sequence: number } | null>(null);
  const mounted = useRef(true);
  const pageRequest = useRef(0);

  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const fetchPage = useCallback(async (after?: string) => {
    const request = ++pageRequest.current;
    setBusy(true); setError(false);
    try {
      const result = await load<ChangelogPageContent>(locale, after ? `&after=${encodeURIComponent(after)}` : "");
      if (mounted.current && request === pageRequest.current) setPage(previous => ({ ...result, releases: after && previous
        ? mergeChangelogReleases(previous.releases, result.releases) : result.releases }));
    } catch { if (mounted.current && request === pageRequest.current) setError(true); }
    finally { if (mounted.current && request === pageRequest.current) setBusy(false); }
  }, [locale]);

  useEffect(() => {
    pageRequest.current++;
    setReveal(null); setPage(initial); setError(false); setBusy(!initial);
    if (!initial) void fetchPage();
  }, [initial, fetchPage]);

  // Historical links load their release before opening the feature in its own card.
  useEffect(() => {
    let active = true;
    const appendRelease = (release: ChangelogReleaseSummary) => setPage(p => p ? ({ ...p,
      releases: mergeChangelogReleases(p.releases, [release]),
    }) : { releases: [release], next: null });
    const followAnchor = async () => {
      const anchor = window.location.hash.slice(1);
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(anchor)) return;
      const version = /^v\d+-\d+-\d+$/.test(anchor) ? anchor.slice(1).replaceAll("-", ".") : null;
      try {
        if (version) {
          if (!document.getElementById(anchor)) {
            const release = await load<ChangelogReleaseSummary>(locale, `&version=${version}`);
            if (active) appendRelease(release);
            requestAnimationFrame(() => document.getElementById(anchor)?.scrollIntoView());
          }
        } else {
          if (document.getElementById(anchor)) {
            if (active) setReveal(previous => ({ id: anchor, sequence: (previous?.sequence ?? 0) + 1 }));
            return;
          }
          const feature = await load<ChangelogFeatureDetail>(locale, `&feature=${encodeURIComponent(anchor)}`);
          if (!document.getElementById(releaseAnchor(feature.version))) {
            const release = await load<ChangelogReleaseSummary>(locale, `&version=${feature.version}`);
            if (active) appendRelease(release);
          }
          if (active) setReveal(previous => ({ id: anchor, sequence: (previous?.sequence ?? 0) + 1 }));
        }
      } catch { /* Unknown historical anchors leave the readable release list in place. */ }
    };
    void followAnchor();
    window.addEventListener("hashchange", followAnchor);
    return () => { active = false; window.removeEventListener("hashchange", followAnchor); };
  }, [locale]);

  return (
    <div>
      <ol className="space-y-14 sm:space-y-20">
        {page?.releases.map(release => (
          <li key={`${locale}:${release.version}`} id={releaseAnchor(release.version)} className={`${styles.release} scroll-mt-24`}>
            <ChangelogRelease release={release} locale={locale} labels={labels} reveal={reveal}
              href={versionBasePath ? `${versionBasePath}/${release.version}` : undefined} />
          </li>
        ))}
      </ol>
      <div className="mt-10 flex flex-col items-center gap-3" aria-live="polite">
        {busy && <p className="text-sm text-muted-foreground" role="status">{labels.loading}</p>}
        {error && <p className="text-sm text-muted-foreground" role="alert">{labels.error}</p>}
        {(page?.next || error) && <button type="button" disabled={busy} onClick={() => void fetchPage(page?.next ?? undefined)} className="rounded-full border border-border px-5 py-2.5 text-sm font-medium hover:bg-muted disabled:opacity-50">
          {error ? labels.retry : labels.more}
        </button>}
      </div>
    </div>
  );
}
