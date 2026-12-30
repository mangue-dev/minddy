import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";

import type { InboxSeen } from "@/lib/push/inbox-seen-contract";
import { afterOrNow } from "@/lib/server/after-safe";
import { getAuthedUser } from "@/lib/server/api-auth";
import { inboxSeenBefore, recordInboxSeen, tellOtherDevices, type InboxSeenDevice } from "@/lib/server/push/inbox-seen";
import { getServiceClient } from "@/lib/supabase-service";

/** The caller's own session, taken from its verified claims, as for its use (MIN-1341). */
async function callingDevice(request: NextRequest): Promise<InboxSeenDevice | NextResponse> {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const sessionId = auth.claims.session_id;
  if (typeof sessionId !== "string" || !sessionId) {
    const t = await getTranslations("ApiErrors");
    return NextResponse.json({ error: t("invalidRequest") }, { status: 400 });
  }
  return { userId: auth.user.id, sessionId, userAgent: request.headers.get("user-agent") };
}

async function failed(): Promise<NextResponse> {
  console.error("[api/inbox-seen] failed");
  const t = await getTranslations("ApiErrors");
  return NextResponse.json({ error: t("databaseError") }, { status: 500 });
}

/** POST: the inbox is on this device's screen; the account's other devices clear its notifications (MIN-1424). */
export async function POST(request: NextRequest) {
  const device = await callingDevice(request);
  if (device instanceof NextResponse) return device;
  const service = getServiceClient();
  const now = Date.now();
  try {
    const previous = await recordInboxSeen(service, device, now);
    afterOrNow(() => tellOtherDevices(service, device, now, previous));
    return NextResponse.json({ before: now } satisfies InboxSeen);
  } catch {
    return failed();
  }
}

/** GET: until when this device's inbox notifications were seen, for one that missed the news. */
export async function GET(request: NextRequest) {
  const device = await callingDevice(request);
  if (device instanceof NextResponse) return device;
  try {
    return NextResponse.json({ before: await inboxSeenBefore(getServiceClient(), device) } satisfies InboxSeen);
  } catch {
    return failed();
  }
}
