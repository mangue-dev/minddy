import "server-only";

import { productEmailTransport } from "./config";

const RESEND_URL = "https://api.resend.com/emails";

/**
 * The error names Resend documents (https://resend.com/docs/api-reference/errors).
 * Only these reach the logs: the message next to them can quote an address.
 */
const RESEND_ERROR_NAMES: ReadonlySet<string> = new Set([
  "application_error",
  "concurrent_idempotent_requests",
  "daily_quota_exceeded",
  "internal_server_error",
  "invalid_access",
  "invalid_api_key",
  "invalid_attachment",
  "invalid_from_address",
  "invalid_idempotency_key",
  "invalid_idempotent_request",
  "invalid_parameter",
  "invalid_region",
  "method_not_allowed",
  "missing_api_key",
  "missing_required_field",
  "monthly_quota_exceeded",
  "not_found",
  "rate_limit_exceeded",
  "restricted_api_key",
  "security_error",
  "validation_error",
]);

/** The provider's error name, or "unknown" for anything Resend does not document. */
async function refusalName(response: Response): Promise<string> {
  const body: unknown = await response.json().catch(() => null);
  const name = body && typeof body === "object" && "name" in body ? body.name : null;
  return typeof name === "string" && RESEND_ERROR_NAMES.has(name) ? name : "unknown";
}

export interface ProductEmailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
  /**
   * The one-click unsubscribe endpoint (RFC 8058). Mail clients show their own
   * Unsubscribe button from it, and Gmail and Yahoo require it for bulk mail.
   */
  oneClickUnsubscribeUrl: string;
}

/**
 * Sends one product email through the product sender. Returns whether it
 * left. Never logs the address or the content: only the provider's
 * status and the name of its error.
 */
export async function sendProductEmail(message: ProductEmailMessage): Promise<boolean> {
  const transport = productEmailTransport();
  if (!transport) return false;
  if (transport.kind === "console") {
    console.log(`[product-email] (dev) "${message.subject}" — unsubscribe: ${message.oneClickUnsubscribeUrl}\n${message.text}`);
    return true;
  }
  try {
    const response = await fetch(RESEND_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${transport.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: transport.from,
        to: [message.to],
        subject: message.subject,
        text: message.text,
        html: message.html,
        headers: {
          "List-Unsubscribe": `<${message.oneClickUnsubscribeUrl}>`,
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        },
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      console.error("[product-email] provider_request_refused", {
        status: response.status,
        error: await refusalName(response),
      });
      return false;
    }
    return true;
  } catch {
    console.error("[product-email] provider_request_failed");
    return false;
  }
}
