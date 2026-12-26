import "server-only";

import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/server";
import { CODE_FOLDER_PATH_MAX } from "@/lib/code-agent/desktop";
import { linkFolderForAgent } from "@/lib/server/agent/project-operations";
import {
  fail, failWith, ok, requireProject, WRITE_IDEMPOTENT, type ToolExtra,
} from "@/lib/server/mcp/tool-helpers";

/**
 * The project's folder on the computer an agent runs on (MIN-1292). minddy
 * knows that computer only for the CLIs it runs itself: their token names it
 * (`machineId`, lib/server/oauth/grants.ts). Any other client is refused, and
 * so is an agent on a computer a teammate shares, whose folders are theirs.
 */

function machineIdOf(extra: ToolExtra): string | null {
  const machineId = extra.http?.authInfo?.extra?.machineId;
  return typeof machineId === "string" && machineId ? machineId : null;
}

export function registerCodeFolderTools(server: McpServer): void {
  server.registerTool(
    "minddy_link_project_folder",
    {
      title: "Link project folder",
      description:
        "Link a folder of the computer you run on to a project, so its next agent conversations " +
        "there work in it; only for an agent minddy started, once the user named or confirmed the folder. " +
        "Use it when the project has no folder yet: the user told you where its code is, or asked you " +
        "to create it (make the folder, git init if they want a repository, then link it). Never guess: a " +
        "folder with a similar name is a question to ask, not an answer. In a git repository, its top " +
        "folder is linked. The current conversation keeps its own working folder. " +
        "Fails with 'already_linked' when the project has another folder there, 'not_started_by_minddy' " +
        "for any other MCP client or on a computer shared by a teammate.",
      inputSchema: z.object({
        project_id: z.string().uuid().describe("Project UUID. Use minddy_list_projects to discover ids."),
        path: z.string().min(1).max(CODE_FOLDER_PATH_MAX).refine((value) => !value.includes("\0"), { message: "Invalid path" })
          .describe("Absolute path of an existing folder on this computer. Not a worktree nor a folder minddy made for one conversation."),
        replace: z.boolean().optional().describe(
          "true: replaces the folder already linked on this computer. Only once the user agreed."),
      }),
      annotations: WRITE_IDEMPOTENT,
    },
    async (args, extra) => {
      const scope = await requireProject(extra, args.project_id);
      if ("error" in scope) return scope.error;
      const machineId = machineIdOf(extra);
      if (!machineId) {
        return fail("not_started_by_minddy",
          "minddy does not know which computer you run on, or it belongs to a teammate. " +
          "Ask the user to choose the folder in Project settings → Code.");
      }
      try {
        const result = await linkFolderForAgent({
          userId: scope.userId, machineId, projectId: scope.access.project.id, path: args.path, replace: args.replace,
        });
        return result.ok
          ? ok({ linked: true, project_id: scope.access.project.id, folder_name: result.folderName })
          : failWith(result.code, result.message, result.details ?? {});
      } catch {
        return fail("database_error", "Could not link the folder.");
      }
    },
  );
}
