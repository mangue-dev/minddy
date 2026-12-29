import { QueryClient } from "@tanstack/react-query";
import { expect, it } from "vitest";
import { cachedQuery } from "./cached-query";

it("finds the query of an exact key, whatever the order of its fields", () => {
  const client = new QueryClient();
  client.setQueryData(["issues", { project: "a", state: "open" }], 1);
  client.setQueryData(["issues"], 2);
  const key = ["issues", { state: "open", project: "a" }];
  expect(cachedQuery(client, key)).toBe(client.getQueryCache().find({ queryKey: key, exact: true }));
  expect(cachedQuery(client, key)?.state.data).toBe(1);
  expect(cachedQuery(client, ["issues", "a"])).toBeUndefined();
});
