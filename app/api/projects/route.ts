import { NextResponse, type NextRequest } from "next/server";
import { getLocale, getTranslations } from "next-intl/server";
import { getAuthedUser, getAuthedUserWithRlsReads } from "@/lib/server/api-auth";
import type { SupabaseClient } from "@supabase/supabase-js";
import { checkSessionRateLimit } from "@/lib/server/session-rate-limit";
import { isPlanLimitError, planLimitResponse } from "@/lib/server/plan-limit-error";
import { createProjectForOwner } from "@/lib/server/create-project";
import { resolveApplicationLocale } from "@/lib/locale-language";
import { normalizeKey } from "@/lib/project-key";
import { decodeProject, projectForClient } from "@/lib/server/project-content";
import { withViewerRoles } from "@/lib/server/project-access";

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
  const text = (value: unknown) => (typeof value === "string" ? value : null);
  const uuid = (value: unknown) => (typeof value === "string" && UUID_RE.test(value) ? value : undefined);
  const key = normalizeKey(text(input.key) ?? "");

  try {
    const created = await createProjectForOwner({
      ownerId: auth.user.id,
      input: {
        // The wizard previews the generated icon before the project exists, so
        // it picks the id and the seed that draw it (MIN-62). Anything that is
        // not a uuid is ignored.
        id: uuid(input.id),
        orbSeed: uuid(input.orb_seed),
        name: text(input.name) ?? "",
        key,
        color: text(input.color),
        smartAssignEnabled: input.smart_assign_enabled === true,
        // The interface language at creation becomes the team's, the one Numo
        // translates foreign feedback into: a review that runs days later has
        // no request to read it from.
        teamLanguage: input.locale,
      },
      locale: resolveApplicationLocale(await getLocale()),
      source: "web",
    });
    if (!created.ok) {
      return NextResponse.json({ error: t(created.errorKey, { key }) }, { status: created.status });
    }
    return NextResponse.json(created.project, { status: 201 });
  } catch (err) {
    if (isPlanLimitError(err)) return planLimitResponse(err);
    throw err;
  }
}
