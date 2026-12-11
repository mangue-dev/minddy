/**
 * Sign-up on an instance whose Supabase Auth sends no mail (MIN-855), shared
 * by the screen and `/api/auth/signup`.
 */

const METADATA_KEYS = ["full_name", "avatar_seed", "avatar_upload_token", "locale"] as const;
const METADATA_VALUE_MAX = 200;

/** The metadata the Auth sign-up would have stored, and nothing else. */
export function signupMetadata(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const data: Record<string, string> = {};
  for (const key of METADATA_KEYS) {
    const value = (raw as Record<string, unknown>)[key];
    if (typeof value === "string" && value.trim() && value.length <= METADATA_VALUE_MAX) data[key] = value.trim();
  }
  return data;
}

/** Refusals of `/api/auth/signup`, each mapped to a message by the screen. */
export type SignupRefusal = "signups_closed" | "invalid_email" | "weak_password" | "exists" | "rate_limited" | "failed";

/**
 * An error the screen's `authErrorMessage` already knows how to word: it
 * carries the same `code` Supabase Auth would have answered.
 */
export class SignupRefusedError extends Error {
  readonly code: string;
  constructor(readonly refusal: SignupRefusal) {
    super(`Sign-up refused: ${refusal}`);
    this.name = "SignupRefusedError";
    this.code = {
      signups_closed: "signup_disabled",
      invalid_email: "email_address_invalid",
      weak_password: "weak_password",
      exists: "user_already_exists",
      rate_limited: "over_request_rate_limit",
      failed: "unexpected_failure",
    }[refusal];
  }
}

/** Creates the account through the server. Throws `SignupRefusedError`. */
export async function createAccountWithoutMail(
  email: string,
  password: string,
  data: Record<string, unknown>,
  fetcher: typeof fetch = fetch,
): Promise<void> {
  let response: Response;
  try {
    response = await fetcher("/api/auth/signup", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: email.trim(), password, data }),
    });
  } catch {
    throw new SignupRefusedError("failed");
  }
  if (response.ok) return;
  if (response.status === 429) throw new SignupRefusedError("rate_limited");
  const error = ((await response.json().catch(() => ({}))) as { error?: unknown }).error;
  const known: SignupRefusal[] = ["signups_closed", "invalid_email", "weak_password", "exists"];
  throw new SignupRefusedError(known.includes(error as SignupRefusal) ? (error as SignupRefusal) : "failed");
}
