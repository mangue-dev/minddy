import "server-only";

import crypto from "node:crypto";
import { type NextRequest, NextResponse } from "next/server";

/**
 * Consent for the brokered user authorizations (MIN-1106).
 *
 * Anyone can register a relay instance and sign an authorization request, and
 * the forge may skip its own consent screen for an App the user already
 * authorized. Without a step on Cloud, a link from a stranger's instance would
 * hand that instance the user's forge tokens unseen. So Cloud first shows a
 * page that names the instance and the server that will receive the tokens,
 * and continues only on a click from that page:
 *
 * - the page sets a random nonce in a `SameSite=Lax` cookie and in its form;
 * - the confirmation is a POST whose form nonce must equal the cookie, which a
 *   form posted from another site does not carry;
 * - the Cloud state then carries a hash of the nonce, and the forge callback
 *   creates a delivery only when the browser presents the same cookie.
 */

export const BROKER_CONSENT_COOKIE = "minddy_relay_broker";
const CONSENT_MAX_AGE_SECONDS = 15 * 60;
const CONSENT_PATH = "/api/relay";

const PAGE_HEADERS = {
  "content-type": "text/html; charset=utf-8",
  "content-security-policy": "frame-ancestors 'none'",
  "x-frame-options": "DENY",
  "cache-control": "no-store",
};

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);
}

export function consentHash(nonce: string): string {
  return crypto.createHash("sha256").update(nonce, "utf8").digest("hex");
}

/** The confirmation page, with its nonce cookie. */
export function brokerConsentPage(args: {
  forge: "GitHub" | "GitLab";
  instanceName: string;
  callbackOrigin: string;
  fields: Record<string, string>;
}): NextResponse {
  const nonce = crypto.randomBytes(32).toString("hex");
  const hidden = Object.entries({ ...args.fields, nonce })
    .map(([name, value]) =>
      `<input type="hidden" name="${escapeHtml(name)}" value="${escapeHtml(value)}">`)
    .join("\n        ");
  const name = escapeHtml(args.instanceName);
  const response = new NextResponse(
    `<!doctype html><html><body style="font-family:system-ui;max-width:32rem;margin:4rem auto">
      <h1>Connect your ${args.forge} account to ${name}?</h1>
      <p>The minddy instance <strong>${name}</strong> at
      <strong>${escapeHtml(args.callbackOrigin)}</strong> will be able to act on
      ${args.forge} in your name.</p>
      <p>Continue only if you use this instance. If someone sent you this link, close this page.</p>
      <form method="post">
        ${hidden}
        <button type="submit">Continue to ${args.forge}</button>
      </form>
    </body></html>`,
    { status: 200, headers: PAGE_HEADERS },
  );
  setConsentCookie(response, nonce);
  return response;
}

function setConsentCookie(response: NextResponse, nonce: string): void {
  response.cookies.set(BROKER_CONSENT_COOKIE, nonce, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: CONSENT_PATH,
    maxAge: CONSENT_MAX_AGE_SECONDS,
  });
}

/**
 * Binds a flow that leaves Cloud for the forge to the browser it started in,
 * without a confirmation page: the response sets a fresh nonce cookie and the
 * signed state carries its hash, checked by `brokerConsentMatches` when the
 * forge sends the browser back (MIN-1106).
 */
export function bindBrowserToForgeFlow(): {
  consent: string;
  apply: <T extends NextResponse>(response: T) => T;
} {
  const nonce = crypto.randomBytes(32).toString("hex");
  return {
    consent: consentHash(nonce),
    apply: (response) => {
      setConsentCookie(response, nonce);
      return response;
    },
  };
}

function cookieNonce(request: NextRequest): string | null {
  return request.cookies.get(BROKER_CONSENT_COOKIE)?.value ?? null;
}

function sameText(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

/**
 * The consent hash of a confirmation posted from the page, or null when the
 * form nonce does not match this browser's cookie.
 */
export function confirmedBrokerConsent(
  request: NextRequest,
  formNonce: string | null,
): string | null {
  const nonce = cookieNonce(request);
  if (!nonce || !formNonce || !/^[0-9a-f]{64}$/.test(nonce)) return null;
  return sameText(nonce, formNonce) ? consentHash(nonce) : null;
}

/** Whether the browser returning from the forge is the one that confirmed. */
export function brokerConsentMatches(
  request: NextRequest,
  expected: string | undefined,
): boolean {
  const nonce = cookieNonce(request);
  if (!nonce || !expected) return false;
  return sameText(consentHash(nonce), expected);
}

/** Forget the nonce once the flow has used it. */
export function clearBrokerConsent<T extends NextResponse>(response: T): T {
  response.cookies.delete({ name: BROKER_CONSENT_COOKIE, path: CONSENT_PATH });
  return response;
}

/** Read the confirmation form's text fields. */
export async function readConsentForm(
  request: NextRequest,
): Promise<(name: string) => string | null> {
  const form = await request.formData().catch(() => null);
  return (name) => {
    const value = form?.get(name);
    return typeof value === "string" ? value : null;
  };
}
