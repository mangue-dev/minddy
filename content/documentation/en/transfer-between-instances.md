---
{
  "id": "transfer-between-instances",
  "locale": "en",
  "title": "Account data transfers",
  "shareHighlights": [
    {
      "text": "transfers",
      "tone": "sky",
      "icon": "share"
    }
  ],
  "summary": "Move your account data between minddy instances: export a private JSON file, import it additively, then review conflicts and reconnect services.",
  "topic": "Account and apps",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "A07"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 12,
  "sourceRevision": 12,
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
      "content/knowledge/settings-and-data.md",
      "components/settings/account-data-section.tsx",
      "lib/server/account-import.ts",
      "components/settings/account-settings-page.tsx",
      "lib/account-transfer.ts"
    ]
  },
  "review": {
    "revision": 12,
    "fact": "agent:claude-code (MIN-1277: secrets stay out of the export, checked against lib/server/account-export.ts; figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1284: project workflows are exported but not brought back by import, checked against lib/account-transfer.ts; existing figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1354: the export no longer holds home briefs; checked against lib/account-data-manifest.ts; no figure affected; agent review, not human acceptance); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; 2 screenshot(s) recaptured on 2026-10-20 from the local candidate and inspected; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review, MIN-794: source audit of the article against the v0.20.0..0.30.0 delta of its evidence files, no correction needed; 2 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (en MIN-1277 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1284 passage self-written in English; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1354 passages written in English with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:/root/min747 (en changed passages with catalog UI labels; retained-meaning self-review; agent review, not human acceptance); agent:claude-code (en manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-673 summary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "choose-an-instance",
    "backups-and-restoration"
  ],
  "aliases": [],
  "tags": [
    "Transfer account data to another instance"
  ],
  "figures": [
    {
      "id": "transfer-between-instances-workflow",
      "kind": "screenshot",
      "src": "/documentation/en/transfer-between-instances-workflow.webp",
      "alt": "Data transfer settings with the import-file button.",
      "caption": "Choose the intact JSON export from the source account; review the import result before closing.",
      "revision": 12,
      "reviewed": true,
      "capturedAt": "2026-12-18",
      "viewport": [
        948,
        146
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "transfer-between-instances-export-workflow",
      "kind": "screenshot",
      "src": "/documentation/en/transfer-between-instances-export-workflow.webp",
      "alt": "Account export control.",
      "caption": "Account export control. The export excludes keys and tokens; this capture shows the control before a download.",
      "revision": 12,
      "reviewed": true,
      "capturedAt": "2026-12-18",
      "viewport": [
        948,
        146
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "transfer-between-instances-workflow",
    "transfer-between-instances-export-workflow"
  ]
}
---

## Export and import {#transfer-between-instances}

Sign in to the source instance and open the **Privacy & data** tab of account settings. Choose **Download my data** and store the JSON file privately: it contains account and project content, including file bytes. Create or sign in to your account on the destination instance, check its address, open the same tab and choose **Import a transfer file**. Select the unmodified export file and wait for the result before closing the page.

Import adds data rather than replacing the destination. IDs are retained when safely reusable; conflicts receive new IDs. The result reports remapped IDs and skipped memberships. A membership in the file is kept only when you are already a member of that project on the destination; import never adds you to a project. Inspect projects, issues, pages and personal data after the page reloads.

Import restores your account settings, your projects with their issues, pages, objectives, categories, views, routines and cycles, your comments and files, your Numo conversations, memory and preferences, your task notebook, notifications and statistics, and the projects you had hidden from your sidebar. Hidden projects come back only for projects that exist on the destination and that you can open; the other entries are dropped. The file also holds data that is for reading and keeping only and that import does not bring back: Numo's journal and its watches, your projects' [workflows](/docs/workflows) (share or download each one to add it again on the destination), your project memberships (the project owner grants access again on the destination), push devices, API keys, connected apps, Git connections and identities, AI provider keys, your subscription state and the AI usage record. Your sign-in details and email stay with the destination account.

![Data transfer settings with the import-file button.](/documentation/en/transfer-between-instances-workflow.webp)

## What to reconnect {#exclusions}

Passwords, API keys, OAuth tokens, repository credentials, a project's [secrets](/docs/secrets) and billing subscriptions do not transfer. Configure and authorize needed services again on the destination; an exported project is not proof of working provider access. Review file resources and availability rather than treating the JSON as an operational backup of database and Storage bytes. An export made by v0.11.0 or earlier can contain command palette saved views and code-agent conversations; this release no longer has those features and ignores them on import. The readme at the top of the file says, for each section, whether import restores it.

Keep the original instance until the transferred work has been checked. If import fails, preserve the error and verify destination state before repeating. Delete or protect transfer files when no longer needed; never attach them to a public error report.

![Account export control.](/documentation/en/transfer-between-instances-export-workflow.webp)

The result remains open until you choose Reload account or close the dialog. Both actions reload the account after you have reviewed the counts.
