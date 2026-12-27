import { escapePromptText } from "@/lib/issue-prompt";
import { AUTHORING_WORKFLOW_ID } from "@/lib/workflows/authoring";

/**
 * The message that starts a workflow (MIN-1284): what the person wrote, and the
 * one tool call that brings the method. The method itself stays out of it, so
 * the message is short, reads as the person's own (lib/minddy-prompt.ts tells
 * it back from its text) and always follows the current version.
 */
export type WorkflowUse =
  | {
    kind: "follow"; id: string; title: string;
    /** The routine whose run it is: its own copy is followed, with nobody present. */
    routineId?: string;
  }
  /** A conversation that writes a new workflow in the project. */
  | { kind: "create"; projectId: string }
  | { kind: "edit"; projectId: string; id: string; title: string };

function opening(use: WorkflowUse): string {
  if (use.kind === "create") return `Create a minddy workflow in the project ${use.projectId}.`;
  const title = use.title.replace(/\s+/g, " ").trim();
  return use.kind === "follow"
    ? `Follow the minddy workflow "${title}".`
    : `Change the minddy workflow "${title}" (${use.id}) of the project ${use.projectId}.`;
}

export function buildWorkflowPrompt(use: WorkflowUse, request: string): string {
  const text = request.trim();
  const routine = use.kind === "follow" && use.routineId ? ` and routine "${use.routineId}"` : "";
  return [
    opening(use),
    ...(text ? [`<request>\n${escapePromptText(text)}\n</request>`] : []),
    `First call the minddy MCP tool \`minddy_get_workflow\` with workflow "${use.kind === "follow" ? use.id : AUTHORING_WORKFLOW_ID}"${routine}, ` +
      "then follow the `brief` it returns: it is the procedure for this task. " +
      "If the minddy MCP tools are not available, stop and tell me instead of guessing.",
  ].join("\n\n");
}
