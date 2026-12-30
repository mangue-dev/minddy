// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { loadUsageStats, recordUsage } from "@/lib/command-palette/search/usage";
import { isPaletteRecordOnScreen, PALETTE_STORAGE_PREFIX, usePaletteVisit } from "./palette-visits";
import { ShareContext, type ShareViewer } from "./share-context";

let root: ReturnType<typeof createRoot>;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.useFakeTimers({ now: Date.UTC(2026, 11, 30) });
  localStorage.clear();
  root = createRoot(document.createElement("div"));
});

afterEach(async () => {
  await act(() => root.unmount());
  localStorage.clear();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function Issue({ id, opened }: { id: string | null; opened?: boolean }) {
  usePaletteVisit("issue", id, opened);
  return null;
}

const usage = () => Object.fromEntries(loadUsageStats(PALETTE_STORAGE_PREFIX));

it("records a record that comes on screen under its palette row, until it leaves", async () => {
  await act(() => root.render(<Issue id="a" />));
  expect(usage()).toEqual({ "issue-a": { count: 1, lastUsed: Date.now() } });
  expect(isPaletteRecordOnScreen("issue-a")).toBe(true);
  await act(() => root.render(<Issue id={null} />));
  expect(isPaletteRecordOnScreen("issue-a")).toBe(false);
});

it("counts a palette choice and the opening it leads to once, and a later return again", async () => {
  recordUsage(PALETTE_STORAGE_PREFIX, "issue-a");
  vi.advanceTimersByTime(800);
  await act(() => root.render(<Issue id="a" />));
  expect(usage()["issue-a"]).toEqual({ count: 1, lastUsed: Date.now() });
  await act(() => root.render(<Issue id={null} />));
  vi.advanceTimersByTime(60 * 60_000);
  await act(() => root.render(<Issue id="a" />));
  expect(usage()["issue-a"]).toEqual({ count: 2, lastUsed: Date.now() });
});

it("does not record what a page shows on its own", async () => {
  await act(() => root.render(<Issue id="a" opened={false} />));
  expect(usage()).toEqual({});
  expect(isPaletteRecordOnScreen("issue-a")).toBe(true);
});

it("records nothing for the guest of a shared link", async () => {
  const share: ShareViewer = { token: "t", projectId: "p", rootPageId: "", includeChildren: false, access: "read", guest: null };
  await act(() => root.render(<ShareContext.Provider value={share}><Issue id="a" /></ShareContext.Provider>));
  expect(usage()).toEqual({});
  expect(isPaletteRecordOnScreen("issue-a")).toBe(false);
});
