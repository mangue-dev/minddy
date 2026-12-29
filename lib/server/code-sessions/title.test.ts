import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const generateShortTitle = vi.fn();
vi.mock("@/lib/server/short-title", () => ({
  SHORT_TITLE_MODEL_KEY: "conversation_title_model",
  generateShortTitle: (...args: unknown[]) => generateShortTitle(...args),
}));
const hasUsageBudget = vi.fn();
vi.mock("@/lib/server/usage", () => ({ hasUsageBudget: (...args: unknown[]) => hasUsageBudget(...args) }));
const updateCodeSession = vi.fn();
const loadIssueTitles = vi.fn();
/** The issues of the project, by number, as the store returns them. */
const stored = vi.hoisted(() => ({ issues: [] as Array<{ number: number; title: string }>, asked: [] as number[] }));
vi.mock("@/lib/server/issue-store", () => ({
  loadIssueTitles: (...args: unknown[]) => loadIssueTitles(...args),
  issueStore: () => {
    const query = {
      select: () => query,
      eq: () => query,
      in: (_column: string, numbers: number[]) => { stored.asked = numbers; return query; },
      is: async () => ({ data: stored.issues.filter((issue) => stored.asked.includes(issue.number)), error: null }),
    };
    return query;
  },
}));
vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => {
    const query = { select: () => query, eq: () => query, maybeSingle: async () => ({ data: { key: "MIN" }, error: null }) };
    return { from: () => query };
  },
}));
vi.mock("./repository", () => ({ updateCodeSession: (...args: unknown[]) => updateCodeSession(...args) }));

import { buildShortIssuePrompt, buildShortMultiIssuePrompt } from "@/lib/issue-prompt";

import { titleCodeSession, writesOwnCodeTitle } from "./title";

const row = { id: "s1", user_id: "u1", project_id: "p1", issue_id: null as string | null, heartbeat_at: null, pull_request_id: null, without_folder: false };
const title = () => titleCodeSession({ row, userId: "u1", message: "Fix the login redirect after OAuth", locale: "fr" });

describe("titleCodeSession (MIN-1197)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    hasUsageBudget.mockResolvedValue(true);
    generateShortTitle.mockResolvedValue("Redirection après connexion");
  });

  it("writes Numo's short title on the session, billed to its author as a code title", async () => {
    await title();
    expect(generateShortTitle).toHaveBeenCalledWith(expect.objectContaining({
      text: "Fix the login redirect after OAuth", kind: "code", locale: "fr",
      usage: { feature: "code_title", userId: "u1", projectId: "p1" },
    }));
    expect(updateCodeSession).toHaveBeenCalledWith(row, { title: "Redirection après connexion" });
  });

  it("keeps the first line without budget left, or when the titler gives nothing", async () => {
    hasUsageBudget.mockResolvedValueOnce(false);
    await title();
    expect(generateShortTitle).not.toHaveBeenCalled();
    generateShortTitle.mockResolvedValueOnce(null);
    await title();
    expect(updateCodeSession).not.toHaveBeenCalled();
  });

  it("never throws", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    updateCodeSession.mockRejectedValueOnce(new Error("down"));
    await expect(title()).resolves.toBeUndefined();
  });

  it("leaves OpenCode's conversations to the title OpenCode publishes", () => {
    expect(writesOwnCodeTitle("opencode")).toBe(true);
    expect(writesOwnCodeTitle("claude")).toBe(false);
    expect(writesOwnCodeTitle("codex")).toBe(false);
  });
});

describe("the titles of the issues a conversation is about (MIN-1409)", () => {
  const ISSUE = { identifier: "MIN-42" };
  const read = async (message: string, issueId: string | null) => {
    await titleCodeSession({ row: { ...row, issue_id: issueId }, userId: "u1", message, locale: "en" });
    return generateShortTitle.mock.lastCall?.[0].text as string;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    hasUsageBudget.mockResolvedValue(true);
    generateShortTitle.mockResolvedValue("Sidebar flickering");
    loadIssueTitles.mockResolvedValue(new Map([["i1", "The sidebar flickers"]]));
    stored.issues = [{ number: 7, title: "Export as PDF" }, { number: 42, title: "The sidebar flickers" }];
    stored.asked = [];
  });

  it("gives the titler the issue's title, without the instructions minddy wrote for the agent", async () => {
    expect(await read(buildShortIssuePrompt(ISSUE, "implement"), "i1"))
      .toBe("Issue: The sidebar flickers\n\nMessage: Implement minddy issue MIN-42.");
    expect(loadIssueTitles).toHaveBeenCalledWith(expect.anything(), ["i1"], ["p1"], "u1");
  });

  it("gives it the person's own request with the issue's title", async () => {
    expect(await read(buildShortIssuePrompt(ISSUE, "custom", { request: "Only write the tests" }), "i1"))
      .toBe("Issue: The sidebar flickers\n\nMessage: Only write the tests");
  });

  it("reads the issues of the project that a message on several issues names, in its order", async () => {
    const text = await read(buildShortMultiIssuePrompt([ISSUE, { identifier: "MIN-7" }, { identifier: "PAT-3" }]), null);
    expect(stored.asked).toEqual([42, 7]);
    expect(text).toMatch(/^Issue: The sidebar flickers\nIssue: Export as PDF\n\nMessage: Implement these minddy issues/);
  });

  it("titles from the message alone when it names no issue, or when the issue cannot be read", async () => {
    expect(await read("Encode it in UTF-8", null)).toBe("Encode it in UTF-8");
    expect(stored.asked).toEqual([]);
    vi.spyOn(console, "error").mockImplementation(() => {});
    loadIssueTitles.mockRejectedValueOnce(new Error("down"));
    expect(await read("Fix the flicker", "i1")).toBe("Fix the flicker");
    expect(updateCodeSession).toHaveBeenCalledTimes(2);
  });
});
