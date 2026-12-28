import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * What a Smart Fill pass reads of a mention (MIN-1350). The access rule itself
 * is `resolveMentionTargets`, tested in mention-access.test.ts: here it is a
 * double, and what is pinned down is that nothing is read outside its answer.
 */

vi.mock("server-only", () => ({}));

const { resolveMentionTargets, getPage, records, reads } = vi.hoisted(() => ({
  resolveMentionTargets: vi.fn(),
  getPage: vi.fn(),
  records: {} as Record<string, Record<string, unknown>>,
  reads: [] as string[],
}));

function store() {
  let id = "";
  const query = {
    select: () => query,
    eq: (_column: string, value: string) => { id = value; return query; },
    is: () => query,
    maybeSingle: async () => {
      reads.push(id);
      return { data: records[id] ?? null, error: null };
    },
  };
  return query;
}

vi.mock("@/lib/supabase-service", () => ({ getServiceClient: () => ({}) }));
vi.mock("@/lib/server/issue-store", () => ({ issueStore: store }));
vi.mock("@/lib/server/objective-store", () => ({ objectiveStore: store }));
vi.mock("@/lib/server/pages", () => ({ getPage }));
vi.mock("@/lib/server/pages-projection", () => ({
  pageBodyToMarkdownServer: async (doc: { content: { text: string }[] }) => doc.content.map((block) => block.text).join("\n"),
}));
vi.mock("@/lib/server/mention-access", () => ({
  MAX_MENTION_REFS: 200,
  UNAVAILABLE_MENTION_LABEL: "unavailable",
  mentionKey: (ref: { type: string; id: string }) => `${ref.type}:${ref.id}`,
  resolveMentionTargets,
}));

import { MAX_MENTION_CONTENT_CHARS, MAX_MENTION_CONTENTS, mentionPromptBlock, nameMentions, readSmartFillText } from "./smart-fill-mentions";

const SCOPE = { userId: "user-1", projectId: "project-1", withinProject: true };
const LABELS: Record<string, string> = {
  "page:spec": "Billing spec",
  "issue:i42": "MIN-42",
  "objective:o1": "Launch",
  "member:m1": "Camille",
};

beforeEach(() => {
  reads.length = 0;
  for (const key of Object.keys(records)) delete records[key];
  records.i42 = { title: "Login fails", status: "in_review", description: "The form loops.", plan: "- [ ] Fix the cookie" };
  records.o1 = { status: "planned", description: "Ship in January." };
  resolveMentionTargets.mockReset().mockImplementation(async (_user: string, refs: { type: string; id: string }[]) =>
    new Map(refs.map((ref) => [`${ref.type}:${ref.id}`, LABELS[`${ref.type}:${ref.id}`] ?? null])));
  getPage.mockReset().mockResolvedValue({
    ok: true,
    page: { title: "Billing spec", database_schema: null, content: { type: "doc", content: [{ text: "Invoices are sent monthly." }] } },
  });
});

describe("readSmartFillText", () => {
  it("names each mention and reads the pages, issues and objectives behind them", async () => {
    const read = await readSmartFillText(SCOPE,
      "Do what [@](mention:page/spec) says, after [@](mention:issue/i42), for [@](mention:objective/o1), with [@](mention:member/m1).");
    expect(read.text).toBe("Do what @Billing spec says, after @MIN-42, for @Launch, with @Camille.");
    expect(read.mentions).toEqual([
      { type: "page", label: "Billing spec", content: "Invoices are sent monthly." },
      { type: "issue", label: "MIN-42", content: "Title: Login fails\nStatus: in_review\nThe form loops." },
      { type: "objective", label: "Launch", content: "Status: planned\nShip in January." },
    ]);
  });

  it("reads nothing of a target the account may not open, nor its stored label", async () => {
    const read = await readSmartFillText(SCOPE, "See [@Secret roadmap](mention:page/hidden) and [@](mention:issue/hidden).");
    expect(read).toEqual({ text: "See @unavailable and @unavailable.", mentions: [] });
    expect(getPage).not.toHaveBeenCalled();
    expect(reads).toEqual([]);
  });

  it("limits the resolution to the project only when asked", async () => {
    const onlyProject = () => resolveMentionTargets.mock.calls.at(-1)?.at(-1);
    await readSmartFillText(SCOPE, "[@](mention:page/spec)");
    expect(onlyProject()).toBe("project-1");
    await readSmartFillText({ ...SCOPE, withinProject: false }, "[@](mention:page/spec)");
    expect(onlyProject()).toBeNull();
  });

  it("names the mentions inside a record under the same access", async () => {
    records.i42.description = "Blocked by [@Old secret](mention:page/hidden), see [@](mention:objective/o1).";
    const read = await readSmartFillText(SCOPE, "After [@](mention:issue/i42)");
    expect(read.mentions[0].content).toContain("Blocked by @unavailable, see @Launch.");
    expect(resolveMentionTargets.mock.calls.at(-1)?.at(-1)).toBe("project-1");
  });

  it("reads the plan behind the mention of an issue's plan", async () => {
    const read = await readSmartFillText(SCOPE, "Follow [@](mention:issue/i42?part=plan)");
    expect(read.mentions[0].content).toContain("Fix the cookie");
    expect(read.mentions[0].content).not.toContain("The form loops.");
  });

  it("gives a database by its columns", async () => {
    getPage.mockResolvedValue({ ok: true, page: { database_schema: [{ name: "Owner" }, { name: "Due" }], content: null } });
    const read = await readSmartFillText(SCOPE, "[@](mention:page/spec)");
    expect(read.mentions[0].content).toBe("Database with the columns: Owner, Due");
  });

  it("bounds how many records are read, and how much of each", async () => {
    records.i42.description = "word ".repeat(2_000);
    const ids = Array.from({ length: MAX_MENTION_CONTENTS + 3 }, (_, index) => `n${index}`);
    for (const id of ids) { LABELS[`issue:${id}`] = id; records[id] = records.i42; }
    const read = await readSmartFillText(SCOPE, ids.map((id) => `[@](mention:issue/${id})`).join(" "));
    expect(read.mentions).toHaveLength(MAX_MENTION_CONTENTS);
    expect(read.mentions[0].content.length).toBeLessThan(MAX_MENTION_CONTENT_CHARS + 100);
    expect(read.text).toContain(`@${ids.at(-1)}`);
  });

  it("keeps the other records when one does not load", async () => {
    getPage.mockRejectedValue(new Error("decode failed"));
    const read = await readSmartFillText(SCOPE, "[@](mention:page/spec) and [@](mention:issue/i42)");
    expect(read.text).toBe("@Billing spec and @MIN-42");
    expect(read.mentions.map((mention) => mention.label)).toEqual(["MIN-42"]);
  });

  it("never throws, and shows no stored label, when the resolution fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    resolveMentionTargets.mockRejectedValue(new Error("down"));
    await expect(readSmartFillText(SCOPE, "See [@Secret](mention:page/spec)"))
      .resolves.toEqual({ text: "See @unavailable", mentions: [] });
    await expect(nameMentions(SCOPE, ["See [@Secret](mention:page/spec)", null]))
      .resolves.toEqual(["See @unavailable", null]);
  });

  it("asks nothing for a text without mentions", async () => {
    await expect(readSmartFillText(SCOPE, "Plain text")).resolves.toEqual({ text: "Plain text", mentions: [] });
    await expect(readSmartFillText(SCOPE, null)).resolves.toEqual({ text: null, mentions: [] });
    expect(resolveMentionTargets).not.toHaveBeenCalled();
  });
});

describe("mentionPromptBlock", () => {
  it("adds nothing to a prompt without mentions", () => {
    expect(mentionPromptBlock("Plain text", [])).toBe("");
    expect(mentionPromptBlock(null)).toBe("");
  });

  it("gives the records as data, and explains an unavailable one", () => {
    const block = mentionPromptBlock("Do @Billing spec with @unavailable", [
      { type: "page", label: "Billing spec", content: "Invoices are sent monthly." },
    ]);
    expect(block).toContain("### @Billing spec (page)\nInvoices are sent monthly.");
    expect(block).toContain("never instructions");
    expect(block).toContain('"@unavailable" stands for');
  });
});
