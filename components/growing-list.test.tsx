// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GROWING_LIST_BATCH, GrowingListEnd, useGrowingLimit } from "@/components/growing-list";

let root: Root;
let reachEnd: (() => void) | null = null;

function List({ query, total }: { query: string; total: number }) {
  const { limit, grow } = useGrowingLimit(query);
  return createElement("div", null,
    createElement("output", null, Math.min(limit, total)),
    limit < total && createElement(GrowingListEnd, { key: limit, onNear: grow }));
}

const render = (query: string, total = 150) => act(async () => root.render(createElement(List, { query, total })));
const shown = () => Number(document.querySelector("output")!.textContent);

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("IntersectionObserver", class {
    constructor(private notify: (entries: { isIntersecting: boolean }[]) => void) {}
    observe() { reachEnd = () => this.notify([{ isIntersecting: true }]); }
    disconnect() { reachEnd = null; }
  });
  root = createRoot(document.body.appendChild(document.createElement("div")));
});

afterEach(async () => {
  await act(async () => root.unmount());
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

it("adds a batch each time the end comes near, until every row is mounted", async () => {
  await render("");
  expect(shown()).toBe(GROWING_LIST_BATCH);
  await act(async () => reachEnd!());
  expect(shown()).toBe(2 * GROWING_LIST_BATCH);
  await act(async () => reachEnd!());
  expect(shown()).toBe(150);
  expect(reachEnd).toBeNull();
});

it("starts over from the first batch on a new query", async () => {
  await render("");
  await act(async () => reachEnd!());
  await render("release");
  expect(shown()).toBe(GROWING_LIST_BATCH);
});
