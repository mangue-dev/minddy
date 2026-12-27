---
{
  "id": "instance-configuration",
  "locale": "en",
  "title": "Instance configuration",
  "shareHighlights": [
    {
      "text": "configuration",
      "tone": "sky",
      "icon": "settings"
    }
  ],
  "summary": "Configure origins, secrets and optional providers, expose the intended network endpoints and keep scheduled jobs running.",
  "topic": "Operate an instance",
  "type": "guide",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H05",
    "H09",
    "H08"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 29,
  "sourceRevision": 29,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-27",
  "compatibility": {
    "version": "0.60.2 (release review)",
    "editions": [
      "self-hosted"
    ],
    "profiles": [
      "full",
      "managed",
      "source",
      "local"
    ],
    "evidence": [
      ".env.example",
      "docs/self-hosting.md",
      "lib/capabilities.ts",
      "docs/editions.md",
      "content/knowledge/self-hosting.md",
      "docs/self-hosting-distribution.md",
      "vercel.json",
      "deploy/self-hosted/Caddyfile.full",
      "deploy/self-hosted/compose.full.yml",
      "deploy/self-hosted/scheduler.mjs",
      "app/api/cron/issue-index/route.ts",
      "app/api/cron/smart-fill-reevaluation/route.ts",
      "app/api/cron/ai-instruction-proposals/route.ts",
      "app/api/cron/default-branch-commits/route.ts",
      "lib/scheduled-jobs.ts",
      "app/api/cron/schedule/route.ts",
      "lib/managed-services.ts",
      "lib/server/platform-api-key.ts",
      "lib/instance-variables.ts",
      "lib/forge-relay.ts",
      "lib/server/forge-relay/provisioning.ts",
      "lib/server/forge-relay/status.ts",
      "lib/instance-ai-providers.ts",
      "lib/server/instance-ai-key-check.ts",
      "lib/server/model-config.ts",
      "lib/capability-availability.ts",
      "components/capability-notice.tsx",
      "lib/server/capabilities.ts",
      "lib/web-push-config.ts",
      "lib/server/push/instance-vapid.ts",
      "lib/server/instance-storage-policy.ts",
      "lib/self-hosted-public-routes.ts",
      "lib/server/recommended-models-remote.ts",
      "lib/product-email-config.ts",
      "lib/server/product-email/config.ts",
      "app/api/cron/product-emails/route.ts",
      "deploy/self-hosted/Caddyfile",
      "deploy/self-hosted/compose.managed.yml",
      "app/api/cron/instance-alerts/route.ts"
    ]
  },
  "review": {
    "revision": 29,
    "fact": "agent:claude-code (MIN-1294: instance-alerts job in the job table, checked against lib/scheduled-jobs.ts; covered by unit tests on a simulated clock; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-654: MINDDY_TRUSTED_PROXIES and MINDDY_CLIENT_IP_HEADER paragraph of #proxy-network-and-jobs, checked against deploy/self-hosted/Caddyfile, deploy/self-hosted/Caddyfile.full, compose.full.yml, compose.managed.yml and .env.example; the default, a generic proxy and Cloudflare's header were exercised with the pinned Caddy image in a test container, spoofed headers included; agent review, not human acceptance); agent:claude-code (MIN-1217: PRODUCT_EMAIL_FROM sentence of #optional-providers and the /api/cron/product-emails row of the scheduled jobs table, checked against lib/product-email-config.ts, lib/server/product-email/config.ts, lib/instance-variables.ts, lib/scheduled-jobs.ts and vercel.json; covered by unit tests, not checked on a running server; no figure affected); agent:claude-code (MIN-1178 lot: #instance-ai features hidden when no provider runs their kind of model (MIN-1182) and the recommended models read with MINDDY_RECOMMENDED_MODELS_URL (MIN-1184), checked against lib/capabilities.ts, lib/shared-ai.ts, lib/server/recommended-models-remote.ts and lib/server/model-config.ts; covered by unit tests; no figure affected); agent:claude-code (MIN-1157 and MIN-1158: #capabilities sentences on the absent storage quota without billing and on the public site and sign-up terms an instance does not serve, checked against supabase/migrations/20270109200235_instance_storage_policy.sql, lib/server/instance-storage-policy.ts, a rolled-back probe of the quota functions on the preview database, lib/self-hosted-public-routes.ts, proxy.ts and components/auth/auth-chrome.tsx; covered by tests, not checked on a running self-hosted instance; no figure affected); agent:claude-code (MIN-856: #configure Web Push sentence rewritten for the instance's own VAPID pair, the subject defaulting to the HTTPS address, file priority, what the push services see and the apps a self-hosted instance cannot reach, checked against lib/web-push-config.ts, lib/server/push/instance-vapid.ts, lib/server/push/vapid.ts and lib/capabilities.ts; covered by unit tests, not checked on a real HTTPS server; no figure affected); agent:claude-code (MIN-852: #instance-ai rewritten for providers added in Administration → AI (the providers of account AI settings, keys checked and stored encrypted, OPENROUTER_API_KEY still read from the file), one provider per kind of model and the default choice, kinds a provider lacks, the decision model on OpenRouter only, removing a provider, calls priced from tokens; checked against lib/instance-ai-providers.ts, lib/server/instance-ai-credentials.ts, lib/server/model-config.ts, lib/model-catalog-capability.ts, app/api/admin/ai-providers/route.ts and messages/*.json; not checked on a running instance; no figure recaptured); agent:claude-code (MIN-854: #git-and-code rewritten around the default relay, what passes through minddy, your own app, the opt-out and instances out of reach of the internet, checked against lib/forge-relay.ts, lib/server/forge-relay/provisioning.ts, lib/server/forge-relay/status.ts, lib/server/forge-relay/fanout.ts, app/api/cron/default-branch-commits/route.ts and lib/instance-variables.ts; covered by tests, not exercised against a running relay; no figure affected); agent:claude-code (MIN-1149: a failed scheduled run is retried after 15 minutes, then at growing intervals, checked against lib/scheduled-jobs.ts isJobDue and its tests; not checked on a running server); agent:claude-code (MIN-865: scheduler asks /api/cron/schedule what is due and catches a missed pass up once, checked against deploy/self-hosted/scheduler.mjs, lib/scheduled-jobs.ts, app/api/cron/schedule/route.ts and their tests; not checked on a running server; diagram kept); agent:claude-code (MIN-1072: full-profile proxy sentence of the network section, checked against deploy/self-hosted/Caddyfile.full, deploy/self-hosted/database-proxy.mjs and the upstream self-hosted/v0.8.4 Envoy routes; rest of the article unchanged; no figure recaptured); agent:claude-code (MIN-1067: /api/cron/default-branch-commits row of the scheduled jobs table, checked against vercel.json, deploy/self-hosted/scheduler.mjs and app/api/cron/default-branch-commits/route.ts; rest of the article unchanged; no figure recaptured); agent:claude-code (MIN-988: weekly /api/cron/ai-instruction-proposals row of the scheduled jobs table, checked against vercel.json, deploy/self-hosted/scheduler.mjs and app/api/cron/ai-instruction-proposals/route.ts; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-860: new #instance-ai section (no shared AI by default, OPENROUTER_API_KEY shared with every account from the file or the Instance AI (optional) variable, no plan or per-account quota, Costs and Models tabs, credit limit at OpenRouter, anonymous calls excluded) and the #optional-providers paragraph, which also drops the stale local AI endpoint claim, source audit against lib/managed-services.ts, lib/capabilities.ts, lib/server/platform-api-key.ts, lib/instance-variables.ts, lib/admin-tabs.ts and messages/*.json; not checked on a running instance; no browser walkthrough; no figure recaptured); agent:claude-code (MIN-863: new #capability-absence section (what disappears without Git, a scheduler or application email, the notice on the Code review page, the capability_unavailable code), checked against lib/capability-availability.ts, lib/use-capability.ts, components/capability-notice.tsx, components/create-project-wizard.tsx, components/pull-requests/pull-requests-home.tsx, lib/server/routines.ts, lib/server/assistant/tools/reminders.ts, lib/server/mcp/tools.ts, lib/server/agent/pr-access.ts and messages/*.json; covered by tests, not walked through on a running instance; no figure affected); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (en MIN-1294 passages with catalog UI labels, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (en MIN-654 CDN paragraph; self-written and self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1217 PRODUCT_EMAIL_FROM sentence and scheduled job row, with catalog UI labels, in the locale's register and glossary; self-written and self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1178 passages with catalog UI labels, in the locale's register; self-written; agent review, not human acceptance); agent:claude-code (en MIN-1157 storage quota and MIN-1158 public site sentences, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-856 Web Push passage, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-852 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-854 #git-and-code passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1149 retry sentence, in the locale's register; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-865 passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1072 proxy sentence; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1067 table row, code only; agent review, not human acceptance); agent:claude-code (en changed passages written from the code and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-860 passages with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-863 passage written from the code with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-27"
  },
  "related": [
    "workspace-encryption",
    "authentication-and-email",
    "architecture-and-data-flows",
    "update-an-instance",
    "numo"
  ],
  "aliases": [
    "optional-providers",
    "proxy-network-and-jobs"
  ],
  "tags": [
    "Configure instance origins, secrets and capabilities",
    "Enable optional providers deliberately",
    "Expose public origins and run scheduled work"
  ],
  "figures": [
    {
      "id": "optional-providers-flow",
      "kind": "diagram",
      "src": "/documentation/en/optional-providers-flow.svg",
      "alt": "Diagram: Operator selects an optional capability. Complete credentials and provider conditions. Explicit outbound provider data path. Verify behavior and monitor usage costs.",
      "caption": "Enabling an optional service adds its own credentials, data destination and usage costs.",
      "revision": 29,
      "reviewed": true,
      "capturedAt": "2026-10-08",
      "viewport": [
        720,
        640
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "collection",
        "items": [
          {
            "title": "Operator selects an optional capability"
          },
          {
            "title": "Complete credentials and provider conditions"
          },
          {
            "title": "Explicit outbound provider data path"
          },
          {
            "title": "Verify behavior and monitor usage costs"
          }
        ]
      }
    },
    {
      "id": "proxy-network-and-jobs-flow",
      "kind": "diagram",
      "src": "/documentation/en/proxy-network-and-jobs-flow.svg",
      "alt": "Diagram: Public HTTPS reverse proxy. Application and public Supabase origins. Private database and internal ports. Authenticated scheduler; stopped in maintenance.",
      "caption": "Public access uses HTTPS while internal services stay private and scheduled jobs pause during maintenance.",
      "revision": 29,
      "reviewed": true,
      "capturedAt": "2026-10-08",
      "viewport": [
        720,
        640
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "collection",
        "items": [
          {
            "title": "Public HTTPS reverse proxy"
          },
          {
            "title": "Application and public Supabase origins"
          },
          {
            "title": "Private database and internal ports"
          },
          {
            "title": "Authenticated scheduler; stopped in maintenance"
          }
        ]
      }
    }
  ],
  "requiredFigures": [
    "optional-providers-flow",
    "proxy-network-and-jobs-flow"
  ]
}
---

Instance configuration sets public origins, secrets and the services available to users. Preserve existing credentials before changing the protected environment, configure each optional provider as a complete set, then verify network exposure and authenticated scheduled jobs.

## Configure instance origins, secrets and capabilities {#instance-configuration}

Set `MINDDY_PUBLIC_APP_URL` to one absolute origin with no path or trailing slash. Public deployments use HTTPS; trusted private IPv4 and `localhost` installations may use HTTP. Set `MINDDY_PUBLIC_SUPABASE_URL` and `MINDDY_PUBLIC_SUPABASE_ANON_KEY` to the same selected Supabase stack. These values reach the browser. `SUPABASE_SERVICE_ROLE_KEY` is server-only and required in production. Never put it in a public variable or client bundle. A database URL is a tooling connection and does not replace the API configuration.

### Preserve generated secrets {#secrets}

The installer writes missing `GIT_STATE_SECRET`, `GIT_TOKEN_ENCRYPTION_SECRET`, `AI_KEY_ENCRYPTION_SECRET`, `FEEDBACK_SSO_ENCRYPTION_SECRET`, `MINDDY_DATA_ROOT_KEY` and `CRON_SECRET`. The content root must contain exactly 64 hexadecimal characters. Keep it outside PostgreSQL with a protected recovery copy. Keep the entire environment mode `0600` and out of Git. Do not source the environment as shell code or print it. Retrying installation does not rotate secrets. Losing encryption secrets can make existing data unreadable; deliberate rotation requires the matching recovery procedure.

### Apply and check a change {#capabilities}

`MINDDY_PUBLIC_SITE_NAME` and `MINDDY_PUBLIC_CONTACT_EMAIL` identify your instance. `ADMIN_EMAILS` is a comma-separated administrator allowlist; privileged access also requires MFA. `MINDDY_PUBLISH_MODEL_CONFIG=1` publishes the instance’s AI model configuration at `/api/recommended-models` (see [recommended model configuration](/docs/recommended-models)); leave it empty unless other instances import or follow it. `MINDDY_CONFIG_OVERRIDES=1` lets administrators edit some variables from the admin dashboard, whose values then override this file ([edit the instance variables](/docs/instance-administration#instance-variables)); only the file can set it. `OAUTH_ISSUER` normally stays empty unless you intentionally advertise OAuth at another stable origin. Leave managed AI and billing disabled for self-hosting. Without billing, accounts have no storage quota: only the per-file limits and the server's disk limit uploads. The instance serves no page of minddy Cloud's site: its address opens sign-in, links to the pricing, terms or changelog open www.minddy.app, and sign-up asks no one to accept minddy's terms, so inform the people who sign up yourself. Enable optional services only with their complete required configuration. Restart or recreate the application after changing runtime public values; the OCI image needs no rebuild. Run the doctor to distinguish incomplete capabilities from core failures, then test generated account links and callbacks against the intended origin.

### What people see when a feature is off {#capability-absence}

When an optional capability is off or incomplete, minddy removes what depends on it rather than offering a control that fails. Without GitHub or GitLab, the project creation wizard skips its Git step and no new repository can be linked; repositories linked earlier keep their connection. Without a scheduler, routines and Numo reminders cannot be created, and a paused routine cannot be resumed. Without application email, invitations reach existing accounts through **Inbox** and everyone else through the invite link, and visitors to a feedback board cannot sign in with an email code.

The screen where the feature would be says why. On the **Code review** page without GitHub or GitLab, a member reads that the feature is not available on this instance and that an administrator can turn it on; an administrator also gets links to **Admin dashboard** → **Instance**, whose **Features** group names what is missing, and to this article. The API answers `503` with the code `capability_unavailable`, and Numo and MCP tools return the same code, so a client or an agent reports the feature as unavailable instead of retrying.

### Configure feedback and documentation reports {#product-feedback}

Set `MINDDY_FEEDBACK_KEY` to a feedback integration key to enable Share feedback in the app. For documentation reports, create a separate feedback integration in the receiving project, select the Documentation objective as its default, and store its key as `MINDDY_DOCUMENTATION_FEEDBACK_KEY`. Both keys stay on the server. Submissions use `/api/v1/feedback` on the origin set by `MINDDY_PUBLIC_APP_URL`. Restart the application after changing these values.

Report an error on an article requires a signed-in account. After signing in, the reader returns to the same article with the Share feedback dialog open. The title and description start empty. After submission, the server appends the article ID, language, revision and public URL to the report; those details are not editable form fields. The documentation integration automatically links the report to its selected objective. Without `MINDDY_DOCUMENTATION_FEEDBACK_KEY`, the report button is disabled with an explanation.

## Enable optional providers deliberately {#optional-providers}

The core needs no Stripe, PostHog, Cloud account or minddy-managed AI key. External services add their own costs, permissions and data destinations. Review those terms before enabling them. Capability diagnostics report missing values rather than inventing a fallback provider. Leave `MINDDY_MANAGED_AI` and `MINDDY_MANAGED_BILLING` off: they serve minddy Cloud's plans. For AI, see [share an instance AI](#instance-ai).


![Diagram: Operator selects an optional capability. Complete credentials and provider conditions. Explicit outbound provider data path. Verify behavior and monitor usage costs.](/documentation/en/optional-providers-flow.svg)

### Configure complete provider sets {#configure}

Application email needs `EMAIL_PROVIDER=resend`, `RESEND_API_KEY`, `FEEDBACK_EMAIL_FROM` and `INVITATION_EMAIL_FROM`. The getting-started emails, usage alerts and announcements of [Choose the emails you get](/docs/notifications-and-inbox#product-emails) also need `PRODUCT_EMAIL_FROM`; without it the instance sends none of them, and account settings hide their switches. `console` is refused in production; Auth SMTP remains separate. Web Push needs no variable on a self-hosted instance served over HTTPS: without `MINDDY_PUBLIC_VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY`, the instance creates its own pair when it first starts and keeps it in its database, and `VAPID_SUBJECT` defaults to the instance's address. A pair set in the file wins; set both halves or neither. Existing subscriptions depend on the pair in use. Browsers then receive notifications straight from the instance, through their vendor's push service, which sees the instance's address and the size of each message but not its content; devices need internet access to reach that service. The iOS, macOS and Windows apps cannot receive push notifications from a self-hosted instance. See [Check push notifications](/docs/instance-administration#push). Analytics needs a complete PostHog key/host pair; error tracking additionally needs `MINDDY_PUBLIC_ERROR_TRACKING=1`. The guided installer offers `application-email` and `web-push` and leaves external credentials for you to provide. Do not use minddy sender identities or native release credentials on a third-party instance.

### Share an instance AI {#instance-ai}

A self-hosted instance has no shared AI by default. Each person adds their own provider key in **Account settings** → **AI**, and an account without one has no AI features. Installation needs no AI key.

To give every account AI, add one or more providers in the **AI** tab of the admin dashboard, under **Providers** ([add the providers](/docs/instance-administration#ai-providers)). It offers the same providers as account AI settings: OpenRouter, OpenAI, Anthropic, Google (Gemini), OpenCode Go, OpenCode Zen and any OpenAI-compatible endpoint. The provider checks each key before it is saved, the key is stored encrypted, and it applies within a minute, without a restart. An OpenRouter key can also be set in `OPENROUTER_API_KEY` in the environment file; restart the application after editing it. Every account then finds **Instance AI** in its [AI settings](/docs/ai-settings-and-usage#ai-keys-and-models), and can still add its own keys and choose a provider for each usage.

Calls go to each provider exactly as they do with a member's own key for that provider. The same tab chooses one provider for the language models, one for embeddings and one for speech to text, then their models ([choose the models](/docs/instance-administration#models)). Until you choose, each kind runs on OpenRouter when the instance has it, otherwise on the first provider that offers that kind of model. Some providers lack a kind: Anthropic has no embedding or speech-to-text model, for example. With Anthropic alone, dictation, search by meaning and **Index issues** are hidden for accounts without a key of their own for that kind. The decision model runs only through OpenRouter: without it, decisions go to the **Simple tasks** language model.

A model you do not choose follows minddy's [recommended configuration](/docs/recommended-models), which the instance reads from minddy Cloud at most every six hours, with an anonymous request that sends nothing about the instance. It is the only request a self-hosted instance makes to minddy on its own. Set `MINDDY_RECOMMENDED_MODELS_URL=off` to stop it: the models built into minddy then apply. Point it to another instance's `/api/recommended-models` to follow that instance instead. When a provider is removed, the kinds that ran on it move to another provider with its default models, and the **AI** tab says so on each card.

You pay each provider for what every account uses. By default no account has a cap: to set one, give accounts a plan under **Usage plans** in the **Costs** tab ([cap accounts](/docs/instance-administration#usage-plans)). Follow the spending in the same tab and set a credit limit on each key at its provider to cap the total. Only OpenRouter returns the price of each call, so the **Costs** tab prices the other providers' calls from their tokens, and a model OpenRouter does not list has an unknown price. Anonymous calls (the landing page's dictation demo and FAQ answers) never use these keys. Removing every provider turns the instance AI off; accounts without their own key then lose their AI features.

### Connect Git and code execution {#git-and-code}

GitHub.com and GitLab.com are supported; Enterprise Server and self-managed GitLab are not supported by these adapters.

Without an app of your own, GitHub and GitLab connect through minddy's relay, which uses minddy's GitHub App and GitLab application; no variable is needed. The instance registers with the relay at the first connection, or when you click **Register now** under **Git** in the **Instance** tab of the [admin dashboard](/docs/instance-administration#git), which also shows why a registration failed. Through the relay, minddy receives the instance's ID and host name, issues short-lived access tokens, handles the sign-ins to GitHub and GitLab (GitLab's refresh token passes through it), forwards the events of linked repositories and keeps the list of linked repositories. Tickets, pages, comments and the rest of the projects' content stay on the instance.

To use your own app instead, create a GitHub App or a GitLab OAuth application and set its variables (`GITHUB_APP_*`, `GITLAB_OAUTH_*`): new connections to that forge then skip the relay. To turn the relay off, run the installer with `--no-forge-relay` or set `MINDDY_FORGE_RELAY=0`; with `MINDDY_CONFIG_OVERRIDES=1`, the **minddy's relay** switch under **Git** does the same. Connections made through the relay keep using it until they are reconnected, even once your own app is set up. Turning the relay off stops them until you reconnect them through your own app. The relay forwards events only to an address reachable from the internet: on a local instance or a private network address, pull requests refresh when you open them and default-branch commits every 15 minutes, but synced issues and Numo mentions made on the forge do not arrive.

Numo does not run code, so the reference server needs no code runner or sandbox, and no service receives the Docker socket. Settings left by an earlier release, such as `AGENT_EXECUTION_BACKEND`, `AGENT_RUNNER_URL`, `AGENT_RUNNER_SECRET`, `AGENT_CONTROL_ORIGIN` and the Vercel Sandbox credentials, are ignored; remove them from the protected environment.

## Expose public origins and run scheduled work {#proxy-network-and-jobs}

Public installations require a TLS reverse proxy and HTTP-to-HTTPS redirect. Application origin, Supabase public origin, Auth redirects, OAuth callbacks and forwarded headers must agree. Keep PostgreSQL, Studio and internal service ports off the Internet. The full profile's proxy forwards only the Supabase APIs (`/auth/v1`, `/rest/v1`, `/realtime/v1`, `/storage/v1`, `/functions/v1`, `/graphql/v1`) and answers 404 elsewhere; open Studio through an SSH tunnel to `127.0.0.1:8001` on the server. Full-profile application requests use internal `http://api-gw:8000` while browsers and generated links retain the public Supabase origin. Private HTTP requires `localhost` or trusted private IPv4 and no router port forwarding.

Behind a CDN or another reverse proxy, tell the reference profile's Caddy which connections come from it: set `MINDDY_TRUSTED_PROXIES` to its address ranges, separated by spaces, and `MINDDY_CLIENT_IP_HEADER` to the header that carries the visitor's address. For Cloudflare, use the ranges it publishes and `CF-Connecting-IP`. Caddy then passes the visitor's address to minddy, which counts its rate limits per address, and to Supabase; on any other connection it ignores that header. Without these variables, all visitors behind the proxy share its address, and with it the same limits.


![Diagram: Public HTTPS reverse proxy. Application and public Supabase origins. Private database and internal ports. Authenticated scheduler; stopped in maintenance.](/documentation/en/proxy-network-and-jobs-flow.svg)

### Provide authenticated scheduling {#schedules}

Reference Compose profiles start their scheduler and generate `CRON_SECRET`. Custom source deployments must run an equivalent HTTP scheduler. Every cron request sends `Authorization: Bearer <CRON_SECRET>`; empty or mismatched secrets return 401. Never log the header. The schedules below are UTC and belong to this release. Use the schedule set belonging to the deployed release, because these paths can change with the application.

The reference scheduler holds no list of its own. Every minute it asks `/api/cron/schedule` which jobs are due, calls each one, and reports the run back to the app. A job is due when its latest scheduled time is later than its last recorded run, so a pass missed while the server or the scheduler was stopped runs once when it starts again, never once per missed occurrence. A run that failed is tried again 15 minutes later, then at growing intervals, until it succeeds or the next scheduled time comes. A custom scheduler that calls the table below at each minute still works, but it catches nothing up and leaves **Scheduled jobs** empty in the admin dashboard. To get both, run `deploy/self-hosted/scheduler.mjs` from the release with `CRON_SECRET` and `MINDDY_SCHEDULER_URL`.


Compared with the v0.11.0 scheduler, this release adds `numo-turns`, `forge-relay-maintenance`, `page-materialization`, `issue-index` and `smart-fill-reevaluation`, and no longer calls `/api/cron/agent-drain` or `/api/cron/automations`, which were removed with Numo's code work and project automations. A custom scheduler copied from v0.11.0 must be updated to this table.

| Endpoint | Schedule (UTC) |
| --- | --- |
| `/api/cron/feedback-analysis` | `0 * * * *` |
| `/api/cron/numo-turns` | `* * * * *` |
| `/api/cron/forge-relay-deliveries` | `* * * * *` |
| `/api/cron/forge-relay-maintenance` | `35 * * * *` |
| `/api/cron/page-materialization` | `* * * * *` |
| `/api/cron/smart-assign` | `*/5 * * * *` |
| `/api/cron/smart-fill-reevaluation` | `* * * * *` |
| `/api/cron/issue-index` | `25 * * * *` |
| `/api/cron/default-branch-commits` | `*/15 * * * *` |
| `/api/cron/routines` | `*/5 * * * *` |
| `/api/cron/instance-alerts` | `*/5 * * * *` |
| `/api/cron/billing-sync` | `15 * * * *` |
| `/api/cron/fx-rate` | `30 15 * * *` |
| `/api/cron/encryption-maintenance` | `47 * * * *` |
| `/api/cron/data-retention` | `45 3 * * *` |
| `/api/cron/ai-instruction-proposals` | `20 4 * * 1` |
| `/api/cron/product-emails` | `7,22,37,52 * * * *` |

### Stop jobs during maintenance {#maintenance}

Stop the scheduler, application, workers and public Supabase access before backup or migration. Stopping only the web app still allows direct API writes. Run maintenance checks while jobs and public ingress remain closed, then reopen after database, Auth, Storage and application checks pass. Diagnose idle jobs by checking scheduler state, canonical origin and secret privately. Routines and Numo's reminders require a running server scheduler; no desktop app needs to stay online.
