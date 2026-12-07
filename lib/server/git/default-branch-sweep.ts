import "server-only";

import { logForgeFailure } from "@/lib/server/agent/forge-error";
import { listLinkedRepositories } from "@/lib/server/agent/repo-access";
import { syncDefaultBranchCommits } from "./commit-ingest";

/**
 * Scheduled catch-up of default branches (MIN-1067).
 *
 * The pull request sweep also reads the commits pushed to the default branch,
 * but it only runs when someone opens the pull request list or badge. A team
 * that pushes straight to `main` never opens them, so a lost push delivery, or
 * an installation that does not send `push` at all, was never repaired. This
 * sweep reads every linked repository on its own cadence instead.
 *
 * `syncDefaultBranchCommits` does the reading: a repository it has not seen
 * yet only gets its cursor, so history from before the link moves no issue.
 */

/** Repositories read at the same time: each costs one or two forge calls. */
const CONCURRENCY = 4;

export interface DefaultBranchSweep {
  /** Repositories read up to their tip. */
  swept: number;
  /** Repositories whose link cannot act (no installation) or whose read failed. */
  skipped: number;
  failed: number;
  /** Repositories left for the next run because the deadline came first. */
  deferred: number;
}

export async function sweepDefaultBranches(opts: { deadline: number }): Promise<DefaultBranchSweep> {
  const repositories = await listLinkedRepositories();
  const result: DefaultBranchSweep = { swept: 0, skipped: 0, failed: 0, deferred: 0 };
  // Start at a random place, so a list longer than one run's budget does not
  // leave the same repositories out every time.
  const offset = repositories.length ? Math.floor(Math.random() * repositories.length) : 0;
  const queue = [...repositories.slice(offset), ...repositories.slice(0, offset)];

  const worker = async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      if (Date.now() >= opts.deadline) {
        result.deferred += 1;
        continue;
      }
      try {
        const target = await next.resolve();
        if (!target) {
          result.skipped += 1;
          continue;
        }
        await syncDefaultBranchCommits(target);
        result.swept += 1;
      } catch (err) {
        // Neither the repository nor the forge's answer goes to the logs,
        // only a fixed reason code.
        logForgeFailure("[default-branch-sweep] repository sweep failed", err);
        result.failed += 1;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, queue.length) }, worker));
  return result;
}
