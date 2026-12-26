import { beforeEach, describe, expect, it, vi } from "vitest";
import type { NumoJournalEntry } from "./journal-content";

const ISSUE = "44444444-4444-4444-8444-444444444444";
const HIDDEN = "77777777-7777-4777-8777-777777777777";
const ROUTINE = "99999999-9999-4999-8999-999999999999";

const mocks = vi.hoisted(() => ({
  metadata: {} as Record<string, unknown>,
  open: [] as NumoJournalEntry[],
  unseen: [] as NumoJournalEntry[],
  latest: null as { content: string; journal_digest: string } | null,
  issueStatus: "in_review" as string,
  issuePlan: "## Plan" as string | null,
  budget: true,
  answer: null as Record<string, unknown> | null,
  forcedToolCall: vi.fn(),
  writeHomeBrief: vi.fn(),
  forecast: null as Record<string, unknown> | null,
  memories: [] as Array<{ id: string; project_id: string | null; content: string }>,
  accessible: new Set<string>(),
  hidden: new Set<string>(),
  routineRuns: new Map() as Map<string, { status: string; day: string | null }> | null,
  routineLatestRuns: vi.fn(),
}));

vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    auth: { admin: { getUserById: async () => ({
      data: { user: { email: "camille@example.com", user_metadata: mocks.metadata } }, error: null,
    }) } },
  }),
}));
vi.mock("./journal-content", () => ({
  listOpenJournalEntries: async () => mocks.open,
  listUnseenJournalEntries: async () => mocks.unseen,
}));
vi.mock("./memory-content", () => ({ listNumoMemories: async () => mocks.memories }));
vi.mock("./home-brief-content", async (importOriginal) => ({
  ...await importOriginal<typeof import("./home-brief-content")>(),
  getLatestHomeBrief: async () => mocks.latest,
  writeHomeBrief: mocks.writeHomeBrief,
}));
vi.mock("@/lib/server/usage", () => ({ hasUsageBudget: async () => mocks.budget }));
vi.mock("@/lib/server/usage-analytics", () => ({ getUsageForecast: async () => mocks.forecast }));
vi.mock("@/lib/server/project-access", () => ({
  accessibleProjectIds: async (_user: string, ids: string[]) =>
    new Set(ids.filter((id) => mocks.accessible.has(id))),
}));
vi.mock("@/lib/server/hidden-projects", () => ({ hiddenProjectIdSet: async () => new Set(mocks.hidden) }));
vi.mock("@/lib/server/mention-access", () => ({
  // The label the reader may see, as the real relabeling gives it.
  markdownForReader: async (_user: string, markdown: string) =>
    markdown.replace(`[@](mention:issue/${ISSUE})`, `[@MIN-42](mention:issue/${ISSUE})`)
      .replace(`[@](mention:page/${HIDDEN})`, `[@unavailable](mention:page/${HIDDEN})`),
  // ISSUE is the one record the user may open, in the state the test sets.
  resolvedMentionsForReader: async (_user: string, refs: Array<{ type: string; id: string }>) =>
    refs.map((ref) => ref.type === "issue" && ref.id === ISSUE
      ? { ...ref, label: "MIN-42", issueStatus: mocks.issueStatus }
      : ref.type === "routine" && ref.id === ROUTINE
        ? { ...ref, label: "Weekly Supabase review" }
        : { ...ref, label: null }),
  UNAVAILABLE_MENTION_LABEL: "unavailable",
}));
vi.mock("@/lib/server/issue-store", () => ({
  issueStore: () => {
    const query = {
      select: () => query,
      in: () => query,
      is: () => Promise.resolve({ data: [{ id: ISSUE, project_id: "p1", plan: mocks.issuePlan }], error: null }),
    };
    return query;
  },
}));
vi.mock("@/lib/server/model-config", () => ({
  resolveConfiguredModel: async () => ({ model: "deepseek/deepseek-v4-flash" }),
}));
vi.mock("@/lib/server/feedback/forced-tool-call", () => ({
  forcedToolCall: (...args: unknown[]) => {
    mocks.forcedToolCall(...args);
    return Promise.resolve(mocks.answer);
  },
}));
// The latest run of each cited routine (MIN-1156), or null when it did not load.
vi.mock("./routine-latest-runs", () => ({
  routineLatestRuns: (...args: unknown[]) => {
    mocks.routineLatestRuns(...args);
    return Promise.resolve(mocks.routineRuns);
  },
}));
vi.mock("@/lib/server/after-safe", () => ({ afterOrNow: (work: () => unknown) => void work() }));

import { rewriteHomeBrief } from "./home-brief";
import {
  NUMO_HOME_BRIEF_MAX_LENGTH,
  NUMO_HOME_SUGGESTION_LABEL_MAX,
  NUMO_HOME_SUGGESTION_LIMIT,
  NUMO_HOME_SUGGESTION_PROMPT_MAX,
} from "./home-brief-content";
import { homeBriefDigest } from "./home-brief-prompt";

function entry(overrides: Partial<NumoJournalEntry>): NumoJournalEntry {
  return {
    id: "e1", project_id: null, content: "An entry.", source: "wake",
    source_conversation_id: null, created_at: "2026-11-07T10:00:00.000Z",
    seen_at: null, closed_at: null, closed_reason: null, ...overrides,
  };
}

const NOW = new Date("2026-11-08T10:00:00.000Z");

describe("rewriteHomeBrief", () => {
  beforeEach(() => {
    mocks.metadata = { display_name: "Camille Roy", locale: "fr" };
    mocks.open = [];
    mocks.unseen = [];
    mocks.latest = null;
    mocks.issueStatus = "in_review";
    mocks.issuePlan = "## Plan";
    mocks.budget = true;
    mocks.answer = null;
    mocks.forecast = null;
    mocks.memories = [];
    mocks.accessible = new Set();
    mocks.hidden = new Set();
    mocks.forcedToolCall.mockClear();
    mocks.writeHomeBrief.mockReset();
    mocks.routineRuns = new Map();
    mocks.routineLatestRuns.mockClear();
  });

  describe("routines the journal cites (MIN-1156)", () => {
    const failedEarlier = (overrides: Partial<NumoJournalEntry> = {}) => entry({
      id: "routine-1",
      content: `[@](mention:routine/${ROUTINE}) is still failing, no issue created: switch its model or run it again?`,
      created_at: "2026-12-05T08:00:00.000Z",
      ...overrides,
    });
    const LATER = new Date("2026-12-08T10:00:00.000Z");

    it("drops a seen failure that a later run settled, without a model call", async () => {
      mocks.open = [failedEarlier({ seen_at: "2026-12-05T09:00:00.000Z" })];
      mocks.routineRuns = new Map([[ROUTINE, { status: "completed", day: "2026-12-07" }]]);
      expect(await rewriteHomeBrief("user-1", undefined, LATER)).toBe("empty");
      expect(mocks.forcedToolCall).not.toHaveBeenCalled();
      expect(mocks.routineLatestRuns).toHaveBeenCalledWith(expect.anything(), [ROUTINE]);
    });

    it("gives an unseen failure the run that came after it, the one that created issues", async () => {
      mocks.open = [failedEarlier()];
      mocks.routineRuns = new Map([[ROUTINE, { status: "completed", day: "2026-12-07" }]]);
      mocks.answer = { text: "Rien ne vous attend.", suggestions: [] };
      expect(await rewriteHomeBrief("user-1", undefined, LATER)).toBe("written");
      const [, system, message] = mocks.forcedToolCall.mock.calls[0];
      expect(message).toContain(
        `Now: [@](mention:routine/${ROUTINE}) latest run completed on 2026-12-07, after this entry was written.`);
      expect(system).toContain("Never say the routine is failing");
    });

    it("marks the routine unverified when its runs do not load, and stores that in the digest", async () => {
      mocks.open = [failedEarlier()];
      mocks.routineRuns = null;
      mocks.answer = { text: `[@](mention:routine/${ROUTINE}) n'a pas pu être vérifiée.`, suggestions: [] };
      expect(await rewriteHomeBrief("user-1", undefined, LATER)).toBe("written");
      expect(mocks.forcedToolCall.mock.calls[0][2]).toContain(
        `Now: [@](mention:routine/${ROUTINE}) latest run could not be checked.`);
      expect(mocks.writeHomeBrief.mock.calls[0][2].journalDigest).toBe(homeBriefDigest(
        [{ id: "routine-1", state: "open" }], null,
        [{ type: "routine", id: ROUTINE, state: "unverified", day: null }]));
    });
  });

  it("covers the open entries and the settled ones the user has not seen", async () => {
    const waiting = entry({ id: "open-1", content: `[@](mention:issue/${ISSUE}) attend votre relecture.`,
      source_conversation_id: "conv-old", created_at: "2026-11-06T10:00:00.000Z", seen_at: "2026-11-07T09:00:00.000Z" });
    const settled = entry({ id: "closed-1", content: "J'ai trié le retour de Lina.",
      source_conversation_id: "conv-new", closed_at: "2026-11-08T08:00:00.000Z", closed_reason: "Trié." });
    mocks.open = [waiting];
    mocks.unseen = [settled];
    mocks.answer = {
      text: `Bonjour Camille, [@MIN-42](mention:issue/${ISSUE}) attend toujours votre relecture.`,
      suggestions: [{ label: "Relire MIN-42", prompt: `Résume [@MIN-42](mention:issue/${ISSUE}).` }],
    };

    expect(await rewriteHomeBrief("user-1", undefined, NOW)).toBe("written");

    const [, system, message, , , options] = mocks.forcedToolCall.mock.calls[0];
    expect(system).toContain("French");
    expect(system).toContain("Camille Roy");
    expect(message).toContain(`[@MIN-42](mention:issue/${ISSUE}) attend votre relecture.`);
    expect(message).toContain("settled, not seen yet) J'ai trié le retour de Lina.");
    // The entry's records as they are now (MIN-1092).
    expect(message).toContain(`Now: [@](mention:issue/${ISSUE}) in review, with a plan.`);
    expect(options).toMatchObject({ modelKey: "home_brief_model", record: { feature: "numo_home_brief", billTo: { userId: "user-1" } } });
    expect(mocks.writeHomeBrief).toHaveBeenCalledWith(expect.anything(), "user-1", {
      content: `[@](mention:issue/${ISSUE}) attend toujours votre relecture.`,
      suggestions: [{ label: "Relire MIN-42", prompt: `Résume [@](mention:issue/${ISSUE}).` }],
      journalEntryIds: ["open-1", "closed-1"],
      // The word cites MIN-42: its state is part of the digest Home checks.
      journalDigest: homeBriefDigest([{ id: "open-1", state: "open" }, { id: "closed-1", state: "settled" }],
        null, [{ type: "issue", id: ISSUE, state: "in_review" }]),
      conversationId: "conv-new",
    });
  });

  it("leaves room for mandatory reasoning before the longest answer (MIN-1339)", async () => {
    mocks.open = [entry({ id: "open-1" })];
    mocks.answer = { text: "Une entrée vous attend.", suggestions: [] };
    await rewriteHomeBrief("user-1", undefined, NOW);
    const [, , , , , options] = mocks.forcedToolCall.mock.calls[0];
    // Measured on the light tier's models, whose reasoning cannot be disabled.
    const reasoningTokens = 2_645;
    // Mention ids tokenize poorly: count two characters per token.
    const longestAnswerTokens = (NUMO_HOME_BRIEF_MAX_LENGTH + NUMO_HOME_SUGGESTION_LIMIT *
      (NUMO_HOME_SUGGESTION_LABEL_MAX + NUMO_HOME_SUGGESTION_PROMPT_MAX)) / 2;
    expect(options.maxTokens).toBeGreaterThan(reasoningTokens + longestAnswerTokens);
    // Slowest measured generation: about 150 tokens per second.
    expect(options.timeoutMs).toBeGreaterThan(options.maxTokens / 150 * 1_000);
  });

  it("never lets the word point at a record the user may not see", async () => {
    mocks.open = [entry({ id: "open-1", content: `See [@](mention:page/${HIDDEN}) and [@](mention:issue/${ISSUE}).` })];
    mocks.answer = { text: `Read [@Secret](mention:page/${HIDDEN}) and [@MIN-42](mention:issue/${ISSUE}).`, suggestions: [] };
    expect(await rewriteHomeBrief("user-1", undefined, NOW)).toBe("written");
    expect(mocks.writeHomeBrief.mock.calls[0][2].content).toBe(`Read Secret and [@](mention:issue/${ISSUE}).`);
  });

  it("leaves out the entries and memories of a project the user hid (MIN-1016)", async () => {
    mocks.accessible = new Set(["project-shown", "project-hidden"]);
    mocks.hidden = new Set(["project-hidden"]);
    mocks.open = [
      entry({ id: "shown-1", project_id: "project-shown", content: "Shown project entry." }),
      entry({ id: "hidden-1", project_id: "project-hidden", content: "Hidden project entry." }),
    ];
    mocks.memories = [
      { id: "m1", project_id: "project-shown", content: "Shown project memory." },
      { id: "m2", project_id: "project-hidden", content: "Hidden project memory." },
    ];
    mocks.answer = { text: "Une entrée vous attend.", suggestions: [] };

    expect(await rewriteHomeBrief("user-1", undefined, NOW)).toBe("written");

    const [, , message] = mocks.forcedToolCall.mock.calls[0];
    expect(message).toContain("Shown project entry.");
    expect(message).toContain("Shown project memory.");
    expect(message).not.toContain("Hidden project");
    expect(message).not.toContain("project-hidden");
    expect(mocks.writeHomeBrief.mock.calls[0][2].journalEntryIds).toEqual(["shown-1"]);
  });

  it("writes nothing when the only entries are about a hidden project", async () => {
    mocks.accessible = new Set(["project-hidden"]);
    mocks.hidden = new Set(["project-hidden"]);
    mocks.open = [entry({ id: "hidden-1", project_id: "project-hidden", content: "Hidden project entry." })];
    expect(await rewriteHomeBrief("user-1", undefined, NOW)).toBe("empty");
    expect(mocks.forcedToolCall).not.toHaveBeenCalled();
  });

  it("writes nothing and calls no model when nothing is open or unseen", async () => {
    expect(await rewriteHomeBrief("user-1", undefined, NOW)).toBe("empty");
    expect(mocks.forcedToolCall).not.toHaveBeenCalled();
    expect(mocks.writeHomeBrief).not.toHaveBeenCalled();
  });

  it("warns about a budget running out even with an empty journal (MIN-946)", async () => {
    mocks.forecast = {
      status: "short", usedPercent: 70, projectedPercent: 130,
      runsOutAt: "2026-11-20T12:00:00.000Z", resetsAt: "2026-12-01T00:00:00.000Z",
      daysShort: 10, points: [],
    };
    mocks.answer = { text: "À ce rythme, votre budget IA sera épuisé vers le [@](mention:date/2026-11-20).", suggestions: [] };

    expect(await rewriteHomeBrief("user-1", undefined, NOW)).toBe("written");

    const [, , message] = mocks.forcedToolCall.mock.calls[0];
    expect(message).toContain("runs out around [@](mention:date/2026-11-20)");
    expect(mocks.writeHomeBrief).toHaveBeenCalledWith(expect.anything(), "user-1", expect.objectContaining({
      content: "À ce rythme, votre budget IA sera épuisé vers le [@](mention:date/2026-11-20).",
      journalEntryIds: [],
      journalDigest: homeBriefDigest([], "short:2026-11-20"),
    }));
  });

  it("does not pay again for the entries the latest word already covers", async () => {
    mocks.open = [entry({ id: "open-1" })];
    mocks.latest = { content: "Une entrée.", journal_digest: homeBriefDigest([{ id: "open-1", state: "open" }]) };
    expect(await rewriteHomeBrief("user-1", undefined, NOW)).toBe("unchanged");
    expect(mocks.forcedToolCall).not.toHaveBeenCalled();
  });

  it("writes again once a record the latest word cites changed state (MIN-1092)", async () => {
    mocks.open = [entry({ id: "open-1", content: `[@](mention:issue/${ISSUE}) attend votre relecture.` })];
    mocks.latest = {
      content: `[@](mention:issue/${ISSUE}) attend votre relecture.`,
      journal_digest: homeBriefDigest([{ id: "open-1", state: "open" }], null,
        [{ type: "issue", id: ISSUE, state: "in_review" }]),
    };
    expect(await rewriteHomeBrief("user-1", undefined, NOW)).toBe("unchanged");

    mocks.issueStatus = "done";
    mocks.answer = { text: "J'ai noté la fin de la relecture.", suggestions: [] };
    expect(await rewriteHomeBrief("user-1", undefined, NOW)).toBe("written");
    const [, system, message] = mocks.forcedToolCall.mock.calls[0];
    expect(message).toContain(`Now: [@](mention:issue/${ISSUE}) done, with a plan.`);
    expect(system).toContain("that state is the truth");
  });

  it("leaves out a seen entry whose records are all closed now, and tells the rest their state", async () => {
    mocks.issueStatus = "done";
    mocks.issuePlan = null;
    mocks.open = [
      entry({ id: "seen-1", content: `[@](mention:issue/${ISSUE}) attend votre relecture.`, seen_at: "2026-11-07T11:00:00.000Z" }),
      entry({ id: "unseen-1", content: `J'ai fermé [@](mention:issue/${ISSUE}).` }),
      entry({ id: "gone-1", content: "Gone [@](mention:pull_request/66666666-6666-4666-8666-666666666666).", seen_at: "2026-11-07T11:00:00.000Z" }),
    ];
    mocks.answer = { text: "J'ai fermé MIN-42.", suggestions: [] };
    expect(await rewriteHomeBrief("user-1", undefined, NOW)).toBe("written");
    const [, , message] = mocks.forcedToolCall.mock.calls[0];
    expect(message).not.toContain("attend votre relecture");
    expect(message).not.toContain("Gone");
    expect(message).toContain(`J'ai fermé [@MIN-42](mention:issue/${ISSUE}).\n  Now: [@](mention:issue/${ISSUE}) done, no plan.`);
    expect(mocks.writeHomeBrief.mock.calls[0][2].journalEntryIds).toEqual(["unseen-1"]);
  });

  it("keeps the greeting alone when no AI answers (none configured)", async () => {
    mocks.open = [entry({ id: "open-1" })];
    mocks.answer = null;
    expect(await rewriteHomeBrief("user-1", undefined, NOW)).toBe("no_answer");
    expect(mocks.writeHomeBrief).not.toHaveBeenCalled();
  });

  it("stays silent when background Numo or the budget is off", async () => {
    mocks.open = [entry({ id: "open-1" })];
    mocks.metadata = { numo_background: "false" };
    expect(await rewriteHomeBrief("user-1", undefined, NOW)).toBe("switched_off");
    mocks.metadata = { numo_memory: false };
    expect(await rewriteHomeBrief("user-1", undefined, NOW)).toBe("switched_off");
    mocks.metadata = {};
    mocks.budget = false;
    expect(await rewriteHomeBrief("user-1", undefined, NOW)).toBe("budget_exhausted");
    expect(mocks.forcedToolCall).not.toHaveBeenCalled();
  });
});
