import { projectForClient } from "@/lib/server/project-content";
import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";
import { getAuthedUser, getAuthedUserWithRlsReads } from "@/lib/server/api-auth";
import type { SupabaseClient } from "@supabase/supabase-js";
import { checkSessionRateLimit } from "@/lib/server/session-rate-limit";
import {
  canUseSmartAssign,
  ensureProjectLimit,
  getProjectLimit,
} from "@/lib/server/entitlements";
import {
  isPlanLimitError,
  PlanLimitError,
  planLimitResponse,
} from "@/lib/server/plan-limit-error";
import { getServiceClient } from "@/lib/supabase-service";
import { seedDefaultCategories } from "@/lib/server/categories";
import { DEFAULT_CATEGORIES } from "@/lib/default-categories";
import { isValidKey, normalizeKey } from "@/lib/project-key";
import { normalizeLanguage } from "@/lib/feedback/languages";
import { randomUUID } from "node:crypto";
import { decodeProject, encodeProject } from "@/lib/server/project-content";
import { withViewerRoles } from "@/lib/server/project-access";
import { captureServerEvent } from "@/lib/server/posthog";

// Length bounds (MIN-118) — same caps as updateProjectSettings:
// beyond that we truncate. Color is a short token, never text.
const MAX_NAME_LENGTH = 200;
const MAX_COLOR_LENGTH = 32;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** GET /api/projects — list the caller's accessible (owned + member) projects. */
export async function GET(request: NextRequest) {
  // RLS "projects_select" already scopes this to owner ∪ member. The read
  // overlaps the live session check, which still gates the response.
  const listProjects = (supabase: SupabaseClient) => supabase
    .from("projects")
    .select("*")
    .is("deleted_at", null)
    .order("updated_at", { ascending: false });
  const auth = await getAuthedUserWithRlsReads(request, async ({ supabase }) => listProjects(supabase));
  if (!auth.ok) return auth.response;
  const t = await getTranslations("ApiErrors");

  const { data, error } = await (auth.reads ?? listProjects(auth.supabase));

  if (error) {
    console.error("[api/projects] list failed:", error.message);
    return NextResponse.json({ error: t("databaseError") }, { status: 500 });
  }
  const rows = (data ?? []) as Array<Record<string, unknown> & { id: string; owner_id: string }>;
  // The role read only needs the plaintext ids, so it runs while the rows decode.
  const roles = withViewerRoles(auth.user.id,
    rows.map(({ id, owner_id }) => ({ id, owner_id }))).catch(() => null);
  const projects = await Promise.all(rows.map((row) =>
    decodeProject(row, auth.user.id).then(projectForClient)));
  const withRoles = await roles;
  if (!withRoles) {
    console.error("[api/projects] role read failed");
    return NextResponse.json({ error: t("databaseError") }, { status: 500 });
  }
  return NextResponse.json(projects.map((project, index) => ({
    ...project,
    my_role: withRoles[index].my_role,
    my_can_comment: withRoles[index].my_can_comment,
  })));
}

/** POST /api/projects — create a project owned by the caller. */
export async function POST(request: NextRequest) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const rl = checkSessionRateLimit(auth.user.id, "project-create");
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests", retry_after: rl.retryAfter },
      { status: 429, headers: { "Retry-After": String(rl.retryAfter) } }
    );
  }
  const t = await getTranslations("ApiErrors");

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: t("invalidJson") }, { status: 400 });
  }
  const input = (body ?? {}) as Record<string, unknown>;

  const name =
    typeof input.name === "string" ? input.name.trim().slice(0, MAX_NAME_LENGTH) : "";
  const key = normalizeKey(typeof input.key === "string" ? input.key : "");
  const color =
    typeof input.color === "string" ? input.color.slice(0, MAX_COLOR_LENGTH) : null;
  const smartAssignEnabled = input.smart_assign_enabled === true;
  // The language of the interface at the time of creation becomes that of
  // the team, and it is to this that Numo will translate the foreign feedback. She
  // can ONLY be read from here: the app keeps it in a cookie, never on the account,
  // so a review pass that runs three days later has no way of
  // find her. Absent (agent call, script) → null, and the review drops
  // on the default locale of the app.
  const teamLanguage = normalizeLanguage(input.locale);
  // Customer-provided ID (creation wizard, MIN-62): the orb seed
  // generated is the project id, and the wizard shows it BEFORE creating. Without that
  // the preview would show one gradient, the project created another. A uuid v4 taken from
  // chance does not collide with anything; everything else is refused.
  const id =
    typeof input.id === "string" && UUID_RE.test(input.id) ? input.id : randomUUID();

  // The orb seed follows the same rule as the id, and for the same reason:
  // the wizard may have restarted the draw before the project exists, and
  // the preview he showed must be the one we create. Absent, the column
  // remains zero and it is the id that is used.
  const orbSeed =
    typeof input.orb_seed === "string" && UUID_RE.test(input.orb_seed)
      ? input.orb_seed
      : null;

  if (!name) {
    return NextResponse.json({ error: t("nameRequired") }, { status: 400 });
  }
  if (!isValidKey(key)) {
    return NextResponse.json(
      { error: t("invalidProjectKey") },
      { status: 400 }
    );
  }

  try {
    await ensureProjectLimit(auth.user.id);
    if (smartAssignEnabled && !(await canUseSmartAssign(auth.user.id))) {
      return NextResponse.json({ error: t("smartAssignNotAllowed") }, { status: 403 });
    }
  } catch (err) {
    if (isPlanLimitError(err)) return planLimitResponse(err);
    throw err;
  }

  const candidate = await encodeProject({
      id,
      owner_id: auth.user.id,
      name,
      automations: [],
      smart_assign_rules: {},
      icon_url: null,
    });
  // Clients cannot insert projects: the guarded function locks the owner and
  // counts their projects against the plan in the same transaction as the
  // insert, which the check above cannot do alone (MIN-1106).
  const projectLimit = await getProjectLimit(auth.user.id);
  const { data, error } = await getServiceClient().rpc("create_project_guarded", {
    p_owner_id: auth.user.id,
    p_project_limit: projectLimit,
    p_project: {
      id,
      ...(orbSeed ? { orb_seed: orbSeed } : {}),
      name: candidate.name,
      automations: candidate.automations,
      smart_assign_rules: candidate.smart_assign_rules,
      encrypted_content: candidate.encrypted_content,
      encryption_version: candidate.encryption_version,
      key,
      color,
      smart_assign_enabled: smartAssignEnabled,
      // A project born with Smart Assign on has it on from its first issue (MIN-903).
      ...(smartAssignEnabled ? { smart_assign_enabled_at: new Date().toISOString() } : {}),
      ...(teamLanguage ? { feedback_team_language: teamLanguage } : {}),
    },
  });

  if (error) {
    if (error.message.includes("project_limit_reached")) {
      return planLimitResponse(new PlanLimitError("project_limit_reached", { limit: projectLimit ?? 0 }));
    }
    if (error.code === "23505") {
      return NextResponse.json(
        { error: t("projectKeyTaken", { key }) },
        { status: 409 }
      );
    }
    console.error("[api/projects] create failed:", error.message);
    return NextResponse.json({ error: t("databaseError") }, { status: 500 });
  }

  // The default categories, in the language of the person creating the project.
  // It was a Postgres trigger, which wrote six French names to all
  // world — the base does not know the language of the caller, the app does.
  const tCategories = await getTranslations("Categories.defaults");
  await seedDefaultCategories({
    projectId: data.id as string,
    names: Object.fromEntries(
      DEFAULT_CATEGORIES.map((category) => [category.key, tCategories(category.key)])
    ),
  });

  // Server analytics (MIN-1189): counted whatever the browser's consent, like
  // the issues of the project. Metadata only, never the name.
  captureServerEvent({
    distinctId: auth.user.id,
    event: "project_created_server",
    properties: {
      source: "web",
      project_id: data.id as string,
      smart_assign_enabled: smartAssignEnabled,
      has_color: color !== null,
    },
    groups: { project: data.id as string },
  });

  return NextResponse.json({
    ...projectForClient(await decodeProject(data, auth.user.id)),
    my_role: "owner", my_can_comment: true,
  }, { status: 201 });
}
