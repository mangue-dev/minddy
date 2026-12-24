---
{
  "id": "choose-an-instance",
  "locale": "en",
  "title": "Cloud and self-hosted instances",
  "shareHighlights": [
    {
      "text": "Cloud",
      "tone": "sky",
      "icon": "cloud"
    },
    {
      "text": "self-hosted",
      "tone": "sage",
      "icon": "server"
    }
  ],
  "summary": "Compare minddy Cloud and self-hosted minddy: who operates the service, where your data goes, what each one costs and which optional providers you configure.",
  "topic": "Get started",
  "type": "explanation",
  "audiences": [
    "member",
    "operator"
  ],
  "workflows": [
    "S07"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 9,
  "sourceRevision": 9,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-13",
  "compatibility": {
    "version": "0.60.0 (MIN-1242 release review)",
    "editions": [
      "Cloud",
      "self-hosted"
    ],
    "profiles": [
      "Cloud",
      "self-hosted"
    ],
    "evidence": [
      "docs/editions.md",
      "content/knowledge/open-source.md",
      "docs/self-hosting-distribution.md",
      "app/(marketing)/self-hosting/install/page.tsx",
      "lib/public-routes.ts",
      "desktop/src/local-installer.ts",
      "desktop/src/local-account.ts",
      "lib/managed-services.ts"
    ]
  },
  "review": {
    "revision": 9,
    "fact": "agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; no screenshot in scope; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (MIN-781 self-hosting from the desktop app: source review of components/desktop/server-choice.tsx, desktop/src/local-installer.ts and desktop/src/local-account.ts; the account paragraph and the next step now point local instances to the desktop app's built-in installer; no installation run, no screenshot recaptured, existing figures carried forward unchanged); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-860: #services sentence on AI for a self-hosted instance (personal keys or the instance AI), replacing the stale local AI endpoints claim, source audit against lib/managed-services.ts; no figure in scope); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:/root/min747 (en changed passages with catalog UI labels; retained-meaning self-review; agent review, not human acceptance); agent:claude-code (en MIN-781 changed passages on local instances from the desktop app, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-673 summary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-860 passages with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "installation",
    "transfer-between-instances",
    "architecture-and-data-flows",
    "first-project"
  ],
  "aliases": [
    "open-source"
  ],
  "tags": [
    "Choose Cloud or your own instance"
  ],
  "figures": [],
  "requiredFigures": []
}
---

## Choose an operating model {#choose-an-instance}

minddy Cloud and self-hosted minddy run the same public core. Choose Cloud if you want minddy to operate the application, database, Storage and scheduler. Choose self-hosting if you need to select the hosting location, providers or upgrade schedule and can operate those services yourself.

A Cloud account belongs to Cloud. On a self-hosted instance, create an account on that instance; a minddy Cloud account is not a prerequisite. A local instance installed by the desktop app creates that account for you. Check the address before signing in or inviting someone. Accounts and credentials do not become shared merely because two instances run minddy.


## Responsibilities and costs {#responsibilities}

| Responsibility | Cloud | Self-hosted |
| --- | --- | --- |
| Infrastructure, updates and incidents | minddy operates the service. | You maintain the hosts, TLS, monitoring and release upgrades. |
| Backups and recovery | minddy operates the Cloud service. | You preserve database data, Storage bytes, configuration and encryption keys, and rehearse restores. |
| Provider accounts | minddy owns the accounts for services it operates. | You choose and pay for infrastructure and optional providers. |
| Support | Cloud support terms apply. | Release tooling and best-effort community help cover reproducible core defects; infrastructure operation has no included SLA. |

For example, a team without database operations capacity can use Cloud. An operator with data residency requirements can choose self-hosting and review each enabled provider's data destinations. Running the application yourself does not make an external AI, email or Git provider local.

## Required and optional services {#services}

A supported self-hosted installation needs the application and Supabase with PostgreSQL, Auth, Storage and Realtime. PostgreSQL alone is insufficient. Use a tagged release and its compatibility matrix. Unpinned derivative Supabase stacks and self-managed GitHub Enterprise or GitLab adapters are outside the supported contract.

AI, email, Git, push notifications and analytics depend on configuration. Self-hosting does not require Stripe, PostHog, a minddy-managed AI key or a Cloud account. Missing optional configuration is reported rather than replaced silently with a provider. On a self-hosted instance, each person adds their own AI provider key, billed by that provider, unless the administrator shares one OpenRouter key with every account as the [instance AI](/docs/instance-configuration#instance-ai). minddy Cloud includes AI in its plans.

Review provider permissions and data terms before enabling an integration. Git connections may use the managed forge relay when you explicitly start the integration; operator-owned provider applications and relay opt-out are also available. Core feature access is not a separate reduced self-hosted tier.

## Source and next step {#next-step}

The canonical source is [`mangue-dev/minddy`](https://github.com/mangue-dev/minddy), under GNU AGPL v3.0 only. Keep the license and naming policy in mind for modified or hosted deployments. To run minddy on your own computer, use the desktop app: **Self-host minddy** › **Install on this computer** installs and starts a [local instance](/docs/install-locally#install-locally) for you. For a server, start with the [step-by-step self-hosting installer](/self-hosting/install). Use the [installation reference](/docs/installation) for technical details and additional checks. Before transferring existing work, check the [account-data transfer guide](/docs/transfer-between-instances): credentials and subscriptions are not transferred with account data.
