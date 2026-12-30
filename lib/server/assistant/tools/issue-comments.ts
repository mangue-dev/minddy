import "server-only";
import { addCommentToIssue } from "@/lib/server/add-comment";
import { embedConversationImage } from "../conversation-attachments";
import { inlineImageFromResource } from "@/lib/server/inline-images";
import { deleteIssueCommentForAgent } from "@/lib/server/agent/comment-operations";
import { assertIssueInProject } from "@/lib/server/issue-reads";
import { toolError, libError } from "./helpers";
import { MENTIONS_IN_MARKDOWN, IMAGES_IN_MARKDOWN } from "./schemas";
import { defineNumoTool } from "../tool-registry";


export const ISSUE_COMMENTS_NUMO_TOOLS = [
  defineNumoTool({
    name: "add_comment",
    definition: {
      type: "function",
      function: {
        name: "add_comment",
        description: "Add a comment (markdown) on an issue. For a note about an objective, use add_objective_comment.",
        parameters: {
          type: "object",
          properties: {
            issue_id: { type: "string", description: "Issue id." },
            body: { type: "string", description: "Comment body, markdown." + MENTIONS_IN_MARKDOWN + IMAGES_IN_MARKDOWN },
          },
          required: ["issue_id", "body"],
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
      const body = typeof args.body === "string" ? args.body : "";
      const result = await addCommentToIssue({
        issueId,
        actorId: ctx.userId,
        body,
        viaAssistant: true,
      });
      if (!result.ok) return libError(result);
      return { result: { comment: result.comment }, success: true };
    },
  }),
  defineNumoTool({
    name: "delete_comment",
    definition: {
      type: "function",
      function: {
        name: "delete_comment",
        description:
          "Delete one of the user's own comments on an issue, for good: comments have no trash. Deleting a thread's first comment also deletes its replies. Only the comment's author can delete it, so a comment written by someone else is refused. Take the comment id from get_issue or add_comment. Delete only a comment the user asked you to remove, after confirming it with ask_user.",
        parameters: {
          type: "object",
          properties: {
            issue_id: { type: "string", description: "Id of the issue the comment is on." },
            comment_id: { type: "string", description: "The comment's id." },
          },
          required: ["issue_id", "comment_id"],
        },
      },
    },
    execute: async (args, ctx, projectId) => {
      const issueId = typeof args.issue_id === "string" ? args.issue_id : "";
      const commentId = typeof args.comment_id === "string" ? args.comment_id.trim() : "";
      const scoped = await assertIssueInProject(ctx.supabase, issueId, projectId);
      if (!scoped.ok) return toolError(scoped.error);
      if (!commentId) return toolError("comment_id is required.");
      const result = await deleteIssueCommentForAgent({
        commentId,
        actorId: ctx.userId,
        projectId,
        issueId,
      });
      if (!result.ok) return toolError(result.message);
      return { result: result.deleted, success: true };
    },
  }),
  defineNumoTool({
    name: "embed_image",
    definition: {
      type: "function",
      function: {
        name: "embed_image",
        description:
          "Get an image ready to show INSIDE a text you write: a comment, an issue or objective description, a plan, a page. Send exactly one source: attachment_id, an image of this conversation (from list_conversation_attachments), or resource_id, an image file attached to an issue, an objective or a comment (from get_issue or get_objective). The image is copied into the project and the result gives its markdown, '![alt](src)': put that line in the body you write next. An image already shown in a text (listed under images by a read) needs no call: reuse its src exactly. Its src can also be a page's icon (create_page, update_page) or the project's (set_project_icon). This does not attach a file; add_resource does. Never write an image src you did not get from a read or from this tool.",
        parameters: {
          type: "object",
          properties: {
            attachment_id: { type: "string", description: "An image of this conversation: exact reference from list_conversation_attachments. Exclusive with resource_id." },
            resource_id: { type: "string", description: "An image file resource of this project: its id from get_issue or get_objective. Exclusive with attachment_id." },
            alt: { type: "string", description: "What the image shows, in a few words, in the language of the text." },
          },
          required: [],
        },
      },
    },
    execute: async (args, ctx, projectId) => {
      const attachmentId = typeof args.attachment_id === "string" ? args.attachment_id.trim() : "";
      const resourceId = typeof args.resource_id === "string" ? args.resource_id.trim() : "";
      const alt = typeof args.alt === "string" ? args.alt : null;
      if (!!attachmentId === !!resourceId) {
        return toolError("Send exactly one of attachment_id or resource_id.");
      }
      let embedded;
      try {
        embedded = attachmentId
          ? await embedConversationImage(ctx, attachmentId, projectId, alt)
          : await inlineImageFromResource(ctx.service, { projectId, resourceId, alt });
      } catch (error) {
        return toolError((error as Error).message);
      }
      if (!embedded.ok) return toolError(embedded.message);
      return {
        result: {
          image: embedded.image,
          note: "Put `markdown` on its own line in the text you write next.",
        },
        success: true,
      };
    },
  }),
];
