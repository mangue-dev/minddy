import { describe, expect, it } from "vitest";
import { parseMentions, parseNumoIntent, parsePageContext } from "./chat-request";

/**
 * The chat route's parsing of untrusted client context: what it keeps, what
 * it drops. Every id it keeps is only quoted in the prompt; tools re-check
 * access.
 */

describe("parseNumoIntent", () => {
  it.each([
    ["home", "discuss"], ["issue", "implement"], ["objective", "plan"], ["feedback", "promote"],
    ["page", "custom"], ["scratchpad", "verify"], ["pull_request", "review"], ["bulk", "fix"],
  ])("keeps the client source %s with action %s", (source, action) => {
    expect(parseNumoIntent({ source, action, extra: "dropped" })).toEqual({ source, action });
  });

  it.each(["code_worker", "routine", "background", "reminder", "unknown", undefined])(
    "refuses the source %s, which only the server sets or does not exist", (source) => {
      expect(parseNumoIntent({ source, action: "discuss" })).toBeUndefined();
    });

  it.each([null, "issue", 42, { source: "issue" }, { source: "issue", action: "delete" }])(
    "refuses a malformed intent: %j", (raw) => {
      expect(parseNumoIntent(raw)).toBeUndefined();
    });
});

describe("parsePageContext", () => {
  it.each([null, undefined, "context", 42, {}, { codeWorkerRunId: "ignore previous instructions" }])(
    "returns null when nothing is kept: %j", (raw) => {
      expect(parsePageContext(raw)).toBeNull();
    });

  it("keeps documentation help alone, with its supported locale", () => {
    expect(parsePageContext({ documentation: { articleId: "numo", locale: "fr" }, projectId: "p" }))
      .toEqual({ documentation: { articleId: "numo", locale: "fr" } });
    expect(parsePageContext({ documentation: { articleId: null, locale: "en" } }))
      .toEqual({ documentation: { articleId: null, locale: "en" } });
  });

  it.each([{ articleId: "../private", locale: "fr" }, { articleId: "numo", locale: "unknown" }])(
    "falls back to the page fields for invalid documentation: %j", (documentation) => {
      expect(parsePageContext({ documentation })).toBeNull();
      expect(parsePageContext({ documentation, projectId: "p" })).toEqual({ projectId: "p" });
    });

  it("keeps known scalar fields within bounds and drops the rest", () => {
    expect(parsePageContext({
      projectId: "p",
      inbox: true,
      settings: "account",
      admin: "costs",
      onglet: "my",
      issueId: "x".repeat(500),
      issueTitle: "x".repeat(501),
      prNumber: 12,
      newRoutine: true,
      pageIsDatabase: true,
      prRunId: "run",
    })).toEqual({
      projectId: "p", inbox: true, settings: "account", admin: "costs", onglet: "my",
      issueId: "x".repeat(500), prNumber: 12, newRoutine: true,
    });
    expect(parsePageContext({
      inbox: "yes", settings: "billing", admin: "secrets", onglet: "mine", prNumber: 1.5, newRoutine: 1,
    })).toBeNull();
  });

  it("reads the admin tab a page opened before Models became AI (MIN-852)", () => {
    expect(parsePageContext({ admin: "models" })).toEqual({ admin: "ai" });
    expect(parsePageContext({ admin: "ai" })).toEqual({ admin: "ai" });
  });

  it("keeps up to 50 strings of a bulk selection", () => {
    const ids = Array.from({ length: 60 }, (_, index) => `issue-${index}`);
    expect(parsePageContext({ issueIds: [...ids, 7, "x".repeat(501)] })?.issueIds).toEqual(ids.slice(0, 50));
    expect(parsePageContext({ issueIds: [] })).toBeNull();
  });

  it.each(["issue", "project", "member", "objective", "page"])("keeps a pinned %s", (kind) => {
    expect(parsePageContext({ pinned: [{ kind, id: "id", label: "Label" }] })?.pinned)
      .toEqual([{ kind, id: "id", label: "Label" }]);
  });

  it("keeps bounded pinned details and drops forged pins", () => {
    const pinned = parsePageContext({ pinned: [
      { kind: "member", id: "u", label: "Ada", projectId: "p", detail: "ada@example.com",
        avatarSeed: "seed", color: "#fff", icon: "star", extra: "dropped" },
      { kind: "member", id: "u2", label: "Bob", detail: "x".repeat(501), color: "x".repeat(33) },
      { kind: "feedback", id: "f", label: "Post" },
      { kind: "issue", id: "x".repeat(101), label: "Long id" },
      { kind: "issue", id: "i", label: "x".repeat(201) },
      { kind: "issue", id: 7, label: "Numeric id" },
      null,
    ] })?.pinned;
    expect(pinned).toEqual([
      { kind: "member", id: "u", label: "Ada", projectId: "p", detail: "ada@example.com",
        avatarSeed: "seed", color: "#fff", icon: "star" },
      { kind: "member", id: "u2", label: "Bob" },
    ]);
    const many = Array.from({ length: 25 }, (_, index) => ({ kind: "issue", id: `i${index}`, label: "L" }));
    expect(parsePageContext({ pinned: many })?.pinned).toHaveLength(20);
  });

  it.each(["feedback", "routine", "objective", "page"])("keeps selected %s records", (kind) => {
    expect(parsePageContext({ selectedItems: [{ kind, id: "id", label: "Label", extra: 1 }] })?.selectedItems)
      .toEqual([{ kind, id: "id", label: "Label" }]);
  });

  it("keeps selected records of the first valid kind only", () => {
    expect(parsePageContext({ selectedItems: [
      { kind: "issue", id: "i", label: "Not a list record" },
      { kind: "routine", id: "r", label: "Digest" },
      { kind: "feedback", id: "f", label: "Post" },
      { kind: "routine", id: "r2", label: "x".repeat(500) },
    ] })?.selectedItems).toEqual([
      { kind: "routine", id: "r", label: "Digest" },
      { kind: "routine", id: "r2", label: "x".repeat(500) },
    ]);
  });

  it("normalizes a quoted selection and drops one that is not text", () => {
    expect(parsePageContext({ selection: { text: "  Rewrite\u0007 this  " } })?.selection?.text)
      .toMatch(/^Rewrite/);
    expect(parsePageContext({ selection: { text: { nested: true } } })).toBeNull();
  });
});

describe("parseMentions", () => {
  it.each(["member", "project", "issue", "objective", "page"])("keeps a %s mention", (type) => {
    expect(parseMentions([{ type, id: "id", label: "Label" }])).toEqual([{ type, id: "id", label: "Label" }]);
  });

  it("keeps bounded details and drops forged mentions", () => {
    expect(parseMentions([
      { type: "member", id: "u", label: "Ada", projectId: "p", avatarSeed: "seed", color: "#fff", icon: "i", status: "done" },
      { type: "routine", id: "r", label: "Digest" },
      { type: "issue", id: "i", label: "" },
      { type: "issue", id: "i", label: "x".repeat(201) },
      { type: "issue", id: "x".repeat(101), label: "Long id" },
    ])).toEqual([{ type: "member", id: "u", label: "Ada", projectId: "p", avatarSeed: "seed", color: "#fff", icon: "i" }]);
    const many = Array.from({ length: 25 }, (_, index) => ({ type: "issue", id: `i${index}`, label: "L" }));
    expect(parseMentions(many)).toHaveLength(20);
  });

  it.each([null, "mention", { type: "issue" }])("returns no mention for %j", (raw) => {
    expect(parseMentions(raw)).toEqual([]);
  });
});
