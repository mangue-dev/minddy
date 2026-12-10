import "server-only";
import { updateFeedbackPostFields } from "@/lib/server/feedback/posts";
import { addCommentToFeedbackPost } from "@/lib/server/add-comment";
import { BULK_WRITE_CONCURRENCY, mapWithConcurrency } from "@/lib/map-with-concurrency";
import { decideFeedbackPostForAgent, feedbackBoardForViewer, readFeedbackThread } from "@/lib/server/agent/feedback-operations";
import { SITE_URL } from "@/lib/site";
import { configureFeedbackBoard, getFeedbackBoardConfig } from "@/lib/server/feedback/board-config";
import { getProjectFeedbackPost } from "@/lib/server/feedback/team-guard";
import { listTeamFeedback, getTeamFeedbackDetail } from "@/lib/server/feedback/team-queries";
import { isFeedbackPostStatus, FEEDBACK_POST_STATUSES, FEEDBACK_REVIEW_STATES } from "@/lib/feedback/types";
import { linkFeedbackIssue, promoteFeedbackPost, unlinkFeedbackIssue } from "@/lib/server/feedback/promote";
import { issueIdentifier } from "@/lib/issue-constants";
import { MAX_BULK_ISSUES } from "@/lib/server/mcp/surface-limits";
import { toolError, roleErrorMessage, libError, settingsError } from "./helpers";
import { IMAGES_IN_MARKDOWN } from "./schemas";
import { defineNumoTool } from "../tool-registry";


export const FEEDBACK_NUMO_TOOLS = [
  // Feedback is RLS deny-all → reads/writes go through the service-client
  // cores. The post is always re-scoped to the project in scope; the
  // feedback comment mode's current post is the default target.
  // The board's SETUP (public URL, SSO), as opposed to the
  // posts on it — what Numo needs to hand the user a working "Feedback"
  // button for their own app. Absolute URLs: the code goes elsewhere.
  defineNumoTool({
    name: "get_feedback_board",
    definition: {
      type: "function",
      function: {
        name: "get_feedback_board",
        description:
          "Read the project's PUBLIC feedback board setup — call this before writing any code, link or button that points users at the board. Returns whether the board exists and is enabled, its public_url (/f/<token> on the application origin), whether SSO pre-identification is configured, and the display options. ALWAYS take public_url from here verbatim — a board URL cannot be guessed or rebuilt from the project name.",
        parameters: { type: "object", properties: {} },
      },
    },
    execute: async (_args, _ctx, projectId, access) => {
      const board = await getFeedbackBoardConfig(projectId, SITE_URL);
      return { result: { board: feedbackBoardForViewer(board, access.canWrite) }, success: true };
    },
  }),
  defineNumoTool({
    name: "list_feedback",
    definition: {
      type: "function",
      function: {
        name: "list_feedback",
        description:
          "List the project's feedback posts (user requests from the feedback board / API / internal entry): id, title, status, objective_id, vote_count, is_public, whether a tracking issue is linked, source. Sorted by votes. Use it to find the feedback the user means before acting. Excludes merged duplicates.",
        parameters: {
          type: "object",
          properties: {
            objective_id: { type: ["string", "null"], description: "Filter by objective UUID; null means no objective. Omit for all." },
            status: {
              type: "array",
              items: { type: "string", enum: [...FEEDBACK_POST_STATUSES] },
              description:
                "Only these statuses (open, planned, in_progress, shipped, declined, and spam — never shown on the public board but filterable from the team view). Omit for all.",
            },
            limit: {
              type: "number",
              description: "Max rows (default 50, max 200).",
            },
          },
        },
      },
    },
    execute: async (args, _ctx, projectId) => {
      // Filter on the query side, not on the window of 500 returned: this one
      // is ordered by votes, therefore a status which does not collect any (spam,
      // declined) falls outside the ceiling and the list wrongly returns empty.
      const statuses = Array.isArray(args.status)
        ? args.status.filter(isFeedbackPostStatus)
        : undefined;
      const posts = await listTeamFeedback(projectId, { statuses,
        objectiveId: typeof args.objective_id === "string" || args.objective_id === null ? args.objective_id : undefined });
      const limit =
        typeof args.limit === "number"
          ? Math.min(Math.max(1, args.limit), 200)
          : 50;
      const rows = posts.slice(0, limit).map((p) => ({
        id: p.id,
        title: p.title,
        status: p.status,
        vote_count: p.vote_count,
        is_public: p.is_public,
        source: p.source,
        objective_id: p.objective_id,
        linked_issue_id: p.issue_id,
      }));
      return { result: { feedback: rows }, success: true };
    },
  }),
  defineNumoTool({
    name: "get_feedback",
    definition: {
      type: "function",
      function: {
        name: "get_feedback",
        description:
          "Get one feedback post in full: title, body (the user's request), the raw submitted text, public status, vote_count, author (real identity), its objective_id, the linked issue if any, and its internal comment thread. In a feedback comment thread, omit feedback_post_id to read the post the comment is on.",
        parameters: {
          type: "object",
          properties: {
            feedback_post_id: {
              type: "string",
              description:
                "Feedback post id. Omit to target the current post (feedback comment mode only).",
            },
          },
        },
      },
    },
    execute: async (args, ctx, projectId, access) => {
      const postId =
        (typeof args.feedback_post_id === "string" &&
          args.feedback_post_id) ||
        ctx.feedbackPostId ||
        "";
      if (!postId) return toolError("feedback_post_id is required.");
      const detail = await getTeamFeedbackDetail(projectId, postId);
      if (!detail)
        return toolError("Feedback post not found in this project.");
      const thread = await readFeedbackThread({
        service: ctx.service,
        actorId: ctx.userId,
        postId,
      });
      if (!thread.ok) return toolError("Unable to read feedback comments.");
      return {
        result: {
          feedback: {
            id: detail.id,
            title: detail.title,
            body: detail.body,
            objective_id: detail.objective_id,
            submitted_title: detail.submitted_title,
            submitted_body: detail.submitted_body,
            status: detail.status,
            vote_count: detail.vote_count,
            is_public: detail.is_public,
            source: detail.source,
            author: detail.author
              ? { name: detail.author.name, email: detail.author.email }
              : null,
            linked_issue: detail.issue
              ? {
                  id: detail.issue.id,
                  identifier: issueIdentifier(
                    access.project.key,
                    detail.issue.number,
                  ),
                  status: detail.issue.status,
                }
              : null,
            comments: thread.comments,
          },
        },
        success: true,
      };
    },
  }),
  defineNumoTool({
    name: "add_feedback_comment",
    definition: {
      type: "function",
      function: {
        name: "add_feedback_comment",
        description:
          "Post a SHORT, team-only internal comment on a feedback post for triage notes. It is never shown on the public board and is signed as Numo in the team timeline. Use two or three sentences or a few one-line bullets. The body is trimmed and capped at 65,536 characters by the comment service. Omit feedback_post_id to target the current feedback post.",
        parameters: {
          type: "object",
          properties: {
            feedback_post_id: {
              type: "string",
              description: "Feedback post id. Omit to target the current post.",
            },
            body: {
              type: "string",
              description:
                "Short markdown triage note: two or three sentences or a few one-line bullets." + IMAGES_IN_MARKDOWN,
            },
          },
          required: ["body"],
        },
      },
    },
    execute: async (args, ctx, projectId) => {
      const postId =
        (typeof args.feedback_post_id === "string" &&
          args.feedback_post_id) ||
        ctx.feedbackPostId ||
        "";
      if (!postId) return toolError("feedback_post_id is required.");
      if (typeof args.body !== "string")
        return toolError("body must be a string.");
      const scoped = await getProjectFeedbackPost(projectId, postId);
      if (!scoped)
        return toolError("Feedback post not found in this project.");
      const result = await addCommentToFeedbackPost({
        postId,
        actorId: ctx.userId,
        body: args.body,
        visibility: "internal",
        viaAssistant: true,
      });
      if (!result.ok) return toolError(result.errorKey ?? "databaseError");
      return {
        result: { feedback_post_id: postId, comment: result.comment },
        success: true,
      };
    },
  }),
  defineNumoTool({
    name: "promote_feedback_to_issue",
    definition: {
      type: "function",
      function: {
        name: "promote_feedback_to_issue",
        description:
          "Turn a feedback post into a NEW backlog issue and link them: the issue inherits the explicit feedback objective (including none), categories, request + its vote count, and the post's public status then follows that issue automatically. Use when no issue tracks this feedback yet. Fails if the post is already linked or is a merged duplicate. Omit feedback_post_id to target the current post (feedback comment mode).",
        parameters: {
          type: "object",
          properties: {
            feedback_post_id: {
              type: "string",
              description: "Feedback post id. Omit to target the current post.",
            },
          },
        },
      },
    },
    execute: async (args, ctx, projectId, access) => {
      const postId =
        (typeof args.feedback_post_id === "string" &&
          args.feedback_post_id) ||
        ctx.feedbackPostId ||
        "";
      if (!postId) return toolError("feedback_post_id is required.");
      const scoped = await getProjectFeedbackPost(projectId, postId);
      if (!scoped)
        return toolError("Feedback post not found in this project.");
      const result = await promoteFeedbackPost({
        postId,
        actorId: ctx.userId,
        projectName: access.project.name,
      });
      if (!result.ok) return libError(result);
      return {
        result: {
          issue: {
            ...result.issue,
            identifier: issueIdentifier(
              access.project.key,
              result.issue.number as number,
            ),
          },
        },
        success: true,
      };
    },
  }),
  defineNumoTool({
    name: "link_feedback_to_objective",
    definition: {
      type: "function",
      function: {
        name: "link_feedback_to_objective",
        description: "Set or clear a feedback post's objective ONLY when the user explicitly requests it. Never infer objectives during feedback review or triage. Resolve the objective with list_objectives first; it must belong to the same project. Pass null to remove the objective. This does not move an already linked issue. Omit feedback_post_id in the current feedback thread.",
        parameters: {
          type: "object",
          properties: {
            feedback_post_id: { type: "string", description: "Feedback post UUID; omit for the current feedback thread." },
            objective_id: { type: ["string", "null"], description: "Objective UUID from list_objectives, or null to unlink." },
          },
          required: ["objective_id"],
        },
      },
    },
    execute: async (args, ctx, projectId) => {
      const postId = typeof args.feedback_post_id === "string" ? args.feedback_post_id : ctx.feedbackPostId;
      if (!postId) return toolError("feedback_post_id is required.");
      if (!await getTeamFeedbackDetail(projectId, postId)) return toolError("Feedback post not found in this project.");
      const result = await updateFeedbackPostFields({ postId, actorId: ctx.userId,
        input: { objective_id: args.objective_id }, viaAssistant: true });
      if (!result.ok) return toolError(result.errorKey);
      return { result: { feedback_post_id: postId, objective_id: result.post.objective_id }, success: true };
    },
  }),
  defineNumoTool({
    name: "link_feedback_to_issue",
    definition: {
      type: "function",
      function: {
        name: "link_feedback_to_issue",
        description:
          "Link a feedback post to an EXISTING issue (the work is already tracked). The post's public status immediately reflects the issue and follows its transitions. Resolve the issue first with search_issues / list_issues. Fails if the post is already linked or merged. Omit feedback_post_id to target the current post (feedback comment mode).",
        parameters: {
          type: "object",
          properties: {
            feedback_post_id: {
              type: "string",
              description: "Feedback post id. Omit to target the current post.",
            },
            issue_id: { type: "string", description: "The existing issue's id." },
          },
          required: ["issue_id"],
        },
      },
    },
    execute: async (args, ctx, projectId) => {
      const postId =
        (typeof args.feedback_post_id === "string" &&
          args.feedback_post_id) ||
        ctx.feedbackPostId ||
        "";
      if (!postId) return toolError("feedback_post_id is required.");
      const issueId = typeof args.issue_id === "string" ? args.issue_id : "";
      if (!issueId) return toolError("issue_id is required.");
      const scoped = await getProjectFeedbackPost(projectId, postId);
      if (!scoped)
        return toolError("Feedback post not found in this project.");
      const result = await linkFeedbackIssue({
        postId,
        issueId,
        actorId: ctx.userId,
      });
      if (!result.ok) return libError(result);
      return {
        result: { linked: true, feedback_post_id: postId, issue_id: issueId },
        success: true,
      };
    },
  }),
  defineNumoTool({
    name: "unlink_feedback",
    definition: {
      type: "function",
      function: {
        name: "unlink_feedback",
        description:
          "Detach the issue currently linked to a feedback post (the post keeps its last public status). Omit feedback_post_id to target the current post (feedback comment mode).",
        parameters: {
          type: "object",
          properties: {
            feedback_post_id: {
              type: "string",
              description: "Feedback post id. Omit to target the current post.",
            },
          },
        },
      },
    },
    execute: async (args, ctx, projectId) => {
      const postId =
        (typeof args.feedback_post_id === "string" &&
          args.feedback_post_id) ||
        ctx.feedbackPostId ||
        "";
      if (!postId) return toolError("feedback_post_id is required.");
      const scoped = await getProjectFeedbackPost(projectId, postId);
      if (!scoped)
        return toolError("Feedback post not found in this project.");
      const ok = await unlinkFeedbackIssue(postId, ctx.userId);
      if (!ok) return toolError("Could not unlink the feedback post.");
      return {
        result: { unlinked: true, feedback_post_id: postId },
        success: true,
      };
    },
  }),
  defineNumoTool({
    name: "update_feedback",
    definition: {
      type: "function",
      function: {
        name: "update_feedback",
        description:
          "Decide on a feedback post: set its `status` (the public answer the board shows: open, planned, in_progress, shipped, declined, or spam for a request set aside, which drops off the board entirely), its `is_public` (false keeps the request for the team only) and its `review_state` ('published' pushes a post out of the AI review queue by hand, 'pending' puts it back). Only the fields you send change. The status of a post LINKED TO AN ISSUE is not its own: it is copied from that issue on every transition, so setting it is refused; move the issue instead, with update_issues. To answer the person rather than decide, use respond_to_feedback. Triaging a batch? Put the other posts in `feedback_post_ids`: they get the same changes in the same call. Omit feedback_post_id to target the current post.",
        parameters: {
          type: "object",
          properties: {
            feedback_post_id: {
              type: "string",
              description: "Feedback post id. Omit to target the current post.",
            },
            feedback_post_ids: {
              type: "array",
              items: { type: "string" },
              description:
                "MORE posts that receive the same changes, after feedback_post_id. The result lists them in `updated` and the refused ones in `failed`; one refusal does not stop the others.",
            },
            status: {
              type: "string",
              enum: [...FEEDBACK_POST_STATUSES],
              description: "Public status. Refused on a post linked to an issue.",
            },
            is_public: {
              type: "boolean",
              description: "false takes the request off the public board.",
            },
            review_state: {
              type: "string",
              enum: [...FEEDBACK_REVIEW_STATES],
              description: "Publication queue: 'pending' or 'published'.",
            },
          },
        },
      },
    },
    execute: async (args, ctx, projectId) => {
      const first =
        (typeof args.feedback_post_id === "string" && args.feedback_post_id) ||
        ctx.feedbackPostId ||
        "";
      const input: Record<string, unknown> = {};
      if (args.status !== undefined) input.status = args.status;
      if (args.is_public !== undefined) input.is_public = args.is_public;
      if (args.review_state !== undefined) input.review_state = args.review_state;
      if (!first) return toolError("feedback_post_id is required.");
      if (Object.keys(input).length === 0) {
        return toolError("Pass at least one of status, is_public, review_state.");
      }
      const more = Array.isArray(args.feedback_post_ids)
        ? args.feedback_post_ids.filter((v): v is string => typeof v === "string")
        : [];
      const postIds = [...new Set([first, ...more])];
      if (postIds.length > MAX_BULK_ISSUES) {
        return toolError(`One call decides on at most ${MAX_BULK_ISSUES} feedback posts.`);
      }
      const updated: Array<Record<string, unknown>> = [];
      const failed: Array<{ feedback_post_id: string; error: string }> = [];
      await mapWithConcurrency(postIds, BULK_WRITE_CONCURRENCY, async (postId) => {
        const outcome = await decideFeedbackPostForAgent({
          projectId,
          postId,
          actorId: ctx.userId,
          input,
          viaAssistant: true,
        });
        if (outcome.ok) updated.push(outcome.post);
        else {
          failed.push({
            feedback_post_id: postId,
            error:
              outcome.reason === "notFound"
                ? "Feedback post not found in this project."
                : outcome.reason === "statusFollowsIssue"
                  ? "This feedback post is linked to an issue: its public status is copied from that issue on every transition, so it can't be set directly. Move the issue instead (update_issues), or detach the post with unlink_feedback first."
                  : roleErrorMessage(outcome.failure.errorKey),
          });
        }
      });
      return {
        result: { updated, failed },
        success: failed.length === 0,
      };
    },
  }),
  defineNumoTool({
    name: "respond_to_feedback",
    definition: {
      type: "function",
      function: {
        name: "respond_to_feedback",
        description:
          "Reply PUBLICLY on a feedback post — the message is posted to the board's public thread, where everyone reading the request sees it, signed on behalf of the team (never with a member's name, nor yours). This is PUBLIC-facing and cannot be edited or taken back afterwards: only do it when explicitly asked, and post it once it says what the team means. For a short team-only triage note, use add_feedback_comment instead. Omit feedback_post_id to target the current post (feedback comment mode).",
        parameters: {
          type: "object",
          properties: {
            feedback_post_id: {
              type: "string",
              description: "Feedback post id. Omit to target the current post.",
            },
            response: {
              type: "string",
              description: "The public reply, shown on the board (plain text).",
            },
          },
          required: ["response"],
        },
      },
    },
    execute: async (args, ctx, projectId) => {
      const postId =
        (typeof args.feedback_post_id === "string" &&
          args.feedback_post_id) ||
        ctx.feedbackPostId ||
        "";
      if (!postId) return toolError("feedback_post_id is required.");
      if (typeof args.response !== "string") {
        return toolError("response must be a string.");
      }
      const scoped = await getProjectFeedbackPost(projectId, postId);
      if (!scoped)
        return toolError("Feedback post not found in this project.");
      // The team response is a PUBLIC comment from the feedback thread
      // (MIN-196), plus a return field. Signed “Team <project>” on the
      // board — never in the name of who wrote it, including Numo.
      const result = await addCommentToFeedbackPost({
        postId,
        actorId: ctx.userId,
        body: args.response,
        visibility: "public",
        viaAssistant: true,
      });
      if (!result.ok) return toolError(result.errorKey ?? "databaseError");
      return {
        result: { feedback_post_id: postId, comment: result.comment },
        success: true,
      };
    },
  }),
  defineNumoTool({
    name: "configure_feedback_board",
    definition: {
      type: "function",
      function: {
        name: "configure_feedback_board",
        description:
          "Publish or unpublish the project's public feedback board, set its display options (categories shown on posts, shared views and published pages shown as tabs), and/or get its SSO secret. OWNER ONLY. Read the current values with get_feedback_board first. enabled true creates the board if the project has none (collection through the API keeps working when it is off — only the public feedback pages 404, and the links placed on the collaboration board keep their tabs). generate_sso_secret true returns the HS256 secret used to pre-identify signed-in users on the board: it NEVER rotates an existing secret (that would break a live integration), it returns the current one or creates the first. The secret is a credential — surface it once, tell the user to put it in an env var (MINDDY_SSO_SECRET), never client-side.",
        parameters: {
          type: "object",
          properties: {
            enabled: {
              type: "boolean",
              description:
                "true publishes the board, false takes the public feedback pages down.",
            },
            generate_sso_secret: {
              type: "boolean",
              description:
                "true returns the board's SSO secret (creating it if the board has none).",
            },
            show_categories: {
              type: "boolean",
              description:
                "Show each post's categories on the public board. Needs an existing board.",
            },
            show_views: {
              type: "boolean",
              description:
                "false takes every shared view off the collaboration board. true alone changes nothing: pass visible_view_ids to choose the tabs.",
            },
            allow_comments: {
              type: "boolean",
              description:
                "Let signed-in visitors reply publicly on a request. false leaves the existing thread readable but closes it to new comments; the team can still reply publicly. Needs an existing board.",
            },
            visible_view_ids: {
              type: "array",
              items: { type: "string" },
              description:
                "Which shared views have a tab on the collaboration board (view ids from list_views — a view must be shared to show up). REPLACES the whole list. A password-protected link shows its name and asks for its password when opened.",
            },
            show_pages: {
              type: "boolean",
              description:
                "false takes every shared page and database off the collaboration board. true alone changes nothing: pass visible_page_ids.",
            },
            visible_page_ids: {
              type: "array",
              items: { type: "string" },
              description:
                "Which shared pages and databases have a tab on the collaboration board (page ids from list_pages — a page must be shared to show up). REPLACES the whole list. A password-protected link shows its name and asks for its password when opened.",
            },
          },
        },
      },
    },
    execute: async (args, ctx, projectId, access) => {
      if (!access.isOwner) return settingsError("ownerOnly");
      const result = await configureFeedbackBoard({
        projectId,
        actorId: ctx.userId,
        enabled: typeof args.enabled === "boolean" ? args.enabled : undefined,
        generateSso: args.generate_sso_secret === true,
        showCategories:
          typeof args.show_categories === "boolean"
            ? args.show_categories
            : undefined,
        showViews:
          typeof args.show_views === "boolean" ? args.show_views : undefined,
        allowComments:
          typeof args.allow_comments === "boolean"
            ? args.allow_comments
            : undefined,
        visibleViewIds: Array.isArray(args.visible_view_ids)
          ? args.visible_view_ids.filter(
              (v): v is string => typeof v === "string",
            )
          : undefined,
        showPages:
          typeof args.show_pages === "boolean" ? args.show_pages : undefined,
        visiblePageIds: Array.isArray(args.visible_page_ids)
          ? args.visible_page_ids.filter(
              (v): v is string => typeof v === "string",
            )
          : undefined,
        origin: SITE_URL,
      });
      if (!result.ok) return settingsError(result.errorKey);
      return {
        result: {
          board: result.config,
          // Only present when asked for. A credential: the SCREEN surfaces it
          // once (MIN-343) — it never enters the conversation history.
          ...(result.sso_secret ? { sso_secret: result.sso_secret } : {}),
        },
        secrets: result.sso_secret ? [result.sso_secret] : undefined,
        success: true,
      };
    },
  }),
];
