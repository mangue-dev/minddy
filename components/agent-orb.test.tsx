// @vitest-environment jsdom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AMBIENT_FRAME_MS } from "@/lib/ambient-motion";
import { AgentOrb } from "./agent-orb";

const orb = vi.hoisted(() => ({ pause: vi.fn(), play: vi.fn(), destroy: vi.fn() }));
vi.mock("@yogesharc/thinking-orbs/vanilla", () => ({ mountOrb: () => orb }));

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
