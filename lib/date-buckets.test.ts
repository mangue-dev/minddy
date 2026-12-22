import { describe, expect, it } from "vitest";
import { dateBucket } from "./date-buckets";

describe("dateBucket", () => {
  const now = new Date(2026, 11, 22, 0, 30);
  const bucket = (...at: [number, number, number, number?, number?]) => dateBucket(new Date(...at).toISOString(), now);

  it("follows calendar days, not elapsed hours", () => {
    expect(bucket(2026, 11, 22, 0, 0)).toBe("today");
    expect(bucket(2026, 11, 21, 23, 59)).toBe("yesterday");
    expect(bucket(2026, 11, 20, 23, 59)).toBe("last7");
    expect(bucket(2026, 11, 15)).toBe("last7");
    expect(bucket(2026, 11, 14, 23, 59)).toBe("last30");
    expect(bucket(2026, 10, 22)).toBe("last30");
    expect(bucket(2026, 10, 21, 23, 59)).toBe("older");
  });

  it("files a date slightly ahead of this device's clock under today", () => {
    expect(bucket(2026, 11, 22, 0, 31)).toBe("today");
  });
});
