// @vitest-environment jsdom

import type { OrbRender } from "@yogesharc/thinking-orbs/vanilla";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AMBIENT_FRAME_MS } from "@/lib/ambient-motion";
import { ORB_MORPH_MS } from "@/lib/orb-morph";
import { AgentOrb } from "./agent-orb";

const orb = vi.hoisted(() => ({ pause: vi.fn(), play: vi.fn(), destroy: vi.fn() }));
// One dot, further right in each state, drawn once at mount as the package does.
vi.mock("@yogesharc/thinking-orbs/vanilla", () => ({
  mountOrb: (svg: SVGSVGElement, { state, render }: { state: string; render: OrbRender }) => {
    const make = (tag: string) => svg.appendChild(document.createElementNS("http://www.w3.org/2000/svg", tag));
    const drawer = render.mount({ make, pts: [[0, 0, 0]], size: 20, radius: 1 });
    drawer.dot(0, state === "working" ? 4 : 16, 10, 1, 1, 0, 0);
    drawer.frame?.();
    return { ...orb, destroy: () => { orb.destroy(); svg.replaceChildren(); } };
  },
}));

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.useFakeTimers();
  vi.clearAllMocks();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function mount(reducedMotion: boolean) {
  vi.stubGlobal("matchMedia", () => ({ matches: reducedMotion }));
  const root = createRoot(document.createElement("div"));
  act(() => root.render(<AgentOrb state="working" />));
  return () => act(() => root.unmount());
}

it("draws one frame per step of the shared clock, then rests", () => {
  const unmount = mount(false);
  vi.advanceTimersByTime(AMBIENT_FRAME_MS * 4 + 20);
  expect(orb.play).toHaveBeenCalledTimes(4);
  // At mount, then after each frame.
  expect(orb.pause).toHaveBeenCalledTimes(5);
  unmount();
  expect(orb.destroy).toHaveBeenCalledOnce();
  expect(vi.getTimerCount()).toBe(0);
});

it("holds still under reduced motion", () => {
  const unmount = mount(true);
  expect(vi.getTimerCount()).toBe(0);
  expect(orb.play).not.toHaveBeenCalled();
  unmount();
});

it("carries on from the orb of the line it replaces, and only from that one", () => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  const host = document.createElement("div");
  const root = createRoot(host);
  const show = (key: string, state: "working" | "searching" | null) =>
    act(() => root.render(state && <AgentOrb key={key} state={state} />));
  const x = () => host.querySelector("circle")?.getAttribute("cx");
  show("first", "working");
  expect(x()).toBe("4.00");
  show("second", "searching");
  expect(x()).toBe("4.00");
  // The change of state plays at the display's rate: the slow clock waits for its end.
  vi.advanceTimersByTime(ORB_MORPH_MS - AMBIENT_FRAME_MS);
  expect(orb.play).not.toHaveBeenCalled();
  show("none", null);
  vi.advanceTimersByTime(1_000);
  show("later", "searching");
  expect(x()).toBe("16.00");
  act(() => root.unmount());
});

it("hands each frame to its own successor when several orbs change at once", () => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  const host = document.createElement("div");
  const root = createRoot(host);
  const show = (key: string, first: "working" | "searching", second: "working" | "searching") =>
    act(() => root.render([<AgentOrb key={`${key}1`} state={first} />, <AgentOrb key={`${key}2`} state={second} />]));
  const drawn = () => [...host.querySelectorAll("circle")].map((circle) => circle.getAttribute("cx"));
  // Past the frames the tests before left: each one restarts the simulated clock.
  vi.advanceTimersByTime(60_000);
  show("a", "working", "searching");
  expect(drawn()).toEqual(["4.00", "16.00"]);
  show("b", "searching", "working");
  expect(drawn()).toEqual(["4.00", "16.00"]);
  act(() => root.unmount());
});
