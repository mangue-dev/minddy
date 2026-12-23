import { describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import { stayPoints } from "@/lib/comparison-copy";
import { COMPARISONS, type Comparison } from "@/lib/comparisons";

describe("comparison pages", () => {
  const shared = Object.keys(en.Alternatives);

  it.each(COMPARISONS.map((comparison) => [comparison.slug, comparison as Comparison] as const))("%s has every text its entry names, and no other", (_, comparison) => {
    const expected = [
      "metaTitle", "metaDescription", "heroTitle", "heroSubtitle", "stayTitle",
      ...comparison.reasons.flatMap((reason) => [`reason_${reason}_title`, `reason_${reason}_body`]),
      ...comparison.rows.map((row) => `them_${row}`),
      ...stayPoints(comparison).map((point) => `stay_${point}`),
    ];
    const messages = (en as unknown as Record<string, Record<string, string>>)[comparison.namespace];
    expect(Object.keys(messages).sort()).toEqual(expected.sort());
    for (const row of comparison.rows) expect(shared).toEqual(expect.arrayContaining([`row_${row}`, `minddy_${row}`]));
    expect(comparison.reasons).toEqual(expect.arrayContaining(Object.keys(comparison.reasonFigures ?? {})));
  });

  it("gives no two pages the same arguments", () => {
    const titles = COMPARISONS.flatMap((comparison) => {
      const messages = (en as unknown as Record<string, Record<string, string>>)[comparison.namespace];
      return [messages.heroTitle, ...comparison.reasons.map((reason) => messages[`reason_${reason}_title`])];
    });
    expect(new Set(titles).size).toBe(titles.length);
  });
});
