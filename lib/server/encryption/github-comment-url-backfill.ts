import "server-only";

import { getServiceClient } from "@/lib/supabase-service";
import { recordBackfillAttempt } from "./backfill-attempt";
import { decodeGithubCommentUrl, encodeGithubCommentUrl,
  type StoredGithubCommentUrl } from "@/lib/server/git/comment-sync-url-content";
import { isContentEncryptionEnabled } from "./content-config";
import { getContentKeys, getEncryptedStore } from "./registry";
import { dueForBackfill } from "./backfill-recheck";

/** Fixed step names, the only failure detail the maintenance log may carry. */
export type GithubCommentUrlFailureReason =
  "record_attempt" | "scope" | "decode" | "encode" | "verify" | "commit";

type UrlRow = StoredGithubCommentUrl & {
  html_url_encryption_version: number;
  synced_at: string;
  issue: { project_id: string } | null;
};

/** Convert forge comment URLs with bounded, verified compare-and-swap writes. */
export async function backfillGithubCommentUrlsBatch(limit = 20,
  signal?: AbortSignal) {
  if (!isContentEncryptionEnabled()) {
    throw new Error("GitHub comment URL encryption is not enabled");
  }
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
    throw new Error("Invalid GitHub comment URL batch size");
  }
  const result = { scanned: 0, migrated: 0, unchanged: 0, conflicted: 0,
    failed: 0, interrupted: false,
    failure_reasons: {} as Partial<Record<GithubCommentUrlFailureReason, number>> };
  const service = getServiceClient();
  const { data, error } = await service.from("github_issue_comment_syncs")
    .select("issue_id,remote_comment_id,html_url,html_url_encryption_version,synced_at,issue:issues!inner(project_id)")
    .or(dueForBackfill("html_url_encryption_attempted_at"))
    .order("html_url_encryption_attempted_at", { ascending: true, nullsFirst: true })
    .order("issue_id", { ascending: true })
    .order("remote_comment_id", { ascending: true }).limit(limit);
  if (error) throw new Error("Unable to scan GitHub comment URLs");
  for (const row of (data ?? []) as unknown as UrlRow[]) {
    if (signal?.aborted) { result.interrupted = true; break; }
    result.scanned++;
    let stage: GithubCommentUrlFailureReason = "record_attempt";
    try {
      if (!await recordBackfillAttempt(service, "github_issue_comment_syncs",
        "html_url_encryption_attempted_at", { issue_id: row.issue_id, remote_comment_id: row.remote_comment_id, html_url: row.html_url, html_url_encryption_version: row.html_url_encryption_version, synced_at: row.synced_at })) {
        result.conflicted++;
        continue;
      }
      stage = "scope";
      const projectId = row.issue?.project_id;
      if (!projectId || !row.issue_id || !row.remote_comment_id ||
          !Number.isSafeInteger(row.html_url_encryption_version) ||
          row.html_url_encryption_version < 0) throw new Error("Invalid comment URL scope");
      const identity = { p_issue_id: row.issue_id,
        p_remote_comment_id: row.remote_comment_id, p_project_id: projectId,
        p_old_url: row.html_url, p_old_version: row.html_url_encryption_version,
        p_old_synced_at: row.synced_at };
      stage = "decode";
      const decoded = await decodeGithubCommentUrl(projectId, row);
      const key = await getContentKeys().current({ kind: "project", id: projectId });
      const version = key.version;
      key.bytes.fill(0);
      if (row.html_url_encryption_version === version && row.html_url &&
          getEncryptedStore().formatOf(getEncryptedStore().fromDatabase(row.html_url)) === 3) {
        stage = "commit";
        const checked = await service.rpc("migrate_github_comment_url", identity);
        if (checked.error) throw new Error("Unable to verify comment URL");
        if (checked.data) result.unchanged++; else result.conflicted++;
        continue;
      }
      stage = "encode";
      const replacement = await encodeGithubCommentUrl(projectId, row.issue_id,
        row.remote_comment_id, decoded.html_url);
      stage = "verify";
      const verified = await decodeGithubCommentUrl(projectId, { ...row, ...replacement });
      if (verified.html_url !== decoded.html_url) {
        throw new Error("GitHub comment URL migration verification failed");
      }
      if (signal?.aborted) { result.interrupted = true; break; }
      stage = "commit";
      const committed = await service.rpc("migrate_github_comment_url", {
        ...identity, p_url: replacement.html_url,
        p_version: replacement.html_url_encryption_version,
      });
      if (committed.error) throw new Error("Unable to commit comment URL migration");
      if (committed.data) result.migrated++; else result.conflicted++;
    } catch {
      result.failed++;
      result.failure_reasons[stage] = (result.failure_reasons[stage] ?? 0) + 1;
    }
  }
  return result;
}
