import "server-only";
import { after } from "next/server";
import { cookies } from "next/headers";
import { PostHog } from "posthog-node";
import {
  ALLOWED_SERVER_ANALYTICS_EVENTS,
  type ServerAnalyticsEventName,
} from "@/lib/analytics-events";
import { getAppEnv } from "@/lib/env";
import { isErrorTrackingFlagOn } from "@/lib/error-tracking-flag";
import {
  sanitizeAnalyticsEventName,
  sanitizeAnalyticsProps,
} from "@/lib/analytics-sanitize";
import { shouldSendServerAnalytics } from "@/lib/analytics-localhost";
import { afterOrNow } from "@/lib/server/after-safe";
import { ANALYTICS_DECLINED_COOKIE } from "@/lib/cookie-consent";

/**
 * PostHog events emitted by the SERVER (MIN-78).
 *
 * Why double the client: these events exist where there is no browser at
 * all (MCP, agent code, Stripe/GitHub webhooks, crons) and do not depend on
 * a blocker (legal basis = legitimate interest on non-identifying data: no
 * cookie is placed, the `distinctId` is the account id). This is the only way
 * to count the tickets created when half of them are created by an agent.
 * A write by a person in the app (`source: web`) is the exception: it is
 * dropped when their device declined analytics (`captureWebEvent`).
 *
 * Never put PII or free text in `properties`: same rules as
 * the customer catalog (counters, booleans, enums, ids, slices).
 */

let client: PostHog | null = null;

/**
 * `$` properties are rejected by default. This single PostHog option is
 * however necessary for anonymous public uploads: it prevents the
 * SDK server from creating a person profile for a disposable UUID.
 */
export function sanitizeServerProperties(
  properties: Record<string, unknown> | undefined,
): Record<string, string | number | boolean | null> {
  const sanitized = sanitizeAnalyticsProps(properties);
  if (properties?.$process_person_profile === false) {
    sanitized.$process_person_profile = false;
  }
  return sanitized;
}

/**
 * Shared client, or null if the server analytics must not emit:
 * no key (self-host, CI), or local execution without
 * `MINDDY_PUBLIC_POSTHOG_ALLOW_LOCALHOST=1`.
 *
 * Local guarding is the exact counterpart of that of the browser
 * (`isLocalAnalyticsHostname`): without it, cutting the flag would only silence
 * half of the instrumentation and a `pnpm dev` would continue writing to
 * the production project.
 */
export function getServerPostHog(): PostHog | null {
  const serverKey = process.env.POSTHOG_API_KEY?.trim();
  const serverHost = process.env.POSTHOG_HOST?.trim();
  const publicKey = process.env.MINDDY_PUBLIC_POSTHOG_KEY?.trim();
  const publicHost = process.env.MINDDY_PUBLIC_POSTHOG_HOST?.trim();
  // A pair remains atomic: mix a server key with the public host (or
  // the reverse) would enable a client that the diagnostic capabilities register
  // as incomplete. The explicit server pair keeps priority.
  const hasExplicitServerConfig = Boolean(
    process.env.POSTHOG_API_KEY?.trim() || process.env.POSTHOG_HOST?.trim(),
  );
  const config = hasExplicitServerConfig
    ? serverKey && serverHost
      ? { key: serverKey, host: serverHost }
      : null
    : publicKey && publicHost
      ? { key: publicKey, host: publicHost }
      : null;
  if (
    !config ||
    !shouldSendServerAnalytics({
      hasKey: true,
      appEnv: getAppEnv(),
      allowLocalhost: process.env.MINDDY_PUBLIC_POSTHOG_ALLOW_LOCALHOST === "1",
    })
  ) {
    return null;
  }
  if (!client) {
    client = new PostHog(config.key, {
      host: config.host,
      flushAt: 5,
      flushInterval: 10_000,
      // Error tracking opt-in (MIN-542): also report uncaught exceptions and
      // unhandled rejections raised OUTSIDE the `onRequestError` hook — cron
      // jobs, agent code, background tasks. The SDK installs the process
      // listeners itself and re-raises fatal errors after reporting, so the
      // runtime exit behavior is unchanged.
      enableExceptionAutocapture: isErrorTrackingFlagOn(
        process.env.MINDDY_PUBLIC_ERROR_TRACKING,
      ),
    });
  }
  return client;
}

export interface ServerEvent {
  /** ID of the account concerned, or a stable anonymous ID for public feeds. */
  distinctId: string;
  event: ServerAnalyticsEventName;
  properties?: Record<string, unknown>;
  /** Attaches the event to a project (same type of group as on the client side). */
  groups?: Record<string, string>;
  /**
   * A stable id: PostHog keeps one event per id, distinct id and day, so a
   * fact recorded twice (two requests racing) still counts once.
   */
  uuid?: string;
  timestamp?: Date;
}

/** Hands a sanitized catalog event to the buffered client; null when nothing was queued. */
function enqueueServerEvent({
  distinctId,
  event,
  properties,
  groups,
  uuid,
  timestamp,
}: ServerEvent): PostHog | null {
  const safeEvent = sanitizeAnalyticsEventName(event);
  if (!ALLOWED_SERVER_ANALYTICS_EVENTS.has(safeEvent as ServerAnalyticsEventName)) return null;
  const posthog = getServerPostHog();
  if (!posthog) return null;
  const safeProperties = sanitizeServerProperties(properties);
  const safeGroups = sanitizeAnalyticsProps(groups);
  posthog.capture({
    distinctId,
    event: safeEvent,
    properties: safeProperties,
    groups: Object.fromEntries(
      Object.entries(safeGroups).filter((entry): entry is [string, string] =>
        typeof entry[1] === "string"
      ),
    ),
    ...(uuid ? { uuid } : {}),
    ...(timestamp ? { timestamp } : {}),
  });
  return posthog;
}

/**
 * Captures a server event AND guarantees its sending before freezing the lambda.
 *
 * The client `posthog-node` buffers (`flushAt: 5`, `flushInterval: 10s`). Un
 * isolated event — the MOST common case here, e.g. the first
 * `user_signed_up` of the day — would therefore remain in the queue: the route returns
 * its response, the function freezes, the 10s interval is never triggered and
 * the event is lost. `after()` keeps the invocation alive just for the flush period, without delaying the response.
 *
 * Errors are swallowed: a PostHog failure should never cause a
 * user request to fail. To be called from a request context (route handler /
 * server action) — this is always the case here.
 */
export function captureServerEvent(event: ServerEvent): void {
  try {
    if (event.properties?.source === "web") {
      captureWebEvent(event);
      return;
    }
    const posthog = enqueueServerEvent(event);
    if (!posthog) return;
    after(async () => {
      try {
        await posthog.flush();
      } catch {
        // A delivery failure should not affect the request.
      }
    });
  } catch {
    // `after()` out of request context, or client in error: we ignore.
  }
}

/**
 * A write made by a person in the app (`source: web`) is not counted when
 * their device declined analytics (MIN-1189): the browser mirrors that
 * refusal in `ANALYTICS_DECLINED_COOKIE`. MCP, Numo, API, forge and system
 * writes have no browser to ask and keep counting, as the privacy policy
 * says. The cookie is read after the response, so the request waits on
 * nothing; a cookie that cannot be read counts as a refusal.
 */
function captureWebEvent(event: ServerEvent): void {
  if (!getServerPostHog()) return;
  after(async () => {
    if (await deviceDeclinedAnalytics()) return;
    const posthog = enqueueServerEvent(event);
    if (posthog) await posthog.flush().catch(() => undefined);
  });
}

export async function deviceDeclinedAnalytics(): Promise<boolean> {
  try {
    return (await cookies()).get(ANALYTICS_DECLINED_COOKIE)?.value === "1";
  } catch {
    return true;
  }
}

/**
 * Builds and captures a server event after the response (MIN-1189), for an
 * event whose properties need a read the request must not wait for, such as
 * the agent behind an MCP key. Without a PostHog client, `build` never runs,
 * so an instance without analytics pays no extra read.
 */
export function captureServerEventAfter(build: () => Promise<ServerEvent | null>): void {
  if (!getServerPostHog()) return;
  afterOrNow(async () => {
    const event = await build();
    if (!event) return;
    const posthog = enqueueServerEvent(event);
    if (posthog) await posthog.flush().catch(() => undefined);
  });
}

/**
 * Set person properties from the server (Stripe plan, activation milestones
 *). Same flush guarantee as `captureServerEvent`.
 */
export function identifyServerUser(
  distinctId: string,
  properties: Record<string, unknown>
): void {
  const posthog = getServerPostHog();
  if (!posthog) return;
  try {
    posthog.identify({ distinctId, properties: sanitizeAnalyticsProps(properties) });
    after(async () => {
      try {
        await posthog.flush();
      } catch {
        // idem
      }
    });
  } catch {
    // idem
  }
}
