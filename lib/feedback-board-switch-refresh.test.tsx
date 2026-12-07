// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, expect, it, vi } from "vitest";
import { useFeedbackBoardSettings } from "@/components/feedback/feedback-settings-shared";

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key, useLocale: () => "en" }));
vi.mock("@/lib/projects-context", () => ({ useProjects: () => ({ projects: [] }) }));
afterEach(() => vi.unstubAllGlobals());

/**
 * The feedback list carries `board_enabled`, the flag that lets a post be made
 * public. Turning the board on in the settings left a list read earlier in
 * place, so existing feedback could not be published until the cache expired.
 */
it("refreshes the feedback list when the board is turned on or off, and only then", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const board = { enabled: false, allow_comments: false };
  vi.stubGlobal("fetch", vi.fn(async (_path: string, init?: RequestInit) => {
    if (init?.body) Object.assign(board, JSON.parse(init.body as string));
    return Response.json({ board: { ...board } });
  }));
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: 300_000, retry: false } } });
  client.setQueryData(["feedback", "p1"], { posts: [], board_enabled: false });
  client.setQueryData(["feedback", "p1", { statuses: ["open"] }], { posts: [], board_enabled: false });
  client.setQueryData(["feedback", "p2"], { posts: [], board_enabled: false });
  const stale = () => ["p1", "p2"].map((id) => client.getQueryState(["feedback", id])!.isInvalidated);

  let settings!: ReturnType<typeof useFeedbackBoardSettings>;
  const Probe = () => { settings = useFeedbackBoardSettings("p1"); return null; };
  const root = createRoot(document.body.appendChild(document.createElement("div")));
  try {
    await act(async () => {
      root.render(createElement(QueryClientProvider, { client }, createElement(Probe)));
    });
    await vi.waitFor(() => expect(settings.board).not.toBeNull());

    await act(async () => { await settings.patchBoard({ allow_comments: true }); });
    expect(stale()).toEqual([false, false]);

    await act(async () => { await settings.patchBoard({ enabled: true }); });
    expect(stale()).toEqual([true, false]);
    expect(client.getQueryState(["feedback", "p1", { statuses: ["open"] }])!.isInvalidated).toBe(true);
  } finally {
    await act(async () => root.unmount());
  }
});
