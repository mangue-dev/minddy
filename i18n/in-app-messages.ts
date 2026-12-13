import type { AbstractIntlMessages } from "next-intl";

/**
 * The catalog the mobile app reads (MIN-907), and every request to an
 * instance without billing, such as a self-hosted one (MIN-1157).
 *
 * Nothing is sold in the app (App Store guideline 3.1.1) or on an instance
 * without billing, so their messages may not invite anyone to upgrade. The
 * plan-limit errors are written on the server, by many routes, from the
 * `ApiErrors` namespace; for those requests they read `InAppApiErrors`
 * instead, the same messages without the call to upgrade. Swapping the
 * catalog here covers every route at once, including the ones added later.
 */
export function inAppMessages(messages: AbstractIntlMessages): AbstractIntlMessages {
  const overrides = messages.InAppApiErrors;
  const apiErrors = messages.ApiErrors;
  if (!isNamespace(overrides) || !isNamespace(apiErrors)) return messages;
  return { ...messages, ApiErrors: { ...apiErrors, ...overrides } };
}

function isNamespace(value: unknown): value is AbstractIntlMessages {
  return !!value && typeof value === "object";
}

/** The catalog of one request: without the calls to upgrade where nothing is sold. */
export function requestMessages(
  messages: AbstractIntlMessages,
  { mobileApp, sellsPlans }: { mobileApp: boolean; sellsPlans: boolean },
): AbstractIntlMessages {
  return mobileApp || !sellsPlans ? inAppMessages(messages) : messages;
}
