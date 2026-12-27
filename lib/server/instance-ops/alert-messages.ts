import "server-only";

import { createTranslator } from "next-intl";

import type { Locale } from "@/i18n/config";
import { instanceAlertTitleKey, parseInstanceAlert, type InstanceAlertId } from "@/lib/instance-alerts";
import { emailInstanceAdmins } from "@/lib/server/instance-admin-email";
import { instanceAdminRecipients } from "@/lib/server/instance-variables";
import { insertNotifications } from "@/lib/server/notifications";
import { pushMessages } from "@/lib/server/push/payload";
import { SITE_URL } from "@/lib/site";
import { getServiceClient } from "@/lib/supabase-service";

/**
 * Tells every administrator what changed in one pass (MIN-1294): one inbox
 * line per problem, with its push notification, and one email for them all.
 * The catalogs are read directly because a pass runs outside any request.
 */
export async function sendInstanceAlertMessages(
  alerted: readonly InstanceAlertId[],
  resolved: readonly InstanceAlertId[],
): Promise<void> {
  const recipients = await instanceAdminRecipients(null);
  if (recipients.length === 0) {
    console.error("[instance-alerts] no administrator to tell");
    return;
  }
  const events = [
    ...alerted.map((alert) => ({ alert, resolved: false })),
    ...resolved.map((alert) => ({ alert, resolved: true })),
  ];
  await insertNotifications(getServiceClient(), recipients.flatMap(({ id }) => events.map((event) => ({
    user_id: id,
    project_id: null,
    type: event.resolved ? "instance_alert_resolved" as const : "instance_alert" as const,
    issue_id: null,
    actor_id: null,
    instance_alert: event.alert,
  }))));
  await emailInstanceAdmins(recipients, (locale) => instanceAlertEmail(events, locale), "instance-alerts");
}

export function instanceAlertEmail(
  events: ReadonlyArray<{ alert: string; resolved: boolean }>,
  locale: Locale,
): { subject: string; text: string } {
  const messages = pushMessages(locale);
  const tInbox = createTranslator({ locale, messages, namespace: "Inbox" });
  const t = createTranslator({ locale, messages, namespace: "Admin" });
  const sentences = events.map((event) => tInbox(instanceAlertTitleKey(event.alert, event.resolved), {
    service: parseInstanceAlert(event.alert).service,
    target: "",
    count: 0,
  }));
  // An administrator may receive the alerts of several instances.
  const host = new URL(SITE_URL).host;
  return {
    subject: sentences.length === 1
      ? t("alerts.emailSubject", { host, event: sentences[0] })
      : t("alerts.emailSubjectMany", { host, count: sentences.length }),
    text: t("alerts.emailBody", {
      host,
      events: sentences.map((sentence) => `- ${sentence}`).join("\n"),
      link: `${SITE_URL}/admin?tab=instance`,
    }),
  };
}
