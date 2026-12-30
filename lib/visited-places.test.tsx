// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FORGET_MS, placeOf, rankedPlaces, useVisitedPlaces, withVisit } from "./visited-places";
import { useRecordVisitedPlace } from "./record-visited-place";

const NOW = Date.parse("2026-12-30T12:00:00Z");
const MINUTE = 60_000;
const DAY = 86_400_000;
const PROJECT = "10000000-0000-4000-8000-000000000001";
const PAGE = "20000000-0000-4000-8000-000000000001";
const BOARD = "/projects/10000000";

const visits = (...list: [key: string, at: number][]) =>
  list.reduce<string | null>((raw, [key, at]) => withVisit(raw, key, at), null);
const keys = (raw: string | null, now = NOW) => rankedPlaces(raw, now).map((place) => place.key);

describe("what counts as a place", () => {
  it("names one place the same way, whatever its address", () => {
    for (const href of [BOARD, `/projects/min-10000000?view=abcdef01`, `/projects/${PROJECT}?family=30000000`]) {
      expect(placeOf(href)?.key).toBe(BOARD);
    }
    expect(placeOf(`/projects/min-10000000/pages/${PAGE}#intro`)).toEqual(
      { kind: "page", project: "10000000", page: "20000000", key: `${BOARD}/pages/20000000` });
    expect(placeOf("/projects/min-10000000?objective=40000000")).toMatchObject({ kind: "objective", objective: "40000000" });
    expect(placeOf("/projects/min-10000000/triage")).toMatchObject({ kind: "section", section: "triage" });
    expect(placeOf("/all?view=cycle")?.key).toBe("/all");
  });

  it("leaves out Home, the inbox, the settings and the pages' own screens", () => {
    for (const href of ["/home", "/inbox", "/settings", "/admin",
      `${BOARD}/settings`, `${BOARD}/pages`, `${BOARD}/pages/trash`]) {
      expect(placeOf(href)).toBeNull();
    }
  });
});

describe("the order of the visited places", () => {
  it("puts the place visited most first, not the last one", () => {
    expect(keys(visits([BOARD, NOW - 3 * 60 * MINUTE], [BOARD, NOW - 2 * 60 * MINUTE], ["/all", NOW - MINUTE]))).toEqual([BOARD, "/all"]);
  });

  it("lets this week's habits pass those of last month", () => {
    const old = Array.from({ length: 6 }, (_, i): [string, number] => [BOARD, NOW - 28 * DAY + i * 60 * MINUTE]);
    expect(keys(visits(...old, ["/all", NOW - 60 * MINUTE]))).toEqual(["/all", BOARD]);
  });

  it("counts a quick return as the same visit", () => {
    const returns = Array.from({ length: 4 }, (_, i): [string, number] => ["/all", NOW - (4 - i) * MINUTE]);
    expect(keys(visits([BOARD, NOW - 3 * 60 * MINUTE], [BOARD, NOW - 2 * 60 * MINUTE], ...returns))).toEqual([BOARD, "/all"]);
  });

  it("offers Code review and Agents only to whoever keeps going back to them", () => {
    const agents = [3, 2, 1].map((hours): [string, number] => ["/agents", NOW - hours * 60 * MINUTE]);
    const review: [string, number][] = [["/pull-requests", NOW - 5 * 60 * MINUTE], ["/pull-requests", NOW - 4 * 60 * MINUTE]];
    expect(placeOf("/agents?session=40000000")?.key).toBe("/agents");
    expect(placeOf("/pull-requests?pr=40000000")?.key).toBe("/pull-requests");
    expect(keys(visits(...review, ...agents, ["/all", NOW - MINUTE]))).toEqual(["/agents", "/all"]);
    expect(keys(visits(...agents), NOW + 10 * DAY)).toEqual([]);
  });

  it("forgets a place left for a month, and survives an unreadable record", () => {
    expect(keys(visits([BOARD, NOW - FORGET_MS]))).toEqual([]);
    for (const raw of [null, "{", "null", "[]", JSON.stringify({ [BOARD]: 3, "/all": null })]) expect(keys(raw)).toEqual([]);
  });
});

describe("recording", () => {
  let root: ReturnType<typeof createRoot>;
  let seen: string[] = [];
  function Screen({ href }: { href: string | null }) {
    useRecordVisitedPlace(href);
    seen = useVisitedPlaces(NOW).map((place) => place.key);
    return null;
  }
  const show = (href: string | null) => act(async () => {
    root.render(<Screen href={href} />);
    // The recorder is loaded after the screen.
    await vi.dynamicImportSettled();
  });

  beforeEach(() => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    vi.useFakeTimers({ now: NOW });
    localStorage.clear();
    root = createRoot(document.createElement("div"));
  });
  afterEach(async () => {
    await act(() => root.unmount());
    localStorage.clear();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("notes the place on screen, tells Home, and notes no other address", async () => {
    await show("/home");
    expect(seen).toEqual([]);
    await show("/projects/min-10000000");
    expect(seen).toEqual([BOARD]);
    await show(null);
    expect(seen).toEqual([BOARD]);
  });

  it("notes nothing for a screen left before the recorder is loaded", async () => {
    await act(async () => {
      root.render(<Screen href="/all" />);
      await Promise.resolve();
      root.render(<Screen href={null} />);
    });
    await act(() => vi.dynamicImportSettled());
    expect(seen).toEqual([]);
  });

  it("keeps a long stay a single visit", async () => {
    await show("/all");
    await act(() => vi.advanceTimersByTime(60 * MINUTE));
    const { "/all": visit } = JSON.parse(localStorage.getItem("minddy-visited-places")!) as Record<string, { score: number; at: number }>;
    expect(visit.score).toBeLessThanOrEqual(1);
    expect(visit.at).toBe(NOW + 60 * MINUTE);
  });
});
