import "server-only";

import { getServiceClient } from "@/lib/supabase-service";
import {
  isDismissed, openSecurityContent, sealSecurityContent, type SecurityContent,
} from "./pr-security-content";

/**
 * The rows of `pull_request_security_scans` (MIN-1329): one per pull request,
 * owned by the last scan that claimed it.
 */

export type SecurityScanState = "running" | "done" | "skipped" | "failed";
export type SecuritySkipReason = "no_code" | "hidden" | "no_ai" | "limited";

export interface SecurityScan {
  pullRequestId: string;
  runId: string;
  revision: number;
  headSha: string;
  state: SecurityScanState;
  skipReason: SecuritySkipReason | null;
  scannedFiles: number;
  missedFiles: number;
  startedAt: string;
  content: SecurityContent;
}

/**
 * How long a scan may run. Past it, whoever ran it is gone (a restart, a
 * function cut short): it reads as failed and another one may start.
 */
export const SECURITY_SCAN_TIMEOUT_MS = 6 * 60_000;

const COLUMNS = "pull_request_id, run_id, revision, head_sha, state, skip_reason, scanned_files, missed_files, " +
  "started_at, content, encrypted_content, encryption_version";

interface ScanRow {
  pull_request_id: string;
  run_id: string;
  revision: number;
  head_sha: string;
  state: SecurityScanState;
  skip_reason: SecuritySkipReason | null;
  scanned_files: number;
  missed_files: number;
  started_at: string;
  content: unknown;
  encrypted_content: unknown;
  encryption_version: number;
}

const table = () => getServiceClient().from("pull_request_security_scans");

async function toScan(row: ScanRow): Promise<SecurityScan> {
  const stale = row.state === "running" && Date.now() - Date.parse(row.started_at) > SECURITY_SCAN_TIMEOUT_MS;
  return {
    pullRequestId: row.pull_request_id, runId: row.run_id, revision: row.revision, headSha: row.head_sha,
    state: stale ? "failed" : row.state, skipReason: row.skip_reason,
    scannedFiles: row.scanned_files, missedFiles: row.missed_files, startedAt: row.started_at,
    content: await openSecurityContent(row),
  };
}

export async function readSecurityScan(pullRequestId: string): Promise<SecurityScan | null> {
  const { data, error } = await table().select(COLUMNS).eq("pull_request_id", pullRequestId).maybeSingle();
  if (error) throw new Error("Unable to read the pull request's security scan");
  return data ? toScan(data as unknown as ScanRow) : null;
}

/**
 * Whether a scan of `headSha` may start over this row: a commit is scanned
 * once, unless that scan failed or was skipped.
 */
export function canClaimSecurityScan(scan: Pick<SecurityScan, "headSha" | "state"> | null, headSha: string): boolean {
  if (!scan || scan.headSha !== headSha) return true;
  return scan.state === "failed" || scan.state === "skipped";
}

/** Takes the pull request's row for a scan of `headSha`. Null when another scan has it. */
export async function claimSecurityScan(pullRequestId: string, headSha: string): Promise<string | null> {
  const current = await readSecurityScan(pullRequestId);
  if (!canClaimSecurityScan(current, headSha)) return null;
  const runId = crypto.randomUUID();
  const claimed = {
    run_id: runId, head_sha: headSha, state: "running", skip_reason: null, scanned_files: 0, missed_files: 0,
    project_id: null, payer_id: null, started_at: new Date().toISOString(), finished_at: null,
  };
  if (!current) {
    const { error } = await table().insert({ pull_request_id: pullRequestId, ...claimed });
    // Another delivery of the same event got there first.
    if (error?.code === "23505") return null;
    if (error) throw new Error("Unable to start the pull request's security scan");
    return runId;
  }
  const { data, error } = await table().update({ ...claimed, revision: current.revision + 1 })
    .eq("pull_request_id", pullRequestId).eq("revision", current.revision).select("run_id");
  if (error) throw new Error("Unable to start the pull request's security scan");
  return (data?.length ?? 0) > 0 ? runId : null;
}

/** A write lost to another one is tried again this many times. */
const WRITE_ATTEMPTS = 5;

/**
 * Applies `change` to the row as it stands, again if another write came in
 * between. `change` returns null to leave it as it is.
 */
export async function changeSecurityScan(
  pullRequestId: string,
  change: (scan: SecurityScan) => { content?: SecurityContent; columns?: Record<string, unknown> } | null,
): Promise<boolean> {
  for (let attempt = 0; attempt < WRITE_ATTEMPTS; attempt++) {
    const scan = await readSecurityScan(pullRequestId);
    const next = scan ? change(scan) : null;
    if (!scan || !next) return false;
    const { data, error } = await table().update({
      ...next.columns,
      ...(next.content ? await sealSecurityContent(pullRequestId, next.content) : {}),
      revision: scan.revision + 1,
    }).eq("pull_request_id", pullRequestId).eq("revision", scan.revision).select("run_id");
    if (error) throw new Error("Unable to write the pull request's security scan");
    if ((data?.length ?? 0) > 0) return true;
  }
  throw new Error("The pull request's security scan keeps changing");
}

export interface SecurityScanResult {
  state: Exclude<SecurityScanState, "running">;
  skipReason?: SecuritySkipReason;
  projectId?: string | null;
  payerId?: string | null;
  scannedFiles?: number;
  missedFiles?: number;
  findings?: SecurityContent["findings"];
  /** What the next commit does not read again. */
  basis?: SecurityContent["basis"];
  read?: SecurityContent["read"];
  /** The files the scan was given, with the digest of their diff. */
  hashes?: ReadonlyMap<string, string>;
}

/**
 * Ends the scan `runId`. False when a newer commit took the row over. What
 * people dismissed, and what auto-fix asked for, stays while the file's
 * change is the same, even when this scan did not flag it.
 */
export async function finishSecurityScan(pullRequestId: string, runId: string, result: SecurityScanResult): Promise<boolean> {
  return changeSecurityScan(pullRequestId, (scan) => {
    if (scan.runId !== runId) return null;
    const { hashes } = result;
    // A scan that ended without reading the files says nothing about older choices.
    const keep = (ref: { path: string; hash: string }) => !hashes || hashes.get(ref.path) === ref.hash;
    return {
      columns: {
        state: result.state, skip_reason: result.skipReason ?? null,
        project_id: result.projectId ?? null, payer_id: result.payerId ?? null,
        scanned_files: result.scannedFiles ?? 0, missed_files: result.missedFiles ?? 0,
        finished_at: new Date().toISOString(),
      },
      content: {
        // A scan that read nothing leaves what the last one judged to the next.
        ...(result.state === "done"
          ? { findings: result.findings ?? [], basis: result.basis ?? null, read: result.read ?? [] }
          : { findings: scan.content.findings, basis: scan.content.basis, read: scan.content.read }),
        dismissed: scan.content.dismissed.filter(keep),
        asked: scan.content.asked.filter(keep),
        askedAlone: scan.content.askedAlone,
      },
    };
  });
}

/** Dismisses the finding of one file. False when the scan has none for it. */
export async function setSecurityFindingDismissed(pullRequestId: string, path: string, dismissed: boolean): Promise<boolean> {
  let known = false;
  await changeSecurityScan(pullRequestId, (scan) => {
    const finding = scan.content.findings.find((entry) => entry.path === path);
    known = finding !== undefined;
    if (!finding || isDismissed(scan.content, finding) === dismissed) return null;
    const others = scan.content.dismissed.filter((entry) => entry.path !== path || entry.hash !== finding.hash);
    return { content: { ...scan.content, dismissed: dismissed ? [...others, { path, hash: finding.hash }] : others } };
  });
  return known;
}
