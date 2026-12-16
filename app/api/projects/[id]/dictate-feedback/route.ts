import { NextResponse, after, type NextRequest } from "next/server";
import { getLocale, getTranslations } from "next-intl/server";
import { getAuthedUser } from "@/lib/server/api-auth";
import { hasProjectAccess } from "@/lib/server/project-access";
import { decodeProjectName } from "@/lib/server/project-content";
import { recordAiUsage, newRunId } from "@/lib/server/ai-usage";
import { checkSessionRateLimit } from "@/lib/server/session-rate-limit";
import { ensureUsageBudget } from "@/lib/server/usage";
import {
  isPlanLimitError,
  planLimitResponse,
} from "@/lib/server/plan-limit-error";
import { dictationFailureResponse } from "@/lib/server/dictation-failure";
import {
  normalizeVoiceDraft,
  normalizeVoiceHistory,
  normalizeVoiceTranscript,
  runFeedbackVoicePass,
} from "@/lib/server/feedback/voice";
import { aiConsentRefusal } from "@/lib/server/ai-consent";

/**
 * The STORAGE of a dictated return in the dashboard — the authenticated twin of
 * `dictateFeedbackAction` (public board). Same core (`lib/server/feedback/
 * voice.ts`), so same prompt and same rules; what changes takes two
 * lines: here the member who speaks pays, and the project comes from the session, not
 * of a board token.
 *
 * Listening goes through `/api/transcribe` with `feature=feedback_voice`:
 * the route returns the `runId` which it resumes, and the three calls of a take
 * make only one line in the ledger.
 *
 * This route does not write ANYTHING in base: it returns a patch, which the modal applies.
 */

export const runtime = "nodejs";
export const maxDuration = 120;

const RATE_LIMIT = { limit: 30, windowMs: 60 * 60 * 1000 } as const;

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // The mobile app asks before any AI work (MIN-907, guideline 5.1.2(i)).
  const consentRefusal = await aiConsentRefusal();
  if (consentRefusal) return consentRefusal;
  const { id: projectId } = await params;
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;

  try {
    await ensureUsageBudget(auth.user.id, "feedback", "dictate_model");
  } catch (err) {
    if (isPlanLimitError(err)) return planLimitResponse(err);
    throw err;
  }

  const rateLimit = checkSessionRateLimit(
    auth.user.id,
    "dictate-feedback",
    RATE_LIMIT
  );
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "Too many requests", retry_after: rateLimit.retryAfter },
      { status: 429, headers: { "Retry-After": String(rateLimit.retryAfter) } }
    );
  }

  let body: {
    transcript?: unknown;
    draft?: unknown;
    history?: unknown;
    runId?: unknown;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const transcript = normalizeVoiceTranscript(body.transcript);
  if (!transcript.trim()) {
    return NextResponse.json({ error: "transcript is required" }, { status: 400 });
  }

  // RLS carries access: an inaccessible project reads as not found.
  const [{ data: project }, access] = await Promise.all([
    auth.supabase
      .from("projects")
      .select("id, name, encrypted_content, encryption_version")
      .eq("id", projectId)
      .is("deleted_at", null)
      .single(),
    hasProjectAccess(auth.user.id, projectId),
  ]);
  if (!project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }
  // A dictated draft only feeds a creation or edit form, which readers cannot
  // submit: refuse before spending on the model (MIN-693).
  if (!access?.canWrite) {
    const errors = await getTranslations("ApiErrors");
    return NextResponse.json({ error: errors("readOnlyProject") }, { status: 403 });
  }
  project.name = await decodeProjectName(project, auth.user.id);

  const locale = await getLocale();
  const hasRun = isUuid(body.runId);
  try {
    const { patch, reply, usage } = await runFeedbackVoicePass({
      transcript,
      draft: normalizeVoiceDraft(body.draft),
      history: normalizeVoiceHistory(body.history),
      locale,
      projectName: (project as { name: string }).name,
      surface: "internal",
      runId: hasRun ? (body.runId as string) : newRunId(),
      // Transcription and cleanup occupy seq 0 and 1 on a complete take.
      seq: hasRun ? 2 : 0,
      billTo: { userId: auth.user.id },
      projectId,
    });
    after(() => recordAiUsage(usage));
    return NextResponse.json({ patch, reply });
  } catch (err) {
    console.error("[api/dictate-feedback] pass failed:", (err as Error).message);
    return dictationFailureResponse(err, null);
  }
}

function isUuid(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
  );
}
