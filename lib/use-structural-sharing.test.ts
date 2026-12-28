import { describe, expect, it } from "vitest";
import { shareMap } from "./use-structural-sharing";

describe("shareMap", () => {
  const before = new Map([["a", { status: "running" }], ["b", { status: "done" }]]);

  it("gives the same map back when every entry is equal", () => {
    expect(shareMap(before, new Map([["a", { status: "running" }], ["b", { status: "done" }]]))).toBe(before);
  });

  it("keeps the entries that did not change when one did", () => {
    const shared = shareMap(before, new Map([["a", { status: "done" }], ["b", { status: "done" }]]));
    expect(shared).not.toBe(before);
    expect(shared.get("a")).toEqual({ status: "done" });
    expect(shared.get("b")).toBe(before.get("b"));
  });

  it("sees an entry that came or left", () => {
    expect([...shareMap(before, new Map([["a", { status: "running" }]])).keys()]).toEqual(["a"]);
    expect(shareMap(before, new Map([...before, ["c", { status: "running" }]])).size).toBe(3);
    // As many entries, but not the same ones.
    expect([...shareMap(before, new Map([["a", { status: "running" }], ["c", { status: "done" }]])).keys()]).toEqual(["a", "c"]);
  });
});
