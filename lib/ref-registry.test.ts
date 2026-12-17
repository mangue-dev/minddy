import { describe, expect, it } from "vitest";

import { expandParam, registerRecordIds } from "./ref-registry";

describe("registerRecordIds", () => {
  it("learns a pull request from its list row, so a `?pr=` link finds it", () => {
    const prId = "fa96a8c9-0000-4000-8000-000000000001";
    expect(expandParam("fa96a8c9")).toBe("fa96a8c9");
    registerRecordIds({ pages: [{ pullRequests: [{ prId, issue: null }] }] });
    expect(expandParam("fa96a8c9")).toBe(prId);
  });
});
