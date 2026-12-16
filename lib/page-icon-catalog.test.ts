import { describe, expect, it } from "vitest";
import * as Hugeicons from "@hugeicons/core-free-icons";
import { PAGE_ICON_DATA } from "@/components/page-icon-data";
import { PAGE_ICON_CATEGORIES, isPageIconName } from "@/lib/page-icon-catalog";

const names = PAGE_ICON_CATEGORIES.flatMap((category) => [...category.names]);

describe("page icon catalog", () => {
  it("lists each icon once", () => {
    expect(new Set(names).size).toBe(names.length);
  });

  it("has a drawing for every name and no other", () => {
    expect(Object.keys(PAGE_ICON_DATA).sort()).toEqual([...names].sort());
  });

  it("names Hugeicons exports", () => {
    const exports = Hugeicons as Record<string, unknown>;
    const missing = names.filter((name) => exports[`${name}Icon`] === undefined);
    expect(missing).toEqual([]);
    for (const name of names) expect(PAGE_ICON_DATA[name]).toBe(exports[`${name}Icon`]);
  });

  it("accepts only catalog names", () => {
    expect(isPageIconName("Rocket01")).toBe(true);
    expect(isPageIconName("Rocket01Icon")).toBe(false);
    expect(isPageIconName("constructor")).toBe(false);
  });
});
