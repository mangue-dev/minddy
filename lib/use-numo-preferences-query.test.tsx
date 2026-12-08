// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, expect, it, vi } from "vitest";
import { numoPreferencesQueryKey, useNumoPreferencesQuery } from "./use-numo-preferences-query";

/**
 * The query cache is persisted: a reload restores preferences saved before
 * the task tiers existed (MIN-1097). The settings read every tier at once,
 * so the restored shape must come back complete.
 */
afterEach(() => {
  vi.unstubAllGlobals();
});

it("completes preferences restored from before the task tiers", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  // The refetch never answers: only the restored entry is read.
  vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {})));
  const client = new QueryClient();
  client.setQueryData(numoPreferencesQueryKey, {
    provider: "anthropic", default_model: "claude-x", reasoning_level: "high",
    application_model: "claude-y", model_locked: false, providers: [],
  });
  let read: ReturnType<typeof useNumoPreferencesQuery>["data"];
  function Probe() {
    read = useNumoPreferencesQuery().data;
    return null;
  }
  const host = document.createElement("div");
  const root = createRoot(host);
  await act(() => root.render(<QueryClientProvider client={client}><Probe /></QueryClientProvider>));

  expect(read?.provider).toBe("anthropic");
  for (const tier of ["light", "standard", "complex"] as const) {
    expect(read?.tiers[tier]).toEqual({
      model: null, reasoning_level: null, application_model: null, application_reasoning_level: null,
    });
  }
  await act(() => root.unmount());
});
