import "server-only";

import { NextResponse } from "next/server";
import { getTranslations } from "next-intl/server";

import type { WorkflowImportErrorKey } from "@/lib/server/workflow-import";
import type { WorkflowErrorKey } from "@/lib/server/project-workflows";

/** A workflow request that failed, in the reader's language. */
export async function workflowErrorResponse(failure: { status: number; errorKey: WorkflowErrorKey | WorkflowImportErrorKey }) {
  const t = await getTranslations("ApiErrors");
  return NextResponse.json({ error: t(failure.errorKey), code: failure.errorKey }, { status: failure.status });
}
