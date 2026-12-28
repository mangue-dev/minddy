import type { PostHog, PostHogConfig } from "posthog-js";
import { replayAnalyticsContext } from "./analytics-context";
import { readConsent, type CookieConsent } from "./cookie-consent";

/**
 * Routes whose second path segment is a capability: an invite link, a view
 * share, an invitation preview, a published page, a workflow. The token grants access by
 * itself, so it never leaves for analytics (MIN-1106).
 */
const CAPABILITY_PATH = /^\/(join|share|invitations|p|w)\/[^/]+/;

export function redactCapabilityPath(pathname: string): string {
  return pathname.replace(CAPABILITY_PATH, "/$1/[token]");
}

const URL_PROPERTIES = new Set([
  "$current_url", "$initial_current_url", "$referrer", "$initial_referrer",
  "$session_entry_url", "$session_entry_referrer", "navigationURL",
]);
const PATH_PROPERTIES = new Set([
  "$pathname", "$initial_pathname", "$session_entry_pathname", "$prev_pageview_pathname",
]);

const EMBEDDED_URL = /https?:\/\/[^\s"'<>]+/gi;

/** The origin and path of a URL, capability token masked; undefined when it cannot be read. */
function scrubUrl(value: string): string | undefined {
  try {
    const url = new URL(value);
    return url.origin + redactCapabilityPath(url.pathname);
  } catch {
    return undefined;
  }
}

function scrubText(value: string): string {
  return value.replace(EMBEDDED_URL, (url) => scrubUrl(url) ?? "[url]");
}

function scrubValue(key: string, value: unknown): unknown {
  if (typeof value === "string") {
    if (URL_PROPERTIES.has(key)) return scrubUrl(value);
    if (PATH_PROPERTIES.has(key)) return redactCapabilityPath(value);
    return scrubText(value);
  }
  if (Array.isArray(value)) return value.map((item) => scrubValue(key, item));
  if (value && typeof value === "object" && !(value instanceof Date)) {
    return scrubAnalyticsProperties(value as Record<string, unknown>);
  }
  return value;
}

/**
 * URLs keep only their origin and path, and capability tokens in a path are
 * masked, at every depth: the SDK also nests the page URL inside its own
 * objects, such as `$web_vitals_CLS_event`, uses it as a key in
 * `$heatmap_data`, and quotes it in error messages (MIN-1395).
 */
function scrubAnalyticsProperties(source: Record<string, unknown>): Record<string, unknown> {
  const properties: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(source)) {
    const scrubbed = scrubValue(key, value);
    if (scrubbed === undefined) continue;
    const name = scrubText(key);
    const existing = properties[name];
    // Two addresses of one page become the same heatmap key: keep both sets of points.
    properties[name] = Array.isArray(existing) && Array.isArray(scrubbed)
      ? [...existing, ...scrubbed]
      : scrubbed;
  }
  return properties;
}

/** Start with pageviews disabled until the device choice has been applied. */
export function analyticsConsentConfig(
  consent: CookieConsent | null,
  cookieless: boolean,
): Partial<PostHogConfig> {
  return {
    capture_pageview: false,
    cookieless_mode: consent === null && cookieless ? "on_reject" : undefined,
    opt_out_capturing_by_default: consent === "declined" || (consent === null && cookieless),
    opt_out_persistence_by_default: true,
    disable_persistence: consent !== "accepted",
    persistence: consent === "accepted" ? "localStorage+cookie" : "memory",
    before_send: (event) => {
      if (!event || readConsent() === "declined") return null;
      const properties = scrubAnalyticsProperties(event.properties);
      // Document titles and auth/query fragments can contain private app data.
      delete properties.$title;
      return { ...event, properties };
    },
  };
}

/** Never let the SDK's cookieless-on-rejection mode reinterpret a hard refusal. */
export function applyAnalyticsConsent(
  client: PostHog,
  consent: CookieConsent | null,
  cookieless: boolean,
  replayContext = true,
): void {
  client.set_config({ capture_pageview: false });
  if (consent === "accepted") {
    // Keep on_reject until opt-in so the SDK rebuilds session state after hashes.
    client.set_config({ persistence: "localStorage+cookie", disable_persistence: false });
    client.opt_in_capturing({ captureEventName: false });
    // posthog-js 1.434.13 ignores undefined values in set_config. Clear this
    // public config field before refreshing extensions/persistence below.
    client.config.cookieless_mode = undefined;
    client.set_config({ cookieless_mode: undefined, opt_out_capturing_by_default: false });
    if (replayContext) replayAnalyticsContext();
  } else {
    if (consent === "declined" || !cookieless) client.config.cookieless_mode = undefined;
    client.set_config(analyticsConsentConfig(consent, cookieless));
    if (consent === "declined") {
      client.opt_out_capturing();
      client.reset(true);
    } else {
      // Minddy's saved choice is authoritative over a stale SDK opt-in/out marker.
      client.clear_opt_in_out_capturing();
      // Clearing the preference returns to anonymous measurement, including
      // the memory-only fallback; discard any previously accepted SDK context.
      client.reset(true);
    }
  }
  if (consent !== "declined") client.set_config({ capture_pageview: "history_change" });
}
