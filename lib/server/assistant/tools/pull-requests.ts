import "server-only";
import { PR_LINK_REFUSAL_TEXTS } from "@/lib/server/agent/error-texts";
import { assertIssueInProject } from "@/lib/server/issue-reads";
import { linkPullRequestToIssue, resolveProjectPullRequest } from "@/lib/server/agent/pr-link";
import { executePullRequestWriteTool, resolvePullRequest, type PullRequestWriteToolName } from "@/lib/server/assistant/pull-request-writes";
import { listProjectPullRequests } from "@/lib/server/assistant/pull-request-list";
import { pullRequestFileView, pullRequestState, readPullRequestFromForge, reviewThreadView } from "@/lib/server/agent/pull-request-read";
import { toolError } from "./helpers";
import type { ToolContext, ToolExecution } from "./context";
import { defineNumoTool } from "../tool-registry";

async function runPullRequestWriteTool(
  toolName: "merge_pull_request" | "update_pull_request" | "post_pull_request_comment" | "edit_own_pull_request_comment" | "resolve_pull_request_threads",
  args: Record<string, unknown>,
  ctx: ToolContext,
  projectId: string,
): Promise<ToolExecution> {
  return await executePullRequestWriteTool(
    {
      projectId,
      userId: ctx.userId,
      model: ctx.model ?? "Numo",
      locale: ctx.locale,
      supabase: ctx.supabase,
    },
    toolName as PullRequestWriteToolName,
    args,
  );
}

export const PULL_REQUESTS_NUMO_TOOLS = [
  defineNumoTool({
    name: "list_pull_requests",
    definition: {
      type: "function",
      function: {
        name: "list_pull_requests",
        description:
          "List the pull requests of the project's linked repository, open ones (open and draft) by default, the most recently updated first: minddy id, number, title, state, URL, author, branches, and the issues each is attached to — an empty `issues` means a PR attached to no issue. Use it whenever the user talks about a pull request you have no id or number for, from any page (the board, an issue, a conversation): 'merge the open PR', 'the PR on the login fix'. Then act on it with its number through read_pull_request, merge_pull_request and the other PR tools. When several match and you cannot tell which one the user means, ask. Read-only.",
        parameters: {
          type: "object",
          properties: {
            state: {
              type: "string",
              enum: ["open", "merged", "closed", "all"],
              description: "Which pull requests: open (default, includes drafts), merged, closed or all.",
            },
            query: {
              type: "string",
              description: "Optional text matched against the title, the branch, the author and the number. Omit it to list them all.",
            },
            limit: {
              type: "number",
              description: "At most this many pull requests (default 20, maximum 50).",
            },
          },
        },
      },
    },
    execute: async (args, ctx, projectId) => {
      // MIN-1004: finds a PR the user names from any page, attached or not.
      return await listProjectPullRequests(
        { projectId, userId: ctx.userId, supabase: ctx.supabase },
        args,
      );
    },
  }),
  defineNumoTool({
    name: "read_pull_request",
    definition: {
      type: "function",
      function: {
        name: "read_pull_request",
        description:
          "Read a selected pull request, or the pull request attached to an issue: its title, description, state, branch, CI checks, per-file diffs (patches, capped), and review comments anchored to code — grouped into conversations, each carrying the root comment `id` that resolve_pull_request_threads targets. Pass exactly one target: pull_request_id when the conversation carries a PR directly, including a human PR with no issue; pull_request for the number ('#42') or forge URL the user names, from any page; otherwise issue_id to resolve the issue's live or most recently updated PR (an issue with several live PRs is refused with their numbers: pass pull_request). To find a PR the user describes without its number, list_pull_requests first. Its top-level `id` is minddy's id of the pull request: cite it as '[@#<number>](mention:pull_request/<id>)'.",
        parameters: {
          type: "object",
          properties: {
            issue_id: {
              type: "string",
              description:
                "id of the issue whose pull request to read (resolve via list_issues/search_issues, or use the issue in context).",
            },
            pull_request_id: {
              type: "string",
              description:
                "Minddy id of the pull request to read, as supplied by the pull request context.",
            },
            pull_request: {
              type: "string",
              description:
                "Or the pull request the user names: its number ('42', '#42', '!42' on GitLab) or its forge URL — also a pull request attached to no issue (find it with list_pull_requests).",
            },
          },
        },
      },
    },
    execute: async (args, ctx, projectId) => {
      // Resolution shared with the PR write tools (MIN-550): the row from
      // `pull_requests` (source of truth since MIN-143), then the project's
      // repo target.
      const resolved = await resolvePullRequest(
        {
          projectId,
          userId: ctx.userId,
          model: ctx.model ?? "",
          locale: ctx.locale,
          supabase: ctx.supabase,
        },
        args,
      );
      if ("error" in resolved) return toolError(resolved.error);
      const { forge, target, number: prNumber, row } = resolved;
      const read = await readPullRequestFromForge(forge, target, prNumber, { conversation: true });
      const pr = read.pullRequest;

      // Conversation comments: at most 30, of 2,000 characters each.
      const MAX_CONVERSATION_COMMENTS = 30;
      const MAX_COMMENT_BODY_CHARS = 2_000;
      return {
        result: {
          // minddy's id of the pull request: what its mention carries
          // (`[@#12](mention:pull_request/<id>)`, MIN-872).
          ...(row ? { id: row.id } : {}),
          number: pr.number,
          url: pr.url,
          state: pullRequestState(pr),
          title: pr.title,
          body: pr.body,
          head: pr.head,
          base: pr.base,
          draft: !!pr.draft,
          checks: read.checks
            ? {
                state: read.checks.state,
                passing: read.checks.passing,
                total: read.checks.total,
                failing: read.checks.checks
                  .filter((c) => c.state === "failure")
                  .map((c) => ({ name: c.name, url: c.url })),
              }
            : null,
          files: read.files.map(pullRequestFileView),
          files_truncated: read.filesTruncated,
          review_comments: read.threads.map((thread) => reviewThreadView(thread, { withUrl: false })),
          // The conversation thread, most recent last: the same slice the PR
          // page renders. `id` is what edit_own_pull_request_comment targets.
          conversation_comments: read.conversation
            .slice(-MAX_CONVERSATION_COMMENTS)
            .map((c) => ({
              id: c.id,
              author: c.user?.login ?? null,
              body:
                c.body && c.body.length > MAX_COMMENT_BODY_CHARS
                  ? c.body.slice(0, MAX_COMMENT_BODY_CHARS) +
                    "\n… (comment truncated)"
                  : c.body,
              created_at: c.created_at,
            })),
        },
        success: true,
      };
    },
  }),
  /**
  * Reattach to the hand an orphaned PR (MIN-163bis). The rule and
  * its refusals live in `linkPullRequestToIssue`, shared with the app and
  * the MCP; here, we only do gatekeeping and translation.
  */
  defineNumoTool({
    name: "link_pull_request",
    definition: {
      type: "function",
      function: {
        name: "link_pull_request",
        description:
          "Attach an existing pull request of the project's linked repository to an issue, when it did not attach on its own. A PR normally finds its issue by CONVENTION at ingestion — the issue identifier in the branch name, the title, or a closing line ('Fixes MIND-42') of the description — Use it to add an issue to a PR the user identifies, including a PR already linked to other issues. Identify it by number ('42', '#42', '!42' for a GitLab merge request) or by the forge URL the user pasted; on the pull requests page, 'this PR' is the one in context. Attaching also ALIGNS the issue's status: in_review while any linked PR is open, otherwise in_progress while one is a draft, otherwise the state of this PR (merged → done, closed → todo) — say which one the result reports. A PR may carry multiple issues, and an issue multiple PRs, live ones included. Ask the user before attaching when you had to guess either side.",
        parameters: {
          type: "object",
          properties: {
            issue_id: {
              type: "string",
              description:
                "id of the issue to attach the pull request to (resolve via list_issues/search_issues, or use the issue in context).",
            },
            pull_request: {
              type: "string",
              description:
                "The pull request: its number ('42'), '#42', '!42' for a GitLab merge request, or its full URL on the forge.",
            },
          },
          // BOTH are required: a small model leaves an optional field empty,
          // and an attachment with only one end makes no sense.
          required: ["issue_id", "pull_request"],
        },
      },
    },
    execute: async (args, ctx, projectId) => {
      const issueId = typeof args.issue_id === "string" ? args.issue_id : "";
      const scoped = await assertIssueInProject(
        ctx.supabase,
        issueId,
        projectId,
      );
      if (!scoped.ok) return toolError(scoped.error);

      const found = await resolveProjectPullRequest({
        projectId,
        ref: args.pull_request as string | number | undefined,
        userId: ctx.userId,
      });
      if ("error" in found) {
        return toolError(
          found.error === "invalid_ref"
            ? "pull_request must be a pull request number (42, '#42', '!42') or its URL on the forge."
            : found.error === "no_repository"
              ? "This project has no linked repository."
              : found.error === "outside_repo"
                ? "This pull request belongs to another repository than the one linked to this project."
                : "No pull request with that number in the repository linked to this project.",
        );
      }

      const result = await linkPullRequestToIssue({
        pr: found.pr,
        issue: { id: issueId, projectId },
        actorId: ctx.userId,
      });
      if (!result.ok) return toolError(PR_LINK_REFUSAL_TEXTS[result.code]);

      return {
        result: {
          linked: true,
          already: result.already,
          pull_request: {
            number: found.pr.number,
            url: found.pr.url,
            state: found.pr.state,
            title: found.pr.title,
          },
          issue_id: issueId,
          issue_status: result.status,
        },
        success: true,
      };
    },
  }),
  /**
  * PR management without touching the code (MIN-550): merge, rename /
  * re-describe, comment, edit a comment Numo posted itself, resolve
  * review conversations. The rules and the forge plumbing live in
  * `pull-request-writes.ts`, shared with `read_pull_request` above; here
  * we only gatekeep the identity of the call and relay.
  */
  defineNumoTool({
    name: "merge_pull_request",
    definition: {
      type: "function",
      function: {
        name: "merge_pull_request",
        description:
          "Merge a pull request of the project's linked repository. MERGING IS IRREVERSIBLE: never merge on your own initiative — confirm the intent with the user first (ask_user), and never merge with red or running CI checks, with merge conflicts, or a pull request still in draft. The tool re-checks the draft state and the conflicts and refuses; the forge enforces the branch's required checks, so with protection a red or running CI refuses the merge — but where no protection demands checks the forge would accept a red one, so check the CI summary yourself and never merge through one. A refusal is information, not a challenge: report it instead of retrying. Identify the pull request by issue_id, pull_request_id or pull_request (its number or URL), exactly one (same resolution as read_pull_request). Pass merge_method only when the user named one (merge, squash, rebase — only the methods the forge offers). On success the linked issue is done, unless another of its pull requests is still open or in draft. If the merge is refused for reasons you cannot fix yourself (protection rules, missing approvals), say so.",
        parameters: {
          type: "object",
          properties: {
            issue_id: {
              type: "string",
              description:
                "id of the issue whose pull request to merge (resolve via list_issues/search_issues, or use the issue in context).",
            },
            pull_request_id: {
              type: "string",
              description:
                "Minddy id of the pull request to merge, as supplied by the pull request context.",
            },
            pull_request: {
              type: "string",
              description:
                "Or the pull request the user names: its number ('42', '#42', '!42' on GitLab) or its forge URL — also a pull request attached to no issue (find it with list_pull_requests).",
            },
            merge_method: {
              type: "string",
              description:
                "Only when the user asked for one: the merge method of the forge.",
            },
          },
        },
      },
    },
    execute: async (args, ctx, projectId) => runPullRequestWriteTool("merge_pull_request", args, ctx, projectId),
  }),
  defineNumoTool({
    name: "update_pull_request",
    definition: {
      type: "function",
      function: {
        name: "update_pull_request",
        description:
          "Rename a pull request and/or rewrite its description — the PR metadata only, NEVER the code. Identify the pull request by issue_id, pull_request_id or pull_request (its number or URL), exactly one (same resolution as read_pull_request). Pass at least one of title and body. Use it on an explicit user request ('rename this PR…') or when you opened the PR through the agent and its title no longer describes what the branch carries.",
        parameters: {
          type: "object",
          properties: {
            issue_id: {
              type: "string",
              description:
                "id of the issue whose pull request to edit (resolve via list_issues/search_issues, or use the issue in context).",
            },
            pull_request_id: {
              type: "string",
              description:
                "Minddy id of the pull request to edit, as supplied by the pull request context.",
            },
            pull_request: {
              type: "string",
              description:
                "Or the pull request the user names: its number ('42', '#42', '!42' on GitLab) or its forge URL — also a pull request attached to no issue (find it with list_pull_requests).",
            },
            title: {
              type: "string",
              description: "New title of the pull request.",
            },
            body: {
              type: "string",
              description: "New description (the body of the PR thread card).",
            },
          },
        },
      },
    },
    execute: async (args, ctx, projectId) => runPullRequestWriteTool("update_pull_request", args, ctx, projectId),
  }),
  defineNumoTool({
    name: "post_pull_request_comment",
    definition: {
      type: "function",
      function: {
        name: "post_pull_request_comment",
        description:
          "Post a comment in the conversation thread of a pull request (NOT anchored to code). The comment is signed at the forge as Numo (minddy). Identify the pull request by issue_id, pull_request_id or pull_request (its number or URL), exactly one (same resolution as read_pull_request); body is the markdown comment. Use it to report a review verdict, answer a question in the thread, or keep the author posted — in the user's language.",
        parameters: {
          type: "object",
          properties: {
            issue_id: {
              type: "string",
              description:
                "id of the issue whose pull request to comment on (resolve via list_issues/search_issues, or use the issue in context).",
            },
            pull_request_id: {
              type: "string",
              description:
                "Minddy id of the pull request to comment on, as supplied by the pull request context.",
            },
            pull_request: {
              type: "string",
              description:
                "Or the pull request the user names: its number ('42', '#42', '!42' on GitLab) or its forge URL — also a pull request attached to no issue (find it with list_pull_requests).",
            },
            body: {
              type: "string",
              description: "The markdown comment to post.",
            },
          },
          required: ["body"],
        },
      },
    },
    execute: async (args, ctx, projectId) => runPullRequestWriteTool("post_pull_request_comment", args, ctx, projectId),
  }),
  defineNumoTool({
    name: "edit_own_pull_request_comment",
    definition: {
      type: "function",
      function: {
        name: "edit_own_pull_request_comment",
        description:
          "Edit the body of a conversation comment YOU posted on a pull request — never a comment written by a human. The executor checks the author (your bot identity, or your Numo signature on the body) and refuses anything else. Get the comment id from the result of post_pull_request_comment or from read_pull_request's conversation_comments; body is the FULL new markdown body (it replaces the old one, it does not append). Like every PR tool here, it never touches the code.",
        parameters: {
          type: "object",
          properties: {
            issue_id: {
              type: "string",
              description:
                "id of the issue whose pull request carries the comment (resolve via list_issues/search_issues, or use the issue in context).",
            },
            pull_request_id: {
              type: "string",
              description:
                "Minddy id of the pull request carrying the comment, as supplied by the pull request context.",
            },
            pull_request: {
              type: "string",
              description:
                "Or the pull request the user names: its number ('42', '#42', '!42' on GitLab) or its forge URL — also a pull request attached to no issue (find it with list_pull_requests).",
            },
            comment_id: {
              type: "number",
              description: "Numeric id of YOUR comment to rewrite.",
            },
            body: {
              type: "string",
              description: "The full new markdown body of the comment.",
            },
          },
          required: ["comment_id", "body"],
        },
      },
    },
    execute: async (args, ctx, projectId) => runPullRequestWriteTool("edit_own_pull_request_comment", args, ctx, projectId),
  }),
  defineNumoTool({
    name: "resolve_pull_request_threads",
    definition: {
      type: "function",
      function: {
        name: "resolve_pull_request_threads",
        description:
          "Mark review conversations of a pull request as RESOLVED at the forge (or reopen already-resolved ones with resolved: false) — this is PR metadata, not repository work. Each conversation is designated by the root comment id of its thread, the `id` read_pull_request puts on every review_comments entry. Only resolve a conversation whose request is FULLY addressed: the code change is on the branch, or the request needed no code and you answered it in the thread with post_pull_request_comment. Never resolve wholesale to tidy up — an unresolved conversation is how a reviewer tracks what is still open. The conversations are closed under minddy's account, like every PR gesture here.",
        parameters: {
          type: "object",
          properties: {
            issue_id: {
              type: "string",
              description:
                "id of the issue whose pull request carries the conversations (resolve via list_issues/search_issues, or use the issue in context).",
            },
            pull_request_id: {
              type: "string",
              description:
                "Minddy id of the pull request carrying the conversations, as supplied by the pull request context.",
            },
            pull_request: {
              type: "string",
              description:
                "Or the pull request the user names: its number ('42', '#42', '!42' on GitLab) or its forge URL — also a pull request attached to no issue (find it with list_pull_requests).",
            },
            comment_ids: {
              type: "array",
              items: { type: "number" },
              description:
                "Root comment ids of the conversations to move, exactly as read_pull_request lists them. Unknown or forge-deleted ids come back in `unknown` and change nothing.",
            },
            resolved: {
              type: "boolean",
              description:
                "true (default) to resolve the conversations, false to reopen resolved ones.",
            },
          },
          required: ["comment_ids"],
        },
      },
    },
    execute: async (args, ctx, projectId) => runPullRequestWriteTool("resolve_pull_request_threads", args, ctx, projectId),
  }),
];
