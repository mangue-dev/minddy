import "server-only";

import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

import { MAX_SECRET_BYTES, MAX_SECRET_FILE_NAME, MAX_SECRET_NAME, MAX_SECRET_NOTE } from "@/lib/project-secrets";
import { projectLimit } from "@/lib/server/mcp/tool-capabilities";
import { fail, ok, requireProject, WRITE, type ToolResult } from "@/lib/server/mcp/tool-helpers";
import { createProjectSecret, getProjectSecret, type SecretErrorKey } from "@/lib/server/project-secrets";
import { createSecretUpload } from "@/lib/server/secret-uploads";

/**
 * Secrets on the MCP surface (MIN-1277): an agent creates one, and that is all.
 * No tool lists, reads, replaces or shares a secret. The value never enters a
 * tool call: the agent's shell sends it to the address this tool returns.
 */

const NO_ACCESS = "The user has no access to this project's secrets. The project owner gives it in the project settings, under Secrets.";

const ERROR_TEXTS: Partial<Record<SecretErrorKey, [code: string, message: string]>> = {
  secretNotFound: ["forbidden", NO_ACCESS],
  secretReadOnly: ["forbidden", "The user can read this project's secrets but not add one: their role is Reader."],
  secretInvalid: ["invalid_params", "The name, note or file name is not valid. A file name holds no path."],
  secretLimitReached: ["limit_reached", "This project has reached its number of secrets. Ask the user which one to delete."],
  secretUnavailable: ["unavailable", "This minddy instance cannot store secrets: its administrator has not set an encryption key."],
};

function secretFailure(errorKey: SecretErrorKey): ToolResult {
  const [code, message] = ERROR_TEXTS[errorKey] ?? ["database_error", "The secret could not be created."];
  return fail(code, message);
}

export function registerSecretTools(server: McpServer): void {
  server.registerTool(
    "minddy_create_secret",
    {
      title: "Create secret",
      description:
        "Store a password, token, key or .env file in a project's secrets, when the user asks you to. " +
        "Returns an address that takes the value once, from your shell, and the command to send it. " +
        "Never put the value in a tool call, a message or a minddy text. You cannot read, list or replace secrets.",
      inputSchema: z.object({
        project_id: z.string().uuid().describe("Project UUID. Use minddy_list_projects to discover ids."),
        name: z.string().min(1).max(MAX_SECRET_NAME).describe("What it opens, without the value: 'Stripe test key'."),
        note: z.string().max(MAX_SECRET_NOTE).optional().describe("Where it is used or how to renew it. Never the value."),
        file_name: z.string().min(1).max(MAX_SECRET_FILE_NAME).optional().describe("Only for a file: its name, without a path ('.env.local')."),
        secret_id: z.string().uuid().optional().describe("Only for a new address, when the value of a secret you created never arrived."),
      }),
      annotations: WRITE,
    },
    async (args, extra) => {
      const scope = await requireProject(extra, args.project_id);
      if ("error" in scope) return scope.error;
      // The agent of a shared machine works for a teammate, next to other people's work.
      if (projectLimit() !== null) return fail("forbidden", "This connection cannot create secrets.");
      const projectId = scope.access.project.id;
      let secret;
      if (args.secret_id) {
        const found = await getProjectSecret(projectId, args.secret_id, scope.userId);
        if (!found.ok && found.errorKey === "secretUnavailable") return secretFailure(found.errorKey);
        // One answer for all three, so that this says nothing about other secrets.
        if (!found.ok || found.secret.revision !== 0 || found.secret.createdBy !== scope.userId) {
          return fail("secret_not_found", "No secret of yours is waiting for its value under this id.");
        }
        secret = found.secret;
      } else {
        const created = await createProjectSecret({
          projectId, actorId: scope.userId, apiKeyId: scope.keyId,
          details: { name: args.name, note: args.note, fileName: args.file_name },
        });
        if (!created.ok) return secretFailure(created.errorKey);
        secret = created.secret;
      }
      const { url, expiresAt } = await createSecretUpload({
        projectId, secretId: secret.id, userId: scope.userId, connectionId: scope.keyId, revision: secret.revision,
      });
      return ok({
        id: secret.id,
        // Without its name: the app shows it to the people with access, and to no one else.
        mention: `[@Secret](mention:secret/${secret.id})`,
        upload_url: url,
        expires_at: expiresAt,
        max_bytes: MAX_SECRET_BYTES,
        command: `curl -sS -X PUT -H 'Content-Type: application/octet-stream' --data-binary @FILE '${url}'`,
        next:
          "Replace FILE with the path of the file that holds the value, or pipe a command into '@-', and run it. " +
          "Do not print the value. A generated value goes straight into the pipe, without its final newline. " +
          "The secret has no value until this answers ok.",
      });
    },
  );
}
