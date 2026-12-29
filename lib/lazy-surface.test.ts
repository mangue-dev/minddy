// @vitest-environment jsdom
import { act, Component, createElement, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { lazySurface, preloadSurface } from "./lazy-surface";

const Dialog = ({ title }: { title: string }) => createElement("div", { role: "dialog" }, title);

class Boundary extends Component<{ children: ReactNode }, { message: string | null }> {
  state = { message: null };
  static getDerivedStateFromError(error: Error) { return { message: error.message }; }
  render() { return this.state.message ?? this.props.children; }
}

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  container = document.createElement("div");
  root = createRoot(container);
});
afterEach(async () => { await act(() => root.unmount()); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

it("shows a preloaded surface in the commit that mounts it", async () => {
  const loader = vi.fn(async () => ({ Dialog }));
  const Surface = lazySurface(loader, (m) => m.Dialog);
  expect(await preloadSurface(loader)).toBe(true);
  // No act: it would flush the retry a Suspense boundary commits later.
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", false);
  flushSync(() => root.render(createElement(Surface, { title: "New issue" })));
  expect(container.textContent).toBe("New issue");
  expect(loader).toHaveBeenCalledOnce();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
});

it("shows a surface opened before its code as soon as it arrives, with its latest props", async () => {
  let arrive!: (module: { Dialog: typeof Dialog }) => void;
  const loader = () => new Promise<{ Dialog: typeof Dialog }>((resolve) => { arrive = resolve; });
  const Surface = lazySurface(loader, (m) => m.Dialog);
  await act(() => root.render(createElement(Surface, { title: "First" })));
  expect(container.textContent).toBe("");
  await act(() => root.render(createElement(Surface, { title: "Second" })));
  await act(async () => arrive({ Dialog }));
  expect(container.textContent).toBe("Second");
});

it("keeps a failed preload silent, and hands a failed opening to the error boundary", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const loader = vi.fn(async (): Promise<{ Dialog: typeof Dialog }> => { throw new Error("offline"); });
  const Surface = lazySurface(loader, (m) => m.Dialog);
  expect(await preloadSurface(loader)).toBe(false);
  await act(async () => root.render(createElement(Boundary, null, createElement(Surface, { title: "New issue" }))));
  expect(container.textContent).toBe("offline");
});
