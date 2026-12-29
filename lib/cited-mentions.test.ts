import { describe, expect, it } from "vitest";
import { filterMentionItems } from "@/lib/mention-menu";
import { MAX_CITATIONS, agentCitations, citedMentions } from "@/lib/cited-mentions";
import type { MentionOption } from "@/components/mention-suggest";

const catalog: MentionOption[] = [
  { type: "member", id: "u-1", label: "Camille Roy" },
  { type: "project", id: "p-1", label: "Minddy" },
  { type: "issue", id: "i-1", label: "MIN-1", detail: "Fix login" },
  { type: "issue", id: "i-2", label: "MIN-2", detail: "Webhooks" },
  { type: "page", id: "pg-1", label: "Guide" },
  { type: "routine", id: "r-1", label: "Weekly digest" },
];

const now = new Date(2026, 10, 13, 10, 0);

describe("citedMentions", () => {
  it("lists what the agent cited first, moved rather than duplicated, newest text first", () => {
    const citations = agentCitations([
      "Waiting on [@](mention:issue/i-2) since yesterday.",
      "Ask [@](mention:member/u-1) about [@](mention:page/pg-1) and [@](mention:issue/i-2).",
    ]);
    const options = citedMentions(catalog, citations, "numo", "en", now);

    expect(options.slice(0, 3)).toEqual([
      expect.objectContaining({ type: "issue", id: "i-2", section: "from:numo" }),
      expect.objectContaining({ type: "member", id: "u-1", section: "from:numo" }),
      expect.objectContaining({ type: "page", id: "pg-1", section: "from:numo" }),
    ]);
    expect(options).toHaveLength(catalog.length);
    expect(options.filter((option) => option.id === "i-2")).toHaveLength(1);
    // The menu orders contextual sections before the rest.
    expect(filterMentionItems(options, "")[0]).toEqual(expect.objectContaining({ id: "i-2" }));
  });

  it("leaves out what the menu does not offer, and adds the dates the agent cited", () => {
    const citations = agentCitations([
      "[@](mention:issue/hidden) is due [@](mention:date/2026-11-14?time=09:00).",
    ]);
    const options = citedMentions(catalog, citations, "numo", "en", now);

    expect(options[0]).toEqual(
      expect.objectContaining({ type: "date", id: "2026-11-14", meta: { time: "09:00" }, section: "from:numo" }),
    );
    expect(options[0].label).toMatch(/^Tomorrow/);
    expect(options.some((option) => option.id === "hidden")).toBe(false);
  });

  it("names the agent that cited in the section, a coding CLI as well as Numo (MIN-1396)", () => {
    const citations = agentCitations(["Done in [@MIN-1](mention:issue/i-1)."]);
    expect(citedMentions(catalog, citations, "claude", "en", now)[0]).toEqual(
      expect.objectContaining({ type: "issue", id: "i-1", section: "from:claude" }),
    );
  });

  it("keeps the catalog's identity when the agent cited nothing it can offer", () => {
    expect(citedMentions(catalog, agentCitations(["No mention here."]), "numo", "en", now)).toBe(catalog);
    expect(citedMentions(catalog, agentCitations(["[@](mention:issue/gone)"]), "numo", "en", now)).toBe(catalog);
    expect(agentCitations([null, undefined, ""])).toBe("");
  });

  it("does not change while a streaming reply adds text but no mention", () => {
    const first = agentCitations(["See [@](mention:issue/i-1)"]);
    expect(agentCitations(["See [@](mention:issue/i-1) and the rest"])).toBe(first);
  });

  it(`stops at ${MAX_CITATIONS} citations`, () => {
    const days = Array.from({ length: 12 }, (_, i) => `[@](mention:date/2026-12-${String(i + 1).padStart(2, "0")})`);
    const options = citedMentions(catalog, agentCitations([days.join(" ")]), "numo", "en", now);
    expect(options.filter((option) => option.section === "from:numo")).toHaveLength(MAX_CITATIONS);
  });
});
