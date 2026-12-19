import { NextResponse, type NextRequest } from "next/server";

import { verifyCronSecret } from "@/lib/server/cron-auth";
import { sendDueOnboardingEmails } from "@/lib/server/product-email/onboarding";

/**
 * Product email (MIN-1217): sends the onboarding email to the accounts that
 * signed up between one hour and two days ago and have not received it. Does
 * nothing while product email is off (`PRODUCT_EMAIL_FROM` unset).
 */

export const maxDuration = 300;

export async function GET(request: NextRequest) {
  if (!verifyCronSecret(request)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const onboarding = await sendDueOnboardingEmails(new Date(), Date.now() + 240_000);
  return NextResponse.json({ ok: true, onboarding });
}
