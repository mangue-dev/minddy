import { after, NextResponse, type NextRequest } from "next/server";

import { getAuthedUser } from "@/lib/server/api-auth";
import {
  getRoutineForUser,
  stampRoutineLaunched,
} from "@/lib/server/routines";
import {
  numoIntentErrorResponse,
} from "@/lib/server/numo/start-intent";
import { executeNumoTurn } from "@/lib/server/numo/turns";
import { isCodeRoutine, startManualCodeRun } from "@/lib/server/code-sessions/routine-runs";
import { startRoutineOccurrence } from "@/lib/server/routine-occurrences";
import { aiConsentRefusal } from "@/lib/server/ai-consent";
import { hasAi } from "@/lib/server/ai-availability";
import { getTranslations } from "next-intl/server";

/**
 * Start one off-schedule occurrence through the same durable Numo entry used
 * by cron. It records manual origin and execution history but deliberately
 * leaves `next_run_at` unchanged. Only the routine owner may invoke it.
 *
 * A routine in Code mode (MIN-1362) starts its agent on the owner's computer
 * instead, with none of minddy's AI: a computer that cannot take it answers
 * 409 with the reason as `code`, which the page puts into words.
 */

export const runtime = "nodejs";
// The initial Numo turn may execute tools before yielding to durable work.
export const maxDuration = 300;

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, ctx: RouteContext) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const { id } = await ctx.params;

  const found = await getRoutineForUser(id, auth.user.id);
  if (!found) return NextResponse.json({ error: "routineNotFound" }, { status: 404 });
  if (!found.isOwner) {
    return NextResponse.json({ error: "ownerOnly", code: "ownerOnly" }, { status: 403 });
  }

  if (isCodeRoutine(found.routine)) {
    const run = await startManualCodeRun(found.routine);
    if (!run.ok) return NextResponse.json({ error: run.reason, code: run.reason }, { status: 409 });
    await stampRoutineLaunched(id);
    return NextResponse.json({ run: { id: run.runId } }, { status: 202 });
  }

  // The mobile app asks before any AI work (MIN-907, guideline 5.1.2(i)).
  const consentRefusal = await aiConsentRefusal();
  if (consentRefusal) return consentRefusal;

  // An occurrence is a Numo turn on the owner's AI (MIN-851): without it the
  // run is refused in words, as the cron skips it, instead of failing later.
  if (!(await hasAi(auth.user.id))) {
    const t = await getTranslations("Routines");
    return NextResponse.json({ error: t("unavailableNoAi"), code: "noAi" }, { status: 409 });
  }

  const routine = found.routine;
  let started;
  try {
    started = await startRoutineOccurrence({
      routine,
      origin: "manual",
      readClient: auth.supabase,
    });
  } catch (error) {
    return numoIntentErrorResponse(error);
  }
  // Record activity and clear the previous alert without moving the schedule.
  await stampRoutineLaunched(routine.id);
  after(async () => {
    try {
      await executeNumoTurn({
        turnId: started.turn.id,
        readClient: auth.supabase,
      });
    } catch (error) {
      console.error("[routines] manual Numo occurrence failed:", error);
    }
  });
  return NextResponse.json({ occurrence: started.occurrence }, { status: 202 });
}
