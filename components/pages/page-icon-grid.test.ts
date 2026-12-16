import { describe, expect, it } from "vitest";
import { matchesIconQuery, pageIconLabel } from "@/components/pages/page-icon-grid";

describe("pageIconLabel", () => {
  it("spells a Hugeicons name as words, without its variant number", () => {
    expect(pageIconLabel("ChartBarIncreasing")).toBe("Chart bar increasing");
    expect(pageIconLabel("Rocket01")).toBe("Rocket");
    expect(pageIconLabel("Github")).toBe("Github");
  });
});

describe("matchesIconQuery", () => {
  it("matches every query word against the start of a word", () => {
    expect(matchesIconQuery("chart inc", "Chart bar increasing Work")).toBe(true);
    expect(matchesIconQuery("bar", "Chart bar increasing")).toBe(true);
    expect(matchesIconQuery("art", "Chart bar increasing")).toBe(false);
  });

  it("ignores case and accents, so a localized category matches", () => {
    expect(matchesIconQuery("LOISIRS", "Gamepad Loisirs et santé")).toBe(true);
    expect(matchesIconQuery("sante", "Gamepad Loisirs et santé")).toBe(true);
  });

  it("matches everything for an empty query", () => {
    expect(matchesIconQuery("  ", "Rocket")).toBe(true);
  });
});
