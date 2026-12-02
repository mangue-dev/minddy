import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ProjectAccess } from "@/lib/server/project-access";

vi.mock("server-only", () => ({}));

/**
 * MIN-1049: the comment delete shared by the MCP and Numo. The database is
 * faked at the store boundary; the access check, the author rule and the
 * atomic delete result are the real decisions under test.
 */

const h = vi.hoisted(() => ({
  comment: null as Record<string, unknown> | null,
  issue: null as Record<string, unknown> | null,
  access: vi.fn(),
  deleteThread: vi.fn(),
  removeStorage: vi.fn(),
}));

function query(row: () => Record<string, unknown> | null) {
  const chain = {
    select: () => chain,
    eq: () => chain,
    is: () => chain,
    maybeSingle: async () => ({ data: row(), error: null }),
  };
  return chain;
}

vi.mock("@/lib/supabase-service", () => ({ getServiceClient: () => ({}) }));
vi.mock("@/lib/server/comment-store", () => ({ commentStore: () => query(() => h.comment) }));
vi.mock("@/lib/server/issue-store", () => ({ issueStore: () => query(() => h.issue) }));
vi.mock("@/lib/server/project-access", () => ({ getProjectAccess: h.access }));
vi.mock("@/lib/server/comment-lifecycle", () => ({ deleteCommentThreadAtomic: h.deleteThread }));
vi.mock("@/lib/server/attachments", () => ({ removeStorageObjects: h.removeStorage }));

const { deleteIssueComment } = await import("./delete-comment");

const PROJECT = "project-1";
const AUTHOR = "author-1";

function access(canComment = true): ProjectAccess {
  return { isOwner: false, isMember: true, role: "member", canWrite: true, canComment } as ProjectAccess;
}

const remove = (actorId = AUTHOR, issueId: string | null = "issue-1") =>
  deleteIssueComment({ commentId: "comment-1", actorId, projectId: PROJECT, issueId });

beforeEach(() => {
  vi.clearAllMocks();
  h.comment = { id: "comment-1", issue_id: "issue-1", parent_id: null, author_id: AUTHOR };
  h.issue = { project_id: PROJECT };
  h.access.mockResolvedValue(access());
  h.deleteThread.mockResolvedValue({ status: "deleted", storagePaths: ["projects/p/a.png"] });
});

describe("deleteIssueComment", () => {
  it("lets the author delete their comment and cleans its files", async () => {
    await expect(remove()).resolves.toEqual({
      ok: true, commentId: "comment-1", issueId: "issue-1", isThreadRoot: true,
    });
    expect(h.deleteThread).toHaveBeenCalledWith({}, "comment-1");
    expect(h.removeStorage).toHaveBeenCalledWith({}, ["projects/p/a.png"]);
  });

  it("reports a reply as not being a thread root", async () => {
    h.comment = { ...h.comment, parent_id: "root-1" };
    await expect(remove()).resolves.toMatchObject({ ok: true, isThreadRoot: false });
  });

  it("refuses another member of the project", async () => {
    await expect(remove("member-2")).resolves.toEqual({ ok: false, error: "notAuthor" });
    expect(h.deleteThread).not.toHaveBeenCalled();
  });

  it("refuses an author whose role no longer allows commenting", async () => {
    h.access.mockResolvedValue(access(false));
    await expect(remove()).resolves.toEqual({ ok: false, error: "notAllowed" });
    expect(h.deleteThread).not.toHaveBeenCalled();
  });

  it("reports a comment that no longer exists as not found", async () => {
    h.comment = null;
    await expect(remove()).resolves.toEqual({ ok: false, error: "notFound" });
  });

  it("reports a comment deleted by a concurrent call as not found", async () => {
    h.deleteThread.mockResolvedValue({ status: "not_found", storagePaths: [] });
    await expect(remove()).resolves.toEqual({ ok: false, error: "notFound" });
    expect(h.removeStorage).not.toHaveBeenCalled();
  });

  it("hides comments of another issue, another project or a project the actor left", async () => {
    await expect(remove(AUTHOR, "issue-2")).resolves.toEqual({ ok: false, error: "notFound" });
    h.issue = { project_id: "project-2" };
    await expect(remove()).resolves.toEqual({ ok: false, error: "notFound" });
    h.issue = { project_id: PROJECT };
    h.access.mockResolvedValue(null);
    await expect(remove()).resolves.toEqual({ ok: false, error: "notFound" });
    expect(h.deleteThread).not.toHaveBeenCalled();
  });

  it("never deletes a feedback or objective comment", async () => {
    h.comment = { id: "comment-1", issue_id: null, parent_id: null, author_id: AUTHOR, feedback_post_id: "post-1" };
    await expect(remove(AUTHOR, null)).resolves.toEqual({ ok: false, error: "notIssueComment" });
    expect(h.deleteThread).not.toHaveBeenCalled();
  });
});
