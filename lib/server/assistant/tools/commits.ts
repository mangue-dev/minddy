import "server-only";
import { capabilityUnavailableToolText, isCapabilityUnavailableError } from "@/lib/server/capabilities";
import { assertIssueInProject } from "@/lib/server/issue-reads";
import { linkCommitToIssue, unlinkCommitFromIssue } from "@/lib/server/git/commit-link";
import { COMMIT_REFUSAL_MESSAGES, COMMIT_OR_PULL_REQUEST_RULE } from "@/lib/server/git/commit-link-copy";
import { toolError } from "./helpers";
import type { ToolContext, ToolExecution } from "./context";
import { defineNumoTool } from "../tool-registry";

async function runCommitLinkTool(
  toolName: "link_commit" | "unlink_commit",
  args: Record<string, unknown>,
  ctx: ToolContext,
  projectId: string,
): Promise<ToolExecution> {
  const issueId = typeof args.issue_id === "string" ? args.issue_id : "";
  const scoped = await assertIssueInProject(ctx.supabase, issueId, projectId);
  if (!scoped.ok) return toolError(scoped.error);
  const issue = { id: issueId, projectId };
  const origin = { viaAssistant: true };
  const refusal = (code: keyof typeof COMMIT_REFUSAL_MESSAGES, pr?: { number: number }) =>
    toolError(pr && code === "commit_in_pull_request"
      ? `${COMMIT_REFUSAL_MESSAGES[code]} (pull request #${pr.number})`
      : COMMIT_REFUSAL_MESSAGES[code]);
  try {
    if (toolName === "unlink_commit") {
      const result = await unlinkCommitFromIssue({
        issue, ref: args.commit, actorId: ctx.userId, origin,
      });
      if (!result.ok) return refusal(result.code, result.pullRequest);
      return { result: { unlinked: true, sha: result.sha, issue_id: issueId }, success: true };
    }
    const result = await linkCommitToIssue({
      issue, ref: args.commit, closes: args.closes === true, actorId: ctx.userId, origin,
    });
    if (!result.ok) return refusal(result.code, result.pullRequest);
    return {
      result: {
        linked: true,
        already: result.already,
        commit: {
          sha: result.commit.sha,
          title: result.commit.title,
          url: result.commit.url,
          on_default_branch: result.commit.onDefaultBranch,
          closes: result.commit.closes,
        },
        issue_id: issueId,
        issue_status: result.status,
      },
      success: true,
    };
  } catch (error) {
    if (isCapabilityUnavailableError(error)) {
      return toolError(capabilityUnavailableToolText(error.capabilityStatus.id));
    }
    return toolError("Could not reach the repository to read that commit. Try again later.");
  }
}

export const COMMITS_NUMO_TOOLS = [
  /**
  * Manual commit links (MIN-1069). The rule and its refusals live in
  * `commit-link.ts`, shared with the app and the MCP.
  */
  defineNumoTool({
    name: "link_commit",
    definition: {
      type: "function",
      function: {
        name: "link_commit",
        description:
          "Attach a commit of the project's linked repository to an issue, when its message did not name the issue (a commit naming 'MIND-42' attaches on its own). " +
          COMMIT_OR_PULL_REQUEST_RULE +
          " Identify it by SHA (7+ characters) or by the forge URL the user pasted. Like a pushed commit, the link starts the issue, and a closing commit on the default branch completes it: say the resulting status.",
        parameters: {
          type: "object",
          properties: {
            issue_id: {
              type: "string",
              description:
                "id of the issue to attach the commit to (resolve via list_issues/search_issues, or use the issue in context).",
            },
            commit: {
              type: "string",
              description: "The commit: its SHA, full or abbreviated (7+ characters), or its URL on the forge.",
            },
            closes: {
              type: "boolean",
              description:
                "true only when the user says this commit completes the issue although its message has no closing line; false otherwise.",
            },
          },
          // All required: a small model leaves an optional field unanswered.
          required: ["issue_id", "commit", "closes"],
        },
      },
    },
    execute: async (args, ctx, projectId) => runCommitLinkTool("link_commit", args, ctx, projectId),
  }),
  defineNumoTool({
    name: "unlink_commit",
    definition: {
      type: "function",
      function: {
        name: "unlink_commit",
        description:
          "Detach a commit from an issue, by SHA or forge URL. The issue keeps its status. A commit of a pull request is refused: unlink the pull request instead. Ask the user before unlinking.",
        parameters: {
          type: "object",
          properties: {
            issue_id: { type: "string", description: "id of the issue the commit is linked to." },
            commit: {
              type: "string",
              description: "The linked commit: its SHA, full or abbreviated, or its URL on the forge.",
            },
          },
          required: ["issue_id", "commit"],
        },
      },
    },
    execute: async (args, ctx, projectId) => runCommitLinkTool("unlink_commit", args, ctx, projectId),
  }),
];
