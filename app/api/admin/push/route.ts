import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";

import { getDeploymentEdition } from "@/lib/env";
import { getAuthedAdmin, hasFreshAdminFactor } from "@/lib/server/admin";
import { REAUTH_REQUIRED_CODE } from "@/lib/server/reauth";
import { afterOrNow } from "@/lib/server/after-safe";
import { notifyInstanceConfigChange } from "@/lib/server/instance-variable-notify";
import {
  instanceVapidPair,
  regenerateInstanceVapid,
  usesInstanceVapid,
} from "@/lib/server/push/instance-vapid";
import { currentVapidKeys } from "@/lib/server/push/vapid";
import { resolveVapidSubject, resolveWebPushKeySource } from "@/lib/web-push-config";

/**
 * The Web Push row of Administration → Instance (MIN-856), self-hosted only.
 *
 * GET: where the VAPID pair comes from (the environment file, the instance's
 * own pair or nothing), the subject the push services see, and whether
 * notifications can leave. Never a key.
 *
 * POST { action: "regenerate" }: replaces the instance's own pair. Every
 * browser must then subscribe again, which the app does when it next opens.
 * Refused while the environment file supplies the pair. Like the other
 * secrets of the admin dashboard, it needs a second factor presented in the last
 * minutes, and it reaches every administrator's inbox.
 */

export const runtime = "nodejs";

const PRIVATE_HEADERS = { "Cache-Control": "private, no-store" };

interface WebPushAdminStatus {
  source: "file" | "instance" | "partial" | "none";
  ready: boolean;
  subject: string | null;
  subjectSource: "file" | "address" | null;
  subjectProblem: "invalid" | "needs_https" | null;
  /** When the instance's own pair was created. */
  createdAt: string | null;
  canRegenerate: boolean;
}

function cloudRefusal(): NextResponse | null {
  return getDeploymentEdition() === "cloud"
    ? NextResponse.json({ error: "Not available on minddy Cloud" }, { status: 404, headers: PRIVATE_HEADERS })
    : null;
}

function webPushStatus(): WebPushAdminStatus {
  const keys = resolveWebPushKeySource(process.env);
  const subject = resolveVapidSubject(process.env);
  const pair = instanceVapidPair();
  return {
    source: keys.source,
    ready: currentVapidKeys() !== null,
    subject: subject.subject,
    subjectSource: subject.subject === null ? null : subject.source,
    subjectProblem: subject.subject === null ? subject.reason : null,
    createdAt: keys.source === "instance" ? pair?.createdAt ?? null : null,
    canRegenerate: usesInstanceVapid(),
  };
}

export async function GET(request: NextRequest) {
  const auth = await getAuthedAdmin(request);
  if (!auth.ok) return auth.response;
  const refused = cloudRefusal();
  if (refused) return refused;
  return NextResponse.json(webPushStatus(), { headers: PRIVATE_HEADERS });
}

export async function POST(request: NextRequest) {
  const auth = await getAuthedAdmin(request);
  if (!auth.ok) return auth.response;
  const refused = cloudRefusal();
  if (refused) return refused;
  const body = (await request.json().catch(() => null)) as { action?: unknown } | null;
  if (body?.action !== "regenerate") {
    return NextResponse.json({ error: "Unknown action" }, { status: 400, headers: PRIVATE_HEADERS });
  }
  if (!usesInstanceVapid()) {
    return NextResponse.json(
      { error: "The environment file supplies the VAPID pair", code: "file_keys" },
      { status: 409, headers: PRIVATE_HEADERS },
    );
  }
  if (!hasFreshAdminFactor(auth.claims)) {
    const t = await getTranslations("ApiErrors");
    return NextResponse.json({ error: t("mfaReauthTooOld"), code: REAUTH_REQUIRED_CODE }, { status: 403, headers: PRIVATE_HEADERS });
  }
  try {
    await regenerateInstanceVapid(auth.user.id);
  } catch (error) {
    console.error("[admin/push] regeneration failed:", (error as Error).message);
    return NextResponse.json({ error: "Regeneration failed", code: "storage" }, { status: 500, headers: PRIVATE_HEADERS });
  }
  const actorId = auth.user.id;
  // The inbox fan-out is not part of the write: it must not fail it.
  afterOrNow(async () => {
    await notifyInstanceConfigChange(actorId);
  });
  return NextResponse.json(webPushStatus(), { headers: PRIVATE_HEADERS });
}
