// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import RoutinesRedirect from "@/app/(app)/routines/page";

const ROUTINE = "8b1e04aa-0000-4000-8000-000000000001";
const PROJECT = "3f2a9c81-1d2e-4c3b-9a8f-0123456789ab";

const state = vi.hoisted(() => ({
  search: "",
  loading: false,
  routines: [] as { id: string; project_id: string }[],
  replace: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: state.replace }),
  useSearchParams: () => new URLSearchParams(state.search),
}));
vi.mock("@/lib/use-routines-query", () => ({
  useRoutinesQuery: () => ({ routines: state.routines, loading: state.loading }),
}));
vi.mock("@/components/route-skeletons", () => ({ ListDetailSkeleton: () => <p>Loading</p> }));

let root: Root;
let host: HTMLDivElement;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  Object.assign(state, { search: "", loading: false, routines: [] });
  state.replace.mockReset();
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

const render = () => act(() => root.render(<RoutinesRedirect />));

it("opens a routine linked before MIN-1100 in its project, keeping the sidebar action", async () => {
  Object.assign(state, { search: "routine=8b1e04aa&action=edit", routines: [{ id: ROUTINE, project_id: PROJECT }] });
  await render();
  expect(state.replace).toHaveBeenCalledWith("/projects/3f2a9c81/routines?routine=8b1e04aa&action=edit");
});

it("waits for the routines before deciding", async () => {
  Object.assign(state, { search: "routine=8b1e04aa", loading: true });
  await render();
  expect(state.replace).not.toHaveBeenCalled();
  Object.assign(state, { loading: false, routines: [{ id: ROUTINE, project_id: PROJECT }] });
  await render();
  expect(state.replace).toHaveBeenCalledWith("/projects/3f2a9c81/routines?routine=8b1e04aa");
});

it("sends the bare page and an unknown routine Home", async () => {
  await render();
  expect(state.replace).toHaveBeenLastCalledWith("/home");
  state.replace.mockReset();
  Object.assign(state, { search: "routine=deadbeef" });
  await render();
  expect(state.replace).toHaveBeenLastCalledWith("/home");
});
