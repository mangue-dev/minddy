import { withEventActor } from "@/lib/server/supabase-fetch";
import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { clampsDays, isRecurrenceCadence, nextSeriesDueDateISO, recurrenceEventValue, recurrenceRule, seriesIdOf } from "@/lib/recurrence";
import { createIssueForProject } from "@/lib/server/create-issue";
import { insertEvents } from "@/lib/server/issue-events";

/**
 * The heart of recurring tickets (MIN-136): a ticket which passes to `done`
 * generates its successor, to `backlog`, at the expiry shifted by one cadence.
 *
 * The invariant held here: ONE single living ticket carries a given recurrence. The
 * cadence is first REMOVED from the terminated ticket by a compare-and-swap
 * (`where recurrence is not null`), and only the one who wins this swap creates
 * the occurrence. Two consequences, both intended:
 *
 * - two concurrent writes (grouped edition which replays, webhook reissued)
 * cannot create two occurrences;
 * - a `done → todo → done` does not recreate anything: the recurrence has moved on
 * the next occurrence, the reopened ticket is just a regular ticket.
 *
 * Called from the deferred effects of lib/server/update-issue.ts — the only
 * status write path (UI, MCP, Numo, agent, sync of deposit).
 */
async function spawnNextOccurrenceUntagged({
  service,
  completed,
  actorId,
  projectName = null,
}: {
  service: SupabaseClient;
  /** The completed ticket line, as update-issue WROTE it (MIN-700): it still
 carries its recurrence, and the fields changed in the closing request. */
  completed: Record<string, unknown>;
  /** Who checked the ticket: author of the following occurrence and its
 creation event — it was his gesture that gave rise to it. */
  actorId: string;
  projectName?: string | null;
}): Promise<void> {
  const cadence = completed.recurrence;
  if (!isRecurrenceCadence(cadence)) return;
  // Every N cadences (MIN-1088): the interval goes with the cadence.
  const rule = recurrenceRule(cadence, completed.recurrence_interval);
  const issueId = completed.id as string;

  // Compare-and-swap: which resets the cadence to null creates the occurrence.
  // The interval goes back to one with it, as on every write that stops a
  // recurrence.
  const { data: claimed, error: claimError } = await service
    .from("issues")
    .update({ recurrence: null, recurrence_interval: 1 })
    .eq("id", issueId)
    .not("recurrence", "is", null)
    .select("id")
    .maybeSingle();
  if (claimError) {
    console.error("[recurrence] claim failed:", claimError.message);
    return;
  }
  if (!claimed) return; // someone else has already created the occurrence

  // The deadline sets the pace, not the closing date: a Monday review
  // checked on Wednesday falls on the following Monday. Without deadline (line
  // written before the rule “a cadence requires a date”), the series stops —
  // the cadence has just been removed, there is nothing to reschedule.
  // The earlier occurrences give back the series' day of the month (MIN-697):
  // a series of the 31st clamped to February 28 returns to March 31. Two
  // monthly or four yearly steps reach the last unclamped one (a series every
  // N months needs as many rows); a few more rows cost nothing and absorb
  // occurrences whose date was edited.
  const seriesId = seriesIdOf({
    id: issueId,
    recurrence_series_id: completed.recurrence_series_id as string | null,
  });
  let earlierDueDates: string[] = [];
  if (completed.due_date && clampsDays(cadence)) {
    const { data: earlierRows, error: earlierError } = await service
      .from("issues")
      .select("due_date")
      .or(`id.eq.${seriesId},recurrence_series_id.eq.${seriesId}`)
      .neq("id", issueId)
      .lt("due_date", completed.due_date as string)
      .order("due_date", { ascending: false })
      .limit(8);
    if (earlierError) {
      console.error("[recurrence] series lookup failed:", earlierError.message);
    }
    earlierDueDates = (earlierRows ?? []).map((row) => row.due_date as string);
  }
  const due = nextSeriesDueDateISO(
    completed.due_date as string | null,
    rule,
    earlierDueDates,
  );
  if (!due) {
    console.error("[recurrence] no due date to schedule from, series stopped:", issueId);
    return;
  }

  const { data: categoryRows } = await service
    .from("issue_categories")
    .select("category_id")
    .eq("issue_id", issueId);

  // What is transmitted: enough to do THE SAME work again. Neither the plan (the
  // log ONE occurrence), nor the parent (the next occurrence is not
  // a sub-ticket of the same site), nor the attachments or comments.
  const result = await createIssueForProject({
    projectId: completed.project_id as string,
    projectName,
    actorId,
    input: {
      title: completed.title,
      description: completed.description ?? null,
      status: "backlog",
      priority: completed.priority,
      effort: completed.effort ?? null,
      assignee_id: completed.assignee_id ?? null,
      objective_id: completed.objective_id ?? null,
      due_date: due,
      recurrence: cadence,
      recurrence_interval: rule.interval,
      category_ids: (categoryRows ?? []).map((c) => c.category_id as string),
    },
    recurrenceSeriesId: seriesId,
  });

  if (!result.ok) {
    // Limit of plan outcomes reached, base unavailable… The rate has already
    // been removed: the series ends there rather than looping each time
    // fence. The completed ticket keeps its `recurrence_series_id`, so the
    // recurrence remains restable by hand on the next ticket.
    console.error(
      "[recurrence] next occurrence failed:",
      result.rawMessage ?? result.errorKey
    );
    return;
  }

  // The trace on the ticket side completed: without it, checking a ticket would
  // appear a ticket elsewhere without anything saying so.
  await insertEvents(service, [
    {
      issue_id: issueId,
      actor_id: actorId,
      type: "recurrence_spawned",
      from_value: recurrenceEventValue(cadence, rule.interval),
      to_value: result.issue.id as string,
    },
  ]);
}

/** The next occurrence follows from the completion, which is already journaled (MIN-926). */
export function spawnNextOccurrence(...args: Parameters<typeof spawnNextOccurrenceUntagged>): ReturnType<typeof spawnNextOccurrenceUntagged> {
  return withEventActor({ kind: "maintenance" }, () => spawnNextOccurrenceUntagged(...args));
}
