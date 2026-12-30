import "server-only";
import { MAX_IMPORT_CSV_BYTES } from "@/lib/import/types";
import { CODE_FOLDER_PATH_MAX } from "@/lib/code-agent/desktop";
import { isCodeDeviceOnline, type CodeDevice } from "@/lib/code-agent/remote";
import { resolveApplicationLocale } from "@/lib/locale-language";
import {
  createProjectForAgent, linkFolderForAgent, linkRepositoryForAgent, listRepositoriesForAgent,
  setProjectIconForAgent, unlinkRepositoryForAgent, type AgentProjectFailure,
} from "@/lib/server/agent/project-operations";
import { listCodeDevices } from "@/lib/server/code-sessions/remote";
import { readConversationAttachmentText } from "../conversation-attachments";
import { defineNumoTool } from "../tool-registry";
import type { ToolContext, ToolExecution } from "./context";
import { toolError } from "./helpers";

/**
 * Creating a project, linking its repository or its folder (MIN-1309) and
 * changing its icon (MIN-1382), on the core the MCP uses
 * (lib/server/agent/project-operations.ts). An MCP client links a folder of
 * the computer it runs on; Numo runs on none, so it asks one of the user's
 * computers, which has to be online. Creating and linking run only where the
 * user talks to Numo (`conversationOnly` in tool-policy.ts).
 */

const text = (value: unknown): string | null =>
  typeof value === "string" && value.trim() ? value.trim() : null;

const refusal = ({ code, message, details }: AgentProjectFailure): ToolExecution =>
  ({ result: { error: message, code, ...details }, success: false });

const HEX_COLOR = /^#[0-9a-f]{6}$/i;

async function createProject(args: Record<string, unknown>, ctx: ToolContext): Promise<ToolExecution> {
  const name = text(args.name);
  if (!name) return toolError("name is required.");
  const color = text(args.color);
  if (color && !HEX_COLOR.test(color)) return toolError("color must be a hex color such as #7c5cff.");
  let csv: string | null = null;
  if (text(args.issues_attachment_id)) {
    try {
      csv = (await readConversationAttachmentText(ctx, args.issues_attachment_id, MAX_IMPORT_CSV_BYTES)).text;
    } catch (error) {
      return toolError(`Nothing was created: the file could not be read. ${error instanceof Error ? error.message : ""}`.trim());
    }
    // An empty file is a wrong file, not an import left out.
    if (!csv.trim()) return toolError("Nothing was created: the file is empty.");
  }
  const result = await createProjectForAgent({
    userId: ctx.userId,
    input: {
      name, key: text(args.key), color, csv,
      iconSiteUrl: text(args.icon_site_url),
      repository: text(args.repository),
      smartAssign: typeof args.smart_assign === "boolean" ? args.smart_assign : undefined,
    },
    locale: resolveApplicationLocale(ctx.locale),
    source: "numo",
  });
  if (!result.ok) return refusal(result);
  return {
    result: { project: result.project, ...(result.incomplete.length > 0 ? { incomplete: result.incomplete } : {}) },
    success: true,
  };
}

const computerName = (device: CodeDevice): string =>
  device.name ?? (device.kind === "runner" ? "Remote computer" : "Desktop app") + (device.platform ? ` (${device.platform})` : "");

/** The user's computer a call names, or the only one online. */
async function targetComputer(userId: string, wanted: string | null): Promise<CodeDevice | ToolExecution> {
  // A runner a teammate shares has its owner's folders, which the user cannot choose.
  const own = (await listCodeDevices(userId)).filter((device) => device.owner === null);
  if (own.length === 0) {
    return toolError("The user has no computer connected to minddy: a folder is linked from the minddy desktop app, " +
      "or on a computer added in Settings → Code. Tell them.");
  }
  const computers = own.map((device) => ({ computer_id: device.id, name: computerName(device), online: isCodeDeviceOnline(device) }));
  const ask = (error: string): ToolExecution => ({ result: { error, computers }, success: false });
  if (wanted) {
    const named = own.filter((device) =>
      device.id === wanted || computerName(device).toLowerCase() === wanted.toLowerCase());
    if (named.length === 1) return named[0];
    return ask(named.length > 1 ? "Several computers have this name: pass its computer_id." : "The user has no computer with this name.");
  }
  const online = own.filter((device) => isCodeDeviceOnline(device));
  if (online.length === 1) return online[0];
  return ask(online.length === 0
    ? "None of the user's computers is online. Ask them to open minddy on the one that has the folder."
    : "Several computers are online. Ask the user which one has the folder, then pass its computer_id.");
}

const PROJECT_ID = { type: "string", description: "Project UUID from list_projects." } as const;
const REPOSITORY = "its address (https://github.com/owner/name) or its full name (owner/name)";

export const PROJECT_SETUP_NUMO_TOOLS = [
  defineNumoTool({
    name: "create_project",
    definition: {
      type: "function",
      function: {
        name: "create_project",
        description:
          "Create a project the user owns, only when they asked for one. Agree on its name and key first; when they gave a name alone, propose a key rather than ask an open question. The same call can link its GitHub or GitLab repository, take its icon from a website, and import issues from a CSV file of this conversation. The repository and the file are checked before anything is created. A key already used by one of their projects, or one that is not 2 to 5 letters, is refused and nothing is created: ask for another. A step that fails once the project exists is listed in `incomplete`: say so and finish that step, never create the project again. It starts with minddy's default categories. To fill it from a description of the product, call propose_backlog on it next.",
        parameters: {
          type: "object",
          properties: {
            name: { type: "string", description: "The project's name." },
            key: {
              type: "string",
              description: "2 to 5 letters (A–Z) that prefix every issue (MIND in MIND-42). Made from the name when omitted.",
            },
            color: { type: "string", description: "Accent color as a hex string like #7c5cff." },
            icon_site_url: {
              type: "string",
              description: "The product's website, whose icon becomes the project's. Omitted, minddy generates one.",
            },
            repository: {
              type: "string",
              description: `GitHub or GitLab repository to link: ${REPOSITORY}. list_repositories gives those minddy can link.`,
            },
            issues_attachment_id: {
              type: "string",
              description: "A CSV file of this conversation whose issues are imported (a Linear, Jira, Notion or GitHub export): its attachment_id from list_conversation_attachments.",
            },
            smart_assign: {
              type: "boolean",
              description: "Automatic assignment of new issues. Omitted, it is on when the user's account can use it.",
            },
          },
          required: ["name"],
        },
      },
    },
    execute: createProject,
  }),
  defineNumoTool({
    name: "set_project_icon",
    definition: {
      type: "function",
      function: {
        name: "set_project_icon",
        description:
          "Change the icon of an existing project, only when the user asks for it. OWNER ONLY. icon is an image stored in minddy or a website whose icon is taken. For an image the user added to this conversation, call embed_image with this project first, then pass the src of the markdown it returns. null removes the image and brings back the icon minddy generates. The previous image is not kept. A refusal leaves the current icon in place.",
        parameters: {
          type: "object",
          properties: {
            project_id: PROJECT_ID,
            icon: {
              type: ["string", "null"],
              description: "The src of an image of this project (from embed_image, or read in a text), a website's https address, or null for the generated icon.",
            },
          },
          required: ["project_id", "icon"],
        },
      },
    },
    execute: async (args, ctx, projectId) => {
      const icon = text(args.icon);
      // Only an explicit null removes the image: a missing or empty value is a mistake.
      if (!icon && args.icon !== null) return toolError("icon is required: an image src, a website's https address, or null to remove the image.");
      const result = await setProjectIconForAgent({ projectId, userId: ctx.userId, icon });
      return result.ok ? { result: { updated: true, icon: result.icon }, success: true } : refusal(result);
    },
  }),
  defineNumoTool({
    name: "list_repositories",
    definition: {
      type: "function",
      function: {
        name: "list_repositories",
        description:
          "List the GitHub and GitLab repositories the user's connected accounts let minddy link to a project. An empty `connected` means they connected no account: only they can, in Settings → Git (settings_url). A repository missing from the list is one minddy was not given access to. `total` counts the matches: narrow a long list with query.",
        parameters: {
          type: "object",
          properties: {
            query: { type: "string", description: "Words the repository's full name must contain." },
          },
        },
      },
    },
    execute: async (args, ctx) => {
      const result = await listRepositoriesForAgent(ctx.userId, text(args.query));
      if (!result.ok) return refusal(result);
      const { ok: _ok, ...payload } = result;
      return { result: payload, success: true };
    },
  }),
  defineNumoTool({
    name: "link_repository",
    definition: {
      type: "function",
      function: {
        name: "link_repository",
        description:
          "Link a GitHub or GitLab repository to an existing project, next to those it already links, once the user named or confirmed it. OWNER ONLY. Its pull requests and commits then attach to the issues they name. It goes through the accounts the user connected to minddy. `repositories` lists all those the project links.",
        parameters: {
          type: "object",
          properties: {
            project_id: PROJECT_ID,
            repository: { type: "string", description: `The repository: ${REPOSITORY}.` },
          },
          required: ["project_id", "repository"],
        },
      },
    },
    execute: async (args, ctx, projectId) => {
      const repository = text(args.repository);
      if (!repository) return toolError("repository is required.");
      const result = await linkRepositoryForAgent({ projectId, userId: ctx.userId, repository });
      return result.ok
        ? { result: { linked: true, repository: result.repository, repositories: result.repositories }, success: true }
        : refusal(result);
    },
  }),
  defineNumoTool({
    name: "unlink_repository",
    definition: {
      type: "function",
      function: {
        name: "unlink_repository",
        description:
          "Unlink a GitHub or GitLab repository from a project, only when the user asks for it. OWNER ONLY. The repository itself and the project's issues are untouched; minddy stops following its pull requests, commits and issues until it is linked again. When the project links several, name the one to unlink.",
        parameters: {
          type: "object",
          properties: {
            project_id: PROJECT_ID,
            repository: { type: "string", description: `The repository to unlink: ${REPOSITORY}. Optional when the project links only one.` },
          },
          required: ["project_id"],
        },
      },
    },
    execute: async (args, _ctx, projectId) => {
      const result = await unlinkRepositoryForAgent(projectId, text(args.repository));
      return result.ok
        ? { result: { unlinked: true, repository: result.repository, repositories: result.repositories }, success: true }
        : refusal(result);
    },
  }),
  defineNumoTool({
    name: "link_project_folder",
    definition: {
      type: "function",
      function: {
        name: "link_project_folder",
        description:
          "Link the folder of a project's code on one of the user's computers, so their coding agent conversations there work in it. You cannot see their folders: the user gives the full path, never guess one. The folder must exist and minddy must be open on that computer. It is not the GitHub or GitLab repository, which is link_repository. When another folder is linked there, the call is refused with its path: ask before passing replace.",
        parameters: {
          type: "object",
          properties: {
            project_id: PROJECT_ID,
            path: { type: "string", description: "Full path of the folder, such as /Users/me/code/app or C:\\code\\app." },
            computer: {
              type: "string",
              description: "Name or computer_id of the computer. Omit it when the user named none: the only one online is used, or the call returns the list.",
            },
            replace: { type: "boolean", description: "true replaces the folder already linked on that computer. Only once the user agreed." },
          },
          required: ["project_id", "path"],
        },
      },
    },
    execute: async (args, ctx, projectId) => {
      const path = text(args.path);
      if (!path || path.length > CODE_FOLDER_PATH_MAX || path.includes("\0")) return toolError("path must be the folder's full path.");
      const computer = await targetComputer(ctx.userId, text(args.computer));
      if ("result" in computer) return computer;
      const result = await linkFolderForAgent({
        userId: ctx.userId, machineId: computer.id, projectId, path, replace: args.replace === true,
      });
      if (!result.ok) return refusal(result);
      return { result: { linked: true, computer: computerName(computer), folder_name: result.folderName }, success: true };
    },
  }),
] as const;
