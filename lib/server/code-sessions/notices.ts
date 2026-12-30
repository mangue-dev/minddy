import "server-only";

import { createTranslator } from "next-intl";

import { intlLocaleByLocale } from "@/i18n/config";
import { isCodeAgentCli } from "@/lib/code-agent/capabilities";
import type { CodeEvent } from "@/lib/code-agent/events";
import {
  CODE_NOTICE_KINDS, codeNoticePayload, lastCodeNotice, type CodeNoticeEvent,
} from "@/lib/code-agent/session-notifications";
import { resolveNotificationPrefs } from "@/lib/notification-prefs";
import { afterOrNow } from "@/lib/server/after-safe";
import { isApnsConfigured } from "@/lib/server/push/apns";
import { pushMessages, toPushLocale } from "@/lib/server/push/payload";
import { notificationDevicesOf } from "@/lib/server/push/routing";
import { sendPushToDevices } from "@/lib/server/push/send";
import { isPushConfigured } from "@/lib/server/push/vapid";
import { getServiceClient } from "@/lib/supabase-service";
import { decodeCodeSessionRow } from "./code-session-content";
import { authorizeCodeSession, readCodeEventsBackward, type CodeSessionRow } from "./repository";

/**
 * The push of a code agent that handed its conversation back (MIN-1304), to
 * the one device its owner has in front of them (MIN-1341). An open desktop
 * app shows the banners of all its owner's conversations itself, after asking
 * the same question (`lib/code-agent/use-code-session-notices.ts`): when it is
 * the one, there is nothing to push.
 */

/**
 * Time for the events to be saved after the status, for a queued message to
 * start the next turn, and for a page that shows the conversation to mark it read.
 */
export const CODE_NOTICE_PUSH_DELAY_MS = 5_000;
/** The last events read to find what to say: sub-agents may have ended since. */
const NOTICE_EVENTS_MAX = 50;

/** What the agent last said to the conversation's owner; null when a newer event answered it. */
export async function readCodeNotice(
  row: Pick<CodeSessionRow, "id" | "project_id" | "user_id">,
): Promise<CodeNoticeEvent | null> {
  const newest: CodeEvent[] = [];
  await readCodeEventsBackward(row, row.user_id, {
    beforeSeq: null, kinds: CODE_NOTICE_KINDS, take: (event) => newest.push(event) < NOTICE_EVENTS_MAX,
  });
  return lastCodeNotice(newest.toReversed()).notice;
}

type HandedBack = Pick<CodeSessionRow, "id" | "status">;

/** Called with the session before and after each saved change. Best effort, after the response. */
export function notifyCodeSessionHandedBack(before: HandedBack, after: HandedBack & Pick<CodeSessionRow, "user_id">): void {
  const worked = before.status === "running" || before.status === "waiting_input";
  if (!worked || after.status === before.status || after.status === "running") return;
  if (!isPushConfigured() && !isApnsConfigured()) return;
  afterOrNow(async () => {
    await new Promise((resolve) => setTimeout(resolve, CODE_NOTICE_PUSH_DELAY_MS));
    await pushCodeNotice(after);
  });
}

async function pushCodeNotice({ id, status, user_id: ownerId }: HandedBack & Pick<CodeSessionRow, "user_id">): Promise<void> {
  // Read again: its owner may have opened it, sent a message, deleted it or lost the project.
  const access = await authorizeCodeSession(ownerId, id, "read");
  if (!access.ok || !access.row.unread_since || access.row.status !== status) return;
  const service = getServiceClient();
  const devices = await notificationDevicesOf(service, ownerId, "agents");
  if (devices.length === 0 || devices[0].showsItself) return;
  const [notice, row] = await Promise.all([readCodeNotice(access.row), decodeCodeSessionRow(access.row, ownerId)]);
  if (!notice || !isCodeAgentCli(row.cli)) return;

  const { data } = await service.auth.admin.getUserById(ownerId);
  if (!resolveNotificationPrefs(data?.user?.user_metadata).codeAgent) return;
  const preferred: unknown = data?.user?.user_metadata?.locale;
  const locale = toPushLocale(typeof preferred === "string" ? preferred : null);
  const t = createTranslator({ locale, messages: pushMessages(locale), namespace: "CodeAgent" });
  const { title, body, target } = codeNoticePayload({ id: row.id, cli: row.cli, title: row.title }, notice, {
    finished: (cli) => t("noticeFinished", { cli }),
    failed: (cli) => t("noticeFailed", { cli }),
    approval: (tool) => t("approvalTitle", { tool }),
  });
  await sendPushToDevices(service, devices, { title, body, lang: intlLocaleByLocale[locale], url: target, tag: target, channel: "agents" });
}
