"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import type { Locale } from "@/i18n/config";
import { ChangelogRelease } from "@/components/changelog/release";
import { Button } from "@/components/ui/button";
import { mergeChangelogReleases } from "@/lib/changelog";
import type { ChangelogPageContent } from "@/lib/changelog-types";

/** The published releases in the app's window, a few at a time. */
export function ChangelogEntries({ locale }: { locale: Locale }) {
  const t = useTranslations("Changelog");
  const [page, setPage] = useState<ChangelogPageContent>();
  const [state, setState] = useState<"busy" | "error" | "idle">("busy");
  const request = useRef<AbortController>(null);

  const load = useCallback(async (after?: string) => {
    request.current?.abort();
    const current = new AbortController();
    request.current = current;
    setState("busy");
    try {
      const query = new URLSearchParams({ locale, ...(after ? { after } : {}) });
      const response = await fetch(`/api/changelog?${query}`, { signal: current.signal });
      if (!response.ok) throw new Error("Changelog request failed");
      const result: ChangelogPageContent = await response.json();
      if (current.signal.aborted) return;
      setPage((previous) => ({
        next: result.next,
        releases: after && previous ? mergeChangelogReleases(previous.releases, result.releases) : result.releases,
      }));
      setState("idle");
    } catch {
      if (!current.signal.aborted) setState("error");
    }
  }, [locale]);

  useEffect(() => {
    void load();
    return () => request.current?.abort();
  }, [load]);

  return (
    <div>
      <ol className="space-y-20">
        {page?.releases.map((release) => (
          <li key={release.version}><ChangelogRelease release={release} locale={locale} /></li>
        ))}
      </ol>
      <div className="mt-14 flex flex-col items-center gap-3" aria-live="polite">
        {state === "busy" && <p className="text-sm text-muted-foreground" role="status">{t("loading")}</p>}
        {state === "error" && <p className="text-sm text-muted-foreground" role="alert">{t("error")}</p>}
        {(page?.next || state === "error") && (
          <Button variant="outline" size="lg" disabled={state === "busy"} onClick={() => void load(page?.next ?? undefined)}>
            {state === "error" ? t("retry") : t("more")}
          </Button>
        )}
      </div>
    </div>
  );
}
