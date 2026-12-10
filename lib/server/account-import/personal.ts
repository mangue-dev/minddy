import "server-only";

import { isKnownAgentProvider } from "@/lib/agent-providers";
import { isReasoningLevel } from "@/lib/agent-reasoning";
import { MINDDY_CLOUD_PROVIDER } from "@/lib/ai-surfaces";
import { isDecisionEngine } from "@/lib/decision-engine";
import { normalizeNumoMemoryContent } from "@/lib/numo-memory";
import { MAX_SCRATCHPAD_LENGTH } from "@/lib/scratchpad";
import { getScratchpad, setScratchpad } from "@/lib/server/scratchpad";
import { NumoMemoryError, createNumoMemory, listNumoMemories } from "@/lib/server/numo/memory-content";
import { encodeView } from "@/lib/server/view-content";
import type { TransferRow } from "@/lib/account-transfer";
import { mergeImportedAccountMetadata } from "../account-metadata-import";
import { mapId, pick, upsertRows, uuidValue, type ImportContext } from "./shared";

export async function importCycles(context: ImportContext): Promise<void> {
  const { service, document, userId, result } = context;
  const cycleIds = context.ids.cycles;
  if (document.cycles.length) {
    const cycleRows: TransferRow[] = [];
    for (const row of document.cycles) {
      const id = uuidValue(row, "id");
      if (!id) continue;
      cycleIds.set(id, id);
      cycleRows.push({ ...pick(row, ["id", "start_date", "end_date", "intensity", "target_points", "completed_points", "filled_at", "created_at", "updated_at"]), id, user_id: userId });
    }
    await upsertRows(service, "cycles", cycleRows);
    result.personalData += cycleRows.length;
  }
}

export async function importNumoPreferences(context: ImportContext): Promise<void> {
  const { service, document, userId, result } = context;
  const isModelId = (value: unknown) => value === null || typeof value === "string" && /^[\w./:@-]{1,200}$/.test(value);
  // Exports made before the account chose a reasoning level, or before the
  // task tiers (MIN-1097), carry none.
  const isLevel = (value: unknown) => value === undefined || value === null || isReasoningLevel(value);
  for (const preference of document.numo_preferences ?? []) {
    if (typeof preference.provider !== "string" || !isKnownAgentProvider(preference.provider) ||
      !isModelId(preference.model) || !isLevel(preference.reasoning_level) ||
      !(preference.light_model === undefined || isModelId(preference.light_model)) ||
      !(preference.complex_model === undefined || isModelId(preference.complex_model)) ||
      !isLevel(preference.light_reasoning_level) || !isLevel(preference.complex_reasoning_level)) {
      throw new Error("Invalid imported Numo preference");
    }
    // An export from before the tiers held one choice for every tier.
    const tiered = preference.light_model !== undefined || preference.complex_model !== undefined;
    const reasoningLevel = preference.reasoning_level ?? null;
    const { error } = await service.from("user_numo_preferences").upsert({
      user_id: userId, provider: preference.provider, model: preference.model,
      reasoning_level: reasoningLevel,
      light_model: tiered ? preference.light_model ?? null : preference.model,
      light_reasoning_level: tiered ? preference.light_reasoning_level ?? null : reasoningLevel,
      complex_model: tiered ? preference.complex_model ?? null : preference.model,
      complex_reasoning_level: tiered ? preference.complex_reasoning_level ?? null : reasoningLevel,
      updated_at: new Date().toISOString(),
    }, { onConflict: "user_id,provider" });
    if (error) throw new Error("Could not import Numo preferences");
    result.personalData += 1;
  }
}

export async function importDecisionPreferences(context: ImportContext): Promise<void> {
  const { service, document, userId, result } = context;
  // Decision settings (MIN-980). A provider names a credential by provider,
  // so it applies once the same provider is connected on this account.
  for (const preference of (document.decision_preferences ?? []).slice(0, 1)) {
    const engine = preference.engine ?? null;
    const modelEngine = preference.model_engine ?? null;
    const provider = preference.provider ?? null;
    const model = preference.model ?? null;
    if (!(engine === null || isDecisionEngine(engine)) ||
      !(modelEngine === null || isDecisionEngine(modelEngine)) ||
      !(provider === null || provider === MINDDY_CLOUD_PROVIDER ||
        (typeof provider === "string" && isKnownAgentProvider(provider))) ||
      !(model === null || typeof model === "string" && /^[\w./:@-]{1,200}$/.test(model)) ||
      (model === null) !== (modelEngine === null)) {
      throw new Error("Invalid imported decision preference");
    }
    const { error } = await service.from("user_ai_decision_preferences").upsert({
      user_id: userId, engine, provider, model, model_engine: modelEngine,
      updated_at: new Date().toISOString(),
    }, { onConflict: "user_id" });
    if (error) throw new Error("Could not import decision preferences");
    result.personalData += 1;
  }
}

export async function importNumoMemories(context: ImportContext): Promise<void> {
  const { service, document, userId, warnings, result } = context;
  const projectIds = context.ids.projects;
  // Numo's memory (MIN-915): a project memory follows its imported project;
  // one whose project is not part of the import is skipped. The account's
  // limit still applies, so the import stops adding at it.
  // A memory already kept with the same text and scope is not added again,
  // so importing the same file twice changes nothing.
  let memoryWarning = false;
  const memories = document.numo_memories ?? [];
  const keptMemories = new Set(memories.length
    ? (await listNumoMemories(service, userId)).map((memory) =>
        `${memory.project_id ?? ""}\n${memory.content}`)
    : []);
  for (const memory of memories) {
    const sourceProjectId = uuidValue(memory, "project_id");
    const projectId = sourceProjectId ? projectIds.get(sourceProjectId) ?? null : null;
    if (sourceProjectId && !projectId) continue;
    const content = normalizeNumoMemoryContent(memory.content);
    if (content && keptMemories.has(`${projectId ?? ""}\n${content}`)) continue;
    try {
      await createNumoMemory(service, userId, { content: memory.content, projectId });
      if (content) keptMemories.add(`${projectId ?? ""}\n${content}`);
      result.personalData += 1;
    } catch (error) {
      if (!(error instanceof NumoMemoryError) || error.code === "database") {
        throw new Error("Could not import Numo's memory");
      }
      if (!memoryWarning) {
        warnings.push(error.code === "limit_reached"
          ? "Some of Numo's memories were not imported: the account already keeps the maximum."
          : "Some of Numo's memories were invalid and were not imported.");
        memoryWarning = true;
      }
      if (error.code === "limit_reached") break;
    }
  }
}

export async function importScratchpad(context: ImportContext): Promise<void> {
  const { service, document, userId, result } = context;
  if (document.scratchpad) {
    if (typeof document.scratchpad.content !== "string") throw new Error("Invalid imported scratchpad content");
    if (document.scratchpad.content.length > MAX_SCRATCHPAD_LENGTH) throw new Error("Imported scratchpad exceeds the content limit");
    const previous = await getScratchpad(service, userId);
    const saved = await setScratchpad(service, userId, document.scratchpad.content, previous.rev, { recordCompletions: false });
    if (saved.conflicted) throw new Error("Scratchpad changed during import; retry after reviewing the current note");
    result.personalData += 1;
  }
}

export async function importViews(context: ImportContext): Promise<void> {
  const { service, document, userId } = context;
  const projectIds = context.ids.projects;
  await upsertRows(
    service,
    "views",
    (await Promise.all(document.views.map(async (source) => {
      const id = uuidValue(source, "id");
      if (!id) return null;
      const projectId = mapId(source.project_id, projectIds);
      if (source.project_id !== undefined && !projectId) return null;
      return encodeView({ ...pick(source, ["id", "name", "filters", "sort", "display", "position", "created_at", "updated_at", "kind"]),
        id, project_id: projectId, user_id: userId }, { service });
    }))).filter((row): row is Record<string, unknown> => row !== null),
  );
}

/** `account`: only bounded product metadata is merged into the Auth user. */
export async function importAccountMetadata(context: ImportContext): Promise<void> {
  const { service, document, userId, sourceUserId, result } = context;
  if (sourceUserId && document.account.user_metadata && typeof document.account.user_metadata === "object") {
    const { data: current } = await service.auth.admin.getUserById(userId);
    const currentMetadata = current?.user?.user_metadata ?? {};
    await service.auth.admin.updateUserById(userId, {
      user_metadata: mergeImportedAccountMetadata(currentMetadata, document.account.user_metadata),
    });
    result.personalData += 1;
  }

}
