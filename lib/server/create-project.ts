import "server-only";

import { randomUUID } from "node:crypto";
import { createTranslator } from "next-intl";

import type { Locale } from "@/i18n/config";
import { loadMessages } from "@/i18n/messages";
import { DEFAULT_CATEGORIES } from "@/lib/default-categories";
import { normalizeLanguage } from "@/lib/feedback/languages";
import { isValidKey } from "@/lib/project-key";
import type { WriteSource } from "@/lib/server/analytics-source";
import { seedDefaultCategories } from "@/lib/server/categories";
import { canUseSmartAssign, ensureProjectLimit, getProjectLimit } from "@/lib/server/entitlements";
import { PlanLimitError } from "@/lib/server/plan-limit-error";
import { captureServerEvent } from "@/lib/server/posthog";
import { decodeProject, encodeProject, projectForClient } from "@/lib/server/project-content";
import { getServiceClient } from "@/lib/supabase-service";
import type { Project } from "@/lib/types";
import type englishCatalog from "@/messages/en.json";

/**
 * Project creation, shared by POST /api/projects, the MCP server and Numo
 * (MIN-1309). The project belongs to `ownerId`, always the account the caller
 * authenticated: no caller creates a project for someone else.
 */

// Length bounds (MIN-118), the same caps as updateProjectSettings: longer
// text is cut. Color is a short token, never text.
const MAX_NAME_LENGTH = 200;
const MAX_COLOR_LENGTH = 32;

export interface CreateProjectInput {
  /** The creation wizard picks the id, which seeds the generated icon it previews (MIN-62). */
  id?: string;
  /** The generated icon's seed when it was drawn again; the id otherwise. */
  orbSeed?: string | null;
  name: string;
  /** Already uppercase: a surface that accepts other spellings normalizes first. */
  key: string;
  color?: string | null;
  smartAssignEnabled?: boolean;
  /** The language Numo translates feedback into. Null leaves the application's default. */
  teamLanguage?: unknown;
}

export type CreateProjectResult =
  | { ok: true; project: Project }
  | {
      ok: false;
      status: number;
      errorKey: "nameRequired" | "invalidProjectKey" | "projectKeyTaken" | "smartAssignNotAllowed" | "databaseError";
    };

/**
 * Creates the project with its default categories, named in `locale`. Throws
 * `PlanLimitError` when the owner's plan holds no more project.
 */
export async function createProjectForOwner({ ownerId, input, locale, source }: {
  ownerId: string;
  input: CreateProjectInput;
  locale: Locale;
  source: WriteSource;
}): Promise<CreateProjectResult> {
  const name = input.name.trim().slice(0, MAX_NAME_LENGTH);
  if (!name) return { ok: false, status: 400, errorKey: "nameRequired" };
  if (!isValidKey(input.key)) return { ok: false, status: 400, errorKey: "invalidProjectKey" };
  const color = input.color?.slice(0, MAX_COLOR_LENGTH) ?? null;
  const smartAssignEnabled = input.smartAssignEnabled === true;
  const teamLanguage = normalizeLanguage(input.teamLanguage);

  await ensureProjectLimit(ownerId);
  if (smartAssignEnabled && !(await canUseSmartAssign(ownerId))) {
    return { ok: false, status: 403, errorKey: "smartAssignNotAllowed" };
  }

  const id = input.id ?? randomUUID();
  const candidate = await encodeProject({
    id, owner_id: ownerId, name, automations: [], smart_assign_rules: {}, icon_url: null,
  });
  // Clients cannot insert projects: the guarded function locks the owner and
  // counts their projects against the plan in the same transaction as the
  // insert, which the check above cannot do alone (MIN-1106).
  const projectLimit = await getProjectLimit(ownerId);
  const { data, error } = await getServiceClient().rpc("create_project_guarded", {
    p_owner_id: ownerId,
    p_project_limit: projectLimit,
    p_project: {
      id,
      ...(input.orbSeed ? { orb_seed: input.orbSeed } : {}),
      name: candidate.name,
      automations: candidate.automations,
      smart_assign_rules: candidate.smart_assign_rules,
      encrypted_content: candidate.encrypted_content,
      encryption_version: candidate.encryption_version,
      key: input.key,
      color,
      smart_assign_enabled: smartAssignEnabled,
      // A project born with Smart Assign on has it on from its first issue (MIN-903).
      ...(smartAssignEnabled ? { smart_assign_enabled_at: new Date().toISOString() } : {}),
      ...(teamLanguage ? { feedback_team_language: teamLanguage } : {}),
    },
  });
  if (error) {
    if (error.message.includes("project_limit_reached")) {
      throw new PlanLimitError("project_limit_reached", { limit: projectLimit ?? 0 });
    }
    if (error.code === "23505") return { ok: false, status: 409, errorKey: "projectKeyTaken" };
    console.error("[create-project] failed:", error.message);
    return { ok: false, status: 500, errorKey: "databaseError" };
  }

  // The database does not know the owner's language, so the application names
  // the categories.
  const messages = await loadMessages(locale) as unknown as typeof englishCatalog;
  const t = createTranslator({ locale, messages, namespace: "Categories.defaults" });
  await seedDefaultCategories({
    projectId: data.id as string,
    names: Object.fromEntries(DEFAULT_CATEGORIES.map((category) => [category.key, t(category.key)])),
  });

  // Server analytics (MIN-1189): metadata only, never the name.
  captureServerEvent({
    distinctId: ownerId,
    event: "project_created_server",
    properties: {
      source,
      project_id: data.id as string,
      smart_assign_enabled: smartAssignEnabled,
      has_color: color !== null,
    },
    groups: { project: data.id as string },
  });

  return {
    ok: true,
    project: { ...projectForClient(await decodeProject(data, ownerId)),
      my_role: "owner", my_can_comment: true } as unknown as Project,
  };
}
