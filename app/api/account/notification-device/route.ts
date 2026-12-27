import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";
import { z } from "zod";

import type { DeviceReport, DeviceReportAnswer } from "@/lib/push/presence-report";
import { getAuthedUser } from "@/lib/server/api-auth";
import { notificationDevicesOf, recordDeviceReport } from "@/lib/server/push/routing";
import { getServiceClient } from "@/lib/supabase-service";

const deviceReportSchema: z.ZodType<DeviceReport> = z.object({
  idleMs: z.number().min(0).nullable(),
  showsInbox: z.boolean(),
  showsAgents: z.boolean(),
  ask: z.literal("agents").optional(),
});

/**
 * POST: this device says when it was last used (MIN-1341), so the account's
 * notifications go to the one the person has in front of them. The device is
 * the caller's own session, taken from its verified claims.
 */
export async function POST(request: NextRequest) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const t = await getTranslations("ApiErrors");

  const parsed = deviceReportSchema.safeParse(await request.json().catch(() => null));
  const sessionId = auth.claims.session_id;
  if (!parsed.success || typeof sessionId !== "string" || !sessionId) {
    return NextResponse.json({ error: t("invalidRequest") }, { status: 400 });
  }

  const service = getServiceClient();
  try {
    const deviceId = await recordDeviceReport(
      service,
      { userId: auth.user.id, sessionId, userAgent: request.headers.get("user-agent") },
      parsed.data,
    );
    const answer: DeviceReportAnswer = { deviceId };
    if (parsed.data.ask) {
      const [first] = await notificationDevicesOf(service, auth.user.id, parsed.data.ask);
      answer.chosen = first?.id === deviceId;
    }
    return NextResponse.json(answer);
  } catch {
    console.error("[api/notification-device] report_failed");
    return NextResponse.json({ error: t("databaseError") }, { status: 500 });
  }
}
