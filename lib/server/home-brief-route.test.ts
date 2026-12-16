import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

/**
 * GET/POST /api/home/brief (MIN-930): reading Numo's word never calls a
 * model, shows nothing when background Numo is off or the journal holds
 * nothing open or unseen, and marking it seen touches only the entries the
 * user's own version covers.
 */

vi.mock("server-only", () => ({}));

const BRIEF = "66666666-6666-4666-8666-666666666666";

const mocks = vi.hoisted(() => ({
  metadata: {} as Record<string, unknown>,
  states: [] as Array<{ id: string; closed_at: string | null; seen_at: string | null }>,
  scheduleHomeBriefRewrite: vi.fn(),
  brief: null as Record<string, unknown> | null,
  conversationExists: true,
  entryIds: null as string[] | null,
  forecast: null as Record<string, unknown> | null,
  issueStatus: "in_review",
  mentionsFail: false,
  routineRuns: null as Map<string, { status: string; day: string | null }> | null,
  routineLatestRuns: vi.fn(),
  markJournalEntriesSeen: vi.fn(async (_service: unknown, _user: string, ids: string[]) => ids.length),
}));

vi.mock("@/lib/server/api-auth", () => ({
  getAuthedUser: async () => ({ ok: true, user: { id: "user-1", user_metadata: mocks.metadata } }),
}));
vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    from: () => {
      const chain = {
        select: () => chain,
        eq: () => chain,
        maybeSingle: async () => ({ data: mocks.conversationExists ? { id: "conv-1" } : null }),
      };
      return chain;
    },
  }),
}));
vi.mock("@/lib/server/numo/journal-content", () => ({
  listJournalEntryStates: async () => mocks.states,
  markJournalEntriesSeen: mocks.markJournalEntriesSeen,
  isJournalUuid: (value: unknown) => typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value),
}));
vi.mock("@/lib/server/mention-access", () => ({
  MAX_MENTION_REFS: 200,
  mentionKey: (ref: { type: string; id: string }) => `${ref.type}:${ref.id}`,
  readResultForReader: async (_user: string, value: unknown) =>
    JSON.parse(JSON.stringify(value).replaceAll("[@](mention:issue/i1)", "[@MIN-42](mention:issue/i1)")),
  // The reader may see i1 only, in the status the test sets.
  resolvedMentionsForReader: async (_user: string, refs: Array<{ type: string; id: string }>) => {
    if (mocks.mentionsFail) throw new Error("database");
    return refs.map((ref) => ref.id === "i1"
      ? { ...ref, label: "MIN-42", issueStatus: mocks.issueStatus }
      : ref.id === "r1" ? { ...ref, label: "Weekly Supabase review" } : { ...ref, label: null });
  },
}));
vi.mock("@/lib/server/numo/home-brief", () => ({
  scheduleHomeBriefRewrite: mocks.scheduleHomeBriefRewrite,
}));
vi.mock("@/lib/server/numo/routine-latest-runs", () => ({
  routineLatestRuns: (...args: unknown[]) => {
    mocks.routineLatestRuns(...args);
    return Promise.resolve(mocks.routineRuns);
  },
}));
vi.mock("@/lib/server/usage-analytics", () => ({ getUsageForecast: async () => mocks.forecast }));
vi.mock("@/lib/server/numo/home-brief-content", () => ({
  getLatestHomeBrief: async () => mocks.brief,
  getHomeBriefEntryIds: async () => mocks.entryIds,
}));

import { GET, POST } from "@/app/api/home/brief/route";
import { homeBriefDigest } from "@/lib/server/numo/home-brief-prompt";

const OLD = "2026-11-08T08:00:00.000Z";

const get = async () => (await GET(new NextRequest("http://localhost/api/home/brief"))).json();
const post = (body: unknown) => POST(new NextRequest("http://localhost/api/home/brief", {
  method: "POST", body: JSON.stringify(body), headers: { "Content-Type": "application/json" },
}));

describe("/api/home/brief", () => {
  beforeEach(() => {
    mocks.metadata = {};
    mocks.states = [{ id: "e1", closed_at: null, seen_at: null }];
    mocks.scheduleHomeBriefRewrite.mockClear();
    mocks.conversationExists = true;
    mocks.entryIds = null;
    mocks.markJournalEntriesSeen.mockClear();
    mocks.forecast = null;
    mocks.issueStatus = "in_review";
    mocks.mentionsFail = false;
    mocks.routineRuns = null;
    mocks.routineLatestRuns.mockClear();
    mocks.brief = {
      id: BRIEF, content: "MIN-42 waits for your review.", suggestions: [],
      journal_entry_ids: ["e1"], journal_digest: homeBriefDigest([{ id: "e1", state: "open" }]),
      conversation_id: "conv-1", generated_at: OLD,
    };
  });

  it("returns the latest version, its suggestions labelled for the reader", async () => {
    mocks.brief!.suggestions = [{ label: "Review", prompt: "Review [@](mention:issue/i1)" }];
    expect(await get()).toEqual({ brief: {
      id: BRIEF, content: "MIN-42 waits for your review.",
      suggestions: [{ label: "Review", prompt: "Review [@MIN-42](mention:issue/i1)" }],
      generated_at: OLD,
      mentions: [],
    } });
    expect(mocks.scheduleHomeBriefRewrite).not.toHaveBeenCalled();
  });

  it("resolves the word's mentions for the reader, each target once (MIN-1006)", async () => {
    mocks.brief!.content = "[@](mention:issue/i1) waits, and so does [@](mention:issue/i1); [@](mention:page/p9) changed.";
    mocks.brief!.journal_digest = homeBriefDigest([{ id: "e1", state: "open" }], null,
      [{ type: "issue", id: "i1", state: "in_review" }]);
    expect((await get()).brief.mentions).toEqual([
      { type: "issue", id: "i1", label: "MIN-42", issueStatus: "in_review" },
      { type: "page", id: "p9", label: null },
    ]);
  });

  it("hides the word and rewrites it once an issue it cites changed state (MIN-1092)", async () => {
    mocks.brief!.content = "[@](mention:issue/i1) waits for your review.";
    mocks.brief!.journal_digest = homeBriefDigest([{ id: "e1", state: "open" }], null,
      [{ type: "issue", id: "i1", state: "in_review" }]);
    expect((await get()).brief.id).toBe(BRIEF);
    expect(mocks.scheduleHomeBriefRewrite).not.toHaveBeenCalled();

    mocks.issueStatus = "done";
    expect(await get()).toEqual({ brief: null });
    expect(mocks.scheduleHomeBriefRewrite).toHaveBeenCalledWith("user-1");
  });

  it("hides the word and rewrites it once a routine it cites ran again (MIN-1156)", async () => {
    mocks.brief!.content = "[@](mention:routine/r1) is still failing.";
    mocks.brief!.journal_digest = homeBriefDigest([{ id: "e1", state: "open" }], null,
      [{ type: "routine", id: "r1", state: "failed", day: "2026-12-05" }]);
    mocks.routineRuns = new Map([["r1", { status: "failed", day: "2026-12-05" }]]);
    expect((await get()).brief.id).toBe(BRIEF);
    expect(mocks.routineLatestRuns).toHaveBeenCalledWith(expect.anything(), ["r1"]);
    expect(mocks.scheduleHomeBriefRewrite).not.toHaveBeenCalled();

    mocks.routineRuns = new Map([["r1", { status: "completed", day: "2026-12-07" }]]);
    expect(await get()).toEqual({ brief: null });
    expect(mocks.scheduleHomeBriefRewrite).toHaveBeenCalledWith("user-1");
  });

  it("hides a routine failure it can no longer check, and reads no run for a word that cites none", async () => {
    mocks.brief!.content = "[@](mention:routine/r1) is still failing.";
    mocks.brief!.journal_digest = homeBriefDigest([{ id: "e1", state: "open" }], null,
      [{ type: "routine", id: "r1", state: "failed", day: "2026-12-05" }]);
    mocks.routineRuns = null;
    expect(await get()).toEqual({ brief: null });

    mocks.routineLatestRuns.mockClear();
    mocks.brief!.content = "MIN-42 waits for your review.";
    mocks.brief!.journal_digest = homeBriefDigest([{ id: "e1", state: "open" }]);
    expect((await get()).brief.id).toBe(BRIEF);
    expect(mocks.routineLatestRuns).not.toHaveBeenCalled();
  });

  it("shows no word it cannot check: the cited records' states did not load", async () => {
    mocks.mentionsFail = true;
    const response = await GET(new NextRequest("http://localhost/api/home/brief"));
    expect(response.status).toBe(503);
    expect(mocks.scheduleHomeBriefRewrite).not.toHaveBeenCalled();
  });

  it("shows nothing once every covered entry is settled and seen, or when Numo wrote nothing", async () => {
    mocks.brief!.journal_digest = homeBriefDigest([{ id: "e1", state: "settled" }]);
    mocks.states = [{ id: "e1", closed_at: OLD, seen_at: new Date().toISOString() }];
    expect(await get()).toEqual({ brief: null });
    expect(mocks.scheduleHomeBriefRewrite).not.toHaveBeenCalled();
    mocks.brief = null;
    expect(await get()).toEqual({ brief: null });
  });

  it("hides an outdated word and rewrites it: a covered entry was closed or left", async () => {
    mocks.states = [{ id: "e1", closed_at: OLD, seen_at: null }];
    expect(await get()).toEqual({ brief: null });
    mocks.states = [];
    expect(await get()).toEqual({ brief: null });
    expect(mocks.scheduleHomeBriefRewrite).toHaveBeenCalledTimes(2);
  });

  it("does not rewrite a word its own turn may still be replacing", async () => {
    mocks.states = [];
    mocks.brief!.generated_at = new Date().toISOString();
    expect(await get()).toEqual({ brief: null });
    expect(mocks.scheduleHomeBriefRewrite).not.toHaveBeenCalled();
  });

  it("keeps showing settled news seen long ago, and rewrites it away", async () => {
    mocks.brief!.journal_entry_ids = ["e1", "e2"];
    mocks.brief!.journal_digest = homeBriefDigest([{ id: "e1", state: "open" }, { id: "e2", state: "settled" }]);
    mocks.states = [{ id: "e1", closed_at: null, seen_at: OLD }, { id: "e2", closed_at: OLD, seen_at: OLD }];
    expect((await get()).brief.id).toBe(BRIEF);
    expect(mocks.scheduleHomeBriefRewrite).toHaveBeenCalledWith("user-1");
  });

  it("rewrites the word when the budget starts running short (MIN-946)", async () => {
    mocks.forecast = {
      status: "short", usedPercent: 70, projectedPercent: 130,
      runsOutAt: "2026-11-20T12:00:00.000Z", resetsAt: "2026-12-01T00:00:00.000Z",
      daysShort: 10, points: [],
    };
    expect(await get()).toEqual({ brief: null });
    expect(mocks.scheduleHomeBriefRewrite).toHaveBeenCalledTimes(1);
    // A word that already says so stays.
    mocks.brief!.journal_digest = homeBriefDigest([{ id: "e1", state: "open" }], "short:2026-11-20");
    expect((await get()).brief.id).toBe(BRIEF);
    expect(mocks.scheduleHomeBriefRewrite).toHaveBeenCalledTimes(1);
    // No word yet: the warning still gets one.
    mocks.brief = null;
    expect(await get()).toEqual({ brief: null });
    expect(mocks.scheduleHomeBriefRewrite).toHaveBeenCalledTimes(2);
  });

  it("shows nothing while background Numo is switched off", async () => {
    mocks.metadata = { numo_background: "false" };
    expect(await get()).toEqual({ brief: null });
  });

  it("marks seen the entries of the user's own version only", async () => {
    expect((await post({ seen: BRIEF })).status).toBe(404);
    mocks.entryIds = ["e1", "e2"];
    const response = await post({ seen: BRIEF });
    expect(await response.json()).toEqual({ seen: 2 });
    expect(mocks.markJournalEntriesSeen).toHaveBeenCalledWith(expect.anything(), "user-1", ["e1", "e2"]);
    expect((await post({ seen: "MIN-42" })).status).toBe(400);
    expect((await post({ seen: "-".repeat(36) })).status).toBe(400);
  });
});
