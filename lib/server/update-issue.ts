import { scheduleRoutineEvents } from "@/lib/server/routine-hooks";
import "server-only";
import { restoreStoredMentions } from "@/lib/mention-link";

import { after } from "next/server";
import { getServiceClient } from "@/lib/supabase-service";
import { decodeProjectName } from "@/lib/server/project-content";
import {
  isEffort,
  isPriority,
  isStatus,
  isDateOrNull,
} from "@/lib/issue-validation";
import {
  isRecurrenceCadence,
  isRecurrenceInterval,
  isRecurrenceOrNull,
  recurrenceRule,
  startDueDateISO,
} from "@/lib/recurrence";
import { spawnNextOccurrence } from "@/lib/server/recurrence";
import { ISSUE_SELECT, mapIssueRow } from "@/lib/server/issue-mapper";
import { decodeIssue, encodeIssue, issueContentColumns } from "@/lib/server/issue-store";
import {
  buildFieldChangeEvents,
  buildPlanChangeEvents,
  insertEvents,
  stampForgeSync,
  stampOccurredAt,
  stampViaAssistant,
  stampViaAutomation,
  stampViaSmartFill,
  stampMcpKey,
  type EventRow,
} from "@/lib/server/issue-events";
import { MAX_PLAN_LENGTH } from "@/lib/plan";
import { insertNotifications } from "@/lib/server/notifications";
import { notificationActorSource } from "@/lib/notification-actor";
import { notifyDescriptionMentions } from "@/lib/server/description-mentions";
import { syncDescriptionWrite } from "@/lib/server/description-collaboration";
import type { JSONContent } from "@tiptap/core";
import { queuePageLinks } from "@/lib/server/page-links";
import { insertStatEvents, type StatEventRow } from "@/lib/server/stat-events";
import {
  applySmartAssign,
  isSmartAssignEligibleStatus,
} from "@/lib/server/smart-assign";
import { scheduleCycleCapture } from "@/lib/server/cycles";
import { statusAllowsCycle } from "@/lib/cycle";
import type { IssueStatus } from "@/lib/issue-constants";
import {
  validateCycleMoveSnapshot,
  type CycleMovePrecondition,
} from "@/lib/cycle-move";
import { scheduleFeedbackStatusSync } from "@/lib/server/feedback/status-sync";
import { scheduleRemoteStatusPush } from "@/lib/server/git/issue-push";
import { scheduleIssueAiPass } from "@/lib/server/issue-relation-inference";
import {
  releaseSmartFillFields,
  scheduleSmartFillReevaluation,
  type SmartFillOwnedField,
} from "@/lib/server/smart-fill-ownership";
import {
  cycleBelongsToUser,
  issueInProject,
  objectiveInProject,
  userCanBeAssigned,
} from "@/lib/server/tenancy";
import { captureServerEvent } from "./posthog";
import { memberRoleFromRow } from "@/lib/project-roles";
import { resolveWriteSource } from "./analytics-source";
import type { RepoProviderId } from "@/lib/repo-providers";

/**
 * Shared issue-update core: validates an untrusted field payload, applies it
 * via the service client, records field-level activity events and notifies a
 * newly-assigned user. Used by PATCH /api/issues/[id] and the assistant tools.
 *
 * Access is enforced HERE (the write bypasses RLS): the actor must be able to
 * access the issue's project, otherwise the issue is reported as not found —
 * the same signal RLS invisibility gives.
 */
export type UpdateIssueResult =
  | {
      ok: true;
      issue: Record<string, unknown> & { category_ids: string[] };
      /** False when a guarded idempotent mutation already had the requested value. */
      changed: boolean;
      /** Whether this write reassigned the issue, including the cycle-owner side effect. */
      assignmentChanged: boolean;
    }
  | {
      ok: false;
      status: number;
      /** Key into the ApiErrors i18n namespace (mutually exclusive with rawMessage). */
      errorKey?:
        | "titleRequired"
        | "invalidStatus"
        | "invalidPriority"
        | "invalidEffort"
        | "invalidDate"
        | "invalidRecurrence"
        | "recurrenceNeedsDueDate"
        | "invalidPosition"
        | "invalidCycle"
        | "triageCannotJoinCycle"
        | "closedIssueCannotJoinCycle"
        | "cycleSourceChanged"
        | "cycleAssignmentChanged"
        | "planTooLong"
        | "noFieldsToUpdate"
        | "issueNotFound"
        | "readOnlyProject"
        | "objectiveNotFound"
        | "duplicateIssueNotFound"
        | "notAProjectMember"
        | "ownerOnly"
        | "databaseError";
      /** Verbatim DB message already meant for the user (P0001 trigger raise). */
      rawMessage?: string;
    };

// Length limits (MIN-118): same title limit as CSV import
// (lib/import/normalize.ts); the description is free markdown, bounded
// like the plan. Beyond that we truncate — no dedicated error key.
const MAX_TITLE_LENGTH = 500;
/** Exported: The truncation below is SILENT, so callers who
 * must refuse loudly (the MCP patch of MIN-186) check first. */
export const MAX_DESCRIPTION_LENGTH = 65_536;

export async function updateIssueFields({
  issueId,
  actorId,
  input,
  viaAssistant = false,
  viaAutomation = false,
  viaSmartFill = false,
  mcpKeyId = null,
  forgeSync = null,
  expectedUpdatedAt = null,
  cycleMove = null,
  descriptionDocument = null,
  descriptionFromDocument = false,
  planFromDocument = false,
}: {
  issueId: string;
  actorId: string;
  input: Record<string, unknown>;
  /** Marks the resulting activity events as triggered through Numo. */
  viaAssistant?: boolean;
  /** The writing comes from a project AUTOMATION (MIN-147): the timeline
 then names the rule, and not the account whose id technically signs
 the writing (the ticket assignee, or the project owner). Stacks
 with `viaAssistant` — it's Numo who does it, but no one clicked. */
  viaAutomation?: boolean;
  /** The write is a Smart Fill re-evaluation (MIN-750): the timeline names
   Smart-fill, the issue's objectives say it too, and the properties it
   writes stay its own instead of counting as set by hand. */
  viaSmartFill?: boolean;
  /** Attributes the resulting activity events to an MCP API key (agent actor). */
  mcpKeyId?: string | null;
  /** Assigns events to the forge ('github' | 'gitlab') when the write
 comes from the synchronization of the outputs of the linked repository (MIN-97): the `actorId` remains
 the member which technically carries the write, the timeline displays GitHub. */
  forgeSync?: RepoProviderId | null;
  /** Compare-and-swap base for read-modify-write callers such as plan tools. */
  expectedUpdatedAt?: string | null;
  /**
   * Preconditions for an explicit move between two resolved cycle windows.
   * They are checked against the same snapshot used by the update CAS, so a
   * stale prepared selection cannot move an issue from a different cycle or
   * silently take over an assignment that changed in the meantime.
   */
  cycleMove?: CycleMovePrecondition | null;
  /** The editor document `input.description` was derived from (MIN-728). */
  descriptionDocument?: JSONContent | null;
  /** The write IS the materialization of the live description: its document
   already holds this text, so it is not sent back to it. */
  descriptionFromDocument?: boolean;
  /** The same for the issue's live plan. */
  planFromDocument?: boolean;
}): Promise<UpdateIssueResult> {
  if ("automation_override" in input) {
    return { ok: false, status: 400, rawMessage: "Issue automation overrides were retired. Configure a routine instead." };
  }
  const updates: Record<string, unknown> = {};

  if (typeof input.title === "string") {
    const title = input.title.trim();
    if (!title) {
      return { ok: false, status: 400, errorKey: "titleRequired" };
    }
    updates.title = title.slice(0, MAX_TITLE_LENGTH);
  }
  if ("description" in input) {
    updates.description =
      typeof input.description === "string"
        ? input.description.slice(0, MAX_DESCRIPTION_LENGTH)
        : null;
  }
  if ("plan" in input) {
    const plan = typeof input.plan === "string" ? input.plan : null;
    if (plan && plan.length > MAX_PLAN_LENGTH) {
      return { ok: false, status: 400, errorKey: "planTooLong" };
    }
    updates.plan = plan && plan.trim() ? plan : null;
  }
  if ("status" in input) {
    if (!isStatus(input.status)) {
      return { ok: false, status: 400, errorKey: "invalidStatus" };
    }
    updates.status = input.status;
    // Keep completed_at in sync with the done state.
    updates.completed_at =
      input.status === "done" ? new Date().toISOString() : null;
  }
  if ("priority" in input) {
    if (!isPriority(input.priority)) {
      return { ok: false, status: 400, errorKey: "invalidPriority" };
    }
    updates.priority = input.priority;
  }
  if ("effort" in input) {
    if (input.effort !== null && !isEffort(input.effort)) {
      return { ok: false, status: 400, errorKey: "invalidEffort" };
    }
    updates.effort = input.effort ?? null;
  }
  // The four outgoing references (assigned, objective, duplicate, cycle) are not
  // that COLLECTED here: their membership is verified below, once the
  // known ticket project (MIN-339).
  if ("assignee_id" in input) {
    updates.assignee_id =
      typeof input.assignee_id === "string" ? input.assignee_id : null;
  }
  if ("objective_id" in input) {
    updates.objective_id =
      typeof input.objective_id === "string" ? input.objective_id : null;
  }
  if ("parent_id" in input) {
    // The one-level / same-project invariant is enforced by a DB trigger; a
    // violation surfaces below as a friendly 400 (P0001).
    updates.parent_id =
      typeof input.parent_id === "string" ? input.parent_id : null;
  }
  if ("duplicate_of_id" in input) {
    updates.duplicate_of_id =
      typeof input.duplicate_of_id === "string" ? input.duplicate_of_id : null;
  }
  if ("due_date" in input) {
    if (!isDateOrNull(input.due_date)) {
      return { ok: false, status: 400, errorKey: "invalidDate" };
    }
    updates.due_date = input.due_date;
  }
  if ("recurrence" in input) {
    if (!isRecurrenceOrNull(input.recurrence)) {
      return { ok: false, status: 400, errorKey: "invalidRecurrence" };
    }
    updates.recurrence = input.recurrence;
    // A cadence sent without its interval is every one of them (MIN-1088):
    // "make it weekly" on an issue due every 3 months means every week.
    if (!("recurrence_interval" in input)) updates.recurrence_interval = 1;
  }
  if ("recurrence_interval" in input) {
    const interval = input.recurrence_interval ?? 1;
    if (!isRecurrenceInterval(interval)) {
      return { ok: false, status: 400, errorKey: "invalidRecurrence" };
    }
    updates.recurrence_interval = interval;
  }
  if ("position" in input) {
    if (
      typeof input.position !== "number" ||
      !Number.isFinite(input.position)
    ) {
      return { ok: false, status: 400, errorKey: "invalidPosition" };
    }
    updates.position = input.position;
  }
  if ("cycle_id" in input) {
    if (input.cycle_id !== null && typeof input.cycle_id !== "string") {
      return { ok: false, status: 400, errorKey: "invalidCycle" };
    }
    // Existence + the assignment side-effect are resolved below, once the
    // before-snapshot is loaded.
    updates.cycle_id = input.cycle_id ?? null;
  }

  if (Object.keys(updates).length === 0) {
    return { ok: false, status: 400, errorKey: "noFieldsToUpdate" };
  }

  const service = getServiceClient();

  // Snapshot before the change: it resolves the project for the access check
  // and is the baseline we diff into activity events. On joint `owner_id` +
  // `deleted_at` to decide access HERE, without the second SELECT project that
  // did getProjectAccess (the project is already loaded by this join).
  const { data: before } = await service
    .from("issues")
    .select("*, projects(id, name, owner_id, deleted_at, encrypted_content, encryption_version)")
    // A trashed ticket cannot be edited: it is first restored (MIN-133).
    .is("deleted_at", null)
    .eq("id", issueId)
    .maybeSingle();
  if (!before) {
    return { ok: false, status: 404, errorKey: "issueNotFound" };
  }
  if (expectedUpdatedAt && before.updated_at !== expectedUpdatedAt) {
    return {
      ok: false,
      status: 409,
      rawMessage:
        "The issue changed while this update was being prepared. Read it again and reapply the change.",
    };
  }
  const beforeProject = before.projects as {
    id?: string;
    name?: string | null;
    owner_id?: string;
    deleted_at?: string | null;
    encrypted_content?: string | null;
    encryption_version?: number;
  } | null;
  // Access = living project AND (owner OR member). Same rule as
  // getProjectAccess/can_access_project; RLS invisibility becomes a 404.
  // Writing additionally needs the member role: a reader sees the issue but
  // gets a 403 (MIN-693, can_write_project).
  let hasAccess = !!beforeProject && !beforeProject.deleted_at;
  let canWrite = hasAccess;
  if (hasAccess && beforeProject!.owner_id !== actorId) {
    const { data: membership } = await service
      .from("project_members")
      .select("role")
      .eq("project_id", before.project_id as string)
      .eq("user_id", actorId)
      .maybeSingle();
    hasAccess = !!membership;
    canWrite = !!membership && memberRoleFromRow(membership.role) === "member";
  }
  if (!hasAccess) {
    return { ok: false, status: 404, errorKey: "issueNotFound" };
  }
  if (!canWrite) {
    return { ok: false, status: 403, errorKey: "readOnlyProject" };
  }
  const projectName = beforeProject
    ? await decodeProjectName(beforeProject, actorId) : null;
  const previousEncryptionVersion = (before.encryption_version as number | undefined) ?? 0;
  try {
    Object.assign(before, await decodeIssue(before, actorId));
    // An agent's rewrite keeps the stored form of the mentions it copied
    // (MIN-734): it read them relabeled for itself.
    if (viaAssistant || mcpKeyId) {
      for (const field of ["description", "plan"] as const) {
        if (typeof updates[field] === "string") {
          updates[field] = restoreStoredMentions(updates[field] as string, before[field] as string | null);
        }
      }
    }
  } catch {
    console.error("[update-issue] decryption failed");
    return { ok: false, status: 500, errorKey: "databaseError" };
  }

  /**
   * OUTGOING REFERENCES, LIMITED TO THEIR SCOPE (MIN-339).
   *
   * Here and no higher: each resolves against the ticket's project, which we
   * only knows after the snapshot above. All fall into 400 — an out-of-scope reference is an invalid load, not a ticket not found.
   *
   * They are checked on EVERY write, even when the value doesn't change:
   * the only thing that matters is what the line will carry when it returns, and a
   * ticket which was already pointing elsewhere (line inherited from before this check) does not gain the right to continue.
   */
  const projectId = before.project_id as string;
  if (typeof updates.objective_id === "string") {
    // A foreign objective is not just a crooked join: the trigger
    // `SECURITY DEFINER` which recalculates the status of an objective would then leave
    // on that of another tenant.
    if (!(await objectiveInProject(service, updates.objective_id, projectId))) {
      return { ok: false, status: 400, errorKey: "objectiveNotFound" };
    }
  }
  if (typeof updates.duplicate_of_id === "string") {
    if (!(await issueInProject(service, updates.duplicate_of_id, projectId))) {
      return { ok: false, status: 400, errorKey: "duplicateIssueNotFound" };
    }
  }
  if (typeof updates.assignee_id === "string") {
    // Explicit refusal here, where the ticket factory drops in
    // silence: at creation the assignee can come from another project (copy
    // inter-projects), on an edition it is a gesture, and a gesture without effect
    // is told incorrectly in the UI as well as in the timeline.
    const isMember = await userCanBeAssigned(
      service,
      updates.assignee_id as string,
      projectId,
      beforeProject!.owner_id ?? null,
    );
    if (!isMember) {
      return { ok: false, status: 400, errorKey: "notAProjectMember" };
    }
  }
  if (typeof updates.cycle_id === "string") {
    // A cycle is PERSONAL: it has no project, it has an owner, and
    // storing a ticket assigns it to this one (see below). The only cycle
    // that we have the right to fill out is therefore ours.
    if (!(await cycleBelongsToUser(service, updates.cycle_id, actorId))) {
      return { ok: false, status: 400, errorKey: "invalidCycle" };
    }
  }

  if (cycleMove) {
    if (updates.cycle_id !== cycleMove.targetCycleId) {
      return { ok: false, status: 400, errorKey: "invalidCycle" };
    }
    const validation = validateCycleMoveSnapshot(
      {
        status: before.status as IssueStatus,
        assignee_id: (before.assignee_id as string | null) ?? null,
        cycle_id: (before.cycle_id as string | null) ?? null,
      },
      cycleMove,
    );
    if (validation === "closedIssueCannotJoinCycle") {
      return { ok: false, status: 400, errorKey: validation };
    }
    if (validation === "triageCannotJoinCycle") {
      return { ok: false, status: 400, errorKey: validation };
    }
    if (validation === "cycleAssignmentChanged") {
      return { ok: false, status: 409, errorKey: validation };
    }
    // Repeating a completed move is a successful no-op. This keeps the domain
    // action idempotent without emitting duplicate events or touching dates.
    if (validation === "unchanged") {
      { scheduleRoutineEvents(); return {
        ok: true,
        issue: mapIssueRow(before),
        changed: false,
        assignmentChanged: false,
      }; }
    }
    if (validation === "cycleSourceChanged") {
      return { ok: false, status: 409, errorKey: validation };
    }
  }

  // `completed_at` records the TRANSITION into done (MIN-699): a repeated
  // `done` (request retry, grouped edit, forge sync) keeps the original
  // closing date, which duration metrics read against `started_at`.
  if (updates.status === "done" && before.status === "done" && before.completed_at) {
    updates.completed_at = before.completed_at;
  }

  // Recurrence and deadline go together (MIN-136): a cadence says “and
  // After ? » of a date which must exist — it is she who carries the next
  // occurrence. Setting a pace without a deadline is refused; clear the deadline
  // of a recurring ticket cuts the recurrence (and the activity event
  // said), rather than leaving a series without a starting point.
  const dueDateAfter = (
    "due_date" in updates ? updates.due_date : before.due_date
  ) as string | null;
  const recurrenceAfter = (
    "recurrence" in updates ? updates.recurrence : before.recurrence
  ) as string | null;
  const intervalAfter = (
    "recurrence_interval" in updates ? updates.recurrence_interval : before.recurrence_interval
  ) as number | null | undefined;
  // An interval is a number of cadences: without a cadence it means nothing.
  if (!recurrenceAfter && "recurrence_interval" in updates && updates.recurrence_interval !== 1) {
    return { ok: false, status: 400, errorKey: "invalidRecurrence" };
  }
  if (recurrenceAfter && !dueDateAfter) {
    if (updates.recurrence) {
      return { ok: false, status: 400, errorKey: "recurrenceNeedsDueDate" };
    }
    updates.recurrence = null;
  }
  // The date we give to a recurrence is a START, not a fixed date:
  // “every week starting last Monday” means next Monday.
  // We therefore postpone it when the schedule is (re)defined — installation or change
  // cadence, choice of a deadline on a recurring ticket — and only there:
  // a late recurring ticket must continue to appear late as long as
  // that it has not been checked, and a title edition does not have to move its date.
  // Nor when the same request closes the ticket (MIN-700): its date is then
  // the occurrence just done, and the successor already moves one cadence on.
  if (
    isRecurrenceCadence(recurrenceAfter) &&
    dueDateAfter &&
    ("recurrence" in updates || "recurrence_interval" in updates || "due_date" in updates) &&
    !(updates.status === "done" && before.status !== "done")
  ) {
    const start = startDueDateISO(dueDateAfter, recurrenceRule(recurrenceAfter, intervalAfter));
    if (start && start !== before.due_date) updates.due_date = start;
  }
  // Cancel (or duplicate) a recurring ticket stops the recurrence: only
  // switching to `done` generates the following occurrence, a series left on
  // a canceled ticket would never produce anything again — just a phantom line
  // in the “Recurrences” page of the project.
  if (
    (updates.status === "canceled" || updates.status === "duplicate") &&
    before.recurrence
  ) {
    updates.recurrence = null;
  }
  // A recurrence that stops takes its interval with it, so the next cadence
  // set on the issue starts again from every one of them.
  if (
    !("recurrence" in updates ? updates.recurrence : before.recurrence) &&
    ("recurrence_interval" in updates || (before.recurrence_interval ?? 1) !== 1)
  ) {
    updates.recurrence_interval = 1;
  }

  // Triage and cycle exclude each other (MIN-32): moving an issue to triage
  // takes it OUT of its cycle, and a triage issue can't be added to one. The
  // SQL trigger enforces it whatever the write path; nulling it HERE too is
  // what makes the activity event and the cycle's realtime nudge below honest.
  const statusAfter = (updates.status ?? before.status) as IssueStatus;
  if (!statusAllowsCycle(statusAfter)) {
    if (typeof updates.cycle_id === "string") {
      return { ok: false, status: 400, errorKey: "triageCannotJoinCycle" };
    }
    if (before.cycle_id) updates.cycle_id = null;
  }

  // Adding to a cycle ASSIGNS the issue to the cycle's owner as a side-effect
  // — never the other way around, and never a status bump (MIN-32). The SQL
  // trigger enforce_issue_cycle then keeps the pair consistent on every path.
  // The owner is the caller: the tenancy custody above does not accept
  // than its own cycle, so there is no longer a third-party account to reread.
  if (typeof updates.cycle_id === "string") {
    const finalAssignee =
      "assignee_id" in updates ? updates.assignee_id : before.assignee_id;
    if (!("assignee_id" in input) && finalAssignee !== actorId) {
      updates.assignee_id = actorId;
    }
  }

  let writeUpdates: Record<string, unknown> = updates;
  if (issueContentColumns.some((field) => Object.hasOwn(updates, field))) {
    try {
      const encoded = await encodeIssue({ ...before, ...updates }, previousEncryptionVersion);
      writeUpdates = {
        ...updates,
        ...Object.fromEntries(issueContentColumns.map((field) => [field, encoded[field]])),
        ...(encoded.encryption_version !== undefined ? {
          encryption_version: encoded.encryption_version,
          encrypted_content: encoded.encrypted_content,
        } : {}),
      };
    } catch {
      console.error("[update-issue] encryption failed");
      return { ok: false, status: 500, errorKey: "databaseError" };
    }
  }
  const { data: storedData, error } = await service
    .from("issues")
    .update(writeUpdates)
    .is("deleted_at", null)
    .eq("id", issueId)
    // Every mutation is a CAS, including callers that did not bring an older
    // base: validation and side-effect diffing above use this exact snapshot.
    .eq("updated_at", expectedUpdatedAt ?? (before.updated_at as string))
    .select(ISSUE_SELECT)
    .maybeSingle();

  if (error) {
    // Trigger-raised invariant (sub-issue nesting) → friendly 400.
    if (error.code === "P0001") {
      return { ok: false, status: 400, rawMessage: error.message };
    }
    console.error("[update-issue] update failed:", error.message);
    return { ok: false, status: 500, errorKey: "databaseError" };
  }
  if (!storedData) {
    return {
      ok: false,
      status: 409,
      rawMessage:
        "The issue changed while this update was being prepared. Read it again and reapply the change.",
    };
  }
  const data = await decodeIssue(storedData as Record<string, unknown>, actorId);

  // Smart Fill ownership (MIN-750): a property changed by anyone but Smart
  // Fill is no longer its to re-evaluate. Before the answer, like the write
  // it follows: lost afterwards, a later pass could overwrite this choice.
  if (!viaSmartFill) {
    const released: SmartFillOwnedField[] = (["title", "priority", "effort", "objective_id"] as const).filter(
      (field) => field in updates && (updates[field] ?? null) !== (before[field] ?? null),
    );
    await releaseSmartFillFields(service, issueId, released);
  }

  // Live descriptions (MIN-728): every description write reaches the editors
  // connected to it as steps, through the authority, before the answer.
  if ("description" in updates && !descriptionFromDocument &&
      ((updates.description ?? null) !== (before.description ?? null) || descriptionDocument)) {
    await syncDescriptionWrite({
      kind: "issue",
      id: issueId,
      projectId: before.project_id as string,
      markdown: (updates.description as string | null) ?? "",
      content: descriptionDocument,
      authorId: actorId,
    });
  }
  // Plans are live documents too: a task an agent ticks reaches the plan's
  // open editors as steps, rebased over concurrent typing.
  if ("plan" in updates && !planFromDocument &&
      (updates.plan ?? null) !== (before.plan ?? null)) {
    await syncDescriptionWrite({
      kind: "plan",
      id: issueId,
      projectId: before.project_id as string,
      markdown: (updates.plan as string | null) ?? "",
      authorId: actorId,
    });
  }

  // THE MOMENT OF THE GESTURE, frozen here: the line has just been written. Events
  // go to `after()` (just below) and would otherwise be timestamped to their
  // insert — after Smart Assign, which writes BEFORE the response a few more lines
  // down. The timeline would show "assigned" before "changed status",
  // that is to say the order of writing instead of the order of gestures.
  const occurredAt = new Date().toISOString();

  // Activity, stats, notifications, touch cycle: best-effort and ALREADY
  // reconciled on the client side via realtime (DB broadcasts). We take them out of
  // critical path of the PATCH — the response starts from the written line, these
  // writes follow immediately after via after(). Excluding HTTP request (assistant
  // script, cron): after() raises, we fall back on a synchronous best-effort run.
  const runSideEffects = async () => {
    const events = buildFieldChangeEvents(issueId, actorId, before, updates);
    if ("plan" in updates && (updates.plan ?? null) !== (before.plan ?? null)) {
      events.push(
        ...buildPlanChangeEvents(
          issueId,
          actorId,
          (before.plan as string) ?? null,
          (updates.plan as string) ?? null,
        ),
      );
    }
    if (
      "parent_id" in updates &&
      (updates.parent_id ?? null) !== (before.parent_id ?? null)
    ) {
      events.push({
        issue_id: issueId,
        actor_id: actorId,
        type: "updated",
        field: "parent",
        from_value: (before.parent_id as string) ?? null,
        to_value: (updates.parent_id as string) ?? null,
      });
      if (before.parent_id) {
        events.push({
          issue_id: before.parent_id as string,
          actor_id: actorId,
          type: "sub_issue_removed",
          to_value: issueId,
        });
      }
      if (updates.parent_id) {
        events.push({
          issue_id: updates.parent_id as string,
          actor_id: actorId,
          type: "sub_issue_added",
          to_value: issueId,
        });
      }
    }
    // A re-evaluation that moves the issue between objectives says so on
    // the objectives too (MIN-750): their activity is where the scope of the
    // work they group is read.
    if (
      viaSmartFill &&
      "objective_id" in updates &&
      (updates.objective_id ?? null) !== (before.objective_id ?? null)
    ) {
      if (before.objective_id) {
        events.push({
          objective_id: before.objective_id as string,
          actor_id: actorId,
          type: "objective_issue_removed",
          to_value: issueId,
        });
      }
      if (updates.objective_id) {
        events.push({
          objective_id: updates.objective_id as string,
          actor_id: actorId,
          type: "objective_issue_added",
          to_value: issueId,
        });
      }
    }
    await insertEvents(
      service,
      stampOccurredAt(
        stampForgeSync(
          stampMcpKey(
            stampViaSmartFill(
              stampViaAutomation(
                stampViaAssistant(events as EventRow[], viaAssistant),
                viaAutomation,
              ),
              viaSmartFill,
            ),
            mcpKeyId,
          ),
          forgeSync,
        ),
        occurredAt,
      ),
    );

    // Cycle membership changed → touch the affected cycle row(s). Issue writes
    // broadcast on the project topic only; the cycles UPDATE rides the owner's
    // user topic so an open /all board refetches live (MIN-32).
    if (
      "cycle_id" in updates &&
      (updates.cycle_id ?? null) !== (before.cycle_id ?? null)
    ) {
      const touched = [updates.cycle_id, before.cycle_id].filter(
        (id): id is string => typeof id === "string",
      );
      await Promise.all([...new Set(touched)].map((cycleId) =>
        service
          .from("cycles")
          .update({ updated_at: new Date().toISOString() })
          .eq("id", cycleId)));
    }

    // Stats ledger: a “finished” contribution in the name of the actor, only
    // on the TRANSITION to done (before !== done). This guard is enough to
    // deduplicate: canceled/duplicate do not match, done->done neither. A
    // re-pass done->todo->done voluntarily adds a contribution (counted
    // raw in the heatmap; the total, for its part, deduplicates by issue in the read).
    // The synchronization of a linked repository (MIN-97) is excluded: the technical actor is the
    // owner who linked the repository, it was not him who closed the remote issue.
    if (updates.status === "done" && before.status !== "done" && !forgeSync) {
      const statRow: StatEventRow = {
        user_id: actorId,
        kind: "issue_completed",
        occurred_at:
          (updates.completed_at as string) ?? new Date().toISOString(),
        project_id: (before.project_id as string) ?? null,
        project_name: projectName,
        issue_id: issueId,
        issue_number: (before.number as number) ?? null,
        issue_title: (before.title as string) ?? null,
      };
      await insertStatEvents(service, [statRow]);
    }

    // Recurring ticket completed (MIN-136): the next occurrence is born here, in
    // backlog, at the deadline shifted by one cadence. After the response like
    // other effects — realtime makes it appear on open tables. It is built
    // from the row as WRITTEN (MIN-700): a cadence, title or date changed in
    // the same request as the closing carries over, and a cadence removed in
    // it stops the series.
    if (
      updates.status === "done" &&
      before.status !== "done" &&
      data.recurrence
    ) {
      await spawnNextOccurrence({
        service,
        completed: data,
        actorId,
        projectName,
      });
    }

    // Notify a newly-assigned user (never on self-assign).
    const newAssignee = updates.assignee_id as string | undefined;
    if (
      "assignee_id" in updates &&
      newAssignee &&
      newAssignee !== before.assignee_id &&
      newAssignee !== actorId
    ) {
      await insertNotifications(service, [
        {
          user_id: newAssignee,
          project_id: (before.project_id as string) ?? null,
          type: "assigned",
          issue_id: issueId,
          actor_id: actorId,
          // Same attribution as the events produced just above: a
          // assignment coming from an agent is the agent who made it, not the
          // account for which he carries the key — the MCP by name, Numo otherwise.
          ...notificationActorSource({ viaAssistant, mcpKeyId }),
        },
      ]);
    }

    // The people who have just been mentioned in the description. `before` serves as
    // reference: re-reading a description does not repeat those who were already there.
    if ("description" in updates) {
      await notifyDescriptionMentions(service, {
        projectId: before.project_id as string,
        actorId,
        description: updates.description as string | null,
        previousDescription: before.description as string | null,
        issueId,
        mcpKeyId,
        viaAssistant,
      });
      // And the PAGES she cites (MIN-279). No difference here, unlike
      // mentions of people: the links do not warn anyone, they describe
      // a state — we therefore rewrite what the description says NOW, which
      // is also the only way to make a removed quote disappear.
      queuePageLinks(
        service,
        {
          kind: "issue",
          id: issueId,
          projectId: before.project_id as string,
        },
        updates.description as string | null,
      );
    }
  };
  const deferSideEffects = () =>
    runSideEffects().catch((e) =>
      console.error(
        "[update-issue] side-effects failed:",
        (e as Error).message,
      ),
    );
  try {
    after(deferSideEffects);
  } catch {
    void deferSideEffects();
  }

  // Smart Assign (MIN-31): an unassigned issue leaving triage gets an assignee
  // (opt-in per project; the run re-checks everything). WHEREAS, as in
  // creation: the deterministic case written before the response, only the call to
  // model restarts as `after()` (see the header of lib/server/smart-assign.ts).
  //
  // Clearing the assignee of an issue past triage hands it back to Smart
  // Assign (MIN-811): with the toggle on, the pickers offer "Smart Assign"
  // instead of "Unassigned", and the run picks someone again.
  //
  // A project may assign from todo instead of backlog (MIN-957): an
  // unassigned issue that leaves the backlog is handed to the run, which
  // assigns it only if the project had left it empty until now.
  const assigneeAfterUpdate =
    "assignee_id" in updates ? updates.assignee_id : before.assignee_id;
  const statusAfterUpdate = "status" in updates ? updates.status : before.status;
  const leavesTriage =
    "status" in updates &&
    before.status === "triage" &&
    isSmartAssignEligibleStatus(updates.status);
  const leavesBacklog =
    "status" in updates &&
    before.status === "backlog" &&
    updates.status !== "backlog" &&
    isSmartAssignEligibleStatus(updates.status);
  const clearsAssignee =
    "assignee_id" in updates &&
    before.assignee_id != null &&
    isSmartAssignEligibleStatus(statusAfterUpdate);
  let smartAssignee: string | null = null;
  if (assigneeAfterUpdate == null && (leavesTriage || leavesBacklog || clearsAssignee)) {
    smartAssignee = await applySmartAssign({
      issueId,
      projectId: before.project_id as string,
      triggerActorId: actorId,
      ...(leavesTriage
        ? { trigger: "triage_exit" as const }
        : leavesBacklog
          ? { trigger: "start_status" as const, previousStatus: "backlog" }
          : { trigger: "unassign" as const }),
    });
  }

  // Cycle auto-capture (MIN-32): an uncycled issue whose assignee has cycles
  // enabled joins their current cycle when it starts or completes (opt-out
  // per-user toggles; the run re-checks everything after the response).
  if (
    "status" in updates &&
    !("cycle_id" in updates) &&
    before.cycle_id == null
  ) {
    const transition =
      updates.status === "in_progress" && before.status !== "in_progress"
        ? ("started" as const)
        : updates.status === "done" && before.status !== "done"
          ? ("completed" as const)
          : null;
    if (transition && typeof assigneeAfterUpdate === "string") {
      scheduleCycleCapture({
        issueId,
        userId: assigneeAfterUpdate,
        actorId,
        transition,
      });
    }
  }

  // Feedback (MIN-37): the public status of a linked post follows every
  // transition; the correspondence table is complete, no transition is silent
  // (cf. status-sync).
  if ("status" in updates && updates.status !== before.status) {
    scheduleFeedbackStatusSync(issueId, updates.status, actorId);

    // Linked deposit: the ticket closes (or reopens) the issue from which it comes. The guard
    // `!forgeSync` IS the anti-loop — a status that GOES DOWN from the webhook of the
    // forge should not go back there immediately. No-op for a ticket born in
    // minddy: `scheduleRemoteStatusPush` spell on the absence of identity
    // remote, without request.
    if (!forgeSync) {
      scheduleRemoteStatusPush({
        issue: {
          id: issueId,
          projectId: before.project_id as string,
          provider: (before.remote_provider as string | null) ?? null,
          repoId: (before.remote_repo_id as string | null) ?? null,
          number: (before.remote_number as number | null) ?? null,
        },
        status: updates.status as IssueStatus,
        actorId,
      });
    }
  }

  // Smart Fill relations (MIN-717): a new title or description refreshes the
  // issue's vector and may link it again — after the response. A forge sync
  // is the repository speaking, not someone writing in minddy: the backfill
  // reindexes it, nothing links it automatically.
  const contentChanged =
    ("title" in updates && updates.title !== before.title) ||
    ("description" in updates && (updates.description ?? null) !== (before.description ?? null));
  if (contentChanged && !forgeSync) {
    scheduleIssueAiPass({
      issueId,
      projectId,
      projectName,
      trigger: "edited",
      actorId,
      mcpKeyId,
    });
    // Smart Fill re-evaluation (MIN-750): the new text may change the
    // issue's scope. Pushed five minutes ahead at each edit, so a burst of
    // edits is read once, when it rests.
    if (!viaSmartFill) scheduleSmartFillReevaluation({ issueId, actorId });
  }

  // Server Analytics (MIN-78): same reason as for creation — a good one
  // part of the updates comes from MCP, Numo or the code agent, excluding
  // browser. `fields` lists the affected fields (never their text values).
  captureServerEvent({
    distinctId: actorId,
    event: "issue_updated_server",
    properties: {
      source: resolveWriteSource({
        viaAssistant,
        mcpKeyId,
        forge: forgeSync,
        actorId,
      }),
      fields: Object.keys(updates).sort().join(","),
      field_count: Object.keys(updates).length,
      ...(typeof updates.status === "string" ? { status: updates.status } : {}),
      ...(typeof updates.priority === "string"
        ? { priority: updates.priority }
        : {}),
      project_id: data.project_id as string,
    },
    groups: { project: data.project_id as string },
  });

  // Same reason as at creation: `data` was read before Smart Assign
  // do not write, only the returned ticket carries the correction.
  const issue = mapIssueRow(
    smartAssignee ? { ...data, assignee_id: smartAssignee } : data,
  ) as Record<string, unknown> & { category_ids: string[] };
  { scheduleRoutineEvents(); return {
    ok: true,
    issue,
    changed: true,
    assignmentChanged:
      (issue.assignee_id ?? null) !== (before.assignee_id ?? null),
  }; }
}
