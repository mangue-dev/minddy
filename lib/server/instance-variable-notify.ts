import "server-only";

import { getTranslations } from "next-intl/server";

import { getServiceClient } from "@/lib/supabase-service";
import { emailInstanceAdmins } from "@/lib/server/instance-admin-email";
import { insertNotifications } from "@/lib/server/notifications";
import { instanceAdminRecipients } from "@/lib/server/instance-variables";
import { displayName } from "@/lib/display-name";
import { SITE_URL } from "@/lib/site";

/**
 * Tells every administrator that an instance variable changed (MIN-847): an
 * inbox notification always, an email too when the instance sends email.
 * Neither names the variable nor its value — the history of the Variables tab
 * does, behind the admin check. A silent change is the risk this answers: a
 * hijacked administrator session swapping a key would show in every
 * administrator's inbox.
 */
export async function notifyInstanceConfigChange(actorId: string, previousAdminEmails?: string | null): Promise<void> {
  const recipients = await instanceAdminRecipients(actorId, previousAdminEmails);
  if (recipients.length === 0) return;
  const service = getServiceClient();
  // The inbox tells the OTHER administrators; the actor knows what they just
  // did. The email still reaches the actor: it is the alert a hijacked
  // session cannot clear from an inbox.
  const others = recipients.filter((recipient) => recipient.id !== actorId);
  if (others.length > 0) await insertNotifications(
    service,
    others.map((recipient) => ({
      user_id: recipient.id,
      project_id: null,
      type: "instance_config_changed",
      issue_id: null,
      actor_id: actorId,
    })),
  );
  await emailRecipients(actorId, recipients).catch((error: Error) => {
    console.error("[instance-variables] notification email failed:", error.message);
  });
}

async function emailRecipients(actorId: string, recipients: Array<{ id: string; email: string | null }>): Promise<void> {
  const actor = (await getServiceClient().auth.admin.getUserById(actorId)).data?.user;
  const actorName = displayName({
    full_name: (actor?.user_metadata?.display_name ?? actor?.user_metadata?.full_name) as string | undefined,
    email: actor?.email,
  }, "—");
  await emailInstanceAdmins(recipients, async (locale) => {
    const t = await getTranslations({ locale, namespace: "Admin" });
    return {
      subject: t("instance.emailSubject"),
      text: t("instance.emailBody", { actor: actorName, link: `${SITE_URL}/admin?tab=variables` }),
    };
  }, "instance-variables");
}
