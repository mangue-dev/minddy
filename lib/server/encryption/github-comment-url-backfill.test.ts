import { beforeEach, describe, expect, it, vi } from "vitest";
import { EncryptedStore } from "./store";

type Row = { issue_id: string; remote_comment_id: string; html_url: string | null;
  html_url_encryption_version: number; synced_at: string;
  issue: { project_id: string } | null };
const state = vi.hoisted(() => ({
  rows: [] as Row[], recordError: false, commitError: false, root: 7,
  commits: [] as Record<string, unknown>[],
}));
const store = new EncryptedStore({
  current: async () => ({ version: 1, bytes: Buffer.alloc(32, state.root) }),
  byVersion: async (_scope, version) => ({ version, bytes: Buffer.alloc(32, state.root) }),
});
vi.mock("./registry", () => ({
  getEncryptedStore: () => store,
  getContentKeys: () => ({ current: async () => ({ version: 1, bytes: Buffer.alloc(32, state.root) }) }),
}));
vi.mock("./audit", () => ({ auditDecryption: vi.fn() }));
const query = {
  select: () => query,
  or: () => query,
  order: () => query,
  limit: async (limit: number) => ({ data: state.rows.slice(0, limit), error: null }),
};
const service = {
  from: () => query,
  rpc: async (name: string, args: Record<string, unknown>) => {
    if (name === "record_encryption_backfill_progress") {
      return state.recordError
        ? { data: null, error: { code: "23514", message: "github_comment_url_requires_encryption" } }
        : { data: true, error: null };
    }
    state.commits.push(args);
    return state.commitError
      ? { data: null, error: { code: "XX000", message: "failed" } }
      : { data: true, error: null };
  },
};
vi.mock("@/lib/supabase-service", () => ({ getServiceClient: () => service }));

const { backfillGithubCommentUrlsBatch } = await import("./github-comment-url-backfill");
const { encodeGithubCommentUrl } = await import("@/lib/server/git/comment-sync-url-content");

function row(remoteCommentId: string, url: string | null = `https://github.invalid/c/${remoteCommentId}`): Row {
  return { issue_id: "00000000-0000-4000-8000-000000000001", remote_comment_id: remoteCommentId,
    html_url: url, html_url_encryption_version: 0, synced_at: "2026-11-30T09:15:00+00:00",
    issue: { project_id: "00000000-0000-4000-8000-000000000002" } };
}

beforeEach(() => {
  vi.stubEnv("MINDDY_CONTENT_ENCRYPTION_ENABLED", "true");
  state.rows = [];
  state.recordError = false;
  state.commitError = false;
  state.root = 7;
  state.commits = [];
});

describe("GitHub comment URL backfill", () => {
  it("encrypts a plaintext URL and reports no failure reason", async () => {
    state.rows = [row("1")];
    const result = await backfillGithubCommentUrlsBatch(5);
    expect(result).toMatchObject({ scanned: 1, migrated: 1, failed: 0, failure_reasons: {} });
    expect(state.commits[0]).toMatchObject({ p_version: 1 });
    expect(state.commits[0]?.p_url).not.toContain("github.invalid");
  });

  it("names the step that failed without carrying error text or row content", async () => {
    state.recordError = true;
    state.rows = [row("1"), row("2")];
    const result = await backfillGithubCommentUrlsBatch(5);
    expect(result).toMatchObject({ scanned: 2, failed: 2, failure_reasons: { record_attempt: 2 } });
    expect(JSON.stringify(result)).not.toMatch(/github\.invalid|requires_encryption/);
  });

  it("separates scope, decode and commit failures", async () => {
    const encrypted = row("3");
    Object.assign(encrypted, await encodeGithubCommentUrl(encrypted.issue!.project_id,
      encrypted.issue_id, encrypted.remote_comment_id, encrypted.html_url));
    state.root = 8;
    state.rows = [{ ...row("1"), issue: null }, encrypted];
    expect((await backfillGithubCommentUrlsBatch(5)).failure_reasons)
      .toEqual({ scope: 1, decode: 1 });

    state.root = 7;
    state.commitError = true;
    state.rows = [row("4")];
    expect((await backfillGithubCommentUrlsBatch(5)).failure_reasons).toEqual({ commit: 1 });
  });
});
