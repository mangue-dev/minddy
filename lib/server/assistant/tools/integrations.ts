import "server-only";
import { agentIntegrationWebhook } from "@/lib/server/agent/integration-operations";
import { createIntegration, revokeIntegration, updateIntegrationWebhook, updateIntegrationObjective } from "@/lib/server/integrations";
import { decodeIntegrationField } from "@/lib/server/integration-content";
import { normalizeWebhookStatus, WEBHOOK_EVENTS, WEBHOOK_SCOPES } from "@/lib/server/webhooks";
import { integrationUsage, integrationWebhookDoc, isIntegrationKind } from "@/lib/feedback/integration-contract";
import { SITE_URL } from "@/lib/site";
import { publicReachability } from "@/lib/server/capabilities";
import { toolError, settingsError } from "./helpers";
import { defineNumoTool } from "../tool-registry";


export const INTEGRATIONS_NUMO_TOOLS = [
  defineNumoTool({
    name: "list_integrations",
    definition: {
      type: "function",
      function: {
        name: "list_integrations",
        description:
          "List the project's integrations (API keys external apps push through): id, name, kind ('issues' or 'feedback'), objective_id, revoked_at, and `webhook` — null when none, else the url, events, scope and the status of the last delivery. Issues created by one carry its integration_id; the view filter filters.integration takes these ids. Plaintext keys are never listed — they exist only in the create_integration result.",
        parameters: { type: "object", properties: {} },
      },
    },
    execute: async (_args, ctx, projectId) => {
      // `authenticated` cannot select integrations (initial_data migration):
      // the service client reads them, only in the project the dispatcher
      // resolved and gated for this call.
      const { data, error } = await ctx.service
        .from("integrations")
        // A single literal string: `select` types its columns as READ
        // this text, and a concatenation makes the result opaque.
        .select(
          "id, project_id, name, kind, objective_id, revoked_at, webhook_url, webhook_events, webhook_scope, webhook_last_status, webhook_last_at",
        )
        .eq("project_id", projectId)
        .order("id", { ascending: true });
      if (error) return toolError(error.message);
      return {
        result: {
          integrations: await Promise.all((data ?? []).map(async (row) => ({
            id: row.id,
            name: await decodeIntegrationField(row,"name",row.name),
            kind: row.kind,
            objective_id: row.objective_id,
            revoked_at: row.revoked_at,
            webhook: agentIntegrationWebhook({
              ...row,
              webhook_url: await decodeIntegrationField(row, "webhook_url", row.webhook_url),
              webhook_last_status: normalizeWebhookStatus(row.webhook_last_status),
            }),
          }))),
        },
        success: true,
      };
    },
  }),
  defineNumoTool({
    name: "create_integration",
    definition: {
      type: "function",
      function: {
        name: "create_integration",
        description:
          "Create a named integration — an API key the user's own app uses to push into this project server-to-server. OWNER ONLY. Pick the kind from what they want to collect: 'feedback' for end-user requests (they land on the feedback board with votes and a public status), 'issues' to create issues directly in triage. The result carries a `usage` object with the exact endpoint, payload and error codes for that kind: relay it rather than describing the API from memory. On an 'issues' key, `usage.webhook` is the other direction — minddy calling their app back when issues move — which update_integration_webhook turns on; a 'feedback' key has none, since it creates no issue. The plaintext API key is returned ONCE — surface it immediately, tell them to store it server-side in an env var, and that it won't be shown again.",
        parameters: {
          type: "object",
          properties: {
            objective_id: { type: ["string", "null"], description: "Optional default objective UUID for a feedback integration. New submissions inherit it. Only set when the user chooses it." },
            name: {
              type: "string",
              description: "A name identifying the integration (max 60 chars).",
            },
            kind: {
              type: "string",
              enum: ["issues", "feedback"],
              description:
                "What the key may do: 'feedback' submits user requests to the feedback board, 'issues' creates issues in triage. A key serves one endpoint family only. Defaults to 'issues'.",
            },
          },
          required: ["name"],
        },
      },
    },
    execute: async (args, ctx, projectId, access) => {
      if (!access.isOwner) return settingsError("ownerOnly");
      // 'issues' | 'feedback' — validated on the core side, default 'issues'.
      const kind = isIntegrationKind(args.kind) ? args.kind : "issues";
      const result = await createIntegration({
        projectId,
        actorId: ctx.userId,
        name: args.name,
        kind,
        objectiveId: args.objective_id,
      });
      if (!result.ok) return settingsError(result.errorKey);
      return {
        result: {
          integration: {
            id: result.integration.id,
            name: result.integration.name,
            kind: result.integration.kind,
            objective_id: result.integration.objective_id,
          },
          // The plaintext key is returned ONCE, to the SCREEN (MIN-343): the
          // browser gets it live, the history never does.
          key: result.key,
          // …and a key is useless without the format that goes with it.
          usage: integrationUsage(kind, SITE_URL, publicReachability()),
        },
        secrets: [result.key],
        success: true,
      };
    },
  }),
  defineNumoTool({
    name: "update_integration_objective",
    definition: {
      type: "function",
      function: {
        name: "update_integration_objective",
        description: "Set or clear the default objective of a feedback integration when explicitly requested. OWNER ONLY. New submissions inherit this objective; existing feedback keeps its own choice. Pass null to clear. Resolve ids with list_integrations and list_objectives first.",
        parameters: {
          type: "object",
          properties: {
            integration_id: { type: "string", description: "Feedback integration UUID." },
            objective_id: { type: ["string", "null"], description: "Objective UUID in this project, or null." },
          },
          required: ["integration_id", "objective_id"],
        },
      },
    },
    execute: async (args, _ctx, projectId, access) => {
      if (!access.isOwner) return settingsError("ownerOnly");
      if (typeof args.integration_id !== "string") return toolError("integration_id is required.");
      const result = await updateIntegrationObjective({ projectId, integrationId: args.integration_id, objectiveId: args.objective_id });
      if (!result.ok) return settingsError(result.errorKey);
      return { result: { integration: result.integration }, success: true };
    },
  }),
  defineNumoTool({
    name: "update_integration_webhook",
    definition: {
      type: "function",
      function: {
        name: "update_integration_webhook",
        description:
          "Tune an integration's outgoing webhook — the signed JSON minddy POSTs to the user's app whenever a followed issue event happens, which is how their app learns a human triaged what it pushed. OWNER ONLY, and 'issues' keys ONLY for delivery — a 'feedback' key creates no issue, so no webhook can be ENABLED on one (disabling one left over from an earlier setup stays possible). This is the answer to 'how do I know when the status changes' — never suggest polling. WHERE it delivers is not yours to set: the destination is a permanent outbound channel for everything happening on the project, so the user chooses it themselves in Settings → Integrations. Send back the webhook_url already in place to change the events or the scope, or null to turn the webhook off (its event/scope config is kept). The result carries the full receiver contract (headers, HMAC verification, payload, delivery guarantees) — relay it, none of it is guessable, starting with the HMAC key, which is not the API key. Get the id and the current URL via list_integrations.",
        parameters: {
          type: "object",
          properties: {
            integration_id: {
              type: "string",
              description: "Integration id (from list_integrations).",
            },
            webhook_url: {
              type: ["string", "null"],
              description:
                "The URL already configured (from list_integrations), or null to disable the webhook. A new or different one is refused — the user sets the destination in Settings → Integrations.",
            },
            webhook_events: {
              type: "array",
              items: { type: "string", enum: [...WEBHOOK_EVENTS] },
              description: "Which issue events to send.",
            },
            webhook_scope: {
              type: "string",
              enum: [...WEBHOOK_SCOPES],
              description:
                "'integration' = only events on issues this integration created; 'all' = all project issues.",
            },
          },
          required: ["integration_id", "webhook_events", "webhook_scope"],
        },
      },
    },
    execute: async (args, _ctx, projectId, access) => {
      if (!access.isOwner) return settingsError("ownerOnly");
      const integrationId =
        typeof args.integration_id === "string" ? args.integration_id : "";
      if (!integrationId) return toolError("integration_id is required.");
      const result = await updateIntegrationWebhook({
        projectId,
        integrationId,
        input: args,
        actor: "agent",
      });
      if (!result.ok) return settingsError(result.errorKey);
      return {
        result: {
          integration: {
            id: result.integration.id,
            name: result.integration.name,
            webhook_url: result.integration.webhook_url,
            webhook_events: result.integration.webhook_events,
            webhook_scope: result.integration.webhook_scope,
          },
          // The receiver remains to be written, and nothing about his contract can be guessed
          // (the HMAC key is not the API key). Turn off the webhook,
          // on the other hand, don't ask for anything anymore: no contract to relay.
          ...(result.integration.webhook_url
            ? { contract: integrationWebhookDoc() }
            : {}),
        },
        success: true,
      };
    },
  }),
  defineNumoTool({
    name: "revoke_integration",
    definition: {
      type: "function",
      function: {
        name: "revoke_integration",
        description:
          "Revoke an integration's API key so it can no longer submit issues. OWNER ONLY. This is irreversible (the key stops working); confirm with the user first. Get the id via list_integrations.",
        parameters: {
          type: "object",
          properties: {
            integration_id: {
              type: "string",
              description: "Integration id (from list_integrations).",
            },
          },
          required: ["integration_id"],
        },
      },
    },
    execute: async (args, _ctx, projectId, access) => {
      if (!access.isOwner) return settingsError("ownerOnly");
      const integrationId =
        typeof args.integration_id === "string" ? args.integration_id : "";
      if (!integrationId) return toolError("integration_id is required.");
      const result = await revokeIntegration({ projectId, integrationId });
      if (!result.ok) return settingsError(result.errorKey);
      return { result: { revoked: integrationId }, success: true };
    },
  }),
];
