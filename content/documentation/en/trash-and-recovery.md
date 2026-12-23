---
{
  "id": "trash-and-recovery",
  "locale": "en",
  "title": "Trash and recovery",
  "shareHighlights": [
    {
      "text": "Trash",
      "tone": "peach",
      "icon": "trash"
    }
  ],
  "summary": "Find a deleted issue, objective, page or project in the minddy Trash, restore it with its dependencies, and know when a deletion is permanent.",
  "topic": "Plan and find work",
  "type": "guide",
  "audiences": [
    "member",
    "owner"
  ],
  "workflows": [
    "W19"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 9,
  "sourceRevision": 9,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-22",
  "compatibility": {
    "version": "0.50.0 (MIN-1096 release review)",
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
      "app/(app)/trash/page.tsx",
      "content/knowledge/productivity.md",
      "lib/server/trash.ts",
      "components/app-sidebar.tsx"
    ]
  },
  "review": {
    "revision": 9,
    "fact": "agent:claude-code (December UI refinements: figure reader-trash recaptured: trash rows are gray cards without a border, shown with the seeded issue as response-only data; checked against app/(app)/trash/page.tsx; text unchanged); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; no screenshot in scope; 1 screenshot(s) without a current capture script keep their earlier capture and evidence; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review, MIN-794: source audit of the article against the v0.20.0..0.30.0 delta of its evidence files, no correction needed; 1 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (en December UI refinements text unchanged, figure labels read in the captured locale; self-reviewed; agent review, not human acceptance); agent:/root/min747 (en changed passages with catalog UI labels; retained-meaning self-review; agent review, not human acceptance); agent:claude-code (en manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-673 summary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-22"
  },
  "related": [
    "pages",
    "accounts",
    "projects"
  ],
  "aliases": [],
  "tags": [
    "Restore deleted work"
  ],
  "figures": [
    {
      "id": "trash-and-recovery-steps",
      "kind": "screenshot",
      "src": "/documentation/en/reader-trash.webp",
      "alt": "Recoverable issue AUR-20 in trash, with its project, who deleted it and the remaining retention.",
      "caption": "Use the row’s actions to restore the issue. Emptying trash is a separate permanent operation.",
      "revision": 9,
      "reviewed": true,
      "capturedAt": "2026-12-22",
      "viewport": [
        938,
        526
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "trash-and-recovery-steps"
  ]
}
---

## Find and restore an item {#trash-and-recovery}

Open Trash from the account menu. It contains recoverable deleted work, including supported issues, objectives, feedback, routines, projects and pages. Check the item type, deletion time and remaining retention shown in the interface before choosing restore.

Restore the required parent or container first when the item depends on one. For example, restore a deleted database before an entry deleted separately from it. Reopen the restored destination and inspect its content and properties. Deleted items remain recoverable for 30 days before retention removes them permanently. Only the project owner can restore or permanently remove a project or routine. The owner and Members can restore or remove the other supported project objects while they retain access. A Reader cannot change a project, so items from a project you only read do not appear in your trash.

![Recoverable issue AUR-20 in trash, with its project, who deleted it and the remaining retention.](/documentation/en/reader-trash.webp)

## Permanent deletion and failed recovery {#permanent-removal}

Permanent removal and emptying the trash cannot be undone. Read the confirmation and item count before proceeding; these controls are not ordinary ways to hide finished work. An item beyond the available retention may no longer be recoverable through the interface.

If restoration fails, read the error and check that the owning project or parent exists and you still have access. Do not repeatedly purge or recreate objects to resolve a restore conflict. Export important data before account-level deletion; account deletion has a different consequence from placing one object in the recoverable trash.
