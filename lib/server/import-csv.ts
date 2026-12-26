import "server-only";

import { mapCsvToIssues } from "@/lib/import/parse";
import { MAX_IMPORT_CSV_BYTES, type ImportSource, type ImportWarning } from "@/lib/import/types";
import { ensureIssueLimit } from "@/lib/server/entitlements";
import { loadImportContext } from "@/lib/server/import-context";
import { importIssuesIntoProject, type ImportOutcome } from "@/lib/server/import-issues";

/**
 * Imports the issues of a CSV export (Linear, Jira, Notion, minddy or any
 * other) into a project, for the import route and the tools that create a
 * project (MIN-1309). The caller has verified that `actorId` owns it: a bad
 * file creates hundreds of issues at once.
 */
export type ImportCsvResult =
  | { ok: true; source: ImportSource; outcome: ImportOutcome; warnings: ImportWarning[] }
  | {
      ok: false;
      status: number;
      errorKey: "importInvalidCsv" | "importTooLarge" | "importTooManyIssues" | "importNoIssues" | "databaseError";
    };

/** Throws `PlanLimitError` when the owner's plan cannot hold the whole file. */
export async function importCsvIntoProject({ projectId, actorId, csv, mapping }: {
  projectId: string;
  actorId: string;
  csv: string;
  /** The reading plan the person saw in the preview, cleaned again here; the headers decide without one. */
  mapping?: unknown;
}): Promise<ImportCsvResult> {
  if (!csv.trim()) return { ok: false, status: 400, errorKey: "importInvalidCsv" };
  if (csv.length > MAX_IMPORT_CSV_BYTES) return { ok: false, status: 413, errorKey: "importTooLarge" };

  // Members and categories are read now: the plan is validated against this
  // list, so it cannot come from the caller.
  const parsed = mapCsvToIssues(csv, mapping, await loadImportContext(projectId, actorId));
  if (!parsed.ok) {
    return {
      ok: false,
      status: 400,
      errorKey: parsed.error === "tooManyIssues" ? "importTooManyIssues"
        : parsed.error === "empty" ? "importNoIssues" : "importInvalidCsv",
    };
  }
  if (parsed.issues.length === 0) return { ok: false, status: 400, errorKey: "importNoIssues" };

  // The whole batch must fit in the owner's plan, as one created issue must
  // (MIN-1106).
  await ensureIssueLimit(projectId, parsed.issues.length);

  const commit = await importIssuesIntoProject({ projectId, actorId, issues: parsed.issues, source: parsed.source });
  return commit.ok
    ? { ok: true, source: parsed.source, outcome: commit.result, warnings: parsed.warnings }
    : { ok: false, status: commit.status, errorKey: commit.errorKey };
}
