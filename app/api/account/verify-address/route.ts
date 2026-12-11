import { NextResponse, type NextRequest } from "next/server";

import { getAuthedUser } from "@/lib/server/api-auth";
import { checkSessionRateLimit } from "@/lib/server/session-rate-limit";
import { getRuntimeConfig } from "@/lib/runtime-config";
import { getServiceClient } from "@/lib/supabase-service";
import {
  ADDRESS_LINK_TTL_MS,
  addressTokenMatches,
  addressVerificationToken,
  applicationEmailAvailable,
  isAddressUnverified,
  markAddressVerified,
  parseAddressVerificationToken,
} from "@/lib/server/address-trust";
import { sendAddressVerificationEmail } from "@/lib/server/address-verification-email";
import { attachPendingInvitations } from "@/lib/server/members";
import { defaultLocale, supportedLocaleForTag } from "@/i18n/config";

const PRIVATE_HEADERS = { "Cache-Control": "private, no-store" };

/**
 * Address verification for an account created without mail (MIN-855).
 *
 * POST, signed in: emails a link to the account's address through the
 * application's email. GET ?token=…, from that email: proves the address,
 * lifts the mark and attaches the invitations waiting on it. The link alone
 * is the proof, so it works from any browser; it stops working once the
 * account's address changes or after 24 hours.
 */
export async function POST(request: NextRequest) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;

  const service = getServiceClient();
  const { data, error } = await service.auth.admin.getUserById(auth.user.id);
  const account = data?.user;
  if (error || !account?.email) return NextResponse.json({ error: "not_found" }, { status: 404, headers: PRIVATE_HEADERS });
  if (!isAddressUnverified(account)) return NextResponse.json({ verified: true }, { headers: PRIVATE_HEADERS });
  if (!applicationEmailAvailable()) {
    return NextResponse.json({ error: "no_application_email" }, { status: 409, headers: PRIVATE_HEADERS });
  }

  const rate = checkSessionRateLimit(account.id, "verify-address", { limit: 3, windowMs: 60 * 60 * 1000 });
  if (!rate.allowed) return NextResponse.json({ error: "rate_limited" }, { status: 429, headers: PRIVATE_HEADERS });

  const token = addressVerificationToken(account.id, account.email, Date.now() + ADDRESS_LINK_TTL_MS);
  const link = new URL("/api/account/verify-address", getRuntimeConfig().public.appUrl);
  link.searchParams.set("token", token);
  const locale = supportedLocaleForTag(
    typeof account.user_metadata?.locale === "string" ? account.user_metadata.locale : null,
  ) ?? defaultLocale;
  const sent = await sendAddressVerificationEmail({ to: account.email, link: link.toString(), locale });
  if (!sent) return NextResponse.json({ error: "send_failed" }, { status: 502, headers: PRIVATE_HEADERS });
  return NextResponse.json({ sent: true }, { headers: PRIVATE_HEADERS });
}

export async function GET(request: NextRequest) {
  const destination = (outcome: "verified" | "invalid") => {
    const url = new URL("/settings", getRuntimeConfig().public.appUrl);
    url.searchParams.set("address", outcome);
    return NextResponse.redirect(url, 303);
  };

  const parsed = parseAddressVerificationToken(request.nextUrl.searchParams.get("token") ?? "");
  if (!parsed) return destination("invalid");
  const service = getServiceClient();
  const { data, error } = await service.auth.admin.getUserById(parsed.userId);
  const account = data?.user;
  if (error || !account?.email || !addressTokenMatches(parsed, account.email)) return destination("invalid");
  // Opening the link again, or a mail scanner opening it first, changes nothing.
  if (!isAddressUnverified(account)) return destination("verified");

  try {
    await markAddressVerified(service, account.id);
  } catch {
    console.error("[verify-address] mark_failed");
    return destination("invalid");
  }
  await attachPendingInvitations({
    ...account,
    app_metadata: { ...account.app_metadata, address_unverified: false },
  }).catch(() => console.error("[verify-address] invitation_claim_failed"));
  return destination("verified");
}
