import "server-only";

import {
  getProvisionedWebhookSecret,
  loadProvisionedRelayConfig,
} from "./provisioning";

/**
 * The secret a RELAYED webhook delivery (header `X-Minddy-Relay: 1`) is signed
 * with: the explicit environment value first, then the automatically
 * provisioned one. Relay mode reads only relay material, never the local
 * forge app secrets. Returns null when neither exists, and the caller must
 * then fail closed.
 *
 * After a restart the provisioned secret is not in memory yet: one database
 * read, never a registration, because the webhook routes are unauthenticated.
 */
export async function resolveRelayWebhookSecret(): Promise<string | null> {
  const fromEnv = process.env.MINDDY_FORGE_RELAY_WEBHOOK_SECRET;
  if (fromEnv) return fromEnv;
  await loadProvisionedRelayConfig();
  return getProvisionedWebhookSecret() ?? null;
}
