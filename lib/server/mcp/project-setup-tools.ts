import "server-only";

import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/server";
import type { Locale } from "@/i18n/config";
import { MAX_IMPORT_CSV_BYTES, MAX_IMPORT_ISSUES } from "@/lib/import/types";
import { resolveApplicationLocale } from "@/lib/locale-language";
import {
  createProjectForAgent, linkRepositoryForAgent, listRepositoriesForAgent, setProjectIconForAgent, unlinkRepositoryForAgent,
  type AgentProjectFailure,
} from "@/lib/server/agent/project-operations";
import {
  fail, failWith, ok, READ_ONLY, requireProject, requireUser, WRITE, WRITE_IDEMPOTENT, type ToolResult,
} from "@/lib/server/mcp/tool-helpers";
import { getServiceClient } from "@/lib/supabase-service";

/**
 * Creating a project, changing its icon (MIN-1382) and linking its repository
 * (MIN-1309), on the core Numo uses (lib/server/agent/project-operations.ts). A repository is reached
 * through a GitHub or GitLab account the person connected in minddy: no tool
 * connects one, nor takes a credential.
 */

const refusal = ({ code, message, details }: AgentProjectFailure): ToolResult => failWith(code, message, details ?? {});

/** The language the person reads minddy in: it names the project's first categories. */
async function accountLocale(userId: string): Promise<Locale> {
  const { data } = await getServiceClient().auth.admin.getUserById(userId);
  const preferred: unknown = data?.user?.user_metadata?.locale;
  return resolveApplicationLocale(typeof preferred === "string" ? preferred : null);
}

const PROJECT_ID = z.string().uuid().describe("Project UUID. Use minddy_list_projects to discover ids.");
const REPOSITORY = z.string().trim().min(1).max(500);

export function registerProjectSetupTools(server: McpServer): void {
  server.registerTool(
    "minddy_create_project",
    {
      title: "Create project",
      description:
        "Create a project owned by the user, only when they asked for one: agree on its name and key " +
        "first, and check minddy_list_projects for one that already covers it. One call can also " +
        "link its GitHub or GitLab repository, take its icon from a website and import issues from a CSV. " +
        "The key prefixes every issue (MIND in MIND-42). " +
        "A key already used by one of the user's projects is refused with 'project_key_taken', and an invalid " +
        "one with 'invalid_project_key': nothing is created, so ask for another. The repository and the CSV are " +
        "checked before anything is created. A step that fails afterwards is listed in `incomplete`: the project " +
        "exists, so finish that step instead of creating it again. The project starts with minddy's " +
        "default categories, and its members are invited in the app. To link the folder of its code on this " +
        "computer, use minddy_link_project_folder next. The user's plan may refuse one more project " +
        "('project_limit_reached').",
      inputSchema: z.object({
        name: z.string().trim().min(1).max(200).describe("The project's name."),
        key: z.string().trim().max(20).optional().describe(
          "2 to 5 letters (A–Z), unique among the user's projects. Made from the name when omitted; the answer gives it."),
        color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional().describe("Accent color, such as #7c5cff."),
        icon_site_url: z.string().trim().max(2048).optional().describe(
          "The product's website, whose icon becomes the project's. Omitted, minddy generates one."),
        repository: REPOSITORY.optional().describe(
          "GitHub or GitLab repository to link: its address or its full name (owner/name). minddy_list_repositories lists those minddy can link."),
        issues_csv: z.string().max(MAX_IMPORT_CSV_BYTES).optional().describe(
          `The full text of a CSV of issues to import, such as a Linear, Jira, Notion or GitHub export: a header row with a title column, ${MAX_IMPORT_ISSUES} issues at most.`),
        smart_assign: z.boolean().optional().describe(
          "Whether minddy assigns new issues by itself (automatic assignment). Omitted, it is on when the user's account can use it."),
      }),
      annotations: { ...WRITE, openWorldHint: true },
    },
    async (args, extra) => {
      const auth = requireUser(extra);
      if ("error" in auth) return auth.error;
      try {
        const result = await createProjectForAgent({
          userId: auth.userId,
          input: {
            name: args.name, key: args.key, color: args.color, iconSiteUrl: args.icon_site_url,
            repository: args.repository, csv: args.issues_csv, smartAssign: args.smart_assign,
          },
          locale: await accountLocale(auth.userId),
          source: "mcp",
        });
        return result.ok
          ? ok({ created: true, project: result.project, ...(result.incomplete.length > 0 ? { incomplete: result.incomplete } : {}) })
          : refusal(result);
      } catch {
        return fail("database_error", "The project could not be created. Check minddy_list_projects before trying again.");
      }
    },
  );

  server.registerTool(
    "minddy_set_project_icon",
    {
      title: "Set project icon",
      description:
        "Change the icon of an existing project, only at the user's request. Owner only. Pass an image's src, a " +
        "website whose icon is taken, or null for the icon minddy generates. For a file on your disk, send it with " +
        "minddy_upload_image to the same project, then pass the src it returns. The previous image is not kept. A refusal leaves the current icon in place: 'image_not_found' for " +
        "an image of another project, 'invalid_image' for a file that is not a readable image, 'icon_not_found' for a " +
        "website without an icon. It changes neither the name, the key nor the color.",
      inputSchema: z.object({
        project_id: PROJECT_ID,
        icon: z.string().trim().min(1).max(2048).nullable().describe(
          "The src of an image of this project (from minddy_upload_image, or read in a text), a website's https " +
          "address, or null for the generated icon."),
      }),
      annotations: { ...WRITE, destructiveHint: true },
    },
    async (args, extra) => {
      const scope = await requireProject(extra, args.project_id);
      if ("error" in scope) return scope.error;
      const projectId = scope.access.project.id;
      try {
        const result = await setProjectIconForAgent({ projectId, userId: scope.userId, icon: args.icon });
        return result.ok ? ok({ updated: true, project_id: projectId, icon: result.icon }) : refusal(result);
      } catch {
        return fail("database_error", "Could not change the project's icon.");
      }
    },
  );

  server.registerTool(
    "minddy_list_repositories",
    {
      title: "List repositories",
      description:
        "List the GitHub and GitLab repositories the user's connected accounts let minddy link to a project. " +
        "An empty `connected` means no account is connected: only the user can connect one, at `settings_url`. " +
        "A repository missing from the list is one minddy was not given access to. `total` counts the matches: " +
        "narrow a long list with query.",
      inputSchema: z.object({
        query: z.string().trim().max(200).optional().describe("Words the repository's full name must contain."),
      }),
      annotations: { ...READ_ONLY, openWorldHint: true },
    },
    async (args, extra) => {
      const auth = requireUser(extra);
      if ("error" in auth) return auth.error;
      try {
        const result = await listRepositoriesForAgent(auth.userId, args.query ?? null);
        if (!result.ok) return refusal(result);
        const { ok: _ok, ...payload } = result;
        return ok(payload);
      } catch {
        return fail("database_error", "Could not list the repositories.");
      }
    },
  );

  server.registerTool(
    "minddy_link_repository",
    {
      title: "Link repository",
      description:
        "Link a GitHub or GitLab repository to an existing project, next to those it already links, once the user named or confirmed it. Owner only. " +
        "Its pull requests and commits then attach to the issues they name. " +
        "The repository is found through the accounts the user connected to minddy (minddy_list_repositories). " +
        "Fails with 'git_not_connected' when there is none: give the user the settings_url; " +
        "with 'repository_not_found' when minddy has no access to it. `repositories` lists all those the project " +
        "links. It links the repository on GitHub or GitLab, not a folder of this computer, which is " +
        "minddy_link_project_folder.",
      inputSchema: z.object({
        project_id: PROJECT_ID,
        repository: REPOSITORY.describe("The repository's address (https://github.com/owner/name) or full name (owner/name)."),
      }),
      annotations: { ...WRITE_IDEMPOTENT, openWorldHint: true },
    },
    async (args, extra) => {
      const scope = await requireProject(extra, args.project_id);
      if ("error" in scope) return scope.error;
      const projectId = scope.access.project.id;
      try {
        const result = await linkRepositoryForAgent({
          projectId, userId: scope.userId, repository: args.repository,
        });
        return result.ok ? ok({
          linked: true, project_id: projectId, repository: result.repository, repositories: result.repositories,
        }) : refusal(result);
      } catch {
        return fail("database_error", "Could not link the repository.");
      }
    },
  );

  server.registerTool(
    "minddy_unlink_repository",
    {
      title: "Unlink repository",
      description:
        "Unlink a GitHub or GitLab repository from a project, only at the user's request. Owner only. " +
        "The repository itself is untouched, and so are the project's issues; minddy stops following its " +
        "pull requests, commits and issues until it is linked again. Fails with 'not_linked' when it is not " +
        "linked, and with 'repository_required' when the project links several and none is named.",
      inputSchema: z.object({
        project_id: PROJECT_ID,
        repository: REPOSITORY.optional().describe(
          "The repository to unlink: its address or its full name (owner/name). Optional when the project links only one."),
      }),
      annotations: { ...WRITE, destructiveHint: true },
    },
    async (args, extra) => {
      const scope = await requireProject(extra, args.project_id);
      if ("error" in scope) return scope.error;
      const projectId = scope.access.project.id;
      try {
        const result = await unlinkRepositoryForAgent(projectId, args.repository);
        return result.ok ? ok({
          unlinked: true, project_id: projectId, repository: result.repository, repositories: result.repositories,
        }) : refusal(result);
      } catch {
        return fail("database_error", "Could not unlink the repository.");
      }
    },
  );
}
