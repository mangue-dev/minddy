"use client";

import { lazy, Suspense, useEffect, useMemo, useRef } from "react";
import { useTranslations } from "next-intl";
import { File02Icon } from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/icon";
import { PageIconGlyph } from "@/components/page-icon";
import { SearchMultiSelect, SearchSelect, type PickerOption } from "@/components/search-select";
import { Button } from "@/components/ui/button";
import { useMentionSources } from "@/lib/use-mention-sources";
import { useOptionalProjects } from "@/lib/projects-context";
import { MAX_DATABASE_PAGE_LINKS } from "@/lib/page-databases";

// The pills load with the first linked page on screen (MIN-1186).
const DatabasePagePills = lazy(() => import("./database-page-pills"));

/** The ids a linked-pages cell holds. */
export function linkedPageIds(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
}

/** A linked page while its pill loads: no title before the reader's own. */
function Pending({ count }: { count: number }) {
  return <>{Array.from({ length: count }, () => "…").join(", ")}</>;
}

/**
 * The linked pages of a cell, each as the pill a page mention shows: the
 * page's current title for this reader, or the unavailable pill. A click on a
 * pill opens its page.
 */
export function DatabasePagesText({ ids, className }: { ids: string[]; className?: string }) {
  return (
    <span className={className}>
      <Suspense fallback={<Pending count={ids.length} />}>
        <DatabasePagePills ids={ids} />
      </Suspense>
    </span>
  );
}

/** The pages a picker lists: the project's pages first, then those of the
    reader's other projects, each once. A chosen page the lists do not hold
    (another project's, or one this reader cannot open) stays listed, so
    unchoosing it is possible. */
function usePageOptions(
  sources: ReturnType<typeof useMentionSources>,
  projectId: string,
  values: string[],
): PickerOption[] {
  const tPages = useTranslations("Pages");
  const projectNames = useOptionalProjects()?.projects;
  return useMemo<PickerOption[]>(() => {
    const names = new Map(projectNames?.map((project) => [project.id, project.name]));
    const seen = new Set<string>();
    const listed = [...sources.pages, ...sources.offeredAccountPages].flatMap((page) => {
      if (seen.has(page.id)) return [];
      seen.add(page.id);
      const project = page.project_id === projectId ? null : names.get(page.project_id) ?? null;
      return [{
        value: page.id,
        label: page.title.trim() || tPages("untitled"),
        keywords: project ? [project] : undefined,
        icon: (
          <span className="flex size-4 items-center justify-center text-sm leading-none" aria-hidden>
            <PageIconGlyph icon={page.icon} className="size-4" fallback={<AppIcon icon={File02Icon} className="size-4 text-muted-foreground" />} />
          </span>
        ),
        labelNode: (
          <span className="flex min-w-0 items-baseline gap-1.5">
            <span className="truncate">{page.title.trim() || tPages("untitled")}</span>
            {project && <span className="shrink-0 text-xs text-muted-foreground">{project}</span>}
          </span>
        ),
      }];
    });
    return [
      ...listed,
      ...values.filter((id) => !seen.has(id)).map((id) => ({
        value: id,
        label: "…",
        labelNode: <DatabasePagesText ids={[id]} className="min-w-0 truncate" />,
      })),
    ];
  }, [sources.pages, sources.offeredAccountPages, projectNames, projectId, values, tPages]);
}

/** The multiple choice of a cell. Mounted only while it is open. */
function PagesPicker({
  projectId,
  values,
  onChange,
  onOpenChange,
  trigger,
}: {
  projectId: string;
  values: string[];
  onChange: (next: string[]) => void;
  onOpenChange: (open: boolean) => void;
  trigger: React.ReactNode;
}) {
  const t = useTranslations("PageDatabase");
  const sources = useMentionSources(projectId);
  const { armNow } = sources;
  useEffect(() => armNow(), [armNow]);
  const options = usePageOptions(sources, projectId, values);
  return (
    <SearchMultiSelect
      values={values}
      open
      onOpenChange={onOpenChange}
      onChange={(next) => onChange(next.slice(0, MAX_DATABASE_PAGE_LINKS))}
      searchPlaceholder={t("searchPages")}
      contentClassName="min-w-80"
      emptyText={t("noPages")}
      options={options}
      trigger={trigger}
    />
  );
}

/**
 * A linked-pages cell (MIN-1186). Its button lies under the pills, which take
 * their own clicks: a link inside a button would be invalid, and a click on a
 * pill opens its page while a click anywhere else opens the picker.
 */
export function DatabasePagesCell({
  projectId,
  value,
  label,
  className,
  empty,
  open,
  onOpenChange,
  onChange,
}: {
  projectId: string;
  value: unknown;
  label: string;
  className: string;
  empty: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChange: (next: string[] | null) => void;
}) {
  const ids = linkedPageIds(value);
  const button = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(open);
  // The picker's trigger is a new button: focus comes back to this one.
  useEffect(() => {
    if (wasOpen.current && !open) button.current?.focus();
    wasOpen.current = open;
  }, [open]);
  const trigger = (
    <button
      ref={button}
      type="button"
      aria-label={label}
      className="absolute inset-0 rounded-[inherit] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      onClick={() => onOpenChange(true)}
    />
  );
  return (
    <span className={`${className} relative`}>
      {open ? (
        <PagesPicker
          projectId={projectId}
          values={ids}
          onChange={(next) => onChange(next.length ? next : null)}
          onOpenChange={onOpenChange}
          trigger={trigger}
        />
      ) : trigger}
      {ids.length ? (
        <DatabasePagesText ids={ids} className="pointer-events-none relative min-w-0 truncate" />
      ) : (
        <span className="pointer-events-none relative text-muted-foreground">{empty}</span>
      )}
    </span>
  );
}

/** The page a filter condition names (“contains”, “does not contain”): one
    page, picked from the same lists as a cell's. */
export function DatabasePageFilterValue({
  projectId,
  value,
  label,
  placeholder,
  onChange,
}: {
  projectId: string;
  value: string;
  label: string;
  placeholder: string;
  onChange: (value: string) => void;
}) {
  const t = useTranslations("PageDatabase");
  const sources = useMentionSources(projectId);
  const { armNow } = sources;
  const values = useMemo(() => (value ? [value] : []), [value]);
  const options = usePageOptions(sources, projectId, values);
  return (
    <SearchSelect
      value={value || null}
      onChange={(next) => onChange(next ?? "")}
      onOpenChange={(open) => { if (open) armNow(); }}
      searchPlaceholder={t("searchPages")}
      emptyText={t("noPages")}
      options={options}
      trigger={
        <Button variant="outline" className="w-full justify-start" aria-label={label}>
          {value ? (
            <DatabasePagesText ids={[value]} className="min-w-0 truncate" />
          ) : (
            <span className="text-muted-foreground">{placeholder}</span>
          )}
        </Button>
      }
    />
  );
}
