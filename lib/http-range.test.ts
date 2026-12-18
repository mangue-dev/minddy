// A video seeks by asking for byte ranges (MIN-1209).
import { describe, expect, it } from "vitest";
import { byteRange } from "@/lib/http-range";

describe("byteRange", () => {
  it("answers the whole file without a usable header", () => {
    expect(byteRange(null, 100)).toBeNull();
    expect(byteRange("items=0-1", 100)).toBeNull();
    expect(byteRange("bytes=0-1,4-5", 100)).toBeNull();
    expect(byteRange("bytes=-", 100)).toBeNull();
  });

  it("reads an open, a closed and a suffix range", () => {
    expect(byteRange("bytes=0-1", 100)).toEqual({ start: 0, end: 1 });
    expect(byteRange("bytes=40-", 100)).toEqual({ start: 40, end: 99 });
    expect(byteRange("bytes=-10", 100)).toEqual({ start: 90, end: 99 });
    expect(byteRange("bytes=-500", 100)).toEqual({ start: 0, end: 99 });
  });

  it("clamps an end past the file", () => {
    expect(byteRange("bytes=90-1000", 100)).toEqual({ start: 90, end: 99 });
  });

  it("refuses a range outside the file", () => {
    expect(byteRange("bytes=100-", 100)).toBe("unsatisfiable");
    expect(byteRange("bytes=5-2", 100)).toBe("unsatisfiable");
    expect(byteRange("bytes=-0", 100)).toBe("unsatisfiable");
    expect(byteRange("bytes=0-", 0)).toBe("unsatisfiable");
  });
});
