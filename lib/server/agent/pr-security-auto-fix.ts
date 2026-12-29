import "server-only";

import { accessibleProjectIds } from "@/lib/server/project-access";
import type { FindingRef, SecurityContent, StoredFinding } from "./pr-security-content";
import { isDismissed } from "./pr-security-content";
import { securityProjects } from "./pr-security-payer";
import { changeSecurityScan, readSecurityScan } from "./pr-security-store";
import type { PullRequestRow } from "./pull-requests";

/**
 * What auto-fix reads of the security scan (MIN-1329): a flagged pull request
 * counts as a failure, next to its red CI. A finding is sent to an agent once.
 * An agent that called it a false positive changes nothing, and the next
 * commit must not ask again for the same lines.
 */

export interface SecurityToFix {
  /** The scan of this commit has not ended: too early to call it healthy. */
  running: boolean;
  /** When the scan that read this commit started, once it ended. Null when none did. */
  scannedAt: string | null;
  /** Findings of this commit that nobody dismissed and no agent was sent. */
  findings: StoredFinding[];
  /** The last message for this commit held findings only, not its CI. */
  askedAlone: boolean;
}

const sameFinding = (a: FindingRef, b: FindingRef) => a.path === b.path && a.hash === b.hash;

function toFix(content: SecurityContent, lostSha: string | null): StoredFinding[] {
  return content.findings.filter((finding) => !isDismissed(content, finding)
    // A message that never reached the machine did not ask for anything.
    && !content.asked.some((entry) => sameFinding(entry, finding) && entry.sha !== lostSha));
}

const NOTHING_TO_FIX: SecurityToFix = { running: false, scannedAt: null, findings: [], askedAlone: false };

/**
 * `userId` owns the conversation: they get the findings of the projects they
 * can read that run the scan, as on the pull request's page. `lostSha`: the
 * commit whose message never arrived, this one or an earlier one, so its
 * findings are to send again.
 * A scan that cannot be read never holds back the fix of a red CI.
 */
export async function readSecurityToFix(pullRequest: PullRequestRow, userId: string, headSha: string,
  lostSha: string | null): Promise<SecurityToFix> {
  try {
    return await readFindings(pullRequest, userId, headSha, lostSha);
  } catch (error) {
    console.error("[pr-security] auto_fix_unreadable", error instanceof Error ? error.name : "unknown");
    return NOTHING_TO_FIX;
  }
}

async function readFindings(pullRequest: PullRequestRow, userId: string, headSha: string,
  lostSha: string | null): Promise<SecurityToFix> {
  const scan = await readSecurityScan(pullRequest.id);
  if (!scan || scan.headSha !== headSha) return NOTHING_TO_FIX;
  const projects = await securityProjects(pullRequest);
  if ((await accessibleProjectIds(userId, projects.map((project) => project.id))).size === 0) return NOTHING_TO_FIX;
  return {
    running: scan.state === "running",
    scannedAt: scan.state === "done" ? scan.startedAt : null,
    findings: scan.state === "done" ? toFix(scan.content, lostSha) : [],
    askedAlone: scan.content.askedAlone === headSha,
  };
}

/** Records what a message asked for; `alone` when it said nothing of the CI. */
export async function markSecurityAsked(pullRequestId: string, headSha: string,
  findings: readonly FindingRef[], alone: boolean): Promise<void> {
  await changeSecurityScan(pullRequestId, (scan) => ({
    content: {
      ...scan.content,
      asked: [
        ...scan.content.asked.filter((entry) => !findings.some((finding) => sameFinding(entry, finding))),
        ...findings.map(({ path, hash }) => ({ path, hash, sha: headSha })),
      ],
      askedAlone: alone ? headSha : null,
    },
  }));
}
