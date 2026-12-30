"use client";

import { useMemo, useSyncExternalStore } from "react";
import { rawAppTabRoute } from "./app-tab-location";
import { isShortCode, isUuid, projectSegmentCode, shortCode } from "./app-urls";

/**
 * The places this device goes back to, which Home puts first: boards, pages,
 * databases, an objective's issues and a project's screens. Issues, pull
 * requests and conversations are work done in a place, not places: the last
 * two count for Code review and Agents.
 *
 * Only addresses made of short codes, scores and dates are kept, never a
 * title: names are encrypted at rest, and Home reads them again from the
 * account.
 */
export type PlaceSection = "objectives" | "feedback" | "triage" | "routines";
export type Place = { key: string } & (
  | { kind: "my_issues" }
  | { kind: "library" }
  | { kind: "code_review" }
  | { kind: "agents" }
  | { kind: "board"; project: string }
  | { kind: "section"; project: string; section: PlaceSection }
  | { kind: "objective"; project: string; objective: string }
  /** A document or a database: only the account tells them apart. */
  | { kind: "page"; project: string; page: string }
);

const KEY = "minddy-visited-places";
const SECTIONS: ReadonlySet<string> = new Set<PlaceSection>(["objectives", "feedback", "triage", "routines"]);
/** A visit counts for half as much after this long, so that habits of last month give way to those of this week. */
const HALF_LIFE_MS = 7 * 86_400_000;
/** A place not seen for this long is no longer a habit. */
export const FORGET_MS = 30 * 86_400_000;
/** Coming back this soon is still the same visit. */
const SAME_VISIT_MS = 5 * 60_000;
/** A visit goes on while the place stays on screen: its time is written again this often. */
const REFRESH_MS = 60_000;
const MAX_PLACES = 100;
/**
 * Code review and Agents are always in the rail, one click away: they are
 * places only for someone who keeps going back to them, from the third recent
 * visit on.
 */
const RAIL_SCORE = 2;
const isRailPlace = (place: Place) => place.kind === "code_review" || place.kind === "agents";

/** Visits, each worth half as much every week, as of `at`. */
type Visits = Record<string, { score: number; at: number }>;

const code = (ref: string) => (isUuid(ref) ? shortCode(ref) : ref.toLowerCase());

/** The place an address shows, or null when it is not one. */
export function placeOf(href: string): Place | null {
  const route = rawAppTabRoute(href);
  if (route.section === "all") return { kind: "my_issues", key: "/all" };
  if (route.section === "library") return { kind: "library", key: "/library" };
  if (route.section === "pull-requests") return { kind: "code_review", key: "/pull-requests" };
  if (route.section === "agents") return { kind: "agents", key: "/agents" };
  if (!route.projectId) return null;
  const project = code(projectSegmentCode(route.projectId));
  const base = `/projects/${project}`;
  if (route.section === "tickets") {
    if (!route.objectiveId) return { kind: "board", project, key: base };
    const objective = code(route.objectiveId);
    return { kind: "objective", project, objective, key: `${base}?objective=${objective}` };
  }
  if (route.section === "pages") {
    // `trash`, and the bare section, which opens the page last read.
    if (!route.pageId || !(isUuid(route.pageId) || isShortCode(route.pageId))) return null;
    const page = code(route.pageId);
    return { kind: "page", project, page, key: `${base}/pages/${page}` };
  }
  return SECTIONS.has(route.section)
    ? { kind: "section", project, section: route.section as PlaceSection, key: `${base}/${route.section}` }
    : null;
}

function parseVisits(raw: string | null): Visits {
  try {
    const value = JSON.parse(raw ?? "{}") as Visits | null;
    return Object.fromEntries(Object.entries(value ?? {}).filter(([, visit]) =>
      Number.isFinite(visit?.score) && Number.isFinite(visit?.at)));
  } catch {
    return {};
  }
}

const scoreAt = ({ score, at }: { score: number; at: number }, now: number) =>
  score * 0.5 ** (Math.max(0, now - at) / HALF_LIFE_MS);

/** The stored visits once `key` is on screen at `now`. */
export function withVisit(raw: string | null, key: string, now: number): string {
  const visits = parseVisits(raw);
  const known = visits[key];
  const again = known !== undefined && now - known.at < SAME_VISIT_MS;
  visits[key] = { score: (known ? scoreAt(known, now) : 0) + (again ? 0 : 1), at: now };
  return JSON.stringify(Object.fromEntries(
    Object.entries(visits)
      .filter(([, visit]) => now - visit.at < FORGET_MS)
      .sort((a, b) => b[1].at - a[1].at)
      .slice(0, MAX_PLACES),
  ));
}

/** The places visited, the most and the most recently visited first. */
export function rankedPlaces(raw: string | null, now: number): Place[] {
  return Object.entries(parseVisits(raw))
    .filter(([, visit]) => now - visit.at < FORGET_MS)
    .sort((a, b) => scoreAt(b[1], now) - scoreAt(a[1], now) || b[1].at - a[1].at)
    .flatMap(([key, visit]) => {
      const place = placeOf(key);
      return place && (!isRailPlace(place) || scoreAt(visit, now) > RAIL_SCORE) ? [place] : [];
    });
}

const listeners = new Set<() => void>();

function read(): string | null {
  try { return localStorage.getItem(KEY); } catch { return null; }
}

/**
 * Notes the place at `href` until the returned function is called. Any other
 * address notes nothing. Screens go through `useRecordVisitedPlace`
 * (lib/record-visited-place.ts), which loads this module after the page.
 */
export function recordVisitedPlace(href: string): () => void {
  const key = placeOf(href)?.key;
  if (!key) return () => {};
  const note = () => {
    if (document.visibilityState !== "visible") return;
    try { localStorage.setItem(KEY, withVisit(read(), key, Date.now())); } catch { /* Private mode: nothing to go back to. */ }
    for (const listener of listeners) listener();
  };
  note();
  const timer = setInterval(note, REFRESH_MS);
  return () => clearInterval(timer);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function useVisitedPlaces(now: number): Place[] {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  return useMemo(() => rankedPlaces(raw, now), [raw, now]);
}
