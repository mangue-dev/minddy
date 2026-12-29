// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const refresh = vi.hoisted(() => vi.fn());
vi.mock("./git-integration-api", () => ({
  refreshGitAccountNamesApi: refresh, fetchGitConnectionsApi: vi.fn(), fetchGitIdentitiesApi: vi.fn(),
}));

import { useRefreshGitAccountNames } from "./use-refresh-git-account-names";

let root: Root;
let client: QueryClient;
function Probe({ enabled }: { enabled: boolean }) {
  useRefreshGitAccountNames(enabled);
  return null;
}
const mount = (enabled = true) => act(async () => root.render(
  <QueryClientProvider client={client}><Probe enabled={enabled} /></QueryClientProvider>,
));
const stale = () => ["git-connections", "git-identities"].map((key) => client.getQueryState([key])?.isInvalidated);

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  refresh.mockReset();
  client = new QueryClient();
  client.setQueryData(["git-connections"], { connections: [] });
  client.setQueryData(["git-identities"], { identities: [] });
  root = createRoot(document.createElement("div"));
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});

it("reads both lists again after a rename", async () => {
  refresh.mockResolvedValue({ changed: true });
  await mount();
  expect(stale()).toEqual([true, true]);
});

it("keeps the lists when nothing changed or the refresh failed", async () => {
  refresh.mockResolvedValue({ changed: false });
  await mount();
  expect(stale()).toEqual([false, false]);
  await mount(false);
  refresh.mockRejectedValue(new Error("offline"));
  await mount();
  expect(refresh).toHaveBeenCalledTimes(2);
  expect(stale()).toEqual([false, false]);
});
