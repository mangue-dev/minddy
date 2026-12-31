"use client";

import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { Download01Icon, File02Icon, FolderLibraryIcon, ImageIcon, PaperclipIcon, Pdf01Icon, ViewIcon } from "@hugeicons/core-free-icons";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type SVGProps } from "react";
import { useLocale, useTranslations } from "next-intl";

import { AppContentHeader } from "@/components/app-content-header";
import Link from "@/components/app-link";
import { EmptyScene } from "@/components/empty-scene";
import { FloatingOutline } from "@/components/floating-outline";
import { MentionChip } from "@/components/mention-chip";
import { MentionLinksProvider } from "@/components/mention-links";
import { PageScroll } from "@/components/page-scroll";
import { ProjectOrb } from "@/components/project-orb";
import {
  ResourceCard, ResourceThumbnail, ResourceTile, tileExtension, type ResourceCardItem,
} from "@/components/resource-card";
import { ResourceTypeIcon } from "@/components/resource-type-icon";
import { SecondarySidebar } from "@/components/secondary-sidebar";
import { matchesFilter } from "@/components/sidebar-filter-field";
import { SidebarNavRail } from "@/components/sidebar-nav-rail";
import { TypedMentionChip } from "@/components/typed-mention-chip";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Skeleton } from "@/components/ui/skeleton";
import { TruncatedText } from "@/components/ui/truncated-text";
import { feedbackPostHref } from "@/lib/app-urls";
import { useOptionalAssistantPanelActions } from "@/lib/assistant-panel-context";
import { attachmentPreviewKind } from "@/lib/attachment-preview";
import {
  LIBRARY_FILE_TYPES, type LibraryFileType, type LibraryItem, type LibraryLocation,
} from "@/lib/library";
import { NUMO_MENTION_ID } from "@/lib/mention-attributes";
import type { MentionTargetType } from "@/lib/mention-target";
import { formatFileSize } from "@/lib/page-files";
import { projectOrbSeed } from "@/lib/project-orb-colors";
import { useOptionalProjects } from "@/lib/projects-context";
import { attachmentFileUrl } from "@/lib/resource-links";
import { openResourcePreview, type PreviewedResource } from "@/lib/resource-preview";
import { useLibrary } from "@/lib/use-library";
import { useMentionLinksFor } from "@/lib/use-mention-sources";
import { cn } from "@/lib/utils";

type TypeFilter = "all" | LibraryFileType;
type ViewMode = "grid" | "list";

const TYPE_LABEL = {
  all: "typeAll", image: "typeImage", pdf: "typePdf", document: "typeDocument", other: "typeOther",
} as const;

const TYPE_ICON: Record<TypeFilter, IconSvgElement> = {
  all: FolderLibraryIcon, image: ImageIcon, pdf: Pdf01Icon, document: File02Icon, other: PaperclipIcon,
};

/** Locations drawn as the usual mention pill. */
const MENTION_KINDS: ReadonlySet<string> = new Set(["issue", "objective", "page", "routine", "scratchpad"]);
/** Pills shown on a file before the rest folds into a count. */
const VISIBLE_LOCATIONS = 2;

const NONE: never[] = [];
/** Below two months there is nothing to move between. */
const MIN_OUTLINE_MONTHS = 2;
/** Room kept above a month's title once the list has scrolled to it. */
const MONTH_SCROLL_MARGIN = 16;

const noSubscription = () => () => {};
/** False on the server and during hydration, true afterwards. */
const useHydrated = () => useSyncExternalStore(noSubscription, () => true, () => false);

/** An image written into a text has no recorded type; the reader needs one to
    choose its viewer, and the bytes decide the rest. */
const mimeOf = (item: LibraryItem) => item.mimeType ?? (item.type === "image" ? "image/png" : "");

function LocationPill({ location }: { location: LibraryLocation }) {
  const t = useTranslations("Library");
  const assistant = useOptionalAssistantPanelActions();
  if (MENTION_KINDS.has(location.kind)) {
    return <TypedMentionChip type={location.kind as "issue"} id={location.id} showIssueTitle={false} />;
  }
  if (location.kind === "conversation") {
    return (
      <MentionChip
        type="numo"
        id={NUMO_MENTION_ID}
        label={t("conversation")}
        onClick={assistant ? () => assistant.open({ conversationId: location.id }) : undefined}
      />
    );
  }
  if (!location.projectId) return null;
  return (
    <Link
      href={feedbackPostHref(location.projectId, location.id)}
      className="inline-flex items-center rounded-md bg-muted px-1.5 py-0.5 text-xs font-medium text-foreground hover:bg-accent"
    >
      {t("feedback")}
    </Link>
  );
}

/** Where a file is: its first pills, and the others behind a count. The width
    cap makes a long title end in an ellipsis instead of running past the file:
    a tile centers this line, so it would otherwise take its content's width. */
function Locations({ locations, className }: { locations: LibraryLocation[]; className?: string }) {
  const t = useTranslations("Library");
  const shown = locations.slice(0, VISIBLE_LOCATIONS);
  const hidden = locations.slice(VISIBLE_LOCATIONS);
  return (
    <span className={cn("flex min-w-0 max-w-full flex-wrap items-center gap-1 text-xs", className)}>
      {shown.map((location) => (
        <LocationPill key={`${location.kind}:${location.id}`} location={location} />
      ))}
      {hidden.length > 0 && (
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={t("moreLocations", { count: hidden.length })}
              className="rounded-md bg-muted px-1.5 py-0.5 text-xs font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              +{hidden.length}
            </button>
          </PopoverTrigger>
          <PopoverContent align="start" className="flex w-auto max-w-72 flex-wrap gap-1 p-2 text-xs">
            {hidden.map((location) => (
              <LocationPill key={`${location.kind}:${location.id}`} location={location} />
            ))}
          </PopoverContent>
        </Popover>
      )}
    </span>
  );
}

/** The file the reader opens for an item, or `null` when the browser cannot show it. */
function previewedFile(item: LibraryItem, name: string): PreviewedResource | null {
  return attachmentPreviewKind(mimeOf(item), name) === null
    ? null
    : { file_name: name, storage_path: item.storagePath, mime_type: mimeOf(item) || null };
}

function useFileActions(item: LibraryItem, files: readonly PreviewedResource[]) {
  const t = useTranslations("Library");
  const name = item.name ?? t("image");
  const file = previewedFile(item, name);
  // The reader moves through the files the library shows, filters applied (MIN-1099).
  const preview = () => { if (file) openResourcePreview(file, files); };
  return { name, previewable: file !== null, preview, downloadHref: attachmentFileUrl(item.storagePath, true) };
}

function typeTile(item: LibraryItem, name: string, iconClassName: string) {
  return <ResourceTypeIcon mime={mimeOf(item)} name={name} className={iconClassName} />;
}

function LibraryTile({ item, files }: { item: LibraryItem; files: readonly PreviewedResource[] }) {
  const tResources = useTranslations("Resources");
  const locale = useLocale();
  const { name, previewable, preview, downloadHref } = useFileActions(item, files);
  const tile = <ResourceTile icon={typeTile(item, name, "size-6")} label={tileExtension(name)} />;
  const items: ResourceCardItem[] = [
    ...(previewable
      ? [{ key: "open", label: tResources("preview"), icon: <HugeiconsIcon icon={ViewIcon} />, onSelect: preview }]
      : []),
    { key: "download", label: tResources("download"), icon: <HugeiconsIcon icon={Download01Icon} />, href: downloadHref, download: true },
  ];
  return (
    <li className="flex min-w-0 flex-col items-center gap-1.5">
      <ResourceCard
        name={name}
        detail={item.sizeBytes ? formatFileSize(item.sizeBytes, locale) : null}
        figure={item.type === "image" ? <ResourceThumbnail src={item.url} fallback={tile} /> : tile}
        items={items}
        menuLabel={tResources("actions")}
      />
      <Locations locations={item.locations} className="justify-center" />
    </li>
  );
}

function LibraryRow({ item, project, files }: {
  item: LibraryItem;
  project: { id: string; name: string; seed: string; iconUrl: string | null } | null;
  files: readonly PreviewedResource[];
}) {
  const tResources = useTranslations("Resources");
  const locale = useLocale();
  const { name, previewable, preview, downloadHref } = useFileActions(item, files);
  const added = new Date(item.createdAt).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" });
  const label = <TruncatedText text={name} className="text-sm font-medium" />;
  return (
    <li className="flex min-w-0 items-center gap-3 border-b border-border-subtle py-2 last:border-b-0">
      <span className="flex size-5 shrink-0 items-center justify-center">{typeTile(item, name, "size-5")}</span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        {previewable ? (
          <button type="button" onClick={preview} className="min-w-0 rounded-sm text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/50">
            {label}
          </button>
        ) : label}
        <Locations locations={item.locations} />
      </span>
      <span className="hidden w-40 shrink-0 text-xs app-desktop:block">
        {project && (
          <MentionChip
            type="project"
            id={project.id}
            label={project.name}
            avatarSeed={project.seed}
            iconUrl={project.iconUrl}
            className="mx-0 max-w-full overflow-hidden text-ellipsis"
          />
        )}
      </span>
      <span className="hidden w-24 shrink-0 text-right text-xs text-muted-foreground tabular-nums app-desktop:block">{added}</span>
      <span className="w-16 shrink-0 text-right text-xs text-muted-foreground tabular-nums">
        {item.sizeBytes ? formatFileSize(item.sizeBytes, locale) : ""}
      </span>
      <Button asChild size="icon-sm" variant="ghost" aria-label={tResources("download")}>
        <a href={downloadHref} download={name}>
          <HugeiconsIcon icon={Download01Icon} className="size-4" />
        </a>
      </Button>
    </li>
  );
}

/**
 * The attachment library (MIN-1044): every file the reader may see, with the
 * elements it is in. Read-only: a file is opened, downloaded or followed to
 * its place, and changed only there.
 */
export function LibraryView() {
  const t = useTranslations("Library");
  const tCommon = useTranslations("Common");
  const tCreation = useTranslations("Creation");
  const locale = useLocale();
  const projects = useOptionalProjects()?.projects ?? NONE;
  // The project list differs between the server render and the first client
  // render, which broke hydration: the filter built from it waits for it.
  const hydrated = useHydrated();
  const [type, setType] = useState<TypeFilter>("all");
  const [projectId, setProjectId] = useState("");
  const [view, setView] = useState<ViewMode>("grid");
  const [query, setQuery] = useState("");

  // The whole library is loaded once, page after page, and every filter then
  // applies here: choosing a project, a type or typing a search costs no
  // request. The server could filter too, but each change would read and
  // decode the files again.
  const library = useLibrary();
  const { items: allItems, hasMore, loadingMore, loadMore } = library;
  useEffect(() => {
    if (hasMore && !loadingMore) void loadMore();
  }, [hasMore, loadingMore, loadMore]);

  const projectById = useMemo(() => new Map(projects.map((project) => [project.id, {
    id: project.id, name: project.name, seed: projectOrbSeed(project), iconUrl: project.icon_url ?? null,
  }])), [projects]);
  const kindWord = useMemo<Partial<Record<LibraryLocation["kind"], string>>>(() => ({
    conversation: t("conversation"), feedback: t("feedback"), scratchpad: tCommon("mentionScratchpad"),
  }), [t, tCommon]);
  const items = useMemo(() => allItems.filter((item) => {
    if (type !== "all" && item.type !== type) return false;
    // A personal file belongs to no project: a project filter leaves it out.
    if (projectId && item.projectId !== projectId) return false;
    // A search reads what the card shows: the name, where the file is, its project.
    return matchesFilter(query, [
      item.name ?? t("image"),
      item.projectId ? projectById.get(item.projectId)?.name : null,
      ...item.locations.flatMap((location) => [location.label, kindWord[location.kind]]),
    ]);
  }), [allItems, type, projectId, query, projectById, kindWord, t]);
  const files = useMemo(
    () => items.flatMap((item) => previewedFile(item, item.name ?? t("image")) ?? []),
    [items, t],
  );

  // The pills resolve their own labels; the library only tells them which
  // project each target is in, so a click knows where to go.
  const references = useMemo(() => items.flatMap((item) => item.locations)
    .filter((location) => MENTION_KINDS.has(location.kind) && location.projectId)
    .map((location) => ({
      type: location.kind as MentionTargetType, id: location.id, projectId: location.projectId ?? undefined,
    })), [items]);
  const links = useMentionLinksFor({ issues: NONE, objectives: NONE, pages: NONE, references });

  const months = useMemo(() => {
    const format = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" });
    const groups: Array<{ key: string; label: string; items: LibraryItem[] }> = [];
    for (const item of items) {
      const date = new Date(item.createdAt);
      const key = `library-month-${date.getFullYear()}-${date.getMonth()}`;
      const last = groups.at(-1);
      if (last?.key === key) last.items.push(item);
      else {
        // French and Spanish write months in lower case; a title starts with a capital.
        const label = format.format(date);
        groups.push({ key, label: label.charAt(0).toLocaleUpperCase(locale) + label.slice(1), items: [item] });
      }
    }
    return groups;
  }, [items, locale]);

  // The month being read: the last one whose title has passed the top of the list.
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [activeMonth, setActiveMonth] = useState<string | null>(null);
  useEffect(() => {
    const root = scrollRef.current;
    if (!root || months.length < MIN_OUTLINE_MONTHS) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const line = root.getBoundingClientRect().top + MONTH_SCROLL_MARGIN * 3;
      let current = months[0].key;
      for (const month of months) {
        const top = document.getElementById(month.key)?.getBoundingClientRect().top;
        if (top !== undefined && top <= line) current = month.key;
      }
      setActiveMonth(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    root.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      root.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [months]);
  const goToMonth = useCallback((id: string) => {
    const root = scrollRef.current;
    const title = document.getElementById(id);
    if (!root || !title) return;
    const top = root.scrollTop + title.getBoundingClientRect().top - root.getBoundingClientRect().top - MONTH_SCROLL_MARGIN;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    root.scrollTo({ top, behavior: still ? "auto" : "smooth" });
  }, []);

  const filtered = type !== "all" || projectId !== "" || query.trim() !== "";
  const EmptyIcon = ({ className, style, ref }: SVGProps<SVGSVGElement>) => (
    <HugeiconsIcon icon={FolderLibraryIcon} ref={ref} className={className} style={style} />
  );

  return (
    <div className="flex h-full min-h-0">
      <SecondarySidebar
        title={t("title")}
        hiddenOnMobile
        filter={{
          value: query,
          onChange: setQuery,
          placeholder: t("searchPlaceholder"),
          clearLabel: tCommon("clearFilter"),
        }}
      >
        <SidebarNavRail
          label={t("title")}
          items={(["all", ...LIBRARY_FILE_TYPES] as const).map((value) => ({
            value, label: t(TYPE_LABEL[value]), icon: TYPE_ICON[value],
          }))}
          value={type}
          onValueChange={(value) => setType(value as TypeFilter)}
        />
      </SecondarySidebar>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <AppContentHeader contentClassName="justify-end gap-3">
          {hydrated && projects.length > 1 && (
            <Combobox
              variant="compact"
              className="min-w-0 shrink"
              aria-label={t("project")}
              value={projectId}
              onChange={setProjectId}
              defaultOption={{ label: t("allProjects") }}
              options={projects.map((project) => ({
                value: project.id,
                label: project.name,
                icon: <ProjectOrb seed={projectOrbSeed(project)} iconUrl={project.icon_url ?? null} className="size-4 rounded-[5px]" />,
              }))}
              searchPlaceholder={tCreation("searchProject")}
              emptyLabel={tCommon("noFilterMatch")}
            />
          )}
          <SegmentedControl<ViewMode>
            ariaLabel={t("view")}
            options={[{ value: "grid", label: t("viewGrid") }, { value: "list", label: t("viewList") }]}
            value={view}
            onChange={setView}
          />
        </AppContentHeader>

        <div className="relative flex min-h-0 flex-1 flex-col">
        <PageScroll ref={scrollRef}>
          <MentionLinksProvider value={links}>
            <div className="mx-auto box-content max-w-content px-4 py-6 app-desktop:px-6">
              {library.indexing && (
                <p className="mb-4 text-sm text-shimmer text-muted-foreground" role="status">{t("indexing")}</p>
              )}
              {library.loading ? (
                <div className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-x-3 gap-y-6">
                  {Array.from({ length: 12 }).map((_, index) => (
                    <Skeleton key={index} className="h-32 rounded-lg" />
                  ))}
                </div>
              ) : library.error ? (
                <EmptyScene icon={EmptyIcon} title={t("loadError")} />
              ) : items.length === 0 && !hasMore ? (
                <EmptyScene icon={EmptyIcon} title={filtered ? tCommon("noFilterMatch") : t("emptyTitle")} />
              ) : (
                months.map((month, index) => (
                  <section key={month.key} className={cn(index > 0 && "mt-8")}>
                    <h2 id={month.key} className="mb-4 text-xl font-semibold tracking-tight text-foreground">
                      {month.label}
                    </h2>
                    {view === "grid" ? (
                      <ul className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-x-3 gap-y-6">
                        {month.items.map((item) => <LibraryTile key={item.id} item={item} files={files} />)}
                      </ul>
                    ) : (
                      <ul className="flex flex-col">
                        {month.items.map((item) => (
                          <LibraryRow key={item.id} item={item} files={files}
                            project={item.projectId ? projectById.get(item.projectId) ?? null : null} />
                        ))}
                      </ul>
                    )}
                  </section>
                ))
              )}
              {loadingMore && (
                <div className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-x-3 gap-y-6">
                  {Array.from({ length: 6 }).map((_, index) => (
                    <Skeleton key={index} className="h-32 rounded-lg" />
                  ))}
                </div>
              )}
            </div>
          </MentionLinksProvider>
        </PageScroll>
        {months.length >= MIN_OUTLINE_MONTHS && (
          <FloatingOutline
            className="top-4"
            entries={months.map((month) => ({ id: month.key, text: month.label, level: 1 }))}
            activeId={activeMonth}
            onSelect={goToMonth}
            label={t("months")}
          />
        )}
        </div>
      </div>
    </div>
  );
}
