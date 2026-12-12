import { NextResponse, type NextRequest } from "next/server";

import { verifyCronSecret } from "@/lib/server/cron-auth";
import { SCHEDULED_JOBS } from "@/lib/scheduled-jobs";
import { dueJobs, readJobRuns, recordJobRun, reportSchema } from "@/lib/server/scheduled-job-runs";

/**
 * The self-hosted scheduler's side of the job list (MIN-865).
 *
 * `GET` answers which jobs are due now: each job whose latest scheduled time
 * is later than its last recorded run. A pass missed while the machine slept
 * or minddy was stopped is therefore due once, on the first tick after.
 * `POST` records a run the scheduler made, with its HTTP status or error.
 *
 * The scheduler (`deploy/self-hosted/scheduler.mjs`) then calls the job's own
 * route: no job logic lives here. Vercel Cron on the Cloud does not use it.
 */

export const runtime = "nodejs";

function unauthorized() {
  return NextResponse.json({ error: "unauthorized" }, { status: 401 });
}

export async function GET(request: NextRequest) {
  if (!verifyCronSecret(request)) return unauthorized();
  const now = new Date();
  const runs = await readJobRuns();
  return NextResponse.json({ now: now.toISOString(), jobs: dueJobs(runs, now) });
}

export async function POST(request: NextRequest) {
  if (!verifyCronSecret(request)) return unauthorized();
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  const report = reportSchema.safeParse(body);
  if (!report.success) return NextResponse.json({ error: "invalid_report" }, { status: 400 });
  const job = SCHEDULED_JOBS.find((entry) => entry.path === report.data.path);
  if (!job) return NextResponse.json({ error: "unknown_job" }, { status: 404 });
  const record = await recordJobRun(job, report.data);
  return NextResponse.json({ ok: true, lastRunAt: record.lastRunAt });
}
