/**
 * The message a failed dictation request carries for its user (MIN-1193):
 * the routes name the reason a person can act on (a budget used up, a
 * throttled provider, the model of their own key gone) with a `code` and a
 * localized `error` (`lib/server/dictation-failure.ts`). `null` when the
 * failure has none, or is the generic `failed`: the caller shows its own
 * message. The response stays readable.
 */
export async function dictationFailureMessage(response: Response): Promise<string | null> {
  const data = (await response.clone().json().catch(() => null)) as { error?: unknown; code?: unknown } | null;
  if (!data || typeof data.code !== "string" || data.code === "failed") return null;
  return typeof data.error === "string" && data.error ? data.error : null;
}
