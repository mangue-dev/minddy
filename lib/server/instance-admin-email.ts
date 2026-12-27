import "server-only";

import { defaultLocale, supportedLocaleForTag, type Locale } from "@/i18n/config";
import { capability } from "@/lib/server/capabilities";
import { getServiceClient } from "@/lib/supabase-service";

const RESEND_URL = "https://api.resend.com/emails";

function sender(): { apiKey: string; from: string } | null {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.INVITATION_EMAIL_FROM?.trim();
  if (!capability("transactionalEmail").configured || process.env.EMAIL_PROVIDER?.trim() !== "resend" || !apiKey || !from) return null;
  return { apiKey, from };
}

/** Whether this instance can email its administrators. */
export function instanceEmailConfigured(): boolean {
  return sender() !== null;
}

/**
 * Emails the instance's administrators, each in the language of their
 * account. Does nothing when the instance sends no email. One refused or
 * failed message is logged, without its address, and never stops the others.
 */
export async function emailInstanceAdmins(
  recipients: ReadonlyArray<{ id: string; email: string | null }>,
  compose: (locale: Locale) => { subject: string; text: string } | Promise<{ subject: string; text: string }>,
  logTag: string,
): Promise<void> {
  const mail = sender();
  if (!mail) return;
  const service = getServiceClient();
  for (const recipient of recipients) {
    if (!recipient.email) continue;
    try {
      const metadata = (await service.auth.admin.getUserById(recipient.id)).data?.user?.user_metadata;
      const locale = supportedLocaleForTag(typeof metadata?.locale === "string" ? metadata.locale : null) ?? defaultLocale;
      const { subject, text } = await compose(locale);
      const response = await fetch(RESEND_URL, {
        method: "POST",
        headers: { Authorization: `Bearer ${mail.apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: mail.from, to: [recipient.email], subject, text }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) console.error(`[${logTag}] provider_request_refused`, { status: response.status });
    } catch (error) {
      console.error(`[${logTag}] email failed:`, (error as Error).message);
    }
  }
}
