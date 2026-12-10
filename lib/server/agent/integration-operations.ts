import "server-only";

import type { WebhookEvent, WebhookScope } from "@/lib/server/webhooks";

/**
 * How an agent sees the outgoing webhook of an integration (MIN-1116), shared
 * by Numo's `list_integrations` and the MCP's `minddy_list_integrations`.
 * Without a URL there is no webhook: `null`, rather than a half-filled object
 * that would pass for a configured but disabled webhook.
 */
export function agentIntegrationWebhook(row: {
  webhook_url: string | null;
  webhook_events: WebhookEvent[] | null;
  webhook_scope: WebhookScope | null;
  webhook_last_status: string | null;
  webhook_last_at: string | null;
}) {
  return row.webhook_url
    ? {
        url: row.webhook_url,
        events: row.webhook_events,
        scope: row.webhook_scope,
        last_status: row.webhook_last_status,
        last_at: row.webhook_last_at,
      }
    : null;
}
