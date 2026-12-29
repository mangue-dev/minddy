import "server-only";
import { readProjectStats } from "@/lib/server/project-stats";
import { resolveApplicationLocale } from "@/lib/locale-language";
import { updateProjectSettings } from "@/lib/server/update-project";
import { cancelInvitation, inviteMember, listPendingInvitations, removeMember, updateInvitationRole, updateMemberRole } from "@/lib/server/members";
import { listMembers } from "@/lib/server/issue-reads";
import { smartAssignFromStatusOf, SMART_ASSIGN_FROM_STATUSES } from "@/lib/smart-assign-config";
import { SMART_TRIAGE_MODES } from "@/lib/smart-triage";
import { AI_INSTRUCTION_MAX_LENGTH } from "@/lib/ai-instructions";
import { MEMBER_ROLES } from "@/lib/project-roles";
import { toolError, settingsError, readCtx } from "./helpers";
import { defineNumoTool } from "../tool-registry";


export const PROJECT_SETTINGS_NUMO_TOOLS = [
  defineNumoTool({
    name: "update_project",
    definition: {
      type: "function",
      function: {
        name: "update_project",
        description:
          "Update the project's own settings: identity (name, key, accent color — the icon itself is set from the project's Settings → General page, you have no tool for it), whether Smart Fill assigns issues and the per-member rules it follows (the smart_assign_* fields: automatic assignment is part of Smart Fill; its former name, Smart Assign, is no longer used in the app), the working language and the instructions Smart Fill follows (ai_language, ai_instructions), Smart Triage's mode ('rules' only — the deterministic board sort; the AI scoring pass was retired), the security scan of pull requests, AI review of incoming feedback, and feedback translation (enabled, team language, languages to skip). OWNER ONLY — fails for a non-owner. Changing the key rewrites how every issue is referenced (MIND-42 → NEW-42): confirm with the user before doing it. Only pass the fields to change. Automatic assignment is plan- or budget-gated: turning it ON can be refused for the owner's plan or usage budget — relay that refusal, don't retry.",
        parameters: {
          type: "object",
          properties: {
            name: { type: "string", description: "New project name." },
            key: {
              type: "string",
              description:
                "New project key — 2 to 5 letters (A–Z). Uppercased automatically. Must be unique for the owner.",
            },
            color: {
              type: ["string", "null"],
              description:
                "Accent color as a hex string like #7c5cff, or null to clear.",
            },
            smart_assign_enabled: {
              type: "boolean",
              description:
                "Automatic assignment: let Smart Fill pick the assignee of a new issue from the per-member rules below. Plan-gated on activation.",
            },
            smart_assign_from_status: {
              type: "string",
              enum: [...SMART_ASSIGN_FROM_STATUSES],
              description:
                "Automatic assignment, \"Assign from\": the status from which an issue may be assigned. 'backlog' (default) assigns every issue past triage; 'todo' leaves backlog issues unassigned until they move to todo.",
            },
            smart_assign_rules: {
              type: "object",
              description:
                "Assignment rules, as a map user_id → one sentence describing what that person takes on (from list_members). REPLACES the whole map: resend the members you want to keep. An empty text drops a member's rule.",
            },
            smart_triage_mode: {
              type: "string",
              enum: [...SMART_TRIAGE_MODES],
              description:
                "Smart Triage uses free, deterministic rules for the board's 'Smart' sort. Only 'rules' is supported.",
            },
            feedback_review_enabled: {
              type: "boolean",
              description:
                "AI review of incoming feedback posts (categorization + moderation before they appear on the public board).",
            },
            feedback_review_skip_over_budget: {
              type: "boolean",
              description:
                "Skip that AI review when the account is over its usage budget, instead of letting it consume.",
            },
            feedback_translate_enabled: {
              type: "boolean",
              description:
                "Translate incoming feedback into the team's language when needed.",
            },
            feedback_team_language: {
              type: ["string", "null"],
              description:
                "The team's target language for feedback translation, or null to use the app default.",
            },
            feedback_no_translate_languages: {
              type: "array",
              items: { type: "string" },
              description:
                "Languages whose feedback should not be translated. Replaces the whole list.",
            },
            pr_security_scan_enabled: {
              type: "boolean",
              description:
                "Scan each open pull request for security risks with the decision model, on by default. It sends the changed code to an AI provider and uses the AI of the pull request's author when they are a member, otherwise the owner's.",
            },
            ai_language: {
              type: ["string", "null"],
              description:
                "The project's working language, as a two-letter code (en, fr, es, de, it, pt, nl, pl, tr, ru, ar, ja, ko, zh): Smart Fill then writes issue titles and objective names in it, whatever language the description is in, and feedback is translated into it when no team language is set. null goes back to following the language of each text.",
            },
            ai_instructions: {
              type: "object",
              description:
                `The owner's instructions to Smart Fill, one short free text per use case, ${AI_INSTRUCTION_MAX_LENGTH} characters at most each. They apply to the whole project, for every member and every way an issue is created. PARTIAL: a use case you pass replaces that instruction (resend its current text with your addition to extend it), an empty string removes it, a use case you leave out is kept. An instruction steers a choice among the real values; it cannot add a category, an objective or a member.`,
              properties: {
                title: { type: "string", description: "How Smart Fill titles issues." },
                properties: {
                  type: "string",
                  description: "How Smart Fill sets priority, effort and categories (\"anything about payments is at least high\").",
                },
                objectives: {
                  type: "string",
                  description: "How Smart Fill attaches issues to objectives, and how it names an objective.",
                },
                assign: {
                  type: "string",
                  description: "How Smart Fill chooses the assignee in general, next to the per-member rules, which stay as they are.",
                },
              },
              additionalProperties: false,
            },
          },
        },
      },
    },
    execute: async (args, ctx, projectId) => {
      const result = await updateProjectSettings({
        projectId,
        actorId: ctx.userId,
        input: args,
      });
      if (!result.ok) return settingsError(result.errorKey);
      return {
        result: {
          project: {
            id: result.project.id,
            name: result.project.name,
            key: result.project.key,
            color: result.project.color,
            smart_assign_enabled: result.project.smart_assign_enabled,
            smart_assign_from_status: smartAssignFromStatusOf(result.project),
            smart_assign_rules: result.project.smart_assign_rules,
            smart_triage_mode: result.project.smart_triage_mode,
            feedback_review_enabled: result.project.feedback_review_enabled,
            feedback_review_skip_over_budget:
              result.project.feedback_review_skip_over_budget,
            feedback_translate_enabled: result.project.feedback_translate_enabled,
            feedback_team_language: result.project.feedback_team_language,
            feedback_no_translate_languages:
              result.project.feedback_no_translate_languages,
            pr_security_scan_enabled: result.project.pr_security_scan_enabled,
            ai_language: result.project.ai_language ?? null,
            // Present when this call changed them: the map as it now is.
            ...(result.project.ai_instructions
              ? { ai_instructions: result.project.ai_instructions }
              : {}),
          },
        },
        success: true,
      };
    },
  }),
  defineNumoTool({
    name: "get_project_stats",
    definition: {
      type: "function",
      function: {
        name: "get_project_stats",
        description:
          "Read the selected project's statistics, read-only \u2014 the numbers of its General settings: issue count per status; open, overdue, unassigned and stalled counts (stalled = in progress or in review with no change for stalled_after_days days); the overdue and stalled issues themselves (identifier, title, assignee_id, due date or last change, most urgent first, up to 25 each); the momentum (issues completed over the last 28 days against the 28 before, created minus completed); the median lead time from creation to done over 90 days; issues created and completed per week over 12 weeks; the top contributors over 90 days; and, when pull requests are linked to its issues, merged/open/closed counts, median hours to merge and merges per week. Use it when the user asks how the project is doing, what is late or stuck, or about its pace. Read-only: it changes nothing.",
        parameters: { type: "object", properties: {} },
      },
    },
    execute: async (_args, ctx, projectId, access) => {
      const r = await readProjectStats(readCtx(ctx, projectId, access), {
        ownerId: access.project.owner_id,
        timeZone: ctx.timezone,
      });
      return "error" in r ? toolError(r.error) : { result: r, success: true };
    },
  }),
  defineNumoTool({
    name: "list_members",
    definition: {
      type: "function",
      function: {
        name: "list_members",
        description:
          "List the project's members: user_id, name, role. assignee_id and lead_user_id take these user_id values. For owners the result also carries pending_invitations (id, email) — the ids cancel_invitation takes.",
        parameters: { type: "object", properties: {} },
      },
    },
    execute: async (_args, ctx, projectId, access) => {
      const r = await listMembers(
        readCtx(ctx, projectId, access),
        access.project.owner_id,
      );
      if ("error" in r) return toolError(r.error);
      // Pending invitations, for cancel_invitation: every one for the owner,
      // the ones they sent for a member (MIN-1105), none for a reader.
      const pending_invitations = access.isOwner
        ? await listPendingInvitations(projectId, ctx.userId)
        : access.canWrite
          ? await listPendingInvitations(projectId, ctx.userId, { invitedBy: ctx.userId })
          : [];
      return {
        result: { ...r, pending_invitations },
        success: true,
      };
    },
  }),
  defineNumoTool({
    name: "invite_member",
    definition: {
      type: "function",
      function: {
        name: "invite_member",
        description:
          "Invite someone to the project by email. The owner and members can invite; readers cannot. Any valid email address works — the person does NOT need an existing minddy account: once they sign up or sign in with that address, the pending invitation is waiting in their Home. minddy also emails them the invitation when the instance's transactional email is configured (best-effort, sent after the response — without it, the in-app invitation is the only delivery).",
        parameters: {
          type: "object",
          properties: {
            email: {
              type: "string",
              description: "The invitee's account email.",
            },
            role: {
              type: "string",
              enum: [...MEMBER_ROLES],
              description:
                "Role granted when they accept: 'member' (default) works on the project; 'reader' only reads it and is never assigned.",
            },
            can_comment: {
              type: "boolean",
              description: "Reader only: may also comment. Ignored for a member.",
            },
          },
          required: ["email"],
        },
      },
    },
    execute: async (args, ctx, projectId) => {
      const result = await inviteMember({
        projectId,
        actorId: ctx.userId,
        email: args.email,
        role: args.role ?? "member",
        // A member always comments: the option only exists for a reader.
        canComment: args.role === "reader" && args.can_comment === true,
        locale: resolveApplicationLocale(ctx.locale),
      });
      if (!result.ok) return settingsError(result.errorKey);
      return {
        result: {
          invitation: {
            id: result.invitation.id,
            email: result.invitation.invited_email,
            role: result.invitation.role,
            can_comment: result.invitation.can_comment,
          },
          // False on an instance without application mail (MIN-855): say the
          // person learns of it from their inbox in minddy or the invite link.
          emailed: result.emailed,
        },
        success: true,
      };
    },
  }),
  defineNumoTool({
    name: "remove_member",
    definition: {
      type: "function",
      function: {
        name: "remove_member",
        description:
          "Remove a member from the project. OWNER ONLY (a non-owner may only remove themselves — i.e. leave). The project owner cannot be removed. Destructive — confirm with the user first. Pass the member's user_id (from list_members).",
        parameters: {
          type: "object",
          properties: {
            user_id: {
              type: "string",
              description: "user_id of the member to remove (from list_members).",
            },
          },
          required: ["user_id"],
        },
      },
    },
    execute: async (args, ctx, projectId) => {
      const userId = typeof args.user_id === "string" ? args.user_id : "";
      if (!userId) return toolError("user_id is required.");
      const result = await removeMember({
        projectId,
        actorId: ctx.userId,
        userId,
      });
      if (!result.ok) return settingsError(result.errorKey);
      return { result: { removed: userId }, success: true };
    },
  }),
  defineNumoTool({
    name: "update_member_role",
    definition: {
      type: "function",
      function: {
        name: "update_member_role",
        description:
          "Change the role of a project member, or of a pending invitation, as Settings → Members does. OWNER ONLY. Pass user_id (from list_members) for a member, or invitation_id (from list_members' pending_invitations) for an invitation, never both. 'reader' only reads the project: demoting a member to reader unassigns their open issues and the objectives they lead, so confirm with the user first. The owner's own role cannot change.",
        parameters: {
          type: "object",
          properties: {
            user_id: {
              type: "string",
              description: "user_id of the member (from list_members).",
            },
            invitation_id: {
              type: "string",
              description: "Id of a pending invitation (from list_members).",
            },
            role: {
              type: "string",
              enum: [...MEMBER_ROLES],
              description: "'member' or 'reader'.",
            },
            can_comment: {
              type: "boolean",
              description:
                "Reader only: may also comment. Omitted on a member keeps a reader's current option; false for an invitation.",
            },
          },
          required: ["role"],
        },
      },
    },
    execute: async (args, ctx, projectId) => {
      const userId = typeof args.user_id === "string" ? args.user_id.trim() : "";
      const invitationId =
        typeof args.invitation_id === "string" ? args.invitation_id.trim() : "";
      if (!userId === !invitationId) {
        return toolError("Pass exactly one of user_id (a member) or invitation_id (a pending invitation).");
      }
      if (userId) {
        const result = await updateMemberRole({
          projectId,
          actorId: ctx.userId,
          userId,
          role: args.role,
          canComment: args.role === "reader" ? args.can_comment : false,
        });
        if (!result.ok) return settingsError(result.errorKey);
        return {
          result: {
            member: { user_id: userId, role: result.role, can_comment: result.canComment },
            unassigned_issues: result.unassigned,
          },
          success: true,
        };
      }
      const result = await updateInvitationRole({
        projectId,
        actorId: ctx.userId,
        invitationId,
        role: args.role,
        canComment: args.role === "reader" && args.can_comment === true,
      });
      if (!result.ok) return settingsError(result.errorKey);
      return {
        result: {
          invitation: { id: invitationId, role: result.role, can_comment: result.canComment },
        },
        success: true,
      };
    },
  }),
  defineNumoTool({
    name: "cancel_invitation",
    definition: {
      type: "function",
      function: {
        name: "cancel_invitation",
        description:
          "Cancel a still-pending project invitation. The owner cancels any invitation, a member only the ones they sent. Pass the invitation's id (from list_members, which lists the pending invitations the user may cancel).",
        parameters: {
          type: "object",
          properties: {
            invitation_id: {
              type: "string",
              description: "Id of the pending invitation to cancel.",
            },
          },
          required: ["invitation_id"],
        },
      },
    },
    execute: async (args, ctx, projectId) => {
      const invitationId =
        typeof args.invitation_id === "string" ? args.invitation_id : "";
      if (!invitationId) return toolError("invitation_id is required.");
      const result = await cancelInvitation({
        projectId,
        actorId: ctx.userId,
        invitationId,
      });
      if (!result.ok) return settingsError(result.errorKey);
      return { result: { cancelled: invitationId }, success: true };
    },
  }),
];
