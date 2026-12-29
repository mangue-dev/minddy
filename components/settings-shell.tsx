"use client";

import { projectPath } from "@/lib/app-urls";
import {
  Suspense,
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useReducedMotion } from "framer-motion";
import { useQueryClient, type FetchQueryOptions } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { AppIcon } from "@/components/icon";
import { trackEvent } from "@/lib/analytics";
import { AppContentHeader } from "@/components/app-content-header";
import { CollectionSidebar, type SidebarBrowseTarget } from "@/components/secondary-sidebar";
import { AppTabRouteBoundary, useAppTabRoute } from "@/lib/app-tab-route-context";
import { useMobileCollectionState } from "@/lib/mobile-collection-state";
import { SidebarNavRail } from "@/components/sidebar-nav-rail";
import { matchesFilter } from "@/components/sidebar-filter-field";
import { PageScroll } from "@/components/page-scroll";
import { projectIdFromPath } from "@/lib/project-id-from-path";
import {
  SETTINGS_SECTION_PARAM,
  settingsSectionAnchor,
  settingsSectionHref,
  useSettingsSections,
  type SettingsSection,
  type SettingsSectionId,
} from "@/lib/settings-sections";
import { beginPendingNavigation } from "@/lib/pending-navigation";
import { takeSettingsSectionFocus } from "@/lib/settings-section-focus";
import { warmQueries } from "@/lib/warm-queries";

export type SettingsTab = {
  value: string;
  label: string;
  icon?: AppIcon;
  hidden?: boolean;
  /** Caution mark on the tab — a setting is incomplete. The chain
      is what the hover says and what a screen reader reads: the point alone
      would teach nothing to those who do not see it. */
  indicator?: string;
  content: ReactNode;
};

type SettingsShellProps = {
  browse?: SidebarBrowseTarget;
  title: string;
  defaultTab: string;
  tabs: SettingsTab[];
  /** Former `?tab=` values mapped to the tab that now holds their cards. */
  tabAliases?: Readonly<Record<string, string>>;
  /** What a tab reads to show its cards: run behind the open tab, and at once
      when the tab's row is reached. */
  tabReads?: (tab: string) => FetchQueryOptions<unknown>[];
  /**
   * “Filter the 18 settings…”. A FUNCTION, not a string: the namespace
   * differs (account / project) so the translation comes from the page, but the
   * number — that of the sections actually searchable here, after the rights and
   * hidden tabs — is only known to the shell.
   */
  filterPlaceholder: (count: number) => string;
  /**
   * Who is looking at the screen, for the reserved sections: “Sensitive zone” and
   * "Leave project" live in the SAME tab and exclude each other
   * the other. Without this response, the research would suggest to the non-owner
   * a map that he will never have before his eyes - and his anchor would never be
   * found, so the unroll would wait five seconds in a vacuum. Omitted for
   * account settings, where no section is conditional.
   */
  audience?: "owner" | "member";
};

/** The width of the column of cards, the SAME on both sides (MIN-167). THE
    account took in 880 px and the project in 1080: two screens which share a
    shell and do not have the same width, it is already "each tab has a different look
    different ". Since the tab rail came out in the sidebar
    secondary, it is `max-w-content` — the page content width every centred
    page shares (MIN-983). */
const SETTINGS_MAX_WIDTH = "max-w-content";

/** The head start of the open tab's reads over those of the other tabs. */
const WARM_DELAY_MS = 150;
/** The time the ring lasts: that of placing the eye, no more. */
const FOCUS_HIGHLIGHT_MS = 2000;
/** Beyond that, the requested section will not arrive (tab without it, rights which do not
 * do not return it, request in failure): we stop watching for it. */
const FOCUS_WAIT_MS = 5000;

/**
 * Scroll to the requested card and highlight it (MIN — search for
 * settings in ⌘K).
 *
 * It almost never exists in the frame where the URL arrives: the tab comes from
 * change, and most sections are waiting for a request (members, filing
 * linked, board settings). Hence the watch rather than a single test - without it,
 * every other section received nothing and the user landed at the top
 * of the tab, looking for what he had just named.
 */
function useSectionFocus(
  target: { id: SettingsSectionId; nonce: number } | null,
  reduceMotion: boolean,
) {
  useEffect(() => {
    if (!target) return;
    const domId = settingsSectionAnchor(target.id);
    const deadline = Date.now() + FOCUS_WAIT_MS;
    let frame = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let marked: HTMLElement | null = null;

    const look = () => {
      const el = document.getElementById(domId);
      if (!el) {
        if (Date.now() < deadline) frame = requestAnimationFrame(look);
        return;
      }
      el.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "center",
      });
      el.setAttribute("data-settings-focus", "");
      marked = el;
      timer = setTimeout(
        () => el.removeAttribute("data-settings-focus"),
        FOCUS_HIGHLIGHT_MS,
      );
    };
    frame = requestAnimationFrame(look);

    return () => {
      cancelAnimationFrame(frame);
      if (timer) clearTimeout(timer);
      marked?.removeAttribute("data-settings-focus");
    };
  }, [target, reduceMotion]);
}

/**
 * The settings screen, shared by the account (/settings) and a project
 * (/projects/<id>/settings). The miter rail is a SECONDARY SIDEBAR: it
 * leaves the content column for the navigation column, full height, at
 * left of the header — the same place and the same grammar as the sorting list,
 * returns, pull requests and agent sessions. The screen title
 * is the title line of this bar; it is therefore no longer written above the
 * maps, where it duplicated the breadcrumbs.
 *
 * The active tab is controlled by `?tab=`: the tabs are shareable and
 * survive reloading; choosing the default tab removes the setting
 * to keep the URL clean.
 */
export function SettingsShell({
  title,
  defaultTab,
  tabs,
  tabAliases,
  tabReads,
  audience,
  filterPlaceholder,
  browse,
}: SettingsShellProps) {
  return (
    // The route boundary may read `useSearchParams`, which needs a Suspense
    // boundary so the route can still be statically prerendered.
    <Suspense fallback={<div className="min-h-64" />}><AppTabRouteBoundary>
      <SettingsTabs
        browse={browse}
        title={title}
        defaultTab={defaultTab}
        tabs={tabs}
        tabAliases={tabAliases}
        tabReads={tabReads}
        audience={audience}
        filterPlaceholder={filterPlaceholder}
      />
    </AppTabRouteBoundary></Suspense>
  );
}

function SettingsTabs({
  title,
  defaultTab,
  tabs,
  tabAliases,
  tabReads,
  audience,
  filterPlaceholder,
  browse,
}: SettingsShellProps) {
  const tCommon = useTranslations("Common");
  const router = useRouter();
  const livePathname = usePathname();
  // The tab host draws this screen before the router commits its address
  // (MIN-1414): until then the live location is still the page being left.
  const { pathname, searchParams } = useAppTabRoute();
  const committed = livePathname === pathname;
  const reduceMotion = useReducedMotion();

  const visibleTabs = useMemo(() => tabs.filter((t) => !t.hidden), [tabs]);
  const validValues = useMemo(
    () => new Set(visibleTabs.map((t) => t.value)),
    [visibleTabs],
  );

  const rawTabParam = searchParams.get("tab");
  const tabParam = (rawTabParam && tabAliases?.[rawTabParam]) || rawTabParam;
  const fallback = validValues.has(defaultTab)
    ? defaultTab
    : (visibleTabs[0]?.value ?? defaultTab);
  const activeTab = tabParam && validValues.has(tabParam) ? tabParam : fallback;


  const replaceRoute = useCallback(
    (href: string) => {
      if (!browse && !committed) {
        // Replacing now would take the history entry of the page being left:
        // this navigation supersedes the one that has not committed yet.
        beginPendingNavigation(href);
        router.push(href, { scroll: false });
        return;
      }
      router.replace(href, { scroll: false });
    },
    [browse, committed, router],
  );
  // A query change on the screen already shown needs no server round trip:
  // Next's patched history keeps `useSearchParams` in sync, so the tab flips
  // immediately. The state must not be Next's own (`window.history.state`):
  // Next takes such a write for its internal one and leaves the router as it
  // was. The retained `browse` route is not the live URL and keeps the router.
  const replaceQuery = useCallback(
    (href: string) => {
      if (!browse && window.location.pathname === pathname) {
        window.history.replaceState(null, "", href + window.location.hash);
        return;
      }
      replaceRoute(href);
    },
    [browse, pathname, replaceRoute],
  );

  const setActiveTab = useCallback(
    (value: string) => {
      // Two screens share this shell: account settings (/settings) and
      // those of a project (/projects/<id>/settings). The path distinguishes them.
      trackEvent("settings_tab_switched", {
        scope: pathname.startsWith("/projects/") ? "project" : "account",
        tab: value,
      });
      const params = new URLSearchParams(searchParams.toString());
      if (value === fallback) {
        params.delete("tab");
      } else {
        params.set("tab", value);
      }
      replaceQuery(`${pathname}${params.toString() ? `?${params}` : ""}`);
    },
    [fallback, pathname, replaceQuery, searchParams],
  );

  // Fresh data is left alone: `prefetchQuery` honors the cache's age.
  const queryClient = useQueryClient();
  const warmTab = (value: string) => {
    for (const read of tabReads?.(value) ?? []) void queryClient.prefetchQuery(read);
  };
  // Every other tab is read behind the open one, so that none waits for the
  // server at the click, touch screens included. The open tab goes first: its
  // own reads have WARM_DELAY_MS to leave.
  const otherReads = useEffectEvent(() =>
    visibleTabs.filter((tab) => tab.value !== activeTab).flatMap((tab) => tabReads?.(tab.value) ?? []));
  const tabNames = visibleTabs.map((tab) => tab.value).join();
  useEffect(() => {
    if (browse) return;
    let stop: (() => void) | undefined;
    const timer = setTimeout(() => { stop = warmQueries(queryClient, otherReads()); }, WARM_DELAY_MS);
    return () => { clearTimeout(timer); stop?.(); };
  }, [browse, pathname, tabNames, queryClient]);

  // `?section=`: the palette does not just open the right tab, it
  // name the card. The parameter is CONSUMED as soon as it is read — copied as it stands
  // local then removed from the URL. Without this removal, changing tab carries it around
  // (setActiveTab copies the query) and a reload would replay the highlighting
  // from a section that we no longer look for.
  const sectionParam = searchParams.get(SETTINGS_SECTION_PARAM);
  const [focus, setFocus] = useState<{
    id: SettingsSectionId;
    nonce: number;
  } | null>(null);

  // A tab opened from the ⌘T palette arrives without `?section=` (tabs do
  // not persist it) but with the section queued: take it once on mount.
  useEffect(() => {
    if (browse) return;
    const queued = takeSettingsSectionFocus();
    if (!queued) return;
    setFocus((prev) => ({
      id: queued as SettingsSectionId,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
  }, [browse]);
  const consumed = useRef<string | null>(null);
  const removed = useRef<string | null>(null);

  useEffect(() => {
    if (!sectionParam) {
      consumed.current = null;
      removed.current = null;
      return;
    }
    if (consumed.current !== sectionParam) {
      consumed.current = sectionParam;
      // The counter, and not the id alone: requesting the same section TWICE must
      // re-roll it, but its id has not changed.
      setFocus((prev) => ({
        id: sectionParam as SettingsSectionId,
        nonce: (prev?.nonce ?? 0) + 1,
      }));
    }
    // The card shows at once; the address is cleaned once it is this screen's.
    if (!committed || removed.current === sectionParam) return;
    removed.current = sectionParam;
    const params = new URLSearchParams(searchParams.toString());
    params.delete(SETTINGS_SECTION_PARAM);
    // `?section=` arrives with a navigation (palette, notification): a raw
    // history write could race it into a full reload, so this keeps the router.
    router.replace(`${pathname}${params.toString() ? `?${params}` : ""}`, { scroll: false });
  }, [sectionParam, searchParams, pathname, router, committed]);

  useSectionFocus(focus, !!reduceMotion);

  // Section search uses the same catalog as the command palette.
  // The miter rail answers "where is it?" ", but what we type is the name of
  // the CARD: “pace”, “sensitive zone”, “act on your behalf” — none of
  // these words is not a tab. The ⌘K palette already knows how to find them; the column
  // replays exactly the same path, with the same catalog and the same URL
  // (right tab, unrolled anchor, highlighted map) — cf. settingsSectionHref.
  const [query, setQuery] = useMobileCollectionState(pathname, "query", "");
  const allSections = useSettingsSections();
  const scope = pathname.startsWith("/projects/") ? "project" : "account";
  const projectId = projectIdFromPath(pathname);
  // What this screen can offer: its scope, the rights of who watches, and
  // the tabs actually mounted. A hidden tab (rights, plan) has no
  // returned cards — sending someone there would land them on the tab by
  // fault, without anything, and the unfolding would wait five seconds for an absent anchor.
  const searchable = useMemo(
    () =>
      allSections.filter(
        (s) =>
          s.scope === scope &&
          (!s.audience || s.audience === audience) &&
          validValues.has(s.tab),
      ),
    [allSections, scope, audience, validValues],
  );
  const matches = useMemo(() => {
    if (!query.trim()) return [];
    // The keywords in the catalog carry BOTH languages: “security” is
    // found from an English screen, and “security” from a French one.
    return searchable.filter((s) =>
      matchesFilter(query, [
        s.title,
        s.tabLabel,
        ...(s.parentTitle ? [s.parentTitle] : []),
        ...s.keywords,
      ]),
    );
  }, [query, searchable]);

  const openSection = useCallback(
    (section: SettingsSection) => {
      setQuery("");
      // `replace` and not `push`: we are already on the screen, only the destination
      // internal change — like a tab change, which does not stack either.
      replaceRoute(settingsSectionHref(section, projectId ?? undefined));
    },
    [replaceRoute, projectId, setQuery],
  );

  const sidebar = (
      <CollectionSidebar
        browse={browse}
        title={title}
        hiddenOnMobile
        filter={{
          value: query,
          onChange: setQuery,
          placeholder: filterPlaceholder(searchable.length),
          clearLabel: tCommon("clearFilter"),
        }}
      >
        {/* Research in progress REPLACES the rail: these are two answers to the
            same question — where to go — and stacking them would make a column of two
            lists. The rail returns as soon as the field is emptied. */}
        {query.trim() ? (
          matches.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-muted-foreground">
              {tCommon("noFilterMatch")}
            </p>
          ) : (
            <ul className="flex flex-col gap-1 pt-2 pb-4">
              {matches.map((section) => {
                const Icon = section.icon;
                return (
                  <li key={section.id}>
                    <button
                      type="button"
                      data-sidebar-filter-result
                      data-navigation-href={settingsSectionHref(section, projectId ?? undefined)}
                      onClick={() => openSection(section)}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left outline-none transition-colors hover:bg-muted/60 focus-visible:bg-muted/60"
                    >
                      <AppIcon icon={Icon} className="size-4 shrink-0 text-muted-foreground" />
                      <span className="min-w-0 flex-1 truncate text-sm">
                        {section.title}
                      </span>
                      {/* Where it lives, in dim context: the card for a single
                          setting, the tab for a card. */}
                      <span className="max-w-[45%] shrink-0 truncate text-xs text-muted-foreground">
                        {section.parentTitle ?? section.tabLabel}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )
        ) : (
          /* Cards of ours, and not the `Tabs` primitive: the selection is
             drawn by a pellet that SLIDES, that the indicator of the
             library lined with a lined capsule. See SidebarNavRail. */
          <SidebarNavRail
            label={title}
            items={visibleTabs}
            value={activeTab}
            onValueChange={setActiveTab}
            onIntent={warmTab}
            hrefForValue={(value) => {
              const base = projectId ? projectPath(projectId, "settings") : "/settings";
              return value === defaultTab ? base : `${base}?tab=${encodeURIComponent(value)}`;
            }}
          />
        )}
      </CollectionSidebar>
  );
  if (browse) return sidebar;

  return (
    // The ROW of the screen: the rail leaves in the secondary sidebar (by
    // gate, in the chassis) and the cards remain on the right.
    <div className="flex h-full min-h-0">
      {sidebar}

      <div
        className="flex min-h-0 min-w-0 flex-1 flex-col"
      >
        {/* Navigation already names the active tab; keep the shared spacing.
            The screen's name heads <main> for headings navigation (WCAG
            1.3.1, 2.4.6): the rail's title sits in the secondary sidebar. */}
        <AppContentHeader mobileTitle={visibleTabs.find((tab) => tab.value === activeTab)?.label ?? title} />
        <h1 className="sr-only">
          {[title, visibleTabs.find((tab) => tab.value === activeTab)?.label].filter(Boolean).join(", ")}
        </h1>

        <PageScroll className="px-4 pt-1 pb-8 app-desktop:px-6 app-desktop:pt-6">
          <div className={cn("mx-auto flex flex-col gap-4", SETTINGS_MAX_WIDTH)}>
            {/* Only the open tab is mounted — that's already what it did
                `TabsContent`, which dismantles the others. The key forces a
                reassembly at each change: a panel must not inherit from
                the state of its neighbor.

                Spacing lives BETWEEN the cards: each group carries its
                own frame, a `space-y-10` (which separated blocks without borders)
                would leave gaps. The gap between groups is generous
                (`gap-8`, MIN-593): each card reads as its own section. */}
            <div key={activeTab} className="flex flex-col gap-8">
              {visibleTabs.find((tab) => tab.value === activeTab)?.content}
            </div>
          </div>
        </PageScroll>
      </div>
    </div>
  );
}
