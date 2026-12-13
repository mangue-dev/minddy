# Minddy Cloud and self-hosted

## The promise

Minddy Cloud is the hosted, operated option from Minddy. Self-hosted minddy is
the same public AGPL-3.0-only core running on infrastructure you choose. It
does not need a Minddy account, Stripe, PostHog, or any Minddy-managed provider.

There is no reduced self-hosted edition and no private module required for
normal use. The choice is about who operates the service, holds provider
accounts, performs backups and upgrades, and supplies support—not about which
product features a person is allowed to use.

## Which should I choose?

Choose **Minddy Cloud** when you want Minddy to run the application and its
operational dependencies for you. It is the right fit when a managed service,
Cloud billing, and product support matter more than controlling the hosting
stack.

Choose **self-hosted** when you need to control the hosting location, data
destinations, provider accounts, or upgrade schedule, and can take on the
operational work. A single developer can run it locally; a team can operate a
documented server installation.

Examples:

- A small product team that does not want to operate databases or backups uses
  Minddy Cloud.
- A company with residency requirements runs self-hosted minddy and selects its
  own Supabase, storage, email, analytics, AI, and Git providers.
- An individual developer runs the local self-hosted route with no public
  domain, Minddy account, or optional integration.

## Responsibility and data matrix

| Question | Minddy Cloud | Self-hosted |
| --- | --- | --- |
| Who is it for? | Teams that want a service operated by Minddy. | Operators who want infrastructure and provider control. |
| Is the product different? | No. It runs the public core. | No. It runs the same public core and release artifacts. |
| Who runs the app, database, Storage, and scheduler? | Minddy. | The operator, using the supported deployment paths. |
| Who owns the provider accounts? | Minddy for services it operates. | The operator chooses and owns every configured provider account. |
| Where does instance data go? | To the services configured and operated for Minddy Cloud. | It stays in operator-selected infrastructure unless the operator explicitly enables an integration. |
| Is a Minddy account required? | Yes, to use Cloud. | No. |
| Is Stripe required? | Only for Minddy Cloud subscriptions. | No. |
| Is PostHog required? | Minddy Cloud may configure it for its service. | No. It is off unless the operator configures an endpoint. |
| Are AI, email, Git, push, analytics, or managed services required? | Cloud can operate selected services. | No. Each is optional and disabled until configured. BYOK and local AI endpoints are supported choices. |
| Who creates backups and runs restores? | Minddy, as part of operating Cloud. | The operator: database, Storage, configuration, retention, and restore drills. |
| Who applies updates and handles incidents? | Minddy. | The operator follows the versioned upgrade and operations runbooks. |
| What support is included? | The Cloud support terms apply. | Release tooling and best-effort community help for reproducible core defects; no SLA or infrastructure operation. |
| What does it cost? | Cloud subscription and any applicable service usage. | The operator pays its infrastructure and optional providers. |

## Self-hosted data flows

With only required configuration, a self-hosted instance communicates with its
operator-selected application host and Supabase stack. It does not call Minddy
Cloud, Stripe, PostHog, OpenRouter, or any other managed provider by default.
Optional capabilities make their own outbound calls only after the operator
enables or connects them. GitHub and GitLab may use the managed forge relay as
their connection channel when an operator explicitly starts that integration;
operator-owned provider apps and the explicit relay opt-out remain available.

Links from the app to the manual are the one place a self-hosted interface
points at minddy.app: the help menu, the command palette and the help links in
settings open the official manual on `https://www.minddy.app`, in the reader's
language and in a new tab. An instance's own copy is frozen at its release, or
absent from its profile. Following the link is the person's own navigation; the
instance's server makes no request to Minddy Cloud and the page loads nothing
from it. `documentationHref` in `lib/documentation-core.mjs` builds these links
and keeps them relative on Minddy Cloud.

A self-hosted instance serves none of minddy Cloud's public site either
(MIN-1158): its landing, pricing, legal texts, changelog and comparison pages
present minddy Cloud and bind minddy, not the operator. The proxy sends the
instance's root to `/home` (sign-in for a visitor) and every other page of
`lib/public-routes.ts`, text versions included, to the same path on
`https://www.minddy.app` (`lib/self-hosted-public-routes.ts`); the sitemap
lists only the documentation. The sign-up form no longer asks to accept
minddy's terms and privacy policy there: the operator is the controller and
gives its own information to the people who sign up.

This includes AI, email, GitHub/GitLab, web push, analytics, and any external
object storage. A self-hosted operator should review each provider's data terms
before enabling it. The configuration and doctor commands report incomplete
optional capabilities instead of selecting a fallback provider.

## Supported self-hosted operation

To install minddy, start with the
[step-by-step self-hosting installer](https://www.minddy.app/self-hosting/install).
Use the [installation reference](self-hosting.md) for technical details and
additional checks.

The two supported paths, release compatibility, upgrade guarantees, and
operator responsibilities are in the
[self-hosted distribution contract](self-hosting-distribution.md). The quick
summary is:

- use the tagged source or official image from
  [`mangue-dev/minddy`](https://github.com/mangue-dev/minddy);
- run a Next.js application and a Supabase stack that provides Postgres, Auth,
  Storage, and Realtime;
- use the documented compatibility matrix and verification commands;
- maintain TLS, secrets, host patching, monitoring, backups, restore tests, and
  upgrades for a shared deployment.

The core intentionally does not support PostgreSQL alone, unpinned derivative
Supabase stacks, or self-managed GitHub Enterprise/GitLab adapters. Those are
compatibility limits, not feature gates.

## Managed capabilities are explicit opt-ins

`MINDDY_MANAGED_BILLING=1` enables Stripe integration only when its complete
configuration is present. `MINDDY_MANAGED_AI=1` authorizes the Cloud-managed
OpenRouter platform key only when it is configured. `MINDDY_EDITION=cloud`
selects Cloud-managed billing and AI; it never activates code execution by
itself. A hostname, Vercel deployment, branch name, customer ID, or environment
key cannot silently switch an installation to Cloud or enable a provider.

On Minddy Cloud, managed AI does not spend through that single key.
`OPENROUTER_MANAGEMENT_KEY` (an OpenRouter management key; the former
`OPENROUTER_PROVISIONING_KEY` name is still read) issues one API key per billed
account, capped at the usage its plan still includes, and one daily-capped key
for the anonymous dictation demo and FAQ answers. OpenRouter then refuses an
account's calls at its cap even when Minddy's own pre-flight check misses them.
Minddy re-caps each key when the usage window or the plan changes, and deletes
keys it no longer uses. Key names carry the Supabase project they belong to, so
environments that share the OpenRouter account (preview and production) never
delete each other's keys. When billing is enabled, the management key is
required: without it, billed AI calls fail rather than fall back to the
uncapped shared key, and the capability catalog reports managed AI as
incomplete. `OPENROUTER_API_KEY` remains for model catalog reads. Self-hosted
instances need none of this.

## Instance AI on self-hosted instances

A self-hosted instance has no shared AI by default: each account adds its own
provider key in Settings → AI, and an account without one has no AI feature
(MIN-851). An administrator may share providers with every account: the
instance AI (MIN-860). Administration → AI adds them, from the same provider
registry as Settings → AI (`lib/agent-providers.ts`, MIN-852), and the
`OPENROUTER_API_KEY` of the environment file still counts as OpenRouter. It
is offered to every account as the shared provider, next to the account's own
keys; the AI tab picks one provider for the language models, one for
embeddings and one for speech to text, then their models, and the Costs tab
tracks its spending.

The provider keys are `app_config` rows `instance_ai_provider:<provider>`,
encrypted with the personal-key codec (`AI_KEY_ENCRYPTION_SECRET`).
`lib/server/instance-ai-credentials.ts` loads them at startup, reloads them
every minute (at once in the process that wrote them), and publishes the
provider ids in `MINDDY_INSTANCE_AI_PROVIDERS` for the synchronous readers of
`lib/managed-services.ts` and `lib/capabilities.ts`. A platform call builds
the same `ResolvedAiRuntime` as a personal-key call for that provider, so it
goes through the same provider client; only the key's source differs. Calls
of providers that return no price are priced from their tokens with the
OpenRouter catalog (`lib/server/ai-cost-estimate.ts`).

The instance AI reuses the shared provider of the code (`SHARED_AI_PROVIDER`,
stored as `"minddy"`), but never Minddy Cloud's plan semantics:
`resolveManagedServices` reports it as `sharedAi: "instance"` while `ai`, the
flag every budget check reads, stays off. It has no Stripe billing; an
administrator may cap accounts with usage plans (MIN-864,
`lib/server/usage.ts`), and calls that bill no account (the public dictation demo, FAQ answers) never
spend its keys. Only Minddy Cloud's included AI is named "minddy Cloud" in the
interface; the capability catalog reports it as `managedAi` and the instance
AI as `instanceAi`.

PostHog needs a complete browser or server pair, with a separate opt-in for
server-hashed anonymous visitors. `EMAIL_PROVIDER=resend` needs the operator's
sender configuration. The executable catalog in `lib/capabilities.ts` classifies each
capability and reports missing configuration.

CI tests the minimal self-hosted, BYOK, Cloud, partial-configuration, and
implicit-identifier scenarios without real provider credentials. The scenarios
run sequentially on the existing checks runner so checkout, Node setup, and
dependency installation are paid only once. See `test/fixtures/editions/` and
`lib/server/editions.integration.test.ts`.

## Distribution boundary

Everything required to install, administer, use, export, and scale the core is
in this AGPL repository. Cloud hosting, support, billing, fleet supervision,
and any future commercial commitments are operated services rather than a
separate product edition. See [the licensing policy](licensing.md).
