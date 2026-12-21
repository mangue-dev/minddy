import { describe, expect, it } from "vitest";
import { isDemoConnectionSource, isDemoForgeEnabled } from "./demo-forge-flag";

describe("isDemoForgeEnabled", () => {
  it("needs the variable and a deployment that is not Vercel production", () => {
    expect(isDemoForgeEnabled({ MINDDY_DEMO_FORGE: "true", VERCEL_ENV: "preview" })).toBe(true);
    expect(isDemoForgeEnabled({ MINDDY_DEMO_FORGE: "true", VERCEL_ENV: undefined })).toBe(true);
    expect(isDemoForgeEnabled({ MINDDY_DEMO_FORGE: "true", VERCEL_ENV: "production" })).toBe(false);
    expect(isDemoForgeEnabled({ MINDDY_DEMO_FORGE: undefined, VERCEL_ENV: "preview" })).toBe(false);
    expect(isDemoForgeEnabled({ MINDDY_DEMO_FORGE: undefined, VERCEL_ENV: "production" })).toBe(false);
  });

  it("stays off on a server that declares production", () => {
    expect(isDemoForgeEnabled({ MINDDY_DEMO_FORGE: "true", MINDDY_APP_ENV: "production" })).toBe(false);
    expect(isDemoForgeEnabled({ MINDDY_DEMO_FORGE: "true", MINDDY_APP_ENV: "preview" })).toBe(true);
  });

  it("accepts only the exact value true", () => {
    expect(isDemoForgeEnabled({ MINDDY_DEMO_FORGE: "1" })).toBe(false);
    expect(isDemoForgeEnabled({ MINDDY_DEMO_FORGE: "TRUE" })).toBe(false);
    expect(isDemoForgeEnabled({ MINDDY_DEMO_FORGE: " true " })).toBe(true);
  });
});

describe("isDemoConnectionSource", () => {
  it("recognizes only the demo source", () => {
    expect(isDemoConnectionSource("demo")).toBe(true);
    expect(isDemoConnectionSource("local")).toBe(false);
    expect(isDemoConnectionSource("relay")).toBe(false);
    expect(isDemoConnectionSource(null)).toBe(false);
  });
});
