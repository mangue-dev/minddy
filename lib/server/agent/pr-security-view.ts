import "server-only";

import type { PrSecurity, PrSecurityStatus } from "@/lib/pr-security";
import { accessibleProjectIds, writableProjectIds } from "@/lib/server/project-access";
import type { PrScope } from "./pr-scope";
import { isDismissed } from "./pr-security-content";
import { securityProjects } from "./pr-security-payer";
import { readSecurityScan, type SecurityScan } from "./pr-security-store";

/** The security scan of a pull request, as its reader sees it (MIN-1329). */

function statusOf(pr: PrScope["pr"], scan: SecurityScan | null): PrSecurityStatus {
  // A scan reads the head from the forge: one that started after the last sync
  // is about a commit this row has not heard of yet.
  const current = scan !== null
    && (scan.headSha === pr.head_sha || Date.parse(scan.startedAt) > Date.parse(pr.synced_at)) ? scan : null;
  if (current?.state === "done") {
    return current.content.findings.some((finding) => !isDismissed(current.content, finding)) ? "flagged" : "clear";
  }
  if (pr.state === "draft") return "draft";
  if (!current) return "not_scanned";
  return current.state === "skipped" ? current.skipReason ?? "failed" : current.state;
}

/** The states from which someone may start a scan by hand. */
const SCANNABLE: ReadonlySet<PrSecurityStatus> = new Set(["not_scanned", "failed", "hidden", "no_ai", "limited"]);

export async function readPrSecurity(scope: PrScope, userId: string): Promise<PrSecurity> {
  const { pr } = scope;
  const projects = await securityProjects(pr);
  const projectIds = projects.map((project) => project.id);
  const [accessible, writable] = await Promise.all([
    accessibleProjectIds(userId, projectIds), writableProjectIds(userId, projectIds),
  ]);
  // The result belongs to the projects that run the scan: writing in another
  // project linked to the same repository gives no say in it.
  const canWrite = scope.canWrite && writable.size > 0;
  if (accessible.size === 0) {
    return {
      enabled: false, status: "not_scanned", headSha: pr.head_sha, findings: [], scannedFiles: 0, missedFiles: 0,
      canScan: false, canDismiss: false,
    };
  }
  const scan = await readSecurityScan(pr.id);
  const status = statusOf(pr, scan);
  const shown = scan && (status === "flagged" || status === "clear") ? scan : null;
  return {
    enabled: true, status, headSha: pr.head_sha,
    findings: (shown?.content.findings ?? []).map((finding) => ({
      path: finding.path, kinds: finding.kinds, explanation: finding.explanation, uncertain: finding.uncertain,
      dismissed: isDismissed(shown!.content, finding),
    })),
    scannedFiles: shown?.scannedFiles ?? 0,
    missedFiles: shown?.missedFiles ?? 0,
    canScan: canWrite && pr.state === "open" && SCANNABLE.has(status),
    canDismiss: canWrite,
  };
}
