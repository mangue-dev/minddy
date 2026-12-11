import "server-only";

import { getTranslations } from "next-intl/server";

import { applicationEmailAvailable } from "@/lib/server/address-trust";
import type { Locale } from "@/i18n/config";

const RESEND_URL = "https://api.resend.com/emails";

/**
 * Sends the link that proves an account holds its address (MIN-855), through
 * the application's own email. Returns whether it left.
 */
export async function sendAddressVerificationEmail(params: {
  to: string;
  link: string;
  locale: Locale;
}): Promise<boolean> {
  const provider = process.env.EMAIL_PROVIDER?.trim();
  if (provider === "console" && process.env.NODE_ENV !== "production") {
    console.log(`[address-verification] (dev) link for ${params.to}: ${params.link}`);
    return true;
  }
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.INVITATION_EMAIL_FROM?.trim();
  if (!applicationEmailAvailable() || provider !== "resend" || !apiKey || !from) return false;

  const t = await getTranslations({ locale: params.locale, namespace: "AddressVerificationEmail" });
  try {
    const response = await fetch(RESEND_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: t("subject"),
        text: t("body", { link: params.link }),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      console.error("[address-verification] provider_request_refused", { status: response.status });
      return false;
    }
    return true;
  } catch {
    console.error("[address-verification] provider_request_failed");
    return false;
  }
}
