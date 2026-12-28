import { describe, expect, it } from "vitest";

import {
  STORAGE_CATEGORIES,
  formatStorageSize,
  storagePercent,
  storageUsageFromRows,
} from "./storage-usage";

const GIB = 1024 ** 3;

describe("storageUsageFromRows", () => {
  it("returns every category in display order, absent ones at zero", () => {
    const usage = storageUsageFromRows(
      [
        { category: "data", bytes: 300 },
        { category: "pull_requests", bytes: "200" },
        { category: "attachments", bytes: 100 },
      ],
      GIB,
    );
    expect(usage.categories.map((category) => category.id)).toEqual([
      ...STORAGE_CATEGORIES,
    ]);
    expect(usage.categories).toContainEqual({ id: "pullRequests", bytes: 200 });
    expect(usage.categories).toContainEqual({ id: "pages", bytes: 0 });
    expect(usage.usedBytes).toBe(600);
    expect(usage.limitBytes).toBe(GIB);
  });

  it("keeps a category it does not know in the total, so the total matches the quota", () => {
    const usage = storageUsageFromRows(
      [
        { category: "something_new", bytes: 40 },
        { category: "data", bytes: 2 },
      ],
      GIB,
    );
    expect(usage.usedBytes).toBe(42);
    expect(usage.categories.at(-1)).toEqual({ id: "data", bytes: 42 });
  });

  it("ignores sizes that are not positive numbers", () => {
    const usage = storageUsageFromRows(
      [
        { category: "pages", bytes: null },
        { category: "numo", bytes: -5 },
        { category: "inline", bytes: "not a number" },
      ],
      GIB,
    );
    expect(usage.usedBytes).toBe(0);
  });
});

describe("storagePercent", () => {
  it("caps at the limit and survives a missing limit", () => {
    expect(storagePercent(GIB / 4, GIB)).toBe(25);
    expect(storagePercent(3 * GIB, GIB)).toBe(100);
    expect(storagePercent(10, 0)).toBe(0);
  });
});

describe("formatStorageSize", () => {
  it("reads a full quota as the size the plan promises", () => {
    expect(formatStorageSize(10 * GIB, "en")).toBe("10 GB");
    expect(formatStorageSize(500 * 1024 ** 2, "en")).toBe("500 MB");
  });

  it("keeps one decimal below ten and none above", () => {
    expect(formatStorageSize(1.5 * 1024 ** 2, "en")).toBe("1.5 MB");
    expect(formatStorageSize(340 * 1024 ** 2, "en")).toBe("340 MB");
    expect(formatStorageSize(0, "en")).toBe("0 kB");
  });

  it("uses the unit symbols of the locale", () => {
    expect(formatStorageSize(2 * GIB, "fr")).toMatch(/^2\sGo$/u);
  });
});
