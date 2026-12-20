import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { useQuery } from "@tanstack/react-query";
import { afterEach, expect, it, vi } from "vitest";
import { AppQueryProvider } from "./query-provider";
import { clientGcTime } from "./query-gc-time";

vi.mock("./auth-context", () => ({ useAuth: () => ({ user: null }) }));

function Reader() {
  useQuery({ queryKey: ["issues", "server-render"], queryFn: async () => [], enabled: false });
  return null;
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

// A timer keeps the async context of the request that created it, so a query
// timer left by a server render kept the whole request alive until it fired.
it("leaves no query timer behind after a server render (MIN-1222)", () => {
  vi.useFakeTimers();
  renderToString(createElement(AppQueryProvider, null, createElement(Reader)));
  expect(vi.getTimerCount()).toBe(0);
});

it("keeps the given time in the browser", () => {
  expect(clientGcTime(60_000)).toBe(Infinity);
  vi.stubGlobal("window", {});
  expect(clientGcTime(60_000)).toBe(60_000);
});
