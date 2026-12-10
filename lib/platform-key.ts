/**
 * The one read of the shared OpenRouter key from the environment. A leaf module
 * so `managed-services.ts` (which decides whether managed AI is on) and the
 * server callers that spend or list with the key name the variable in a single
 * place. Callers that need the key only while managed AI is on use
 * `sharedPlatformApiKey` (`lib/server/platform-api-key.ts`).
 */
export function readPlatformApiKey(): string | undefined {
  return process.env.OPENROUTER_API_KEY;
}
