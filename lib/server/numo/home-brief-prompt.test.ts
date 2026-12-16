import { describe, expect, it } from "vitest";
import {
  buildHomeBriefSystemPrompt,
  buildHomeBriefUserMessage,
  dropBareHandles,
  homeBriefCoverage,
  homeBriefDigest,
  homeBriefReadableRoutineIds,
  homeBriefRecordClosed,
  homeBriefRecordRefs,
  homeBriefRecordStates,
  homeBriefUsage,
  homeBriefUsageKey,
  keepKnownMentions,
  sanitizeHomeBrief,
  selectHomeBriefEntries,
  stripHomeBriefOpening,
  type HomeBriefEntry,
} from "./home-brief-prompt";

const ISSUE = "44444444-4444-4444-8444-444444444444";
const OTHER = "55555555-5555-4555-8555-555555555555";

function entry(overrides: Partial<HomeBriefEntry> = {}): HomeBriefEntry {
  return {
    id: "e1", age: "today", state: "open", seen: false, project: null,
    text: "PR #12 waits for your review.", closedReason: null, ...overrides,
  };
}

describe("stripHomeBriefOpening", () => {
  // The greeting above the word already greets and names the user (MIN-930).
  it.each([
    ["Bonjour Clément, MIN-42 attend votre relecture.", "Clément Guérin", "MIN-42 attend votre relecture."],
    ["Salut ! Deux tickets attendent.", "Clément", "Deux tickets attendent."],
    ["Hello, two issues wait for you.", "Camille Roy", "Two issues wait for you."],
    ["Hi Camille! Hey, the PR is merged.", "Camille Roy", "The PR is merged."],
    ["Guten Morgen Camille, zwei Tickets warten.", "Camille", "Zwei Tickets warten."],
    ["Hola Camille: dos incidencias te esperan.", "Camille", "Dos incidencias te esperan."],
    ["Buongiorno Camille — due ticket ti aspettano.", "Camille", "Due ticket ti aspettano."],
    ["Olá, Camille! Duas tarefas esperam por você.", "Camille", "Duas tarefas esperam por você."],
    ["Bom dia, a PR foi mesclada.", null, "A PR foi mesclada."],
    ["Camille, la relecture de MIN-42 est faite.", "Camille Roy", "La relecture de MIN-42 est faite."],
  ])("removes the opening of %j", (text, name, expected) => {
    expect(stripHomeBriefOpening(text, name)).toBe(expected);
  });

  it("keeps a sentence that only starts like a greeting or the name", () => {
    expect(stripHomeBriefOpening("Hier, j'ai trié MIN-42.", "Clément")).toBe("Hier, j'ai trié MIN-42.");
    expect(stripHomeBriefOpening("Oil prices are not an issue here.", null)).toBe("Oil prices are not an issue here.");
    expect(stripHomeBriefOpening("Camille Martin a commenté MIN-42.", "Camille Roy"))
      .toBe("Camille Martin a commenté MIN-42.");
  });
});

describe("keepKnownMentions", () => {
  it("turns a mention the journal never linked into its label", () => {
    const text = `[@MIN-42](mention:issue/${ISSUE}) and [@Secret](mention:page/${OTHER}) on [@](mention:date/2026-11-09)`;
    expect(keepKnownMentions(text, new Set([`issue:${ISSUE}`])))
      .toBe(`[@MIN-42](mention:issue/${ISSUE}) and Secret on [@](mention:date/2026-11-09)`);
  });
});

describe("sanitizeHomeBrief", () => {
  const known = new Set([`issue:${ISSUE}`]);

  it("stores mentions without labels and keeps clean suggestions", () => {
    const result = sanitizeHomeBrief({
      text: `Bonjour Camille, [@MIN-42](mention:issue/${ISSUE}) attend votre relecture.`,
      suggestions: [
        { label: "Relire [@MIN-42](mention:issue/" + ISSUE + ") [@demain](mention:date/2026-11-09)", prompt: `Résume [@MIN-42](mention:issue/${ISSUE})` },
        { label: "Relire MIN-42 demain", prompt: "duplicate label" },
        { label: "", prompt: "empty label" },
        { label: "Oui, fais-le seul désormais", prompt: "Oui, trie seul les retours désormais." },
        { label: "Too many", prompt: "a" }, { label: "Still too many", prompt: "b" },
      ],
    }, { name: "Camille", knownMentions: known });
    expect(result?.content).toBe(`[@](mention:issue/${ISSUE}) attend votre relecture.`);
    expect(result?.suggestions).toEqual([
      { label: "Relire MIN-42 demain", prompt: `Résume [@](mention:issue/${ISSUE})` },
      { label: "Oui, fais-le seul désormais", prompt: "Oui, trie seul les retours désormais." },
      { label: "Too many", prompt: "a" },
      { label: "Still too many", prompt: "b" },
    ]);
  });

  it("cuts an over-long text at a sentence, and refuses one without any", () => {
    const sentence = "A".repeat(600) + ". ";
    expect(sanitizeHomeBrief({ text: sentence + sentence, suggestions: [] },
      { name: null, knownMentions: known })?.content).toBe("A".repeat(600) + ".");
    expect(sanitizeHomeBrief({ text: "A".repeat(1_200), suggestions: [] },
      { name: null, knownMentions: known })).toBeNull();
    expect(sanitizeHomeBrief({ text: 42 }, { name: null, knownMentions: known })).toBeNull();
  });
});

describe("prompt and selection", () => {
  it("puts open entries first and shows what the user saw", () => {
    const settled = entry({ id: "e2", state: "settled", text: "MIN-7 was answered.", closedReason: "The client replied." });
    const open = entry({ id: "e1", seen: true });
    expect(selectHomeBriefEntries([settled, open]).map((item) => item.id)).toEqual(["e1", "e2"]);
    const message = buildHomeBriefUserMessage({ name: "Camille Roy", entries: [open, settled], memories: [] });
    expect(message).toContain("still open, seen) PR #12");
    expect(message).toContain("settled, not seen yet) MIN-7 was answered. (settled because: The client replied.)");
    expect(message).toContain("Name: Camille Roy");
  });

  it("states the language and the greeting it continues", () => {
    const prompt = buildHomeBriefSystemPrompt({ locale: "fr", greetings: ["Bonjour, Camille"] });
    expect(prompt).toContain("French");
    expect(prompt).toContain("\"Bonjour, Camille\"");
    expect(prompt).toContain("Never open with a greeting");
  });

  // MIN-1026: "CI of PR 734 at 14 of 17" was outdated minutes after it showed.
  it("asks for a word that still holds the next day, without passing states", () => {
    const prompt = buildHomeBriefSystemPrompt({ locale: "en", greetings: [] });
    expect(prompt).toContain("write only what will still be true then");
    expect(prompt).toContain("Never report a state that changes within minutes or hours");
  });

  it("changes the digest only when the covered entries or their state change", () => {
    const a = homeBriefDigest([entry({ id: "a" }), entry({ id: "b" })]);
    expect(homeBriefDigest([entry({ id: "b" }), entry({ id: "a", seen: true })])).toBe(a);
    expect(homeBriefDigest([entry({ id: "a" }), entry({ id: "b", state: "settled" })])).not.toBe(a);
    expect(homeBriefDigest([entry({ id: "a" })])).not.toBe(a);
  });
});

describe("homeBriefCoverage", () => {
  const brief = {
    journal_entry_ids: ["a", "b"],
    journal_digest: homeBriefDigest([{ id: "a", state: "open" }, { id: "b", state: "settled" }]),
  };
  const now = Date.parse("2026-11-08T12:00:00.000Z");
  const ttl = 10 * 60_000;
  const recent = "2026-11-08T11:58:00.000Z";
  const old = "2026-11-08T10:00:00.000Z";

  it("tells a current word from an outdated, empty or stale one", () => {
    expect(homeBriefCoverage(brief, [{ id: "a", closed_at: null, seen_at: null },
      { id: "b", closed_at: old, seen_at: null }], now, ttl)).toBe("current");
    // A covered entry was closed since, or is gone.
    expect(homeBriefCoverage(brief, [{ id: "a", closed_at: old, seen_at: null },
      { id: "b", closed_at: old, seen_at: null }], now, ttl)).toBe("outdated");
    expect(homeBriefCoverage(brief, [{ id: "a", closed_at: null, seen_at: null }], now, ttl)).toBe("outdated");
    // Seen a moment ago: still the word the user is reading.
    expect(homeBriefCoverage(brief, [{ id: "a", closed_at: null, seen_at: recent },
      { id: "b", closed_at: old, seen_at: recent }], now, ttl)).toBe("current");
    expect(homeBriefCoverage(brief, [{ id: "a", closed_at: null, seen_at: old },
      { id: "b", closed_at: old, seen_at: old }], now, ttl)).toBe("stale_news");
    const settledOnly = { journal_entry_ids: ["b"], journal_digest: homeBriefDigest([{ id: "b", state: "settled" }]) };
    expect(homeBriefCoverage(settledOnly, [{ id: "b", closed_at: old, seen_at: recent }], now, ttl)).toBe("empty");
  });
});

describe("dropBareHandles", () => {
  it("writes a bare @name as the name, and leaves mention links alone", () => {
    expect(dropBareHandles("Lina is waiting (@Lina) for [@MIN-42](mention:issue/i1), mail a@b.c"))
      .toBe("Lina is waiting (Lina) for [@MIN-42](mention:issue/i1), mail a@b.c");
  });
});

describe("the AI budget warning (MIN-946)", () => {
  const forecast = {
    status: "short" as const,
    usedPercent: 61.6,
    projectedPercent: 140,
    runsOutAt: "2026-11-22T06:00:00.000Z",
    resetsAt: "2026-12-01T00:00:00.000Z",
    daysShort: 8,
    points: [],
  };

  it("warns only when the budget runs out before it resets", () => {
    expect(homeBriefUsage(forecast)).toEqual({
      usedPercent: 62, runsOutOn: "2026-11-22", resetsOn: "2026-12-01", daysShort: 8,
    });
    for (const status of ["too_early", "on_track", "tight", "exhausted"] as const) {
      expect(homeBriefUsage({ ...forecast, status, runsOutAt: null }), status).toBeNull();
    }
    expect(homeBriefUsage(null)).toBeNull();
  });

  it("gives the model the warning with date links, and asks for percent only", () => {
    const message = buildHomeBriefUserMessage({ name: null, entries: [], memories: [],
      usage: homeBriefUsage(forecast) });
    expect(message).toContain("62% of the AI budget");
    expect(message).toContain("[@](mention:date/2026-11-22), 8 days before it resets on [@](mention:date/2026-12-01)");
    expect(buildHomeBriefUserMessage({ name: null, entries: [], memories: [] })).not.toContain("AI budget");
    expect(buildHomeBriefSystemPrompt({ locale: "en", greetings: [] })).toMatch(/never an amount of money/);
  });

  it("keeps old digests and makes a changed warning outdated", () => {
    const entries = [{ id: "a", state: "open" as const }];
    expect(homeBriefDigest(entries, null)).toBe(homeBriefDigest(entries));
    const key = homeBriefUsageKey(homeBriefUsage(forecast));
    const brief = { journal_entry_ids: ["a"], journal_digest: homeBriefDigest(entries, key) };
    const now = Date.parse("2026-11-08T12:00:00.000Z");
    const states = [{ id: "a", closed_at: null, seen_at: null }];
    expect(homeBriefCoverage(brief, states, now, 600_000, key)).toBe("current");
    expect(homeBriefCoverage(brief, states, now, 600_000, null)).toBe("outdated");
    expect(homeBriefCoverage(brief, states, now, 600_000, "short:2026-11-24")).toBe("outdated");
  });

  it("keeps a word that carries only the warning", () => {
    const key = "short:2026-11-22";
    const brief = { journal_entry_ids: [], journal_digest: homeBriefDigest([], key) };
    expect(homeBriefCoverage(brief, [], Date.now(), 600_000, key)).toBe("current");
    expect(homeBriefCoverage(brief, [], Date.now(), 600_000, null)).toBe("outdated");
  });
});

describe("the records the word cites (MIN-1092)", () => {
  const PR = "66666666-6666-4666-8666-666666666666";

  it("reads the issues and pull requests a text cites, once each, and their state for the reader", () => {
    const refs = homeBriefRecordRefs(
      `[@](mention:issue/${ISSUE}) and [@](mention:pull_request/${PR}) on [@](mention:page/${OTHER}), again [@](mention:issue/${ISSUE})`);
    expect(refs).toEqual([{ type: "issue", id: ISSUE }, { type: "pull_request", id: PR }]);
    expect(homeBriefRecordStates(refs, [
      { type: "issue", id: ISSUE, label: "MIN-42", issueStatus: "done" },
      { type: "pull_request", id: PR, label: null },
    ])).toEqual([
      { type: "issue", id: ISSUE, state: "done" },
      { type: "pull_request", id: PR, state: null },
    ]);
  });

  it("counts a done, canceled or duplicate issue, a merged or closed pull request and a lost one as closed", () => {
    expect(homeBriefRecordClosed({ type: "issue", id: ISSUE, state: "done" })).toBe(true);
    expect(homeBriefRecordClosed({ type: "issue", id: ISSUE, state: "in_review" })).toBe(false);
    expect(homeBriefRecordClosed({ type: "pull_request", id: PR, state: "merged" })).toBe(true);
    expect(homeBriefRecordClosed({ type: "pull_request", id: PR, state: "open" })).toBe(false);
    expect(homeBriefRecordClosed({ type: "pull_request", id: PR, state: null })).toBe(true);
  });

  it("makes a word outdated once a record it cites moves, and keeps words that cite none", () => {
    const entries = [{ id: "a", state: "open" as const }];
    expect(homeBriefDigest(entries, null, [])).toBe(homeBriefDigest(entries));
    const cited = [{ type: "pull_request" as const, id: PR, state: "open" }];
    const brief = { journal_entry_ids: ["a"], journal_digest: homeBriefDigest(entries, null, cited) };
    const states = [{ id: "a", closed_at: null, seen_at: null }];
    const now = Date.parse("2026-11-08T12:00:00.000Z");
    expect(homeBriefCoverage(brief, states, now, 600_000, null, cited)).toBe("current");
    expect(homeBriefCoverage(brief, states, now, 600_000, null,
      [{ ...cited[0], state: "merged" }])).toBe("outdated");
    expect(homeBriefCoverage(brief, states, now, 600_000, null,
      [{ ...cited[0], state: null }])).toBe("outdated");
  });

  it("gives each entry the state of its records now, and the plan of its issues", () => {
    const message = buildHomeBriefUserMessage({ name: null, memories: [], entries: [entry({
      text: `[@](mention:issue/${ISSUE}) waits for your review.`,
      records: [
        { type: "issue", id: ISSUE, state: "done", hasPlan: false },
        { type: "pull_request", id: PR, state: "merged" },
        { type: "issue", id: OTHER, state: null },
      ],
    })] });
    expect(message).toContain(`waits for your review.\n  Now: [@](mention:issue/${ISSUE}) done, no plan; `
      + `[@](mention:pull_request/${PR}) merged; [@](mention:issue/${OTHER}) no longer available.`);
  });

  it("asks the model to trust the current states and to apply memories to what it brings up", () => {
    const system = buildHomeBriefSystemPrompt({ locale: "en", greetings: [] });
    expect(system).toContain("that state is the truth");
    expect(system).toContain("in what you bring up as much as in how you write");
    expect(system).toContain("issues without a plan");
  });
});

describe("the routines the word cites (MIN-1156)", () => {
  const ROUTINE = "77777777-7777-4777-8777-777777777777";
  const LOST = "88888888-8888-4888-8888-888888888888";

  it("tracks a cited routine by its latest run, and reports it unverified when the run did not load", () => {
    const refs = homeBriefRecordRefs(`[@](mention:routine/${ROUTINE}) failed, see [@](mention:routine/${LOST}).`);
    expect(refs).toEqual([{ type: "routine", id: ROUTINE }, { type: "routine", id: LOST }]);
    const resolved = [
      { type: "routine", id: ROUTINE, label: "Weekly PostHog errors" },
      { type: "routine", id: LOST, label: null },
    ];
    expect(homeBriefReadableRoutineIds(refs, resolved)).toEqual([ROUTINE]);
    const runs = new Map([[ROUTINE, { status: "completed", day: "2026-12-07" }]]);
    expect(homeBriefRecordStates(refs, resolved, runs)).toEqual([
      { type: "routine", id: ROUTINE, state: "completed", day: "2026-12-07" },
      { type: "routine", id: LOST, state: null },
    ]);
    expect(homeBriefRecordStates(refs, resolved, null)[0]).toEqual(
      { type: "routine", id: ROUTINE, state: "unverified", day: null });
  });

  it("counts a routine whose latest run completed as no longer waiting, a failed or unchecked one as waiting", () => {
    expect(homeBriefRecordClosed({ type: "routine", id: ROUTINE, state: "completed", day: "2026-12-07" })).toBe(true);
    expect(homeBriefRecordClosed({ type: "routine", id: ROUTINE, state: "failed", day: "2026-12-07" })).toBe(false);
    expect(homeBriefRecordClosed({ type: "routine", id: ROUTINE, state: "unverified" })).toBe(false);
  });

  it("makes the word outdated once a cited routine runs again, even with the same outcome", () => {
    const entries = [{ id: "a", state: "open" as const }];
    const failed = { type: "routine" as const, id: ROUTINE, state: "failed", day: "2026-12-01" };
    const brief = { journal_entry_ids: ["a"], journal_digest: homeBriefDigest(entries, null, [failed]) };
    const states = [{ id: "a", closed_at: null, seen_at: null }];
    const now = Date.parse("2026-12-08T12:00:00.000Z");
    expect(homeBriefCoverage(brief, states, now, 600_000, null, [failed])).toBe("current");
    expect(homeBriefCoverage(brief, states, now, 600_000, null,
      [{ ...failed, day: "2026-12-07" }])).toBe("outdated");
    expect(homeBriefCoverage(brief, states, now, 600_000, null,
      [{ ...failed, state: "completed", day: "2026-12-07" }])).toBe("outdated");
    expect(homeBriefCoverage(brief, states, now, 600_000, null,
      [{ ...failed, state: "unverified", day: null }])).toBe("outdated");
  });

  it("says when a routine's latest run came after the entry, or could not be checked", () => {
    const message = buildHomeBriefUserMessage({ name: null, memories: [], entries: [
      entry({ text: `[@](mention:routine/${ROUTINE}) is still failing; no issue was created.`,
        writtenOn: "2026-12-05",
        records: [{ type: "routine", id: ROUTINE, state: "completed", day: "2026-12-07" }] }),
      entry({ id: "e2", text: `[@](mention:routine/${LOST}) failed.`, writtenOn: "2026-12-05",
        records: [{ type: "routine", id: LOST, state: "unverified", day: null }] }),
      entry({ id: "e3", text: `[@](mention:routine/${ROUTINE}) failed today.`, writtenOn: "2026-12-07",
        records: [{ type: "routine", id: ROUTINE, state: "failed", day: "2026-12-07" }] }),
      entry({ id: "e4", text: `[@](mention:routine/${ROUTINE}) is new.`, writtenOn: "2026-12-07",
        records: [{ type: "routine", id: ROUTINE, state: "none", day: null }] }),
    ] });
    expect(message).toContain(
      `Now: [@](mention:routine/${ROUTINE}) latest run completed on 2026-12-07, after this entry was written.`);
    expect(message).toContain(`Now: [@](mention:routine/${LOST}) latest run could not be checked.`);
    expect(message).toContain(`Now: [@](mention:routine/${ROUTINE}) latest run failed on 2026-12-07.`);
    expect(message).toContain(`Now: [@](mention:routine/${ROUTINE}) has not run yet.`);
  });

  it("tells the model a settled routine failure is history and an unchecked one is not current", () => {
    const prompt = buildHomeBriefSystemPrompt({ locale: "en", greetings: [] });
    expect(prompt).toContain("Never say the routine is failing");
    expect(prompt).toContain("never repeat what that run produced or did not produce");
    expect(prompt).toContain("\"could not be checked\", nothing confirms the entry");
  });
});
