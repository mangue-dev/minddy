import { describe, expect, it } from "vitest";
import {
  filterMentionItems,
  findActiveMentionQuery,
  findActiveTriggerQuery,
  orderMentionItems,
  withDateMentions,
} from "@/lib/mention-menu";
import { groupBySection, mentionSection } from "@/lib/suggestion-menu";

describe("findActiveMentionQuery", () => {
  it("opens on an at sign and keeps single spaces inside the query", () => {
    expect(findActiveMentionQuery("Ask @")).toEqual({
      start: 4,
      end: 5,
      query: "",
    });
    expect(findActiveMentionQuery("Ask @release planning")).toEqual({
      start: 4,
      end: 21,
      query: "release planning",
    });
    expect(findActiveMentionQuery("Ask @release ")?.query).toBe("release ");
  });

  it("ends mention mode on two consecutive spaces", () => {
    expect(findActiveMentionQuery("Ask @release  ")).toBeNull();
    expect(findActiveMentionQuery("Ask @release \u00a0")).toBeNull();
  });

  it("does not interpret email addresses or a second at sign as mentions", () => {
    expect(findActiveMentionQuery("hello@example.com")).toBeNull();
    expect(findActiveMentionQuery("Ask @first@second")).toBeNull();
  });

  it("supports a mention at the start of a new line", () => {
    expect(findActiveMentionQuery("First line\n@road map")).toEqual({
      start: 11,
      end: 20,
      query: "road map",
    });
  });
});

describe("mention menu results", () => {
  const items = [
    { type: "issue", label: "MIN-12", keywords: ["Release planning"] },
    { type: "member", label: "Release Planner" },
    { type: "page", label: "Release planning guide" },
    { type: "issue", label: "MIN-13", keywords: ["Release planning notes"] },
    { type: "objective", label: "Release planning" },
  ];

  it("keeps source order within groups and moves tickets last", () => {
    expect(orderMentionItems(items).map((item) => item.type)).toEqual([
      "member",
      "page",
      "objective",
      "issue",
      "issue",
    ]);
  });

  it("matches multi-word queries and keeps matching tickets last", () => {
    expect(
      filterMentionItems(items, "release planning").map((item) => item.type),
    ).toEqual(["page", "objective", "issue", "issue"]);
  });

  it("places Numo first only when the assistant matches the query", () => {
    const options = [...items, { type: "numo", label: "Numo", keywords: ["assistant"] }];
    expect(filterMentionItems(options, "")[0].type).toBe("numo");
    expect(filterMentionItems(options, "num").map((item) => item.type)).toEqual(["numo"]);
    expect(filterMentionItems(options, "release").some((item) => item.type === "numo")).toBe(false);
  });

  it("does not cap the number of results", () => {
    const many = Array.from({ length: 18 }, (_, index) => ({
      type: index % 3 === 0 ? "issue" : "page",
      label: `Result ${index}`,
    }));
    expect(filterMentionItems(many, "")).toHaveLength(18);
  });
});

describe("issue order in mention menus (MIN-726)", () => {
  const items = [
    { type: "issue", label: "MIN-1", keywords: ["Login fails"], status: "done" },
    { type: "member", label: "Login Bot" },
    { type: "issue", label: "MIN-2", keywords: ["Login page"], status: "triage" },
    { type: "issue", label: "MIN-3", keywords: ["Login copy"], status: "todo" },
    { type: "issue", label: "MIN-4", keywords: ["Login redirect"], status: "in_review" },
  ];

  it("lists issues under way first and closed or triage issues last, after the other options", () => {
    expect(filterMentionItems(items, "login").map((item) => item.label)).toEqual([
      "Login Bot", "MIN-4", "MIN-3", "MIN-1", "MIN-2",
    ]);
  });

  it("puts the issue whose identifier is typed before every tier", () => {
    expect(filterMentionItems(items, "min-1").map((item) => item.label)[0]).toBe("MIN-1");
  });
});

describe("a mention in brackets", () => {
  it("opens right after the bracket, whether or not it is already closed after the caret", () => {
    expect(findActiveMentionQuery("(@")).toEqual({ start: 1, end: 2, query: "" });
    expect(findActiveMentionQuery("See (@login bug")).toEqual({ start: 5, end: 15, query: "login bug" });
    expect(findActiveMentionQuery("[@cam")?.query).toBe("cam");
  });

  it("ends with its bracket, a pair inside the query left alone", () => {
    expect(findActiveMentionQuery("(@)")).toBeNull();
    expect(findActiveMentionQuery("(@login) and then")).toBeNull();
    expect(findActiveMentionQuery("(@Billing (beta)")?.query).toBe("Billing (beta)");
    // Without a bracket before it, a parenthesis is a character like another.
    expect(findActiveMentionQuery("Ask @Billing (beta)")?.query).toBe("Billing (beta)");
  });

  it("leaves addresses and paths alone", () => {
    expect(findActiveMentionQuery("(cam@example")).toBeNull();
    expect(findActiveTriggerQuery("(/usr", "/")).toBeNull();
  });
});

describe("findActiveTriggerQuery", () => {
  it("reads “/” like “@”: one space stays, two end the query", () => {
    expect(findActiveTriggerQuery("text /bullet li", "/")?.query).toBe("bullet li");
    expect(findActiveTriggerQuery("text /bullet  ", "/")).toBeNull();
    expect(findActiveTriggerQuery("http://example", "/")).toBeNull();
    // macOS turns a double space into a period and a space.
    expect(findActiveTriggerQuery("text /bullet. ", "/")).toBeNull();
    expect(findActiveMentionQuery("Ask @cam. ")).toBeNull();
  });

  it("ends a bare trigger on its first space, for good", () => {
    expect(findActiveTriggerQuery("text / ", "/")).toBeNull();
    expect(findActiveMentionQuery("Ask @\u00a0")).toBeNull();
    // Typing on after that space does not reopen the query.
    expect(findActiveMentionQuery("Ask @ cam")).toBeNull();
  });
});

describe("contextual mention sections", () => {
  const items = [
    { type: "numo", label: "Numo" },
    { type: "member", label: "Ada" },
    { type: "issue", label: "MIN-1", status: "todo" },
    { type: "issue", label: "MIN-2", status: "todo", section: "relations" },
    { type: "page", label: "Child", section: "subpages" },
  ];

  it("lists what the surface is tied to before everything else", () => {
    expect(orderMentionItems(items).map((item) => item.label)).toEqual([
      "MIN-2", "Child", "Numo", "Ada", "MIN-1",
    ]);
  });

  it("keeps them first while a query filters the list", () => {
    expect(filterMentionItems(items, "min").map((item) => item.label)).toEqual(["MIN-2", "MIN-1"]);
  });

  it("files a lifted option under its own section, not its type's", () => {
    const { sections } = groupBySection(orderMentionItems(items), mentionSection as (item: typeof items[number]) => string | null);
    expect(sections.map((section) => section.id)).toEqual(["relations", "subpages", "people", "issues"]);
  });
});

describe("tickets last, pull requests under them (MIN-1009)", () => {
  const items = [
    { type: "pull_request", label: "#12 Release notes" },
    { type: "issue", label: "MIN-7", keywords: ["Release checklist"], status: "todo" },
    { type: "routine", label: "Release digest" },
    { type: "mcp", label: "Release server" },
    { type: "skill", label: "release-notes" },
    { type: "page", label: "Release guide" },
    { type: "cycle", label: "Release cycle" },
  ];

  it("lists every other target before the tickets, and pull requests after them", () => {
    expect(filterMentionItems(items, "release").map((item) => item.type)).toEqual([
      "routine", "mcp", "skill", "page", "cycle", "issue", "pull_request",
    ]);
  });

  it("files the sections in that order", () => {
    const { sections } = groupBySection(
      orderMentionItems(items),
      mentionSection as (item: typeof items[number]) => string | null,
    );
    expect(sections.map((section) => section.id).slice(-2)).toEqual(["issues", "pullRequests"]);
  });

  it("adds suggested dates above the tickets, or first when the query is a date", () => {
    const ordered = orderMentionItems(items);
    const dates = [{ type: "date", label: "Tomorrow" }];
    expect(withDateMentions(ordered, dates, false).map((item) => item.type).slice(-3)).toEqual([
      "date", "issue", "pull_request",
    ]);
    expect(withDateMentions(ordered, dates, true)[0].type).toBe("date");
    expect(withDateMentions([{ type: "page", label: "Guide" }], dates, false).map((item) => item.type)).toEqual([
      "page", "date",
    ]);
  });

  it("keeps a contextual issue at the top when dates are added", () => {
    const withContext = [{ type: "issue", label: "MIN-2", section: "relations" }, ...items];
    const merged = withDateMentions(orderMentionItems(withContext), [{ type: "date", label: "Today" }], false);
    expect(merged[0].label).toBe("MIN-2");
    expect(merged.findIndex((item) => item.type === "date")).toBe(
      merged.findIndex((item) => item.label === "MIN-7") - 1,
    );
  });
});
