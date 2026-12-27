import "server-only";

import { codeRoutineSettingsSchema } from "@/lib/code-agent/routine-settings";
import { nextRunAt } from "@/lib/routine-schedule";
import { parseRoutineTrigger, remapRoutineTrigger } from "@/lib/routine-triggers";
import { encodeRoutine } from "@/lib/server/routine-content";
import { validateRoutineTrigger } from "@/lib/server/routine-trigger-validation";
import { mapId, pick, remapUser, upsertRows, uuidValue, type ImportContext } from "./shared";

export async function importAgentRoutines(context: ImportContext): Promise<void> {
  const { service, document, userId, sourceUserId, warnings } = context;
  const projectIds = context.ids.projects;
  const { pages: pageIds, issues: issueIds, categories: categoryIds } = context.ids;
  await upsertRows(service, "agent_routines",
    (await Promise.all((document.agent_routines ?? []).map(async (source) => {
      const id = uuidValue(source, "id");
      const projectId = mapId(source.project_id, projectIds);
      if (!id || !projectId) return null;
      // Its computer belongs to the account it comes from, or has to be connected again (MIN-1362).
      const code = codeRoutineSettingsSchema.safeParse(source.code_settings).data ?? null;
      if (code) warnings.push("A routine runs a code agent on a computer and was imported paused. Choose one of this account's computers before enabling it.");
      let trigger = parseRoutineTrigger(source.trigger);
      let validTrigger = true;
      try {
        const databaseId = trigger.type === "database" ? pageIds.get(trigger.databaseId) : undefined;
        trigger = remapRoutineTrigger(source.trigger, { pages: pageIds, issues: issueIds, categories: categoryIds, sourceUserId, targetUserId: userId, databaseSchema: trigger.type === "database" ? (databaseId ? context.pageSchemas.get(databaseId) : undefined) ?? undefined : undefined });
        await validateRoutineTrigger(trigger, projectId, userId);
      } catch {
        validTrigger = false;
        warnings.push("A routine contains unavailable trigger references and was imported paused. Review its trigger filters before enabling it.");
      }
      let nextRun: string | null = null;
      if (trigger.type === "schedule" && validTrigger && source.enabled) {
        try { nextRun = nextRunAt({ frequency: source.frequency as "daily" | "weekly" | "monthly", hour: source.hour as number, minute: source.minute as number, weekdays: source.weekdays as number[], daysOfMonth: source.days_of_month as number[], timezone: source.timezone as string }, new Date()).toISOString(); }
        catch { validTrigger = false; warnings.push("A routine has an invalid calendar schedule and was imported paused."); }
      }
      return encodeRoutine({ ...pick(source, ["title", "prompt",
        "prompt_mentions", "base_branch", "max_spend_percent",
        "frequency", "hour", "minute", "weekdays", "days_of_month",
        "timezone", "enabled", "next_run_at", "last_run_at",
        "last_error", "created_at", "updated_at", "deleted_at"]),
        ...(code ? { code_settings: code } : {}),
        trigger, trigger_type: trigger.type, trigger_activated_at: new Date().toISOString(),
        enabled: validTrigger && !code && source.enabled === true, next_run_at: code ? null : nextRun,
        deleted_by: remapUser(source.deleted_by, sourceUserId, userId),
        id, project_id: projectId, owner_id: userId },
        { service });
    }))).filter((row): row is Record<string, unknown> => row !== null));
}
