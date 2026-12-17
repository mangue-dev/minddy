// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useMyCodeSessions, type MyCodeSessionsState } from "./use-my-code-sessions";

const h = vi.hoisted(() => ({ bridge: null as null | object, list: vi.fn(), projects: [] as object[] }));
vi.mock("./code-sessions-api", () => ({ fetchMyCodeSessions: h.list }));
vi.mock("./auth-context", () => ({ useAuthOptional: () => ({ user: { id: "me" } }) }));
vi.mock("./code-agent/use-code-desktop", () => ({ useCodeBridge: () => h.bridge }));
vi.mock("./projects-context", () => ({ useProjects: () => ({ projects: h.projects }) }));
vi.mock("./use-project-capabilities", () => ({
  capabilitiesForProject: (project: { role: string }) => ({ canWrite: project.role === "owner" }),
}));

let root: Root;
let current: MyCodeSessionsState;
function Probe() {
  current = useMyCodeSessions({ open: true });
  return null;
}
async function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await act(async () => root.render(<QueryClientProvider client={client}><Probe /></QueryClientProvider>));
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
}

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  h.bridge = null;
  h.projects = [{ id: "p1", role: "owner" }, { id: "p2", role: "reader" }];
  h.list.mockReset().mockResolvedValue([]);
  root = createRoot(document.createElement("div"));
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});

describe("useMyCodeSessions", () => {
  it("shows on the web only with a conversation to read, listed or linked", async () => {
    await mount();
    expect(current).toMatchObject({ visible: false, canStart: false, view: { kind: "list" } });
    await act(async () => current.setView({ kind: "chat", sessionId: "8b1e04aa" }));
    expect(current).toMatchObject({ visible: true, listed: false });
  });

  it("lists existing conversations on the web", async () => {
    h.list.mockResolvedValue([{ id: "s1" }]);
    await mount();
    expect(current).toMatchObject({ visible: true, canStart: false, view: { kind: "list" } });
  });

  it("opens on the composer in the desktop app when nothing is listed", async () => {
    h.bridge = {};
    await mount();
    expect(current).toMatchObject({ visible: true, canStart: true, view: { kind: "new" } });
    expect(current.projects.map((project) => project.id)).toEqual(["p1"]);
  });

  it("starts nothing for someone who only reads their projects", async () => {
    h.bridge = {};
    h.projects = [{ id: "p2", role: "reader" }];
    await mount();
    expect(current).toMatchObject({ visible: true, canStart: false, view: { kind: "list" } });
  });
});
