# PostHog analytics

PostHog is Minddy's only browser analytics provider. The root lazy integration
captures initial pageviews and SPA navigation throughout the site and app.
Vercel Web Analytics and Speed Insights are removed. Web Vitals follow the
PostHog project setting; DOM autocapture and session replay remain disabled.
Error tracking still requires `MINDDY_PUBLIC_ERROR_TRACKING=1`.

Before an event leaves the browser, `before_send` (`lib/analytics-consent.ts`)
reduces every URL in it to its origin and path and masks the capability token of
a share or invitation path. It covers nested objects too, because the SDK puts
the page URL inside each `$web_vitals_*_event`.

## Consent and anonymous visitors

The device's `cookie_consent` preference is authoritative:

| Choice | Measurement | Analytics storage |
| --- | --- | --- |
| Not chosen, hashing disabled | Anonymous identity per page load | Page memory only |
| Not chosen, hashing enabled | Anonymous server-hashed identity | No persistent browser analytics identifier |
| Accepted | Persistent identity; current account and project context restored | First-party cookie and localStorage |
| Declined | No browser event capture, including pageviews and Web Vitals | Analytics persistence disabled and cleared |

Hard refusal applies even though the SDK's `on_reject` cookieless mode normally
continues anonymous collection. Minddy clears that mode before opting out and
also checks the saved choice in `before_send`. Local banner events and cross-tab
storage changes apply without reloading. A refusal during SDK download takes
effect before initial pageviews or queued application events can be captured.
Server events follow their own rules, described under [Server events](#server-events).

Account identity and person/group context stay in memory until acceptance.
Only current context is retained; signing out clears it. Anonymous hash visits
are not retroactively stitched to the accepted account. SDK configuration,
cookie/storage restrictions, blockers, changing browsers/devices and the hash
lifetime still affect visitor counts. A visitor count is not a count of known
people, and historical inflated identities cannot be repaired by this rollout.

## Server events

The server sends its own closed catalog, `SERVER_ANALYTICS_EVENT_NAMES` in
`lib/analytics-events.ts`, through `lib/server/posthog.ts`. These events do not
depend on the browser: they cover writes from MCP clients, Numo, the public API,
webhooks and scheduled jobs, and still count when a person uses a blocker. They
set no cookie and carry metadata only (enums,
counters, booleans, record ids), never a title, a body, a file name or a key
name. The distinct id is the Supabase user id, the id the browser identifies
with after acceptance, so a retention query can mix both kinds.

Product writes carry a `source` property, resolved by
`lib/server/analytics-source.ts`: `web` (the app, including the desktop and
mobile shells), `mcp`, `numo`, `integration` (`/api/v1`), `forge` or `system`.

A `web` write is not sent when the device declined analytics. The browser
mirrors a refusal in the strictly necessary cookie `minddy-analytics-declined`
(`mirrorAnalyticsRefusal` in `lib/cookie-consent.ts`, on every load and on each
choice), and `captureServerEvent` reads it after the response and drops the
event. An accepted or undecided device has no such cookie. Writes from the
other sources have no browser to ask and keep counting, as the privacy policy
states. Account events such as `user_signed_up` are outside this rule.

| Event | Sent when |
| --- | --- |
| `issue_created_server`, `issue_updated_server` | An issue is created or changed |
| `project_created_server` | A project is created |
| `comment_created_server` | A comment is posted on an issue, an objective or a page (`target`) |
| `page_created_server` | A page or database is created |
| `mcp_tool_called` | An MCP tool runs, with `agent` (`claude`, `codex`, `cursor`… or `other`) and the `project_id` the call names |
| `api_key_used` | A key behind an MCP client is used for the first time in a UTC day |

`api_key_used` reads the key's previous `last_used_at` from the token check it
already makes, so the other calls of the day cost nothing. Its `uuid` is derived
from the key and the day, so two requests racing on the first use still count
once. Requests never wait on analytics: events are buffered and flushed after
the response, and `captureServerEventAfter` defers the reads some properties
need (the agent behind a key) until then. Without a PostHog key, nothing is
read or sent.

## Acquisition source

The first-run profile screen asks new accounts "How did you hear about minddy?"
once, as an optional question (MIN-1056). It appears only on `minddy.app`,
`www.minddy.app` and `preview.minddy.app`, a closed list in
`lib/acquisition-survey.ts`; never on a self-hosted instance, localhost, a
Vercel deployment or another subdomain. An answer sets the person properties
`acquisition_source` (one of the values in `ACQUISITION_SOURCES`) and, for
"Other", `acquisition_source_detail` (free text, at most 80 characters), with
`$set_once`. Like other person context, they reach PostHog only after the
analytics cookie is accepted. Break signups down by `acquisition_source` to
count accounts that came from an AI assistant (`ai`), which referrers miss.

The same answer is also stored with the account, whatever the cookie choice
(MIN-1093): the profile save writes `acquisition_source` and
`acquisition_source_detail` into the Supabase Auth user metadata, and never
replaces a first answer. It is deleted with the account and listed in the
privacy policy under account data. Support reads it through the exact account
lookup (`get_admin_account`, used by the admin users route and Numo's
`admin_find_account` and `admin_get_account` tools) as `acquisition`; the lookup
returns these two metadata keys and nothing else. Accounts that answered before
MIN-1093 have the answer in PostHog only, and only with consent.

## Enable anonymous server hashing

1. In the PostHog project matching `MINDDY_PUBLIC_POSTHOG_KEY`, open project
   settings, then **Web analytics**, and enable **Cookieless server hash mode**.
2. Set `MINDDY_PUBLIC_POSTHOG_COOKIELESS=1` in the Minddy runtime environment.
   Leave it empty for projects that do not accept cookieless events. This flag
   is not a build-time variable; restart/redeploy the instance to refresh it.
3. With an undecided cookie preference, reload and check that `$pageview` events
   arrive with `$cookieless_mode: true`. The browser must not store a persistent
   `ph_*` analytics identifier. Test a full reload rather than only SPA navigation.
4. Accept, then verify persistent identified events; decline, then verify that
   navigation, custom events and Web Vitals stop. Repeat from another open tab.
5. Keep Web Vitals enabled in the same project and inspect its `$web_vitals` feed.

Enable the hosted setting before the runtime flag: PostHog can discard hashed
events when the project does not accept them. The connected MCP app currently
lacks `project:write`, so it cannot activate that setting. No production runtime
change or deployment is implied by this code change. Operators must assess their
audience-measurement configuration against their own privacy requirements;
cookieless storage alone does not establish a legal exemption.

See [PostHog cookieless tracking](https://posthog.com/tutorials/cookieless-tracking)
and [SDK persistence](https://posthog.com/docs/libraries/js/persistence).

## Compare scopes consistently

Filter production traffic by `$host` (`www.minddy.app` / `minddy.app`). Use the
same date window, timezone and internal/test-user setting for comparisons.
Separate public marketing/legal routes from the signed-in app: the former
Vercel integration only covered marketing and legal layouts, while PostHog
covers the entire application. Public route prefixes currently include `/`,
`/pricing`, `/download`, `/changelog`, `/mcp`, `/self-hosting`, `/alternatives`, `/best`,
`/legal`, `/terms`, `/privacy` and `/cookies`. Custom boards and shared views are
another public surface and were not covered by the former Vercel layouts.
Include all localized equivalents from `lib/public-routes.ts` in public-only
comparisons; an English-only path filter undercounts localized marketing traffic.

Browser page titles and URL query strings/fragments are removed before sending
events, so private issue titles and authentication query values do not enter
pageview properties. Route paths and campaign attribution remain available.

Once the client removal is deployed, disable Vercel Web Analytics in the project
settings and verify any paid add-ons separately. Hosted history remains useful
for comparison; source removal does not cancel a subscription. The existing
PR prefetch/backstop polls and Numo/agent compact FAB behavior are unaffected.
