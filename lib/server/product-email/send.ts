import "server-only";

import { productEmailTransport } from "./config";

const RESEND_URL = "https://api.resend.com/emails";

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
 * left. Never logs the address or the content: only the provider's status.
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
      console.error("[product-email] provider_request_refused", { status: response.status });
      return false;
    }
    return true;
  } catch {
    console.error("[product-email] provider_request_failed");
    return false;
  }
}
