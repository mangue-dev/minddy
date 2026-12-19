import { NextResponse, type NextRequest } from "next/server";

import { getAuthedAdmin } from "@/lib/server/admin";
import { productEmailEnabled } from "@/lib/server/product-email/config";
import {
  announcementSchema,
  countAnnouncementRecipients,
  sendAnnouncement,
} from "@/lib/server/product-email/announcements";

/**
 * Sends a product announcement by email (MIN-1217) to every account
 * subscribed to announcements.
 *
 * POST { id, subject, body, link?, send? }
 *   `subject`, `body` and `link.label` hold the text by locale, English
 *   required. Without `send: true` nothing is sent: the answer says how many
 *   accounts the announcement would reach. With it, the answer says how many
 *   emails left and whether every account was reached (`done`); when it is
 *   false, post the same announcement again to go on. An account never
 *   receives the same `id` twice.
 *
 * Every call re-runs the live admin check.
 */

export const maxDuration = 300;

const PRIVATE_HEADERS = { "Cache-Control": "private, no-store" };
/** Stop sending well before the function's own limit. */
const SEND_BUDGET_MS = 240_000;

export async function POST(request: NextRequest) {
  const auth = await getAuthedAdmin(request);
  if (!auth.ok) return auth.response;
  if (!productEmailEnabled()) {
    return NextResponse.json({ error: "product_email_disabled" }, { status: 409, headers: PRIVATE_HEADERS });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400, headers: PRIVATE_HEADERS });
  }
  const { send, ...rest } = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const parsed = announcementSchema.safeParse(rest);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "invalid_announcement", issues: parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`) },
      { status: 400, headers: PRIVATE_HEADERS },
    );
  }
  if (send !== true) {
    const recipients = await countAnnouncementRecipients(parsed.data.id);
    if (recipients === null) return NextResponse.json({ error: "recipients_unreadable" }, { status: 500, headers: PRIVATE_HEADERS });
    return NextResponse.json({ dryRun: true, recipients }, { headers: PRIVATE_HEADERS });
  }
  const result = await sendAnnouncement(parsed.data, Date.now() + SEND_BUDGET_MS);
  if (!result) return NextResponse.json({ error: "product_email_disabled" }, { status: 409, headers: PRIVATE_HEADERS });
  return NextResponse.json(result, { headers: PRIVATE_HEADERS });
}
