---
{
  "id": "git",
  "locale": "en",
  "title": "Git repositories and issue sync",
  "shareHighlights": [
    {
      "text": "Git",
      "tone": "sky",
      "icon": "git"
    },
    {
      "text": "issue",
      "tone": "butter",
      "icon": "issue"
    }
  ],
  "summary": "Connect a personal Git account to minddy, let the project owner link a repository, and synchronize its issues with the Git provider.",
  "topic": "Numo and integrations",
  "type": "guide",
  "audiences": [
    "owner",
    "member",
    "integrator"
  ],
  "workflows": [
    "N10",
    "N11"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 11,
  "sourceRevision": 11,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-30",
  "compatibility": {
    "version": "0.60.2 (release review)",
    "editions": [
      "Cloud",
      "self-hosted"
    ],
    "profiles": [
      "web",
      "mobile",
      "desktop"
    ],
    "evidence": [
      "components/settings/pr-security-setting.tsx",
      "lib/server/git/project-repository.ts",
      "content/knowledge/integrations.md",
      "components/settings/account-git-connections-section.tsx",
      "components/settings/project-git-section.tsx",
      "components/pull-requests/pull-requests-home.tsx",
      "components/git/git-connect-wizard.tsx",
      "docs/managed-forge-relay-plan.md",
      "docs/github-issue-sync.md"
    ]
  },
  "review": {
    "revision": 11,
    "fact": "agent:claude-code (MIN-1337: a project links several repositories, each with its own synchronization and unlink button; checked against components/settings/project-git-section.tsx and components/git/git-connect-wizard.tsx; covered by tests; forge-issue-sync-workflow recaptured on 2026-12-30 from a local candidate with response-only demonstration data and inspected; agent review, not human acceptance); agent:claude-code (MIN-1329: the security scan and its switch in the Git tab; checked against components/settings/pr-security-setting.tsx; covered by unit tests; agent review, not human acceptance); agent:claude-code (MIN-1309: linking a repository through Numo or an agent, checked against lib/server/git/project-repository.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1106: connecting a GitHub App installation now requires admin access to one of its repositories, added to #recovery, checked against lib/server/git/github-user-auth.ts githubUserCanAccessInstallation and its tests; not exercised against GitHub; no figure affected); agent:claude-code (MIN-1091: paragraph on linking a repository from Code review added to #git-accounts-and-repositories and the link steps of the project settings updated for the shared wizard, written from components/pull-requests/pull-requests-home.tsx and components/git/git-connect-wizard.tsx; quoted labels checked against messages/*.json; covered by tests, no browser walkthrough; no figure affected; rest of the article unchanged); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, no correction needed; no screenshot in scope; 1 screenshot(s) without a current capture script keep their earlier capture and evidence; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review, MIN-794: source audit of the article against the v0.20.0..0.30.0 delta of its evidence files, no correction needed; 1 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (en MIN-1337 passages written in English from the code and the catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1329 passage written in English from the code and the catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1309 passages self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1091 paragraph written from the code and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:/root/min747 (en changed passages with catalog UI labels; retained-meaning self-review; agent review, not human acceptance); agent:claude-code (en manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-673 summary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "api-and-webhooks",
    "repository-skills",
    "code-work"
  ],
  "aliases": [
    "git-accounts-and-repositories",
    "integrations",
    "forge-issue-sync"
  ],
  "tags": [
    "Connect Git and link a project repository",
    "Synchronize linked forge issues"
  ],
  "figures": [
    {
      "id": "git-accounts-and-repositories-workflow",
      "kind": "diagram",
      "src": "/documentation/en/git-connection-flow.svg",
      "alt": "A personal account connection and a project repository link are separate steps.",
      "caption": "Authorize the account first, then link a repository as the project owner.",
      "revision": 11,
      "reviewed": true,
      "capturedAt": "2026-10-09",
      "viewport": [
        720,
        580
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "sequence",
        "title": "Connect an account, then link a repository",
        "items": [
          {
            "title": "Personal Git account",
            "detail": "Authorize GitHub or GitLab for the repositories you need."
          },
          {
            "title": "Project owner",
            "detail": "Choose an available repository in the project’s Git settings."
          },
          {
            "title": "Linked repository",
            "detail": "Aurora → aurora/web. Issue synchronization is a separate choice."
          }
        ]
      }
    },
    {
      "id": "forge-issue-sync-mapping",
      "kind": "diagram",
      "src": "/documentation/en/forge-issue-sync-mapping.svg",
      "alt": "GitHub sync flow through owner setup, incoming-event checks, import and state mirroring.",
      "caption": "GitHub events preserve newer edits and avoid duplicate deliveries. GitLab field mappings need their own verification.",
      "revision": 11,
      "reviewed": true,
      "capturedAt": "2026-10-08",
      "viewport": [
        1100,
        720
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "sequence",
        "title": "GitHub issue synchronization",
        "items": [
          {
            "title": "Owner setup",
            "detail": "Link repository, grant Issues read/write and enable issue synchronization."
          },
          {
            "title": "Incoming events",
            "detail": "Deduplicate delivery IDs; reject payloads older than newer local edits."
          },
          {
            "title": "Import and mapping",
            "detail": "Imported issues enter triage. Title/body become title/description; labels supply categories and recognized priority/effort."
          },
          {
            "title": "State mirroring",
            "detail": "Open and closed states mirror in both directions. Compare timestamps when changes compete."
          }
        ],
        "note": "Comments retain remote identity; repeated comments do not duplicate. GitLab field mappings may differ."
      }
    },
    {
      "id": "forge-issue-sync-workflow",
      "kind": "screenshot",
      "src": "/documentation/en/forge-issue-sync-workflow.webp",
      "alt": "Linked demonstration GitHub repository with issue synchronization off and the security scan of pull requests on.",
      "caption": "The demonstration repository is linked to GitHub. Issue synchronization is still off; inspect scope and existing backlog before enabling it. This capture does not prove a synchronized import.",
      "revision": 11,
      "reviewed": true,
      "capturedAt": "2026-12-30",
      "viewport": [
        948,
        288
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "git-accounts-and-repositories-workflow",
    "forge-issue-sync-workflow",
    "forge-issue-sync-mapping"
  ]
}
---

Connecting a personal Git account, linking project repositories and synchronizing forge issues are separate actions. Authorize the account first; the project owner then chooses the repositories and can enable synchronization with the required provider permissions.

## Connect Git and link a project repository {#git-accounts-and-repositories}

In account Git settings, connect GitHub or GitLab and complete the browser authorization. Grant access only to the repositories needed. In desktop, follow the browser return to the app. The account connection can be reused across projects; it does not automatically link every repository.

The project owner opens project settings' Git section and selects **Link a repository**: choose GitHub or GitLab, then an available repository, and confirm with **Link repository**. Check its provider, full repository name and displayed acting account. Only the owner can link or unlink a repository. Linking enables repository context, pull request tracking and repository skills; issue synchronization is a separate switch. Pull requests are also [scanned for security risks](/docs/code-work#security-scan) from then on; **Scan pull requests for security risks**, on the same tab, turns this off for all the project's repositories.

A project can link several repositories, from GitHub and GitLab together. Select **Link a repository** again to add another one: the picker marks those already linked with **Linked**. Each repository keeps its own issue synchronization and its own **Unlink** button, and unlinking one leaves the others in place. **Code review** gathers the pull requests of all of them, and Numo reads the skills of all of them.

The owner can also link a repository from **Code review**: while no pull request is open there, **Link a repository** opens the same steps, starting with the projects they own. Choose the project, the provider, then the repository. A first connection to GitHub or GitLab still goes through the provider's authorization and returns to the project's Git settings.

Once an account is connected, you can also ask Numo, or an agent connected to the [minddy MCP](/docs/minddy-mcp), to link or unlink the repositories of a project you own. They choose among the repositories your connected accounts give access to and can't connect an account for you.

![A personal account connection and a project repository link are separate steps.](/documentation/en/git-connection-flow.svg)

### Missing repositories or expired access {#recovery}

If the picker is empty, check provider permissions and that the intended organization or repository is authorized. Reconnect an expired account rather than entering tokens in issue text. Unlinking requires owner permission; inspect the confirmation before proceeding. Connecting a GitHub App installation to your account requires admin access to at least one of its repositories; otherwise, ask whoever installed the app to connect it.

Self-hosted installations can use a configured managed relay or operator-owned provider apps. A relay connection is started explicitly; it does not make the forge local. Availability depends on instance configuration. Check the operator's provider and relay policy before authorizing access.


## Synchronize linked forge issues {#forge-issue-sync}

As project owner, open project settings' Git section after linking the repository. When the project links several repositories, each has its own switch. Enable issue synchronization only with the required provider write access. Imported forge issues enter triage. Confirm the reported backfill and inspect a known remote issue, its title, description and state before relying on synchronization.

Open and closed states mirror in both directions. For GitHub, title and body map to title and description; labels supply categories and recognized priority or effort; the first linked assignee is used, and milestone due date supplies the due date. Comments retain remote author, identity, URL and timestamps. Blocking relations require both issues in the same imported project. Original attachment URLs remain; uploaded bytes and GitHub project fields have no native equivalent.

### Permissions, conflicts and disablement {#forge-issue-sync-recovery}

GitHub App synchronization needs Issues read/write and Issues, Issue comments and Issue dependencies subscriptions. Existing installations must accept new permissions. These GitHub mappings are not a guarantee for every GitLab field.

Older timestamped GitHub payloads cannot overwrite newer local edits. Repeated delivery IDs and remote comment identities prevent duplicate delivery effects. Compare remote and local timestamps when diagnosing conflicts; inspect provider events and operator logs for missed backfills. Turn off synchronization in the same owner-only setting to stop the configured sync; inspect existing imported work separately.

![GitHub sync flow through owner setup, incoming-event checks, import and state mirroring.](/documentation/en/forge-issue-sync-mapping.svg)

![Linked demonstration GitHub repository with issue synchronization off and the security scan of pull requests on.](/documentation/en/forge-issue-sync-workflow.webp)
