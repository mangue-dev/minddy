import type { AppTabRouteSnapshot } from "./app-tab-route-context";
import { appTabDestinationKey } from "./app-tab-location";

/**
 * Maximum view count, Home included. It matches the restored-tab preparation
 * horizon (RESTORED_TAB_PREPARATION_LIMIT), so cycling through a typical
 * restored window reveals views instead of remounting them; with six, a
 * ten-tab rotation evicted on every switch.
 *
 * The weighted budget still bounds what stays mounted. One unit is about 200
 * mounted board cards, one small Page document with its editor, or 200
 * mounted PR diff files; large Pages cost two.
 */
export const RETAINED_APP_VIEW_LIMIT = 10;
export const RETAINED_APP_VIEW_BUDGET = 10;
/** The earlier capacity, used once the JS heap passes half of its limit. */
export const RETAINED_APP_VIEW_HEAP_BUDGET = 6;
/** The last resort, past 70% of the heap limit. */
export const RETAINED_APP_VIEW_PRESSURED_BUDGET = 3;

/** Weighted budget for the current heap. Browsers without `performance.memory` keep the full budget. */
export function retainedAppViewBudget(memory?: { usedJSHeapSize: number; jsHeapSizeLimit: number }): number {
  if (!memory || !(memory.jsHeapSizeLimit > 0)) return RETAINED_APP_VIEW_BUDGET;
  const used = memory.usedJSHeapSize / memory.jsHeapSizeLimit;
  if (used > 0.7) return RETAINED_APP_VIEW_PRESSURED_BUDGET;
  return used > 0.5 ? RETAINED_APP_VIEW_HEAP_BUDGET : RETAINED_APP_VIEW_BUDGET;
}
export interface RetainedAppView {
  key: string;
  tabId: string | null;
  kind: "home" | "global-board" | "project-board" | "pages" | "pull-requests" | "agents" | "feedback" | "triage" | "routines" | "objectives";
  route: AppTabRouteSnapshot;
  /** Published selection may outlive a consumed ?view= URL instruction. */
  href?: string;
}
export interface RetainedViewPolicy {
  budget: number;
  limit: number;
  /** Recent committed visits, independent of whether a view was evicted. */
  visits: readonly string[];
  cost: (view: RetainedAppView) => number;
  href?: string;
}

export function retainedAppViewKind(pathname: string): RetainedAppView["kind"] | null {
  if (pathname === "/all") return "global-board";
  if (/^\/projects\/[^/]+$/.test(pathname)) return "project-board";
  if (pathname === "/pull-requests") return "pull-requests";
  if (pathname === "/agents") return "agents";
  const section = pathname.match(/^\/projects\/[^/]+\/(pages(?:\/[^/]+)?|feedback|triage|objectives|routines)$/)?.[1]?.split("/")[0];
  return (section as RetainedAppView["kind"] | undefined) ?? null;
}

/** Settings screens, drawn by the tab host while they are open and never retained. */
export type HostedSettingsKind = "settings" | "projectSettings";

export function hostedSettingsKind(pathname: string): HostedSettingsKind | null {
  if (pathname === "/settings") return "settings";
  return /^\/projects\/[^/]+\/settings$/.test(pathname) ? "projectSettings" : null;
}

export function isRetainedDestination(views: readonly RetainedAppView[], tabId: string | null, href: string): boolean {
  const destination = appTabDestinationKey(href);
  return destination !== null && views.some((view) => view.tabId === tabId &&
    destination === appTabDestinationKey(view.href ?? `${view.route.pathname}?${view.route.search}`));
}

export function retainAppView(
  previous: RetainedAppView[],
  route: AppTabRouteSnapshot,
  tabId: string | null,
  openTabs: Set<string>,
  policy?: RetainedViewPolicy,
): RetainedAppView[] {
  const retained = previous.filter((view) => view.tabId === null || openTabs.has(view.tabId));
  const kind = retainedAppViewKind(route.pathname);
  if (!kind) return retained.length === previous.length ? previous : retained;
  const existing = retained.find((view) => (view.route.pathname === route.pathname || (kind === "pages" && view.kind === kind && view.route.projectSegment === route.projectSegment)) && (view.tabId === tabId || view.tabId === null));
  const activeRoute = existing && existing.route.pathname === route.pathname && existing.route.search === route.search ? existing.route : route;
  // An unchanged active view keeps its identity, so memoized hosts and
  // view-keyed effects do not replay for an unrelated recomputation.
  const active: RetainedAppView = existing && existing.tabId === tabId && existing.kind === kind &&
    existing.href === policy?.href && existing.route === activeRoute ? existing : {
      key: existing?.key ?? `${tabId ?? "startup"}:${route.pathname}`,
      tabId,
      kind,
      href: policy?.href,
      route: activeRoute,
    };
  const candidates = retained.filter((view) => view.key !== active.key);
  const estimate = policy?.cost ?? ((view: RetainedAppView) => view.kind === "global-board" ? 3 : 1);
  // Costs may inspect retained DOM: measure each view once per call.
  const costs = new Map<string, number>();
  const cost = (view: RetainedAppView) => {
    let value = costs.get(view.key);
    if (value === undefined) costs.set(view.key, value = estimate(view));
    return value;
  };
  const visits = policy?.visits ?? [];
  // The same bounded weight estimates reconstruction work as well as retained
  // DOM cost. Frequency alone can evict an expensive frequent board in favor
  // of several cheap views, repeatedly paying its full mount cost.
  const scores = new Map(candidates.map((view) => [view.key, Math.max(1, cost(view)) * visits.reduce((sum, id, index) =>
    sum + (id === view.tabId ? (index + 1) / visits.length : 0), 0)]));
  const score = (view: RetainedAppView) => scores.get(view.key)!;
  // Stable recency breaks equal-frequency ties. Always reserve the active view,
  // even if that single view exceeds the budget; speculation never displaces it.
  candidates.sort((a, b) => score(b) - score(a) || retained.indexOf(b) - retained.indexOf(a));
  let remaining = Math.max(0, (policy?.budget ?? RETAINED_APP_VIEW_BUDGET) - cost(active));
  const selected: RetainedAppView[] = [];
  for (const view of candidates) {
    const weight = Math.max(1, cost(view));
    if (selected.length + 1 >= (policy?.limit ?? RETAINED_APP_VIEW_LIMIT) || weight > remaining) continue;
    selected.push(view);
    remaining -= weight;
  }
  const next = [...retained.filter((view) => selected.includes(view)), active];
  return next.length === previous.length && next.every((view, index) => view === previous[index]) ? previous : next;
}
