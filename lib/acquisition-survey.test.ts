import { describe, expect, it } from "vitest";
import { acquisitionMetadata, acquisitionProperties, isAcquisitionSurveyHost } from "@/lib/acquisition-survey";

describe("acquisition survey", () => {
  it("runs on minddy.app, www.minddy.app and preview.minddy.app only", () => {
    for (const host of ["minddy.app", "www.minddy.app", "preview.minddy.app", "WWW.Minddy.app."]) {
      expect(isAcquisitionSurveyHost(host)).toBe(true);
    }
    for (const host of [
      "localhost",
      "127.0.0.1",
      "tickets.example.com",
      "minddy-git-feature-mangue-dev.vercel.app",
      "staging.minddy.app",
      "minddy.app.example.com",
      "notminddy.app",
    ]) {
      expect(isAcquisitionSurveyHost(host)).toBe(false);
    }
  });

  it("keeps the free text only for Other, trimmed and capped", () => {
    expect(acquisitionProperties(null, "anything")).toBeNull();
    expect(acquisitionProperties("ai", "ignored")).toEqual({ acquisition_source: "ai" });
    expect(acquisitionProperties("other", "   ")).toEqual({ acquisition_source: "other" });
    expect(acquisitionProperties("other", ` ${"x".repeat(120)} `)).toEqual({
      acquisition_source: "other",
      acquisition_source_detail: "x".repeat(80),
    });
  });

  it("stores a first answer in the account metadata and never replaces it", () => {
    const answer = { acquisition_source: "other", acquisition_source_detail: "Product Hunt" };
    expect(acquisitionMetadata({}, null)).toBeNull();
    expect(acquisitionMetadata({ full_name: "Ada" }, answer)).toEqual(answer);
    expect(acquisitionMetadata({ acquisition_source: "  " }, answer)).toEqual(answer);
    expect(acquisitionMetadata({ acquisition_source: "ai" }, answer)).toBeNull();
  });
});
