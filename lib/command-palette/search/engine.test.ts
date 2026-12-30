import { describe, expect, it } from "vitest";
import { matchesSearch, normalizeSearchText, rankItems, type SearchableItem, type SearchOptions } from "./engine";

const NOW = Date.UTC(2026, 11, 30);
const DAY = 86_400_000;

type Row = SearchableItem & { type?: string };

const TYPES: Record<string, { label: string; boost?: number }> = {
  command: { label: "Go to", boost: 0.1 },
  issue: { label: "Issues" },
  page: { label: "Pages" },
};

/** Titles of the results, best first. */
function search(query: string, rows: Row[], options: SearchOptions<Row> = {}): string[] {
  return rankItems(query, rows, {
    now: NOW,
    categoryOf: (row) => row.type ? TYPES[row.type] : undefined,
    ...options,
  }).map((row) => row.title);
}

function row(title: string, extra: Partial<Row> = {}): Row {
  return { id: title, title, ...extra };
}

describe("text relevance", () => {
  it("ranks an exact title, then its start, a phrase, scattered words, and the middle of a word", () => {
    expect(search("board", [
      row("Keyboard help"),
      row("Share a public board"),
      row("Board filters"),
      row("Board"),
    ])).toEqual(["Board", "Board filters", "Share a public board", "Keyboard help"]);
    expect(search("dark theme", [
      row("Theme picker for dark mode"),
      row("Fix the dark theme"),
    ])).toEqual(["Fix the dark theme", "Theme picker for dark mode"]);
  });

  it("prefers the title with the fewest other words, whatever their length", () => {
    expect(search("new", [row("New objective"), row("New page"), row("New design of the board")]))
      .toEqual(["New objective", "New page", "New design of the board"]);
  });

  it("puts a title above a keyword, and a keyword above an excerpt", () => {
    expect(search("invoice", [
      row("Meeting notes", { description: "we discussed the invoice format" }),
      row("Billing", { keywords: ["invoice"] }),
      row("Send the invoice"),
    ])).toEqual(["Send the invoice", "Billing", "Meeting notes"]);
  });

  it("needs every word, wherever each one is found", () => {
    const rows = [
      row("Export issues", { keywords: ["csv", "download"] }),
      row("Export settings"),
    ];
    expect(search("export csv", rows)).toEqual(["Export issues"]);
    expect(search("export pdf", rows)).toEqual([]);
  });

  it("lets a stop word of the query go unmatched", () => {
    expect(search("open the settings", [row("Open settings"), row("Open pages")])).toEqual(["Open settings"]);
  });

  it("ignores case, accents, ligatures and punctuation", () => {
    expect(normalizeSearchText("  Créer l'équipe — Straße/Œuvre ")).toBe("creer l equipe strasse oeuvre");
    expect(search("creer equipe", [row("Créer l'équipe")])).toEqual(["Créer l'équipe"]);
  });

  it("finds words inside texts written without spaces", () => {
    expect(search("検索", [row("高速な検索機能")])).toEqual(["高速な検索機能"]);
  });

  it("does not look for one or two letters inside words", () => {
    expect(search("ar", [row("Search"), row("Archive")])).toEqual(["Archive"]);
  });

  it("answers punctuation alone with the titles that contain it", () => {
    expect(search("#", [row("Channel #general"), row("Inbox")])).toEqual(["Channel #general"]);
  });

  it("returns everything in place for an empty query", () => {
    expect(search("  ", [row("B"), row("A")])).toEqual(["B", "A"]);
  });
});

describe("acronyms", () => {
  it("matches consecutive initials, with or without stop words", () => {
    const rows = [row("Create a task"), row("Change the color of a tag")];
    expect(search("ct", rows)).toEqual(["Create a task"]);
    expect(search("cat", rows)).toContain("Create a task");
  });

  it("does not read initials with gaps, nor in long titles", () => {
    expect(search("ns", [
      row("New project settings"),
      row("Notify someone when a shared page of the project changes"),
    ])).toEqual([]);
  });
});

describe("typos", () => {
  it("forgives a typo per word, including swapped letters, below every clean match", () => {
    expect(search("serach", [row("Search settings")])).toEqual(["Search settings"]);
    expect(search("chnage theme", [row("Change theme")])).toEqual(["Change theme"]);
    expect(search("label", [row("Lable printer"), row("Relabel issues")])).toEqual(["Relabel issues", "Lable printer"]);
    // Corrected, the words still rank as a phrase.
    expect(search("keybord shortcuts", [row("Add keyboard shortcuts to the login page"), row("Keyboard shortcuts")]))
      .toEqual(["Keyboard shortcuts", "Add keyboard shortcuts to the login page"]);
  });

  it("takes short words and numbers literally", () => {
    expect(search("lot", [row("Log out")])).toEqual([]);
    expect(search("1417", [row("Error 1418")])).toEqual([]);
  });

  it("stays last however often the row is used", () => {
    const usageStats = new Map([["Lable printer", { count: 50, lastUsed: NOW }]]);
    expect(search("label", [row("Lable printer"), row("Relabel issues")], { usageStats }))
      .toEqual(["Relabel issues", "Lable printer"]);
  });
});

describe("identifiers", () => {
  const issues = [
    row("Update to 42 columns", { type: "issue" }),
    row("Login fails", { type: "issue", keywords: ["MIN-42", "42"], exactKeywords: ["MIN-42", "42"], searchBoost: -0.18 }),
    row("Logout", { type: "issue", keywords: ["MIN-421", "421"], exactKeywords: ["MIN-421", "421"] }),
  ];

  it.each(["MIN-42", "min-42", "min 42", "min42", "42", "#42"])("puts %s first, even for a closed issue", (query) => {
    expect(search(query, issues)[0]).toBe("Login fails");
  });

  it("finds identifiers that start with what is typed", () => {
    expect(search("min-4", issues)).toEqual(expect.arrayContaining(["Login fails", "Logout"]));
  });

  it("prefers the pull request for #12 and keeps the issue next", () => {
    expect(search("#12", [
      row("An issue", { exactKeywords: ["MIN-12", "12"] }),
      row("A pull request", { exactKeywords: ["#12", "12"] }),
    ])).toEqual(["A pull request", "An issue"]);
  });
});

describe("context", () => {
  const rows = [
    row("Minddy crashes on launch", { type: "issue", contextKeywords: ["minddy", "MIN"] }),
    row("Settings page is slow", { type: "issue", contextKeywords: ["akopia", "AKP"] }),
    row("Project settings", { id: "akp", type: "command", contextKeywords: ["akopia", "AKP"] }),
    row("Project settings", { id: "min", type: "command", contextKeywords: ["minddy", "MIN"] }),
    row("Roadmap", { type: "page", contextKeywords: ["minddy", "MIN"] }),
  ];

  it("narrows a query with the project a row belongs to", () => {
    expect(rankItems("minddy settings", rows, { now: NOW }).map((item) => item.id)).toEqual(["min"]);
  });

  it("narrows a query with the type of a row", () => {
    expect(search("page road", rows)).toEqual(["Roadmap"]);
  });

  it("ranks what is only inside a project after what is named like it", () => {
    expect(search("minddy", rows)[0]).toBe("Minddy crashes on launch");
    expect(search("minddy", rows)).toContain("Roadmap");
  });
});

describe("priors", () => {
  it("puts the best text first whatever its type", () => {
    expect(search("retry webhook", [
      row("Webhook delivery", { type: "command", keywords: ["retry"] }),
      row("Retry webhook calls", { type: "issue" }),
    ])).toEqual(["Retry webhook calls", "Webhook delivery"]);
  });

  it("puts a command above data with the same title", () => {
    expect(rankItems("inbox", [row("Inbox", { id: "i", type: "issue" }), row("Inbox", { id: "c", type: "command" })], {
      now: NOW,
      categoryOf: (item) => TYPES[item.type!],
    }).map((item) => item.id)).toEqual(["c", "i"]);
  });

  it("prefers the current project, then the fresher row, among equal matches", () => {
    const rows = [
      row("Login bug old", { updatedAt: NOW - 200 * DAY, contextId: "a" }),
      row("Login bug new", { updatedAt: NOW, contextId: "a" }),
      row("Login bug far", { updatedAt: NOW - 200 * DAY, contextId: "b" }),
    ];
    expect(search("login bug", rows)[0]).toBe("Login bug new");
    expect(search("login bug", rows, { context: { currentContextId: "b" } })[0]).toBe("Login bug far");
  });

  it("learns from what is chosen, and forgets it with time", () => {
    const rows = [row("Board"), row("Board view of the team")];
    expect(search("boa", rows)[0]).toBe("Board");
    const usage = (lastUsed: number) => ({ usageStats: new Map([["Board view of the team", { count: 5, lastUsed }]]) });
    expect(search("boa", rows, usage(NOW - DAY))[0]).toBe("Board view of the team");
    expect(search("boa", rows, usage(NOW - 365 * DAY))[0]).toBe("Board");
  });

  it("puts a closed issue after open ones that match as well, but not after a weak match", () => {
    const rows = [
      row("Palette search", { searchBoost: -0.18 }),
      row("Palette search is slow"),
      row("Rework the search of every palette"),
    ];
    expect(search("palette search", rows)).toEqual([
      "Palette search is slow",
      "Palette search",
      "Rework the search of every palette",
    ]);
  });
});

describe("option filter", () => {
  it("keeps the options that contain every word or have these initials", () => {
    expect(matchesSearch("", "Anything")).toBe(true);
    expect(matchesSearch("progress", "In progress")).toBe(true);
    expect(matchesSearch("ip", "In progress")).toBe(true);
    expect(matchesSearch("done", "In progress")).toBe(false);
  });
});
