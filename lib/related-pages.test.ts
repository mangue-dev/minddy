import { describe, expect, it } from "vitest";
import { COMPARISONS } from "@/lib/comparisons";
import { comparisonRelatedPages } from "@/lib/related-pages";

const related = (slug: string) => comparisonRelatedPages(COMPARISONS.find((comparison) => comparison.slug === slug)!);

describe("related pages of a comparison", () => {
  it("names the lists that include the product", () => {
    expect(related("openproject").lists).toEqual(["self-hosted-jira-alternatives"]);
    expect(related("shortcut").lists).toEqual(["issue-trackers-for-ai-coding-agents"]);
  });

  it("adds the list about leaving the product, which does not include it", () => {
    expect(related("jira").lists).toEqual(["self-hosted-jira-alternatives", "issue-trackers-for-ai-coding-agents"]);
    expect(related("linear").lists).toEqual(["issue-trackers-for-ai-coding-agents", "linear-alternatives-without-per-seat-pricing"]);
  });

  it("stays empty for a product no list covers", () => {
    expect(related("notion")).toEqual({ lists: [], articles: [] });
  });
});
