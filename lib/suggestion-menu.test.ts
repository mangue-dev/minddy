import { describe, expect, it } from "vitest";
import { groupBySection, mentionSection, stepSuggestion, stepSuggestionSection, takeSections, walkSuggestions } from "./suggestion-menu";

describe("groupBySection", () => {
  it("keeps each section where its first item stands, and never splits one", () => {
    const items = [
      { id: "task", section: "lists" },
      { id: "dictate", section: "lists" },
      { id: "text", section: "basic" },
      { id: "bullet", section: "lists" },
      { id: "code", section: "advanced" },
    ];
    const { ordered, sections } = groupBySection(items, (item) => item.section);
    expect(ordered.map((item) => item.id)).toEqual(["task", "dictate", "bullet", "text", "code"]);
    expect(sections.map(({ id, start, items: list }) => [id, start, list.length])).toEqual([
      ["lists", 0, 3],
      ["basic", 3, 1],
      ["advanced", 4, 1],
    ]);
  });

  it("lists items without a section under no header", () => {
    const { sections } = groupBySection([{ id: "skill" }], () => undefined);
    expect(sections).toEqual([{ id: null, start: 0, items: [{ id: "skill" }] }]);
  });
});

describe("takeSections", () => {
  it("cuts the section the limit falls in and drops those after it", () => {
    const { sections } = groupBySection(["a1", "a2", "b1", "b2", "b3", "c1"], (item) => item[0]);
    expect(takeSections(sections, 4)).toEqual([
      { id: "a", start: 0, items: ["a1", "a2"] },
      { id: "b", start: 2, items: ["b1", "b2"] },
    ]);
    expect(takeSections(sections, 2)).toEqual([sections[0]]);
    expect(takeSections(sections, 60)).toEqual(sections);
  });
});

describe("stepSuggestion", () => {
  it("reaches the close row from the first item and wraps back from it", () => {
    // Three items (0, 1, 2) and the close row at index 3.
    expect(stepSuggestion(0, 3, "up")).toBe(3);
    expect(stepSuggestion(3, 3, "down")).toBe(0);
    expect(stepSuggestion(2, 3, "down")).toBe(3);
    expect(stepSuggestion(3, 3, "up")).toBe(2);
    expect(stepSuggestion(1, 3, "down")).toBe(2);
  });

  it("starts from nothing highlighted, and offers only the close row when nothing matches", () => {
    expect(stepSuggestion(-1, 3, "down")).toBe(0);
    expect(stepSuggestion(-1, 3, "up")).toBe(3);
    expect(stepSuggestion(-1, 0, "down")).toBe(0);
    expect(stepSuggestion(0, 0, "down")).toBe(0);
    expect(stepSuggestion(0, 0, "up")).toBe(0);
  });
});

describe("stepSuggestionSection", () => {
  // Rows 0-2, 3, 4-5, then the close row at 6.
  const sections = [
    { start: 0, items: [1, 2, 3] }, { start: 3, items: [4] }, { start: 6, items: [] }, { start: 4, items: [5, 6] },
  ].sort((a, b) => a.start - b.start);

  it("goes to the first row of the next or previous section, the close row last", () => {
    expect(stepSuggestionSection(1, sections, 6, "down")).toBe(3);
    expect(stepSuggestionSection(3, sections, 6, "down")).toBe(4);
    expect(stepSuggestionSection(5, sections, 6, "down")).toBe(6);
    expect(stepSuggestionSection(6, sections, 6, "down")).toBe(0);
    expect(stepSuggestionSection(5, sections, 6, "up")).toBe(3);
    expect(stepSuggestionSection(2, sections, 6, "up")).toBe(6);
    expect(stepSuggestionSection(6, sections, 6, "up")).toBe(4);
  });

  it("starts from nothing highlighted, and stays on the close row when nothing matches", () => {
    expect(stepSuggestionSection(-1, sections, 6, "down")).toBe(0);
    expect(stepSuggestionSection(-1, sections, 6, "up")).toBe(6);
    expect(stepSuggestionSection(0, [], 0, "down")).toBe(0);
  });

  it("is what ⌘ or Ctrl adds to an arrow", () => {
    const key = (patch: Partial<KeyboardEvent>) => ({ key: "ArrowDown", metaKey: false, ctrlKey: false, ...patch });
    expect(walkSuggestions(key({}), 0, sections, 6)).toBe(1);
    expect(walkSuggestions(key({ metaKey: true }), 0, sections, 6)).toBe(3);
    expect(walkSuggestions(key({ ctrlKey: true, key: "ArrowUp" }), 4, sections, 6)).toBe(3);
  });
});

describe("mentionSection", () => {
  it("groups by what a mention cites, related-by-meaning issues apart", () => {
    expect(mentionSection({ type: "numo" })).toBe("people");
    expect(mentionSection({ type: "member" })).toBe("people");
    expect(mentionSection({ type: "forge" })).toBe("people");
    expect(mentionSection({ type: "issue" })).toBe("issues");
    expect(mentionSection({ type: "issue", semantic: true })).toBe("semantic");
    expect(mentionSection({ type: "objective" })).toBe("objectives");
    expect(mentionSection({ type: "page" })).toBe("pages");
    expect(mentionSection({ type: "project" })).toBe("projects");
    expect(mentionSection({ type: "resource" })).toBe("resources");
  });
});
