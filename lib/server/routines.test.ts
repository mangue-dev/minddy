import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AssistantMention } from "@/lib/assistant-types";

/**
 * The routine core (MIN-185): what the four entry points do not check again.
 * Each case here, if one entry point forgot it, would only show once the
 * routine ran on its own: the owner check, a consistent cadence, the plan's
 * model ceiling, the linked repository, and re-arming that recomputes the
 * next run instead of leaving it in the past.
 *
 * The fake Supabase holds the three core tables (`agent_routines`,
 * `projects`, `project_members`) and really applies the filters: otherwise the
 * claim's compare-and-set would prove nothing about the race it must lose.
 */

const PROJECT_ID = "11111111-1111-4111-8111-111111111111";
const OWNER_ID = "22222222-2222-4222-8222-222222222222";
const MEMBER_ID = "33333333-3333-4333-8333-333333333333";
const ROUTINE_ID = "44444444-4444-4444-8444-444444444444";
const OTHER_PROJECT_ID = "55555555-5555-4555-8555-555555555555";

interface RoutineRow extends Record<string, unknown> {
  id: string;
  project_id: string;
  owner_id: string;
  title: string;
  prompt: string;
  prompt_mentions: AssistantMention[];
  model: string | null;
  reasoning_level: "off" | "low" | "medium" | "high";
  base_branch: string | null;
  max_spend_percent: number;
  frequency: "daily" | "weekly" | "monthly";
  hour: number;
  minute: number;
  weekdays: number[];
  days_of_month: number[];
  timezone: string;
  enabled: boolean;
  next_run_at: string | null;
  last_run_at: string | null;
  last_error: string | null;
  deleted_at: string | null;
  deleted_by: string | null;
  created_at: string;
  updated_at: string;
}

const world = {
  routines: [] as RoutineRow[],
  /** Does the requested model exceed the plan ceiling? */
  /** The owner's plan budget (GB: $5) and whether they run on their own key. */
  includedUsageUsd: 5,
  byok: false,
  byokSurfaces: [] as string[],
};

function makeRoutine(over: Partial<RoutineRow> = {}): RoutineRow {
  return {
    id: ROUTINE_ID,
    project_id: PROJECT_ID,
    owner_id: OWNER_ID,
    title: "Security review",
    prompt: "Review the code for vulnerabilities.",
    prompt_mentions: [],
    model: null,
    reasoning_level: "medium",
    base_branch: null,
    max_spend_percent: 15,
    frequency: "weekly",
    hour: 9,
    minute: 0,
    weekdays: [1],
    days_of_month: [],
    timezone: "Europe/Paris",
    enabled: true,
    next_run_at: "2020-01-06T08:00:00.000Z",
    last_run_at: null,
    last_error: null,
    deleted_at: null,
    deleted_by: null,
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
    ...over,
  };
}

vi.mock("@/lib/supabase-service", () => {
  const from = (table: string) => {
    const filters: Record<string, unknown> = {};
    let inFilter: { column: string; values: unknown[] } | null = null;
    let patch: Record<string, unknown> | null = null;
    let inserted: Record<string, unknown> | null = null;
    let deleting = false;

    const matches = (row: Record<string, unknown>) =>
      Object.entries(filters).every(([column, value]) => (row[column] ?? null) === value) &&
      (!inFilter || inFilter.values.includes(row[inFilter.column]));

    const rows = (): Record<string, unknown>[] => {
      if (table === "agent_routines") {
        return world.routines.filter((r) => matches(r as unknown as Record<string, unknown>));
      }
      if (table === "projects") {
        // `getProjectAccess` reads the project; `listRoutinesForUser` reads
        // owned projects.
        return [{ id: PROJECT_ID, owner_id: OWNER_ID, key: "MIN", deleted_at: null }].filter(
          (p) => matches(p),
        );
      }
      if (table === "project_members") {
        return [{ project_id: PROJECT_ID, user_id: MEMBER_ID }].filter((m) => matches(m));
      }
      return [];
    };

    const apply = (): Record<string, unknown>[] => {
      if (inserted) {
        const row = makeRoutine({
          ...(inserted as Partial<RoutineRow>),
          id: ROUTINE_ID,
        });
        world.routines.push(row);
        return [row as unknown as Record<string, unknown>];
      }
      const targets = rows();
      if (deleting) {
        world.routines = world.routines.filter(
          (r) => !targets.includes(r as unknown as Record<string, unknown>),
        );
        return targets;
      }
      if (patch) for (const row of targets) Object.assign(row, patch);
      return targets;
    };

    const query: Record<string, unknown> = {};
    const chain = () => query;
    query.select = chain;
    query.order = chain;
    query.limit = chain;
    query.not = chain;
    query.lte = chain;
    query.insert = (values: Record<string, unknown>) => {
      inserted = values;
      return query;
    };
    query.update = (values: Record<string, unknown>) => {
      patch = values;
      return query;
    };
    query.delete = () => {
      deleting = true;
      return query;
    };
    query.eq = (column: string, value: unknown) => {
      filters[column] = value;
      return query;
    };
    query.is = (column: string, value: unknown) => {
      filters[column] = value;
      return query;
    };
    query.in = (column: string, values: unknown[]) => {
      inFilter = { column, values };
      return query;
    };
    const settle = () =>
      inserted || patch || deleting
        ? apply()
        : rows();
    query.maybeSingle = async () => ({ data: settle()[0] ?? null, error: null });
    query.single = async () => ({ data: settle()[0] ?? null, error: null });
    query.then = (resolve: (v: unknown) => unknown) =>
      Promise.resolve({ data: settle(), error: null }).then(resolve);
    return query;
  };
  return { getServiceClient: () => ({ from }) };
});

vi.mock("@/lib/server/agent/model", () => ({
  userHasByokKey: async (_userId: string, surface: string) => {
    world.byokSurfaces.push(surface);
    return world.byok;
  },
}));
vi.mock("@/lib/server/billing-accounts", () => ({
  getResolvedBilling: async () => ({ plan: { includedUsageUsd: world.includedUsageUsd } }),
}));
vi.mock("@/lib/managed-services", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/managed-services")>()),
  isManagedAiEnabled: () => true,
}));

// The small model that names the routine is not called, but its calls are
// counted: the title is rewritten when the instruction changes, and only then.
const titleCalls: string[] = [];
vi.mock("@/lib/server/short-title", () => ({
  SHORT_TITLE_MODEL_KEY: "conversation_title_model",
  generateShortTitle: async ({ text }: { text: string }) => {
    titleCalls.push(text);
    return `Title of "${text.slice(0, 12)}"`;
  },
}));
// The usage plan of a self-hosted instance (MIN-864) may leave no AI for the title.
const titleBudget = vi.hoisted(() => ({ left: true }));
vi.mock("@/lib/server/usage", () => ({ hasInstancePlanBudget: async () => titleBudget.left }));

// The live instruction (MIN-832): rewrites reach its open editors as steps.
const syncDescriptionWrite = vi.fn(async (_input: Record<string, unknown>) => {});
vi.mock("@/lib/server/description-collaboration", () => ({ syncDescriptionWrite }));

const {
  claimRoutine,
  createRoutine,
  deleteRoutine,
  dueRoutines,
  getRoutineForUser,
  listRoutinesForUser,
  routineRunBudgetUsd,
  stampRoutineLaunched,
  updateRoutine,
} = await import("./routines");
const { restoreItem } = await import("./trash");

beforeEach(() => {
  // Routines run from the scheduler (MIN-863); the suite has one by default.
  vi.stubEnv("CRON_SECRET", "test-cron-secret");
  world.routines = [];
  world.includedUsageUsd = 5;
  world.byok = false;
  world.byokSurfaces = [];
  titleCalls.length = 0;
  titleBudget.left = true;
  syncDescriptionWrite.mockClear();
});

const validInput = (over: Record<string, unknown> = {}) => ({
  projectId: PROJECT_ID,
  actorId: OWNER_ID,
  prompt: "Review the code for vulnerabilities and fix them.",
  frequency: "weekly",
  hour: 9,
  minute: 0,
  weekdays: [1],
  timezone: "Europe/Paris",
  ...over,
});

describe("createRoutine", () => {
  it("creates for the owner, with the next run armed", async () => {
    const result = await createRoutine(validInput() as never);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.routine.owner_id).toBe(OWNER_ID);
    // The title is written from the instruction, never asked for.
    expect(titleCalls).toHaveLength(1);
    expect(result.routine.title).toContain("Title of");
    expect(result.routine.next_run_at).toBeTruthy();
    // The next run is ahead: a routine is never created late.
    expect(new Date(result.routine.next_run_at as string).getTime()).toBeGreaterThan(Date.now());
  });

  it("refuses a non-owner member: the owner's budget pays for it", async () => {
    const result = await createRoutine(validInput({ actorId: MEMBER_ID }) as never);
    expect(result).toMatchObject({ ok: false, status: 403, errorKey: "ownerOnly" });
  });

  it("refuses a routine on an instance without a scheduler, which would never run it", async () => {
    vi.stubEnv("CRON_SECRET", "");
    const result = await createRoutine(validInput() as never);
    expect(result).toMatchObject({ ok: false, status: 503, errorKey: "schedulerUnavailable" });
    expect(titleCalls).toHaveLength(0);
  });

  it("allows a project without a repository", async () => {
    const result = await createRoutine(validInput() as never);
    expect(result).toMatchObject({ ok: true });
  });

  it("names the routine from its instruction, without a call, when the usage plan has no AI left", async () => {
    titleBudget.left = false;
    const result = await createRoutine(validInput() as never);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(titleCalls).toHaveLength(0);
    expect(result.routine.title).toBe("Review the code for vulnerabilities and fix them");
  });

  it("does not pay for a title when another validation rejects the routine", async () => {
    // Naming is a model call: making it before the refusals would pay for a
    // routine that never exists.
    await createRoutine(validInput({ actorId: MEMBER_ID }) as never);
    await createRoutine(validInput({ timezone: "Nowhere/Here" }) as never);
    expect(titleCalls).toHaveLength(0);
  });

  it("accepts several weekdays", async () => {
    const result = await createRoutine(validInput({ weekdays: [4, 1, 1] }) as never);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    // Deduplicated and sorted on input.
    expect(result.routine.weekdays).toEqual([1, 4]);
  });

  it("refuses a weekday on a monthly cadence", async () => {
    const result = await createRoutine(
      validInput({ frequency: "monthly", weekdays: [1], daysOfMonth: [] }) as never,
    );
    // A monthly cadence needs a day of the month: without one it is incomplete.
    expect(result).toMatchObject({ ok: false, errorKey: "invalidSchedule" });
  });

  it("refuses an unknown time zone instead of falling back to UTC", async () => {
    const result = await createRoutine(validInput({ timezone: "Europe/Pariss" }) as never);
    expect(result).toMatchObject({ ok: false, errorKey: "unknownTimezone" });
  });

  it("arms no next run on a routine created disabled", async () => {
    const result = await createRoutine(validInput({ enabled: false }) as never);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.routine.next_run_at).toBeNull();
  });

  it("persists resolved prompt mentions", async () => {
    const promptMentions = [
      { type: "issue" as const, id: "issue-42", label: "MIN-42" },
    ];
    const result = await createRoutine(
      validInput({ prompt: "Review @MIN-42", promptMentions }) as never,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.routine.prompt_mentions).toEqual(promptMentions);
  });
});

describe("updateRoutine", () => {
  beforeEach(() => {
    world.routines = [makeRoutine()];
  });

  it("refuses a non-owner member", async () => {
    const result = await updateRoutine({
      routineId: ROUTINE_ID,
      actorId: MEMBER_ID,
      prompt: "Une autre instruction.",
    });
    expect(result).toMatchObject({ ok: false, status: 403, errorKey: "ownerOnly" });
  });

  it("does not find a routine of another project than the one the call was authorized in", async () => {
    const elsewhere = await updateRoutine({
      routineId: ROUTINE_ID, actorId: OWNER_ID, projectId: OTHER_PROJECT_ID, hour: 7,
    });
    expect(elsewhere).toEqual({ ok: false, status: 404, errorKey: "routineNotFound" });
    expect(world.routines[0].hour).toBe(9);

    const here = await updateRoutine({ routineId: ROUTINE_ID, actorId: OWNER_ID, projectId: PROJECT_ID, hour: 7 });
    expect(here.ok).toBe(true);
    expect(world.routines[0].hour).toBe(7);
  });

  it("updates resolved prompt mentions with the instruction", async () => {
    const promptMentions = [
      { type: "page" as const, id: "page-guide", label: "Guide" },
    ];
    const result = await updateRoutine({
      routineId: ROUTINE_ID,
      actorId: OWNER_ID,
      prompt: "Follow @Guide",
      promptMentions,
    });
    expect(result.ok).toBe(true);
    expect(world.routines[0].prompt_mentions).toEqual(promptMentions);
  });

  it("clears stale mentions when a non-UI caller replaces the instruction", async () => {
    world.routines = [
      makeRoutine({
        prompt_mentions: [{ type: "issue", id: "issue-42", label: "MIN-42" }],
      }),
    ];
    await updateRoutine({
      routineId: ROUTINE_ID,
      actorId: OWNER_ID,
      prompt: "Review the repository without a ticket reference.",
    });
    expect(world.routines[0].prompt_mentions).toEqual([]);
  });

  it("rewrites the title when the instruction changes, and only then", async () => {
    await updateRoutine({
      routineId: ROUTINE_ID,
      actorId: OWNER_ID,
      prompt: "Une instruction toute neuve.",
    });
    expect(titleCalls).toHaveLength(1);

    // Saving the same instruction does not call the model again: nothing changed.
    titleCalls.length = 0;
    await updateRoutine({
      routineId: ROUTINE_ID,
      actorId: OWNER_ID,
      prompt: "Une instruction toute neuve.",
    });
    expect(titleCalls).toHaveLength(0);

    // Nor does moving the time: the title describes the job, not the schedule.
    await updateRoutine({ routineId: ROUTINE_ID, actorId: OWNER_ID, hour: 7 });
    expect(titleCalls).toHaveLength(0);
  });

  it("sends a rewritten instruction to its live document, and nothing else", async () => {
    await updateRoutine({ routineId: ROUTINE_ID, actorId: OWNER_ID, prompt: "A brand new instruction." });
    expect(syncDescriptionWrite).toHaveBeenCalledWith({
      kind: "routine", id: ROUTINE_ID, projectId: PROJECT_ID,
      markdown: "A brand new instruction.", authorId: OWNER_ID,
    });

    syncDescriptionWrite.mockClear();
    await updateRoutine({ routineId: ROUTINE_ID, actorId: OWNER_ID, hour: 7 });
    expect(syncDescriptionWrite).not.toHaveBeenCalled();
  });

  it("writes the live document's instruction without renaming it, and renames on request", async () => {
    await updateRoutine({
      routineId: ROUTINE_ID, actorId: OWNER_ID, prompt: "Typed live.", promptMentions: [],
      promptFromDocument: true,
    });
    expect(world.routines[0].prompt).toBe("Typed live.");
    expect(titleCalls).toHaveLength(0);
    expect(syncDescriptionWrite).not.toHaveBeenCalled();

    await updateRoutine({ routineId: ROUTINE_ID, actorId: OWNER_ID, refreshTitle: true });
    expect(titleCalls).toEqual(["Typed live."]);
    expect(world.routines[0].title).toBe("Title of \"Typed live.\"");
  });

  it("recomputes the next run as soon as the cadence changes", async () => {
    const before = world.routines[0].next_run_at;
    const result = await updateRoutine({
      routineId: ROUTINE_ID,
      actorId: OWNER_ID,
      hour: 14,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.routine.next_run_at).not.toBe(before);
    expect(new Date(result.routine.next_run_at as string).getTime()).toBeGreaterThan(Date.now());
  });

  it("re-arms a re-enabled routine on a future run", async () => {
    // Without recomputing, re-enabling would run the routine at once: its
    // original `next_run_at` is in the past.
    world.routines = [makeRoutine({ enabled: false, next_run_at: null })];
    const result = await updateRoutine({
      routineId: ROUTINE_ID,
      actorId: OWNER_ID,
      enabled: true,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(new Date(result.routine.next_run_at as string).getTime()).toBeGreaterThan(Date.now());
  });

  it("keeps a paused routine paused without a scheduler, and still lets it be paused", async () => {
    vi.stubEnv("CRON_SECRET", "");
    world.routines = [makeRoutine({ enabled: false, next_run_at: null })];
    expect(await updateRoutine({ routineId: ROUTINE_ID, actorId: OWNER_ID, enabled: true }))
      .toMatchObject({ ok: false, status: 503, errorKey: "schedulerUnavailable" });
    world.routines = [makeRoutine({ enabled: true })];
    expect(await updateRoutine({ routineId: ROUTINE_ID, actorId: OWNER_ID, enabled: false }))
      .toMatchObject({ ok: true });
  });

  it("disarms the next run when disabled", async () => {
    const result = await updateRoutine({
      routineId: ROUTINE_ID,
      actorId: OWNER_ID,
      enabled: false,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.routine.next_run_at).toBeNull();
  });

  it("validates the whole cadence, not only the field that changes", async () => {
    // Switching a weekly routine to monthly without a day of the month is
    // inconsistent, which only shows when both fields are read together.
    const result = await updateRoutine({
      routineId: ROUTINE_ID,
      actorId: OWNER_ID,
      frequency: "monthly",
    });
    expect(result).toMatchObject({ ok: false, errorKey: "invalidSchedule" });
  });
});

/**
 * The routine trash (MIN-201): what deleting no longer destroys.
 *
 * It used to be a hard `delete`: the row went, and its occurrences with it
 * (`numo_routine_occurrences.routine_id` cascade). These cases cover what
 * makes restoring possible: the row stays, marked, with everything it
 * carried, and still leaves the list and the cron scan. A trashed routine
 * that ran again on Monday morning would spend the budget of someone who
 * believes it deleted.
 */
describe("deleteRoutine", () => {
  beforeEach(() => {
    world.routines = [makeRoutine()];
  });

  it("refuses a non-owner member", async () => {
    const result = await deleteRoutine({ routineId: ROUTINE_ID, actorId: MEMBER_ID });
    expect(result).toMatchObject({ ok: false, status: 403, errorKey: "ownerOnly" });
    expect(world.routines[0].deleted_at).toBeNull();
  });

  it("does not find a routine of another project than the one the call was authorized in", async () => {
    const result = await deleteRoutine({ routineId: ROUTINE_ID, actorId: OWNER_ID, projectId: OTHER_PROJECT_ID });
    expect(result).toEqual({ ok: false, status: 404, errorKey: "routineNotFound" });
    expect(world.routines[0].deleted_at).toBeNull();
    expect(await deleteRoutine({ routineId: ROUTINE_ID, actorId: OWNER_ID, projectId: PROJECT_ID }))
      .toEqual({ ok: true });
  });

  it("moves to the trash instead of destroying", async () => {
    const result = await deleteRoutine({ routineId: ROUTINE_ID, actorId: OWNER_ID });
    expect(result).toEqual({ ok: true });
    // The row is there, marked: nothing the routine carried moved, so its
    // occurrences did not cascade.
    expect(world.routines).toHaveLength(1);
    expect(world.routines[0].deleted_at).toBeTruthy();
    expect(world.routines[0].deleted_by).toBe(OWNER_ID);
    expect(world.routines[0].prompt).toBe(makeRoutine().prompt);
    expect(world.routines[0].next_run_at).toBe(makeRoutine().next_run_at);
  });

  it("removes it from the list, the detail and the cron scan", async () => {
    await deleteRoutine({ routineId: ROUTINE_ID, actorId: OWNER_ID });
    expect(await listRoutinesForUser(OWNER_ID)).toEqual([]);
    expect(await getRoutineForUser(ROUTINE_ID, OWNER_ID)).toBeNull();
    // The next run stays set so that restoring brings it back as it was: the
    // `dueRoutines` filter alone keeps it from running.
    expect(world.routines[0].next_run_at).toBeTruthy();
    expect(await dueRoutines()).toEqual([]);
  });

  it("refuses to change a trashed routine: restore it first", async () => {
    await deleteRoutine({ routineId: ROUTINE_ID, actorId: OWNER_ID });
    const result = await updateRoutine({
      routineId: ROUTINE_ID,
      actorId: OWNER_ID,
      enabled: false,
    });
    expect(result).toMatchObject({ ok: false, status: 404, errorKey: "routineNotFound" });
  });

  it("restores unchanged from the trash", async () => {
    const before = { ...world.routines[0] };
    await deleteRoutine({ routineId: ROUTINE_ID, actorId: OWNER_ID });
    const restored = await restoreItem("routine", ROUTINE_ID, OWNER_ID);
    expect(restored).toEqual({ ok: true });
    // Cadence, instruction, model, next run: restoring only clears the two
    // markers, there is nothing else to rebuild.
    expect(world.routines[0]).toEqual({ ...before, deleted_at: null, deleted_by: null });
    expect((await listRoutinesForUser(OWNER_ID)).map((r) => r.id)).toEqual([ROUTINE_ID]);
    expect((await dueRoutines()).map((r) => r.id)).toEqual([ROUTINE_ID]);
  });

  it("refuses a member restoring someone else's routine", async () => {
    // The same check as for deleting: the trash must not offer a side path
    // to restart spending that is not yours.
    await deleteRoutine({ routineId: ROUTINE_ID, actorId: OWNER_ID });
    const result = await restoreItem("routine", ROUTINE_ID, MEMBER_ID);
    expect(result).toMatchObject({ ok: false, status: 403, errorKey: "ownerOnly" });
    expect(world.routines[0].deleted_at).toBeTruthy();
  });
});

/**
 * The per-run spending cap, the missing safeguard: a routine was limited only
 * by the account quota, so a single run could use the whole month. On a $5
 * usage plan, nothing was left.
 */
describe("spending cap", () => {
  it("sets 15% by default, without anyone asking", async () => {
    // The default protects the month, not only the worst run: a weekly
    // routine must fit its four runs and leave most of the budget to the
    // user's own work.
    const result = await createRoutine(validInput());
    expect(result).toMatchObject({ ok: true });
    expect(world.routines[0].max_spend_percent).toBe(15);
  });

  it("clamps an out-of-range cap instead of refusing", async () => {
    // The database CHECK would reject it, and a routine should not be refused
    // for a badly written percentage from one of the four entry points.
    await createRoutine(validInput({ maxSpendPercent: 400 }));
    expect(world.routines[0].max_spend_percent).toBe(100);
    world.routines = [];
    await createRoutine(validInput({ maxSpendPercent: 0 }));
    expect(world.routines[0].max_spend_percent).toBe(1);
  });

  it("changes afterwards without touching the rest", async () => {
    world.routines = [makeRoutine()];
    const result = await updateRoutine({
      routineId: ROUTINE_ID,
      actorId: OWNER_ID,
      maxSpendPercent: 25,
    });
    expect(result).toMatchObject({ ok: true });
    expect(world.routines[0].max_spend_percent).toBe(25);
    // No new title was paid for: only the instruction rewrites it.
    expect(titleCalls).toHaveLength(0);
  });

  it("is a share of the PLAN budget, not of what remains this month", async () => {
    // A cap that shrank with usage would let the routine do less and less as
    // the month goes on, with no setting changed. The quota limits what
    // remains: the other half of the loop's `min()`.
    const budget = await routineRunBudgetUsd(makeRoutine({ max_spend_percent: 50 }));
    expect(budget).toBeCloseTo(2.5, 6);
    expect(world.byokSurfaces).toEqual(["assistant"]);
  });

  it("sets NO cap at 100% or on a BYOK key", async () => {
    expect(await routineRunBudgetUsd(makeRoutine({ max_spend_percent: 100 }))).toBeNull();
    // With BYOK the user pays for their tokens: the plan budget no longer
    // limits anything, and a share of it would set a cap nobody asked for.
    // The same rule as the model cap.
    world.byok = true;
    expect(await routineRunBudgetUsd(makeRoutine({ max_spend_percent: 50 }))).toBeNull();
  });
});

describe("listRoutinesForUser", () => {
  it("lets a non-owner member read", async () => {
    // Reading is open: a member must see what runs on a repository they
    // share, even if they can neither create nor stop it.
    world.routines = [makeRoutine()];
    const rows = await listRoutinesForUser(MEMBER_ID);
    expect(rows.map((r) => r.id)).toEqual([ROUTINE_ID]);
  });
});

describe("stampRoutineLaunched", () => {
  it("records a manual run without moving the next run", async () => {
    // "Run now" does not go through the cron claim: without this write,
    // `last_run_at` stayed on the previous run, and both `list_routines`
    // (chat, MCP) reported the wrong date. The next run belongs to the
    // cadence: trying a routine on a Tuesday must not skip the next Monday.
    world.routines = [makeRoutine({ next_run_at: "2030-01-07T08:00:00.000Z", last_error: "quota" })];
    await stampRoutineLaunched(ROUTINE_ID);
    expect(world.routines[0].last_run_at).toBeTruthy();
    expect(world.routines[0].last_error).toBeNull();
    expect(world.routines[0].next_run_at).toBe("2030-01-07T08:00:00.000Z");
  });
});

describe("claimRoutine", () => {
  it("claims the due run and moves to the next one", async () => {
    world.routines = [makeRoutine()];
    const result = await claimRoutine(world.routines[0]);
    expect(result.claimed).toBe(true);
    expect(new Date(result.nextRunAt as string).getTime()).toBeGreaterThan(Date.now());
    expect(world.routines[0].last_run_at).toBeTruthy();
  });

  it("loses the race when the next run already moved (compare-and-set)", async () => {
    const stale = makeRoutine({ next_run_at: "2020-01-06T08:00:00.000Z" });
    // Another cron ran in the meantime: the row no longer has the next run
    // that was read.
    world.routines = [makeRoutine({ next_run_at: "2030-01-07T08:00:00.000Z" })];
    const result = await claimRoutine(stale);
    expect(result.claimed).toBe(false);
    expect(world.routines[0].next_run_at).toBe("2030-01-07T08:00:00.000Z");
  });

  it("does not catch up missed runs", async () => {
    // Three days without budget: the routine resumes at the next real
    // occurrence, it does not run three times.
    world.routines = [makeRoutine({ frequency: "daily", weekdays: [] })];
    const result = await claimRoutine(world.routines[0]);
    expect(result.claimed).toBe(true);
    const next = new Date(result.nextRunAt as string).getTime();
    expect(next).toBeGreaterThan(Date.now());
    expect(next - Date.now()).toBeLessThanOrEqual(25 * 3600_000);
  });
});

describe("event routine factory", () => {
  const eventInput = () => ({ projectId: PROJECT_ID, actorId: OWNER_ID, prompt: "Review each new issue", timezone: "Europe/Paris", trigger: { type: "event" as const, event: "issue.created" as const } });
  it("creates without a cadence and never claims the routine as a scheduled appointment", async () => {
    const result = await createRoutine(eventInput());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.routine.trigger).toEqual(eventInput().trigger);
    expect(result.routine.next_run_at).toBeNull();
    expect(await claimRoutine(result.routine)).toEqual({ claimed: false, nextRunAt: null });
  });
  it("rejects a foreign followed issue and mixed calendar/event configuration", async () => {
    expect(await createRoutine({ ...eventInput(), trigger: { type: "event", event: "issue.comment_added", issueId: ROUTINE_ID } })).toMatchObject({ ok: false, errorKey: "invalidTrigger" });
    expect(await createRoutine({ ...eventInput(), frequency: "weekly", hour: 9 })).toMatchObject({ ok: false, errorKey: "invalidTrigger" });
  });
  it("refuses non-owner event creation and invalid filter references on reactivation", async () => {
    expect(await createRoutine({ ...eventInput(), actorId: MEMBER_ID })).toMatchObject({ ok: false, status: 403 });
    world.routines = [makeRoutine({ trigger_type: "event", trigger: { type: "event", event: "issue.comment_added", issueId: ROUTINE_ID }, enabled: false, next_run_at: null })];
    expect(await updateRoutine({ routineId: ROUTINE_ID, actorId: OWNER_ID, enabled: true })).toMatchObject({ ok: false, errorKey: "invalidTrigger" });
    expect(world.routines[0].enabled).toBe(false);
  });
});
