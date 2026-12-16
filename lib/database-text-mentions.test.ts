import { describe, expect, it } from "vitest";
import {
  databaseTextDraft,
  databaseTextOverhead,
  databaseTextSearchable,
  databaseTextStored,
  hasDatabaseMention,
} from "./database-text-mentions";

const PAGE = "11111111-1111-4111-8111-111111111111";
const ISSUE = "22222222-2222-4222-8222-222222222222";
const pageLink = `[@](mention:page/${PAGE})`;
const issueLink = `[@](mention:issue/${ISSUE})`;

const labels: Record<string, string> = { [PAGE]: "Roadmap", [ISSUE]: "MIN-42" };

describe("hasDatabaseMention", () => {
  it("tells mentions from plain text and other values", () => {
    expect(hasDatabaseMention(`See ${pageLink}`)).toBe(true);
    expect(hasDatabaseMention("See [the docs](https://example.com)")).toBe(false);
    expect(hasDatabaseMention(42)).toBe(false);
    expect(hasDatabaseMention(null)).toBe(false);
  });
});

describe("databaseTextDraft and databaseTextStored", () => {
  it("leaves plain text alone", () => {
    expect(databaseTextDraft("Call back on Monday", () => "x")).toEqual({ draft: "Call back on Monday", tokens: [] });
    expect(databaseTextStored("Call back on Monday", [])).toBe("Call back on Monday");
  });

  it("shows each mention by its label and stores the same text back", () => {
    const stored = `Blocked by ${issueLink}, see ${pageLink}.`;
    const { draft, tokens } = databaseTextDraft(stored, (link) => labels[link.id]);
    expect(draft).toBe("Blocked by @MIN-42, see @Roadmap.");
    expect(databaseTextStored(draft, tokens)).toBe(stored);
  });

  it("keeps the mentions when the text around them changes", () => {
    const { tokens } = databaseTextDraft(`See ${pageLink}`, (link) => labels[link.id]);
    expect(databaseTextStored("Read @Roadmap first", tokens)).toBe(`Read ${pageLink} first`);
  });

  it("turns a mention the person edited or deleted into the text they typed", () => {
    const { tokens } = databaseTextDraft(`See ${pageLink}`, (link) => labels[link.id]);
    expect(databaseTextStored("See @Roadmaps", tokens)).toBe("See @Roadmaps");
    expect(databaseTextStored("See @Road", tokens)).toBe("See @Road");
    expect(databaseTextStored("See", tokens)).toBe("See");
  });

  it("assigns mentions of one label in the order they were made", () => {
    const other = "33333333-3333-4333-8333-333333333333";
    const stored = `${pageLink} and [@](mention:page/${other})`;
    const { draft, tokens } = databaseTextDraft(stored, () => "Notes");
    expect(draft).toBe("@Notes and @Notes");
    expect(databaseTextStored(draft, tokens)).toBe(stored);
    // A third "@Notes" typed by hand stays text.
    expect(databaseTextStored(`${draft} @Notes`, tokens)).toBe(`${stored} @Notes`);
  });

  it("reads the longest label first", () => {
    const tokens = [
      { text: "@Ann", markdown: "[@](mention:member/ann)" },
      { text: "@Ann Lee", markdown: "[@](mention:member/lee)" },
    ];
    expect(databaseTextStored("@Ann Lee and @Ann", tokens)).toBe(
      "[@](mention:member/lee) and [@](mention:member/ann)",
    );
  });

  it("keeps the stored label of an older mention", () => {
    const stored = `[@Old title](mention:page/${PAGE})`;
    const { draft, tokens } = databaseTextDraft(stored, () => "Roadmap");
    expect(draft).toBe("@Roadmap");
    expect(databaseTextStored(draft, tokens)).toBe(stored);
  });

  it("counts what the links add to the draft's length", () => {
    const { draft, tokens } = databaseTextDraft(pageLink, (link) => labels[link.id]);
    expect(databaseTextOverhead(draft, tokens)).toBe(pageLink.length - "@Roadmap".length);
    expect(databaseTextOverhead("plain", [])).toBe(0);
  });
});

describe("databaseTextSearchable", () => {
  it("never matches the address a mention links to", () => {
    expect(databaseTextSearchable(`See ${pageLink}`)).toBe("See @");
    expect(databaseTextSearchable("plain")).toBe("plain");
  });
});
