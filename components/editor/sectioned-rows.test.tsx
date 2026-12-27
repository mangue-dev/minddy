// @vitest-environment jsdom
import { act, createElement, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MentionSuggestions, sectionedMentions, type MentionOption } from "@/components/mention-suggest";

const translate = vi.hoisted(() => (key: string) => key);
vi.mock("next-intl", () => ({ useTranslations: () => translate, useLocale: () => "en" }));

const VIEWPORT = 224;
const ROW = 32;

let root: Root;
let host: HTMLElement;
let setIndex: (index: number) => void;

const listbox = () => host.querySelector<HTMLElement>("[role=listbox]")!;
const rows = () => [...host.querySelectorAll<HTMLElement>("[role=option]")];
const selected = () => host.querySelector('[role=option][aria-selected="true"]');

function options(issues: number): MentionOption[] {
  return sectionedMentions([
    { type: "member", id: "u1", label: "Camille Roy" },
    ...Array.from({ length: issues }, (_, i) => ({ type: "issue" as const, id: `i${i}`, label: `MIN-${i}` })),
    { type: "pull_request", id: "p1", label: "#12" },
  ]).ordered;
}

function Menu({ list }: { list: MentionOption[] }) {
  const [activeIndex, setActive] = useState(0);
  setIndex = setActive;
  return createElement(MentionSuggestions, {
    options: list, activeIndex, onPick: vi.fn(), onHover: setActive, onClose: vi.fn(),
  });
}

const open = (issues: number) => act(async () => root.render(createElement(Menu, { list: options(issues) })));

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  // The geometry jsdom lacks: a fixed viewport over rows of one height.
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (this: HTMLElement) {
    return this.getAttribute("role") === "listbox" ? VIEWPORT : ROW;
  });
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(256);
  vi.spyOn(Element.prototype, "clientHeight", "get").mockImplementation(function (this: Element) {
    return this.getAttribute("role") === "listbox" ? VIEWPORT : 0;
  });
  vi.spyOn(Element.prototype, "scrollHeight", "get").mockImplementation(function (this: Element) {
    return Number.parseFloat(this.querySelector<HTMLElement>("[data-windowed-rows]")?.style.height ?? "0");
  });
  HTMLElement.prototype.scrollIntoView = vi.fn();
  HTMLElement.prototype.scrollTo = function (this: HTMLElement, target?: ScrollToOptions | number) {
    if (typeof target === "object") this.scrollTop = target.top ?? this.scrollTop;
    this.dispatchEvent(new Event("scroll"));
  } as typeof HTMLElement.prototype.scrollTo;
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("mounts only the rows on screen of a list of thousands", async () => {
  await open(4000);
  expect(rows().length).toBeLessThan(30);
  expect(rows()[0].textContent).toBe("Camille Roy");
  expect(rows()[0].getAttribute("aria-setsize")).toBe("4002");
  // The scroller keeps the height of the whole list.
  expect(listbox().scrollHeight).toBeGreaterThan(4000 * ROW);
});

it("reaches the last row from the first, and comes back", async () => {
  await open(4000);
  await act(async () => setIndex(4001));
  expect(selected()?.textContent).toBe("#12");
  expect(selected()?.getAttribute("aria-posinset")).toBe("4002");
  expect(rows().length).toBeLessThan(30);
  await act(async () => setIndex(2000));
  expect(selected()?.textContent).toBe("MIN-1999");
  await act(async () => {
    setIndex(0);
  });
  await act(async () => listbox().dispatchEvent(new Event("scroll")));
  expect(selected()?.textContent).toBe("Camille Roy");
});

it("shows the rows the wheel scrolls to, in their named section", async () => {
  await open(4000);
  await act(async () => {
    listbox().scrollTop = 1000 * ROW;
    listbox().dispatchEvent(new Event("scroll"));
  });
  const row = rows().find((node) => node.textContent === "MIN-1000");
  expect(row?.closest("[role=group]")?.getAttribute("aria-label")).toBe("mentionSectionIssues");
  expect(rows().some((node) => node.textContent === "Camille Roy")).toBe(false);
});

it("mounts every row of a short list", async () => {
  await open(20);
  expect(rows()).toHaveLength(22);
  expect(host.querySelector("[data-windowed-rows]")).toBeNull();
});
