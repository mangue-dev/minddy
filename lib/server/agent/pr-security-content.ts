import "server-only";

import { isPrSecurityKind, type PrSecurityKind } from "@/lib/pr-security";
import { shouldEncryptPullRequestContent } from "@/lib/server/agent/pull-request-content";
import { getEncryptedStore } from "@/lib/server/encryption/registry";
import { EncryptedRowCodec, type RowContext, type StoredRow } from "@/lib/server/encryption/row-codec";

/**
 * What a security scan keeps of a pull request (MIN-1329): paths and
 * descriptions of flaws. A pull request belongs to a repository rather than
 * to a project, so the row is sealed under the system key, when the titles of
 * pull requests are.
 */

/** A flagged file, tied to the change that was judged. */
export interface StoredFinding {
  path: string;
  /** Digest of the file's diff: another change to the file is another finding. */
  hash: string;
  kinds: PrSecurityKind[];
  explanation: string | null;
  uncertain: boolean;
}

export interface FindingRef {
  path: string;
  hash: string;
}

export interface SecurityContent {
  findings: StoredFinding[];
  /** What judged the files of `read`: another model, threshold or question makes their verdict worth nothing. */
  basis: string | null;
  /**
   * The files whose verdict is settled, as digests of their path and change so
   * a long list stays small. One of them that is not in `findings` raised nothing.
   */
  read: string[];
  /** Findings someone dismissed, kept until the file changes. */
  dismissed: FindingRef[];
  /** Findings auto-fix sent to an agent, with the commit it was asked for. */
  asked: Array<FindingRef & { sha: string }>;
  /** The commit whose auto-fix message held findings only: a red CI may still ask for it. */
  askedAlone: string | null;
}

export const EMPTY_SECURITY_CONTENT: SecurityContent = {
  findings: [], basis: null, read: [], dismissed: [], asked: [], askedAlone: null,
};

export function isDismissed(content: SecurityContent, finding: FindingRef): boolean {
  return content.dismissed.some((entry) => entry.path === finding.path && entry.hash === finding.hash);
}

const CONTEXT: RowContext = {
  table: "pull_request_security_scans",
  scope: { kind: "system", id: "00000000-0000-0000-0000-000000000000" },
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const list = (value: unknown): Record<string, unknown>[] => Array.isArray(value) ? value.filter(isRecord) : [];
const isRef = (value: Record<string, unknown>): value is Record<string, unknown> & FindingRef =>
  typeof value.path === "string" && typeof value.hash === "string";

function parseContent(value: unknown): SecurityContent {
  if (!isRecord(value)) return EMPTY_SECURITY_CONTENT;
  return {
    findings: list(value.findings).filter(isRef).flatMap((entry) => {
      const kinds = Array.isArray(entry.kinds) ? entry.kinds.filter(isPrSecurityKind) : [];
      return kinds.length === 0 ? [] : [{
        path: entry.path, hash: entry.hash, kinds,
        explanation: typeof entry.explanation === "string" ? entry.explanation : null,
        uncertain: entry.uncertain === true,
      }];
    }),
    basis: typeof value.basis === "string" ? value.basis : null,
    read: Array.isArray(value.read) ? value.read.filter((entry) => typeof entry === "string") : [],
    dismissed: list(value.dismissed).filter(isRef).map(({ path, hash }) => ({ path, hash })),
    asked: list(value.asked).filter(isRef)
      .flatMap(({ path, hash, sha }) => typeof sha === "string" ? [{ path, hash, sha }] : []),
    askedAlone: typeof value.askedAlone === "string" ? value.askedAlone : null,
  };
}

/** The content columns of a row, sealed when they must be. */
export async function sealSecurityContent(pullRequestId: string, content: SecurityContent): Promise<{
  content: unknown; encrypted_content: unknown; encryption_version: number;
}> {
  if (!(await shouldEncryptPullRequestContent())) {
    return { content, encrypted_content: null, encryption_version: 0 };
  }
  const sealed = await new EncryptedRowCodec(getEncryptedStore()).encode({
    pull_request_id: pullRequestId, content, encrypted_content: null, encryption_version: 0,
  }, CONTEXT);
  return {
    content: sealed.content, encrypted_content: sealed.encrypted_content, encryption_version: sealed.encryption_version,
  };
}

export async function openSecurityContent(row: {
  pull_request_id: string; content: unknown; encrypted_content: unknown; encryption_version: number;
}): Promise<SecurityContent> {
  if (row.encryption_version === 0) return parseContent(row.content);
  const clear = await new EncryptedRowCodec(getEncryptedStore()).decode({
    pull_request_id: row.pull_request_id, content: row.content,
    encrypted_content: row.encrypted_content as StoredRow["encrypted_content"],
    encryption_version: row.encryption_version,
  }, CONTEXT, { actorId: null, reason: "repository_read" });
  return parseContent(clear.content);
}
