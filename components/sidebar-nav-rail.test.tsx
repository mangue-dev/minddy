// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { SidebarNavRail } from "./sidebar-nav-rail";

let host: HTMLDivElement;
let root: Root;
const onIntent = vi.fn();

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.useFakeTimers();
  onIntent.mockClear();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root.render(
    <SidebarNavRail
      label="Settings"
      items={[{ value: "profile", label: "Profile" }, { value: "git", label: "Git" }, { value: "mcp", label: "MCP" }]}
      value="profile"
      onValueChange={() => {}}
      onIntent={onIntent}
    />,
  ));
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const row = (index: number) => host.querySelectorAll("button")[index];
// React derives enter and leave from the bubbling over and out events.
const enter = (index: number) => act(() => { row(index).dispatchEvent(new MouseEvent("pointerover", { bubbles: true })); });
const leave = (index: number) => act(() => { row(index).dispatchEvent(new MouseEvent("pointerout", { bubbles: true })); });

it("reports the row the pointer rests on, not the ones it crosses", () => {
  enter(1);
  leave(1);
  enter(2);
  act(() => { vi.advanceTimersByTime(1_000); });
  expect(onIntent.mock.calls).toEqual([["mcp"]]);
});

it("reports a focused or pressed row at once", () => {
  act(() => row(1).focus());
  expect(onIntent).toHaveBeenLastCalledWith("git");
  act(() => { row(2).dispatchEvent(new MouseEvent("pointerdown", { bubbles: true })); });
  expect(onIntent).toHaveBeenLastCalledWith("mcp");
});

it("leaves the open row alone", () => {
  enter(0);
  act(() => row(0).focus());
  act(() => { vi.advanceTimersByTime(1_000); });
  expect(onIntent).not.toHaveBeenCalled();
});
