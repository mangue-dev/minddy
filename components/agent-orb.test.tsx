// @vitest-environment jsdom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AMBIENT_FRAME_MS } from "@/lib/ambient-motion";
import { ORB_MORPH_MS } from "@/lib/orb-morph";
import { AgentOrb } from "./agent-orb";

const orb = vi.hoisted(() => ({ pause: vi.fn(), play: vi.fn(), destroy: vi.fn() }));
// Draws a mark of the pose it was given, or of its own state.
vi.mock("@/lib/orb-morph", () => ({
  ORB_MORPH_MS: 400,
  mountMorphingOrb: (svg: SVGSVGElement, { state, from }: { state: string; from: string | null }) => {
    svg.dataset.drawn = from ?? state;
    return { ...orb, pose: () => state };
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
  const drawn = () => host.querySelector("svg")?.dataset.drawn;
  show("first", "working");
  expect(drawn()).toBe("working");
  show("second", "searching");
  expect(drawn()).toBe("working");
  // The change of state plays at the display's rate: the slow clock waits for its end.
  vi.advanceTimersByTime(ORB_MORPH_MS - AMBIENT_FRAME_MS);
  expect(orb.play).not.toHaveBeenCalled();
  show("none", null);
  vi.advanceTimersByTime(1_000);
  show("later", "searching");
  expect(drawn()).toBe("searching");
  act(() => root.unmount());
});

it("hands each orb to its own successor when several orbs change at once", () => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  const host = document.createElement("div");
  const root = createRoot(host);
  const show = (key: string, first: "working" | "searching", second: "working" | "searching") =>
    act(() => root.render([<AgentOrb key={`${key}1`} state={first} />, <AgentOrb key={`${key}2`} state={second} />]));
  const drawn = () => [...host.querySelectorAll("svg")].map((svg) => svg.dataset.drawn);
  // Past the orbs the tests before left: each one restarts the simulated clock.
  vi.advanceTimersByTime(60_000);
  show("a", "working", "searching");
  expect(drawn()).toEqual(["working", "searching"]);
  show("b", "searching", "working");
  expect(drawn()).toEqual(["working", "searching"]);
  act(() => root.unmount());
});

it("asks for no frame out of sight, even once its change of state is over", () => {
  vi.stubGlobal("IntersectionObserver", class {
    observe() {}
    disconnect() {}
  });
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  const root = createRoot(document.createElement("div"));
  // Past the orbs the tests before left: each one restarts the simulated clock.
  vi.advanceTimersByTime(180_000);
  act(() => root.render(<AgentOrb key="first" state="working" />));
  expect(vi.getTimerCount()).toBe(0);
  orb.pause.mockClear();
  // The second carries on from the first, at the display's rate, then rests.
  act(() => root.render(<AgentOrb key="second" state="searching" />));
  vi.advanceTimersByTime(ORB_MORPH_MS);
  expect(orb.pause).toHaveBeenCalledOnce();
  expect(orb.play).not.toHaveBeenCalled();
  expect(vi.getTimerCount()).toBe(0);
  act(() => root.unmount());
});
