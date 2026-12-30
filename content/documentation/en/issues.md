---
{
  "id": "issues",
  "locale": "en",
  "title": "Issues",
  "shareHighlights": [
    {
      "text": "Issues",
      "tone": "butter",
      "icon": "issue"
    }
  ],
  "summary": "Create and organize issues, track their lifecycle, maintain dependencies and plans, and import or update work in bulk.",
  "topic": "Projects and issues",
  "type": "guide",
  "audiences": [
    "member",
    "owner"
  ],
  "workflows": [
    "W01",
    "W03",
    "W02",
    "W08",
    "W05",
    "W06",
    "W07",
    "W09",
    "W04",
    "A06",
    "A11"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 70,
  "sourceRevision": 70,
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
      "components/use-image-zoom.ts",
      "lib/prompt-delivery.ts",
      "components/agent/build-actions.tsx",
      "content/knowledge/core-tracker.md",
      "components/create-issue-dialog.tsx",
      "components/creation-properties.tsx",
      "lib/smart-fill.ts",
      "lib/server/smart-fill.ts",
      "lib/issue-constants.ts",
      "lib/creation-properties.ts",
      "lib/server/smart-fill-reevaluation.ts",
      "lib/server/smart-fill-ownership.ts",
      "lib/server/smart-fill-title.ts",
      "lib/server/smart-fill-mentions.ts",
      "app/(app)/projects/[id]/triage/page.tsx",
      "components/triage/triage-page.tsx",
      "lib/smart-triage.ts",
      "lib/view-filter.ts",
      "components/kanban-board.tsx",
      "components/issue-context-menu.tsx",
      "components/issue-timeline.tsx",
      "components/issue-resources-section.tsx",
      "components/issue-side-panel.tsx",
      "components/issue-indicators.tsx",
      "lib/server/issue-relations.ts",
      "lib/relation-constants.ts",
      "components/issue-parent-menu.tsx",
      "components/issue-family-banner.tsx",
      "lib/server/create-issue.ts",
      "lib/server/update-issue.ts",
      "content/knowledge/plans-and-agents.md",
      "components/issue-plan.tsx",
      "captures/shots/issue-plan/intent.md",
      "lib/plan.ts",
      "components/settings/project-recurrences-section.tsx",
      "lib/server/recurrence.ts",
      "components/bulk-issue-actions.tsx",
      "components/global-board.tsx",
      "components/issue-card.tsx",
      "components/marquee-selection.tsx",
      "components/command-palette.tsx",
      "components/settings/csv-import-panel.tsx",
      "components/settings/import-mapping-editor.tsx",
      "lib/use-csv-import.ts",
      "lib/import/types.ts",
      "lib/server/import-issues.ts",
      "components/export-issues-dialog.tsx",
      "components/app-shell-chrome.tsx",
      "app/api/me/issues/export/route.ts",
      "lib/export/issues-csv.ts",
      "lib/export-api.ts",
      "components/file-viewer.tsx",
      "lib/attachment-preview.ts",
      "components/image-viewer.tsx",
      "lib/issue-prompt.ts",
      "lib/server/issue-prompt-context.ts",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "lib/server/issue-relation-inference.ts",
      "lib/server/issue-relation-decision.ts",
      "lib/server/issue-embedding-store.ts",
      "components/settings/account-preferences-section.tsx",
      "lib/issue-semantic-query.ts",
      "lib/server/issue-semantic-search.ts",
      "components/palette-picker-rows.tsx",
      "components/editor/rich-editor.tsx",
      "components/editor/document-editor.tsx",
      "components/editor/comment-editor.tsx",
      "lib/server/description-collaboration.ts",
      "lib/use-description-collaboration.ts",
      "docs/document-collaboration.md",
      "components/settings/account-smart-fill-section.tsx",
      "components/creation-project-select.tsx",
      "lib/use-resource-mentions.ts",
      "components/relations-section.tsx",
      "components/objective-relations-section.tsx",
      "components/issue-field-shortcuts.tsx",
      "components/creation-relations.tsx",
      "lib/keyboard/shortcuts.ts",
      "lib/server/assistant/prompt.ts",
      "components/drafts-tray.tsx",
      "lib/use-all-drafts.ts",
      "lib/use-held-draft.ts",
      "lib/issue-hierarchy.ts",
      "components/editor/mobile-editor-toolbar.tsx",
      "lib/palette-picker.ts",
      "lib/creation-relations.ts",
      "lib/action-menu-search.ts",
      "components/use-issue-menu-actions.tsx",
      "lib/use-bulk-selection-actions.ts",
      "components/relation-chips.tsx",
      "components/sub-issues-section.tsx",
      "lib/create-context.tsx",
      "components/mention-hover-card.tsx",
      "components/resources.tsx",
      "lib/server/smart-fill-objective.ts",
      "lib/smart-assign-config.ts",
      "lib/server/smart-assign.ts",
      "components/settings/smart-assign-section.tsx",
      "components/import/import-guide.tsx",
      "lib/import-guides.ts",
      "components/settings/import-panel.tsx",
      "lib/ai-instructions.ts",
      "lib/recurrence.ts",
      "lib/recurrence-query.ts",
      "components/date-time-picker.tsx",
      "components/typed-date-field.tsx",
      "lib/preview-collection.ts",
      "lib/code-agent/code-draft.ts",
      "components/agent/use-new-issue-build.tsx"
    ]
  },
  "review": {
    "revision": 70,
    "fact": "agent:claude-code (MIN-1337: the agent prompt lists every linked repository; checked against lib/issue-prompt.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1350: Smart Fill reads the issues, objectives and pages a description mentions, with the access of the account it works for; checked against lib/server/smart-fill-mentions.ts and lib/server/create-issue.ts; covered by unit tests and a run on the preview database; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1298: log, code, data, configuration, calendar and contact files open in the plain text reader, TSV as a table; checked against lib/attachment-preview.ts, lib/server/csv-preview.ts and components/file-viewer.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1333: Enter in the title of a creation form always moves to the description; checked against lib/keyboard/title-enter.ts; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1331: one **Launch an agent** entry whose window asks for the computer, on an issue and when creating one; checked against components/agent/build-actions.tsx, components/agent/use-new-issue-build.tsx and components/create-issue-dialog.tsx; covered by unit tests; no figure shows it); agent:claude-code (December UI & UX refinements: the shortcut that creates an issue and launches the agent; checked against components/create-issue-dialog.tsx and lib/keyboard/use-submit-shortcut.ts); agent:claude-code (UI & UX refinements: files can be dropped on the whole issue panel, and Shift+@ on a card opens the code agent; checked against components/issue-resources-section.tsx and lib/ask-numo-context.tsx and the locale's catalog; no figure shows it); agent:claude-code (MIN-1263: zoom in the image reader, checked against components/use-image-zoom.ts and components/image-viewer.tsx, with a component test; not exercised with a real trackpad; no figure affected); agent:claude-code (MIN-1249: #copy-issue-prompt adds **Create and launch the agent** in the creation form's menu, its wait for Smart Fill and its limits; checked against components/create-issue-dialog.tsx, components/agent/use-new-issue-build.tsx, lib/create-issue-deferred.ts and the locale's catalog; no figure shows that menu); agent:claude-code (MIN-1250: the creation form shows set properties as pills, with an Add property menu and a Smart Fill switch; checked against components/creation-properties.tsx, components/create-issue-dialog.tsx, lib/creation-properties.ts and messages/en.json, and in a browser on desktop and phone sizes); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against components/issue-compact-fields.tsx, components/settings/smart-assign-section.tsx and lib/smart-assign-config.ts and messages/en.json); agent:claude-code (UI refinements branch: #copy-issue-prompt now names **Launch the agent on** one of your computers online rather than the desktop app only (any computer online since MIN-1212, components/agent/use-issue-build.tsx), says the prompt is sent at once (lib/code-agent/code-draft.ts autoSend) and adds Shift+P and Shift+A on a hovered card, checked against components/issue-card.tsx, components/agent/build-actions.tsx and messages/en.json; rest of the article unchanged; no figure recaptured, none shows the Agent menu); agent:claude-code (MIN-1206 Agent button: the Build button renamed Agent and turned into a menu with no direct action, the issue panel actions menu without its destinations, and the destinations of the pull request right-click menu, written from components/agent/build-button.tsx, components/issue-side-panel.tsx and components/pull-requests/pr-context-actions.tsx); agent:claude-code (MIN-1206: the Build button and its destinations in #copy-issue-prompt and the selection menu sentence, checked against components/agent/build-actions.tsx, components/agent/use-issue-build.tsx, components/use-issue-menu-actions.tsx and messages/en.json; covered by tests, no browser walkthrough; no figure affected); agent:claude-code (MIN-1099: Previous file and Next file in the file reader, and the Left and Right arrow keys, moving through the previewable resources in their order without wrap-around, checked against components/image-viewer.tsx, components/file-viewer.tsx, components/resources.tsx, lib/preview-collection.ts and messages/en.json; no screenshot recaptured, the existing figure shows a single file; agent review, not human acceptance); agent:claude-code (MIN-1088: recurrence every N days, weeks, months or years through Custom, the settings list replacing a custom step with a preset, the next due date one step later with the series' own day kept, and the new typed date or rhythm field, checked against lib/recurrence.ts, lib/recurrence-query.ts, lib/server/recurrence.ts, lib/server/update-issue.ts, components/date-time-picker.tsx, components/typed-date-field.tsx, components/settings/project-recurrences-section.tsx and messages/en.json; every quoted example run through the parser; figure recurring-issues-steps (issue-date-recurrence.png) recaptured with the typed field on a local candidate against the preview database, its alt text updated); agent:claude-code (MIN-1030: images pasted or dropped into issue, objective and page comments land in the text and open in the viewer, a feedback thread keeps them as attachments; checked against components/editor/comment-editor.tsx, components/issue-timeline.tsx and components/markdown.tsx; agent review, not human acceptance); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (selection shortcuts without hover: the sentence on picker keys reaching the first selected card on screen, checked against components/issue-field-shortcuts.tsx and components/issue-field-shortcuts-selection.test.tsx; covered by tests, no browser walkthrough; no figure affected); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (en MIN-1337 passage written in English from the code and the catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1298 format list written in the locale's register; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1333 passage self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1331 wording self-reviewed; agent review, not human acceptance); agent:claude-code (en December UI & UX refinements sentences, written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en UI & UX refinements passages self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1263 sentence, self-written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1249 paragraph written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1250 passages written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1251 passages written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en UI refinements sentences self-written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en Agent button sentences self-written in English; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1206 sentences written from the code; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1099 reader navigation sentence written from the code; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1088 recurrence step and typed date passages, self-written in English with catalog UI labels and examples checked against the parser; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1030 sentences written from the code; self-reviewed; agent review, not human acceptance); agent:claude-code (en sentence written from the code; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "feedback",
    "trash-and-recovery",
    "pages",
    "notifications-and-inbox",
    "objectives",
    "code-work",
    "scheduled-routines",
    "projects",
    "views",
    "personal-cycle"
  ],
  "aliases": [
    "create-an-issue",
    "triage-incoming-work",
    "issue-statuses",
    "issue-discussion-and-resources",
    "issue-dependencies",
    "sub-issues",
    "implementation-plans",
    "recurring-issues",
    "bulk-issue-actions",
    "import-issues"
  ],
  "tags": [
    "Create and edit an issue",
    "Review incoming work in triage",
    "Move an issue through its lifecycle",
    "Discuss work and attach its context",
    "Link dependencies and related issues",
    "Split an issue into sub-issues",
    "Maintain an implementation plan",
    "Repeat an issue after completion",
    "Update several issues together",
    "Import a CSV backlog after checking its mapping"
  ],
  "figures": [
    {
      "id": "create-an-issue-steps",
      "kind": "screenshot",
      "src": "/documentation/en/new-issue.webp",
      "alt": "Unsent issue draft in the Aurora project with a title, a description, the Backlog status, the Add property button, the Smart Fill switch turned off and the Create AUR-27 button.",
      "caption": "Describe the expected result, then choose the useful properties before creating the issue.",
      "revision": 70,
      "reviewed": true,
      "capturedAt": "2026-12-22",
      "viewport": [
        720,
        342
      ],
      "theme": "light",
      "padding": 24
    },
    {
      "id": "triage-incoming-work-steps",
      "kind": "screenshot",
      "src": "/documentation/en/triage-incoming.webp",
      "alt": "Incoming demonstration issue AUR-19 with its report, properties and duplicate, Decline and Accept controls.",
      "caption": "Read the incoming report before accepting it, declining it or linking a duplicate.",
      "revision": 70,
      "reviewed": true,
      "capturedAt": "2026-12-07",
      "viewport": [
        1154,
        786
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "issue-statuses-steps",
      "kind": "screenshot",
      "src": "/documentation/en/issue-statuses.webp",
      "alt": "Eight issue statuses in the picker, with backlog currently selected.",
      "caption": "The check marks the current status. Choose the status that reflects the work’s actual state.",
      "revision": 70,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        288,
        357
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "issue-discussion-and-resources-steps",
      "kind": "screenshot",
      "src": "/documentation/en/work-resources.webp",
      "alt": "Add-link dialog with an example contact URL.",
      "caption": "Review the destination before adding a resource. This example link has not been submitted.",
      "revision": 70,
      "reviewed": true,
      "capturedAt": "2026-12-15",
      "viewport": [
        496,
        346
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "issue-dependencies-steps",
      "kind": "screenshot",
      "src": "/documentation/en/work-dependencies.webp",
      "alt": "The command palette lists the issues that can block this one, with the relation's question in its search field.",
      "caption": "Choose the relation direction before selecting its endpoint. The picker is shown without submitting a relation.",
      "revision": 70,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        788,
        506
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "sub-issues-steps",
      "kind": "screenshot",
      "src": "/documentation/en/work-sub-issues.webp",
      "alt": "Sub-issues section of a demonstration parent issue, with the Create a sub-issue button and its options chevron.",
      "caption": "Create a sub-issue opens the creation dialog with this issue as parent; a child keeps its own status and discussion.",
      "revision": 70,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        508,
        1096
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "implementation-plans-steps",
      "kind": "screenshot",
      "src": "/documentation/en/work-implementation-plan.webp",
      "alt": "Demonstration plan showing two of six work tasks complete.",
      "caption": "The saved demonstration plan separates completed, active and pending steps. Its progress does not prove the fictional code task was executed.",
      "revision": 70,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        508,
        1416
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "recurring-issues-steps",
      "kind": "screenshot",
      "src": "/documentation/en/issue-date-recurrence.webp",
      "alt": "Due-date picker in recurring mode, with the field to type a date above a weekly Sunday preview and optional time.",
      "caption": "Recurring mode previews the weekly cadence. Confirm the first due date before creating the issue.",
      "revision": 70,
      "reviewed": true,
      "capturedAt": "2026-12-08",
      "viewport": [
        325,
        623
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "import-issues-workflow",
      "kind": "screenshot",
      "src": "/documentation/en/import-issues-preview-workflow.webp",
      "alt": "CSV preview with two localized demonstration rows and detected column mappings.",
      "caption": "CSV preview with two localized demonstration rows and detected column mappings. No import was submitted; optional AI planning was blocked for the capture.",
      "revision": 70,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        816,
        977
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "issue-file-preview",
      "kind": "screenshot",
      "src": "/documentation/en/file-preview.webp",
      "alt": "Full-window CSV reader with sample project tasks, a large Close button and a File actions menu offering Download, Rename and Remove.",
      "caption": "The shared file reader keeps Close below the preview. The File actions menu offers Download and, when permitted, Rename and Remove.",
      "revision": 70,
      "reviewed": true,
      "capturedAt": "2026-10-19",
      "viewport": [
        1168,
        808
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "create-an-issue-steps",
    "triage-incoming-work-steps",
    "issue-statuses-steps",
    "issue-discussion-and-resources-steps",
    "issue-dependencies-steps",
    "sub-issues-steps",
    "implementation-plans-steps",
    "recurring-issues-steps",
    "import-issues-workflow",
    "issue-file-preview"
  ]
}
---

An issue tracks a piece of work within a project, from its initial report to completion. Start with creation, triage and statuses, or use the sections on discussion, dependencies, sub-issues and plans for work already underway. Recurrence, bulk actions and CSV import have their own checks before you apply them.

## Create and edit an issue {#create-an-issue}

You need to be the owner or a Member of the destination project; readers can open issues but not create or edit them. Open the project and its new-issue control. Enter a title that names the work, then add the context, expected result and constraints in the description. The title and description work as one text: on a computer, the Down arrow on the title's last line moves to the description's first line, the Up arrow comes back, and the cursor keeps about the same place across the line. Enter in the title moves to the description, with or without Shift. Command/Ctrl+Enter creates it from either field. The same arrows and Enter link the title and description of an open issue, objective, page or feedback request. The form opens on the current project; choose another one in **Create in**, at the top left of the form (next to the **New issue** title on a phone), especially when creating from a personal or cross-project view. On a computer, Command/Ctrl+Shift+P opens that menu, even while you type the title or description; once you choose a project or close the menu, the cursor returns exactly where it was. The pill shows this shortcut, which exists only when more than one project can be chosen; a phone shows no shortcut hint. Changing it clears the categories, objective and relations picked for the previous project. The create button names the identifier the issue will receive, such as `MIN-42`, and follows issues created meanwhile; its menu creates the issue and copies that identifier.

The creation form starts with the **Status** and **Add property**. Open **Add property**, choose a property, then its value. The property then shows in the form as a pill with its value, such as **High**, and leaves the menu. Click the pill to change or clear the value; a cleared property returns to the menu. The search field finds a property or a value directly, such as a priority or a member's name. **Due date** opens the calendar, and **Relations** lists the relation types: choosing one opens the command palette on its possible targets. Values the form already has, from a filtered board, a draft or a parent issue, show as pills from the start.

While the **Smart Fill** switch beside the properties is on, it reads **Smart Fill fills the rest** and the menu has two groups. **Up to you** holds what Smart Fill leaves to you, such as the due date. **Smart Fill, unless you set them** holds what it fills in if you don't; the assignee joins this group when the project assigns issues automatically. A value you set yourself is kept. For manual creation, switch Smart Fill off if its switch is shown: the title field appears and the menu becomes a single list.

On a computer, Command/Ctrl+Shift+F opens **Add property** whether Smart Fill is on or off, even while you type the title or description; once you choose a value or close the menu, the cursor returns exactly where you were typing, as with Command/Ctrl+Shift+P for **Create in**. Outside the title and description, a property's key opens its picker directly: S for status, P for priority, E for effort, A for assignee, L for categories, R for relations, D for due date or O for objective. On a phone, **Add property** opens a sheet over the form; closing it returns you to the issue you are writing.

The new card appears on the board at once with those properties empty; when Smart Fill is done, a colored band sweeps down the card and shows what it filled in. The switch applies to this issue; reopening the creation form restores its account preference. It does not turn off the project's automatic assignment, which the switch's tooltip mentions when both apply, and it does not affect routines. While Smart Fill is on, it also [links the issue to related issues](#smart-fill-relations) once it is saved. Relations you choose yourself show as pills and are created with the issue.

Set the useful properties before confirming: status, priority, effort, assignee, objective, categories, due date and recurrence. An assignee is the project owner or a Member, never a reader; an objective groups issues around a project outcome. You can leave optional properties unset instead of guessing. Priority is **Not set** or ranges from low through medium and high to urgent; effort is **Not set** or uses XS, S, M, L, XL and XXL. Effort is the size of the work, not its impact: a few hours of work stays an L at most, however much it matters, and its importance goes into the priority. Keep XXL for work that takes several days, such as an overhaul or a new subsystem.

When the project assigns issues automatically, the assignee picker shows **Smart Fill** instead of **Unassigned** wherever Smart Fill is going to choose: in the creation form, on an issue in triage, and on an issue that has an assignee, where choosing **Smart Fill** removes that assignee and lets Smart Fill choose again. Issue cards and the command palette follow the same rule, and a card waiting for Smart Fill shows its icon. An issue that was already open with no assignee when automatic assignment was turned on keeps **Unassigned**, because nothing assigns it on its own. **Canceled** and **Duplicate** issues keep **Unassigned** as well.

By default, Smart Fill assigns an issue as soon as it leaves triage. Under **Assignment** in the project's **Smart Fill** settings, the owner can set **Assign from** to **Todo**: an issue in triage or in **Backlog** then keeps **Unassigned**, and Smart Fill assigns it when it moves to **Todo** or a later status. To choose between members whose assignment rules fit an issue, Smart Fill also considers the issues each of them already has in **Todo**, **In progress** and **In review**, weighted by effort, who leads the issue's objective, and who is assigned to its parent, to its related issues and to recently completed issues of the same categories. These only break ties: a member whose rule is the only one that fits gets the issue, however many they already have.

Turning automatic assignment on does not assign the issues that were already waiting. When the project has **Backlog** or **Todo** issues that were never assigned, the owner sees **Assign open issues?** with their number. With **Assign from** set to **Todo**, only **Todo** issues are counted and assigned. **Assign issues** assigns them in the background; a large backlog takes several minutes. **Not now** changes nothing, and the **Open issues with no assignee** row of the project's **Smart Fill** settings offers the same action later. On a project with several members, the action stays unavailable until every member has an assignment rule, and the question is not asked. Issues that have an assignee, issues in another status and issues someone unassigned by hand are left as they are. Each person receives a single notification with the number of issues assigned to them; the owner who started it receives none. If the owner's AI budget runs out, the remaining issues stay unassigned.

Confirm creation and open the new issue. Check its identifier and project. Reopen its property pickers to change values as the task becomes clearer. The description explains the work; an implementation plan is maintained separately in the Plan tab.

Closing the form keeps what you wrote: open it again to continue where you left off. Only a title, a description or an attachment count: a form holding nothing but properties or relations starts empty again. If you do not reopen it within two minutes, its content is saved as a draft and the next form starts empty; until then it exists only in this window, so reloading or closing the window loses it. Opening a draft or a form prefilled from elsewhere first saves what you left as a draft. To save it yourself, open the menu beside the create button and choose **Save as draft**. Saved issue and objective drafts gather in **Drafts**, at the bottom right of the window between Numo and the task notebook; the button appears only while you have a draft and shows how many. Its list gives each draft's title and first description line. Choose a draft to reopen it in its creation form and finish it; creating the issue removes the draft. The delete button beside a draft asks for confirmation first, and the deletion cannot be undone. On a phone, open the command palette and search for the draft's title. Drafts are kept on this device for 30 days, ten of each kind at most; the list shows only drafts of projects where you can still create issues.


![Unsent issue draft in the Aurora project with a title, a description, the Backlog status, the Add property button, the Smart Fill switch turned off and the Create AUR-27 button.](/documentation/en/new-issue.webp)

The description, comments and the new-issue dialog use the same editor as project pages, without the block handles. Type `/` to insert a heading, list, task, quote, **Callout**, code block, **Toggle** or divider, and `@` to mention a person, issue, objective, page, pull request, routine, cycle, skill, connected MCP server, the task notebook or a date ([Pages guide](/docs/pages#page-editor)). The `@` menu also lists the resources attached to what you are writing: the issue or objective for its description and plan, a comment for its own files, or a creation dialog for the files added in it. A mention of a resource attached elsewhere shows as **Unavailable**. Several people can edit the same description at once: each person's caret appears with their name and color, and changes made by Numo or a connected agent appear as they are saved. Numo, connected agents and CSV exports read the text as Markdown, which follows a few seconds after typing stops. Select text to make it bold, italic, struck through or code, or to add a link. Paste or drop an image or a video, or choose **Image** or **Video** in the `/` menu, to insert it in the description or a comment; other kinds of files belong in the issue's resources. An MP4, WebM or QuickTime (`.mov`) video of up to 20 MB plays in place with the browser's controls and never starts on its own. A mention points at its target, not at its name: it follows a rename and survives editing and copy-paste into another description, comment, page or the Numo composer. A reader who cannot open the target sees an **Unavailable** mention, without its name or project. On a phone, the toolbar above the keyboard replaces the selection toolbar and the typed `@` menu; the [Pages guide](/docs/pages#editor-formatting) describes it.

### Check saving and visibility {#issue-save}

After a property change, verify the displayed value. Filters may remove an issue from the current view immediately when its assignee, status or category changes. Search its identifier or open the project without those filters before creating a replacement.

If creation or saving fails, retain your text, read the error and check that membership and the destination still exist. A retry after a network failure should first check whether the issue was already created. Attach project pages as live resources when their current content is needed, and use comments for task discussion.

### Choose what Smart Fill does {#smart-fill-preferences}

Smart Fill preferences belong to your account. Open **Account settings** → **Smart Fill**. Each option has its own card:

- In the **Smart Fill** card, **Enable Smart Fill** turns Smart Fill on or off for your account. It fills missing priority, effort, categories and objective; status, assignee and due date stay yours. For a new objective, it fills the name, color and target date ([Objectives guide](/docs/objectives#objective-smart-fill)). The switches of the next three cards depend on it.
- In **Issues to fill**, **Fill created issues** and **Fill triage issues** choose which new issues it fills: the issues you create, and the triage issues you own. **Re-evaluate edited issues**, on by default, lets Smart Fill [read an issue again](#smart-fill-reevaluation) after its title or description changes. **Write missing titles**, on by default, lets Smart Fill [write the title](#smart-fill-title) of an issue you only describe.
- In **Objectives to fill**, **Fill created objectives**, on by default, lets Smart Fill [complete the objectives you create](/docs/objectives#objective-smart-fill): their color, their target date and its time when the text gives them, and an empty name when **Write missing names** is on. **Write missing names**, in the same card and on by default, is independent of **Write missing titles**.
- In **Related issues**, **Link related issues**, on by default, lets Smart Fill [add relations](#smart-fill-relations) after an issue is saved.
- In **Issue indexing**, **Index issues**, on by default and independent of Smart Fill, indexes the titles and descriptions of the issues you create or edit privately, to find related issues and to [search issues by meaning](/docs/navigation#search-by-meaning). Background indexing of a project's existing issues follows both the project owner's switch and the author's: an issue whose author turned it off is never indexed. Vectors are encrypted with the project, like the issue; vectors stored before the project started encrypting are converted by the background job. When the switch is off, no vector is created for your issues, even when someone else edits them, and the related-issue search compares words only. Your own searches then use text only, without search by meaning. Vectors already created stay while the text is unchanged; they are deleted as soon as the text changes, or with the issue.

Turning a switch off also cancels the passes that have not run yet. Numo can change these preferences when you ask it to.

When the description mentions an issue, an objective or a page, Smart Fill reads its name and the start of its content, so “Do what @Release process says” is filled from that page. It reads only what your account can open. A title or an objective's name is visible to the whole project, so Smart Fill writes it from this project's records only.

### When Smart Fill reads an issue again {#smart-fill-reevaluation}

With **Re-evaluate edited issues** on, an issue created with Smart Fill on is read again after its title or description changes. Smart Fill waits until the text has not changed for five minutes, so a series of edits is read once; the pass can start up to one minute later. It then sets the priority, effort, categories and objective again from the new text.

It only changes the properties nobody chose by hand: those left empty when the issue was created and that nobody has changed since. As soon as you, Numo or a connected agent changes one of them, Smart Fill leaves it alone for good. It never removes the objective or all the categories; it can clear the effort when the text no longer describes estimable work. Issues created before this feature, with Smart Fill switched off or with every property already set are never read again.

Each change appears in the issue's activity with Smart Fill as its author, and an issue moved to another objective also appears in the activity of both objectives. A pass that finds nothing to change writes nothing. The pass counts toward the **Automations** share of the person who made the latest edit, follows that person's **Re-evaluate edited issues** preference, and is skipped when their budget is exhausted or the provider fails.

### Let Smart Fill write the title {#smart-fill-title}

With **Write missing titles** on, you create an issue by describing it. It is on by default and depends on **Enable Smart Fill**. While Smart Fill is on for the issue, the creation form shows only the description, with the cursor in it. Describe the work and create the issue. To write the title yourself, open **Add property** and choose **Title**: the title field appears above the description, and a title you type is kept as written. If you leave the field empty and move elsewhere, it disappears again. Switching Smart Fill off for the issue also brings the title back. This applies to the creation form; Numo, the MCP server and CSV imports write their own titles.

Smart Fill writes a short title that summarizes the description and tells the issue apart from similar ones, in the language of the description, or in the project's working language when its owner set one. The owner can also give Smart Fill instructions for titles, properties and objectives in the project's [**Smart Fill**](/docs/projects#ai-instructions) settings. Until then, the card shows the first line of the description; the written title appears with the filled properties, and the issue's activity names Smart Fill. If no title can be written, because the provider fails or your **Automations** budget is exhausted, the issue takes the first line of its description instead. A description that contains only an image still needs a title.

A title written this way stays Smart Fill's until someone changes it. With **Re-evaluate edited issues** on, a later [reading](#smart-fill-reevaluation) can replace it when the description now describes other work, and keeps it while it still fits. That pass rewrites the title only when the person who made the latest edit has not turned off **Write missing titles**. As soon as you, Numo or a connected agent edits the title, Smart Fill leaves it alone for good.

## Review incoming work in triage {#triage-incoming-work}

Open the project's Triage destination. Read the incoming issue and its source context before accepting it into planned work. Check whether an existing issue already represents the request. Clarify the expected outcome, project, assignee, priority and effort as needed.

Use the list filters to narrow incoming issues by priority, effort, assignee, objective, categories or integration. **Not set** under priority or effort keeps the issues that have no value yet. Choices within one property are alternatives; different properties are combined. Clear the filters to show all incoming issues again.

Choose Accept and confirm to move a retained issue to backlog. Choose Decline and confirm to set it to canceled. For a duplicate, choose **Mark as duplicate…** and select the retained issue in the command palette; the incoming issue becomes duplicate and points to that issue. Describing the request in the picker's search also lists similar issues under **Related by meaning**, after the text matches; see [Search issues by meaning](/docs/navigation#search-by-meaning). After an item leaves triage, the next item is selected. Verify the resulting status or duplicate link in the issue itself. Moving between cards without taking one of these actions does not close the issue.

### Sorting and limits {#triage-order}

Smart Triage uses deterministic sorting rules.

Within each status column:

- Open issues blocking other open work come first, followed by unblocked issues. Issues blocked by open work come last, even if they also block others. Closed endpoints no longer affect this priority.
- Within a blocking tier, higher priority, smaller effort and overdue or imminent due dates bring work forward.
- Issues sharing an objective stay together within that tier, ordered by the best-ranked issue in the group.
- Ties use due date, then oldest creation date, manual position and finally the identifier.

A related link does not affect ordering. Smart Triage is not an experimental AI mode: its ranking helps you choose what to inspect first, but does not validate descriptions, resolve duplicates or grant permissions.

If the expected item is missing, check the active project, status and filters, then search its identifier. Imported or externally synchronized work may enter triage; inspect the original source and the integration's mapping before changing mirrored fields. A request linked from feedback is still a distinct feedback object with its own public discussion.


![Incoming demonstration issue AUR-19 with its report, properties and duplicate, Decline and Accept controls.](/documentation/en/triage-incoming.webp)

## Move an issue through its lifecycle {#issue-statuses}

Open the issue's status picker or use the board's status actions. In a kanban view, moving work between status columns changes the issue itself; changing a filter only changes what you see. Verify the new status in the detail panel after the move.

| Status | Use |
| --- | --- |
| Triage | Incoming work awaiting review. |
| Backlog | Retained work not yet selected to start. |
| Todo | Work selected to do. |
| In progress | Work underway. |
| In review | Implementation awaiting review. |
| Done | Expected result completed. |
| Canceled | Work closed without delivery. |
| Duplicate | Work represented by another issue. |

Statuses are fixed rather than customized per project. Triage and duplicate are available in pickers but deliberately absent from normal kanban columns. By default, boards also hide the **Done** and **Canceled** columns; select them in the **Status** filter to show them. A missing column is not evidence that the status or issue does not exist.


![Eight issue statuses in the picker, with backlog currently selected.](/documentation/en/issue-statuses.webp)

### Terminal states and verification {#closed-work}

Done, canceled and duplicate are terminal for tracking: they stop blocking dependent issues and leave active counts. Closing as canceled does not mean the task was delivered. When marking a duplicate, identify the retained issue so discussion and progress have a clear destination.

Check filters if an issue disappears after closing it. Reopen the issue by identifier to inspect the result and change its status if you closed it by mistake. For blocked work, also inspect dependency direction: a status change on one issue does not rewrite its description or plan.

## Discuss work and attach its context {#issue-discussion-and-resources}

Open the issue's discussion timeline to add a comment. Explain a decision, question or verification result so another member can understand what changed. Use mentions when you need a person or linked object in context; notifications still depend on the recipient's preferences and device delivery. A reader can comment only when the owner turned on **Can comment** for them. They can then reply, mention people, attach files to their own comments, and edit or delete their own comments. Paste or drop an image into a comment to insert it in the text, where a click opens it at full size; other kinds of files attach to the comment as resources. Comments on objectives and pages take images the same way. A feedback thread can post to the public board, so an image added there stays an attachment.

Attach a relevant project page, file or link through the resources controls. You can also drop files anywhere on the issue panel; over the description or a comment field, they go there instead. A linked page is a live resource: its title follows page renaming and its content can evolve. A file is a stored attachment rather than a guarantee that an external URL remains available. **Page** opens the command palette on the project's pages, in sidebar order; choose one to attach it. To write a page that does not exist yet, choose **New page** at the bottom of the list; typing a title in the search first gives it that title. The page is created in the project, attached to the issue and opened in a side panel, where **Expand** opens the full page.

Resources appear as cards: the image itself or the file type's icon, the name and the size. A link shows its page's preview image when the site provides one, otherwise its favicon. Click or right-click a card to open its menu: Preview, Open link or Open page, then Rename, Download and Remove when they apply. Preview opens a supported file across the whole window. Images, PDF files, Markdown (`.md`), plain text (`.txt`, `.text`, `.log`), code, data and configuration files (such as `.ts`, `.sql`, `.yaml`, `.jsonl`), calendars and contacts (`.ics`, `.vcf`), CSV and TSV files and supported audio or video use the same reader. Markdown is formatted, text stays literal, and CSV and TSV open as a scrollable table. On an image, scroll or pinch to zoom in where the pointer is, drag to move around, and double-click to enlarge it or show it whole again. Use Close or Escape to return to the issue. When the resources hold several files the reader can show, Previous file and Next file beside Close, or the Left and Right arrow keys, move from one to the next without closing the reader. The File actions (`…`) menu offers Download and, when you can change this resource, Rename and Remove. Clicking a file mention in a text opens the same reader. minddy asks for confirmation before removing a resource, which then detaches from this context. A page resource keeps its page's title and cannot be renamed. Unsupported formats keep their download action. **Open page** reads the page in a side panel, where **Expand** opens the full page; a database opens as a full page directly. Hovering a page card shows its first lines, or a database's first rows.

![Full-window CSV reader with sample project tasks, a large Close button and a File actions menu offering Download, Rename and Remove.](/documentation/en/file-preview.webp)

![Add-link dialog with an example contact URL.](/documentation/en/work-resources.webp)

### Visibility and failed uploads {#resource-access}

Issue membership and project access govern internal discussion and resources. Adding a resource to an issue does not publish it anonymously. When referring to feedback, distinguish the team-only discussion from a public response before sending text.

Check that an uploaded resource appears and can be opened after the operation. If it fails, preserve the original file, read the upload error, and check that the file is under 20 MB and fits the account's storage. Self-hosted operators also need working Storage metadata, policies and raw bytes. Avoid posting credentials or private diagnostic dumps as attachments.

## Link dependencies and related issues {#issue-dependencies}

Open an issue's relations controls and find the other issue by title or identifier. Outside a text field, R opens the relation type choice from a hovered card or the issue panel. Once the type is chosen, the other end is picked in the [command palette](/docs/navigation#search-and-shortcuts), which lists only the issues and objectives that can take that relation; done and canceled ones are listed too, after the open ones. A descriptive query also lists, after the text matches, issues of the same project found [by meaning](/docs/navigation#search-by-meaning) under **Related by meaning**. Choose a blocking relation when one task must finish before another can proceed. If A blocks B, A is the prerequisite and B is blocked by A. A related relation adds context without imposing that order.

Read both issue identifiers and the displayed direction before confirming. For example, “Prepare the endpoint” blocks “Connect the client”, rather than the reverse. A dependency does not make either issue a sub-issue, and a parent-child relation is not a substitute for a blocking relation.

![The command palette lists the issues that can block this one, with the relation's question in its search field.](/documentation/en/work-dependencies.webp)

### Resolved and inherited blockers {#blocker-state}

Terminal statuses done, canceled and duplicate stop an issue from blocking work. A blocked issue that reaches one of these statuses is no longer held up either: its blocking relations show as **Resolved**. Relations connect issues or objectives in the same project; both endpoints must be accessible there. They do not link arbitrary private work across projects or publish either endpoint.

An open issue can inherit a blocker through its open objective. If A blocks objective B, open issues attached to B show A as an inherited blocker, even without a direct A-to-issue relation. The display names the actual blocker and the objective responsible for inheritance. Inspect that objective relation before trying to unlink it from the issue. Closing A, closing B or moving the issue out of B removes that inherited blockage. This mechanism follows objective membership, not the parent/sub-issue hierarchy.

Remove a relation from the relations controls when its meaning no longer applies; a confirmation names the other issue or objective, and only the link goes away. On a board card, a relation type's chip opens the list of those relations, each with a remove button (✕) that asks the same confirmation; relations inherited through an objective have none there. Then verify both the label and the blocked indicator. Marking an issue as a duplicate has lifecycle semantics and points to retained work; use it for duplicated tasks rather than creating an ordinary related link and assuming that closes the duplicate.

If the relation picker cannot find an issue, check project access and the identifier. Do not expose another project's content by pasting a private issue URL into a public feedback reply.

### Links added by Smart Fill {#smart-fill-relations}

With **Link related issues** on, Smart Fill looks for related issues after an issue is created or its title or description changes. The work runs in the background after the save: creating or editing never waits for it, and links can appear a few seconds later. For a new issue, it follows the same choices as the other fields, so it does not run when you switched Smart Fill off for that issue. It does not run for issues imported from a linked repository, for recurring copies or for changes synced from the repository.

Smart Fill compares the issue with at most five candidates from the same project, leaving out canceled, duplicate and deleted issues. One decision then classifies each candidate as related, blocks, blocked by or no relation. Similarity alone never creates a link, a dependency needs stronger evidence than a related link, and Smart Fill adds nothing when in doubt. A related link needs an obvious connection, such as the same bug, a direct follow-up or a reversal: two issues that only share a feature or a topic stay unlinked. Most issues therefore receive no link. A single pass adds at most two relations. It never touches a pair that already has a relation, never adds a blocking relation that would close a cycle, and discards its result if the issue's text changed during the decision. It never marks a duplicate and never changes a status.

Links added this way appear in the issue's relations like any other, and the timeline names Smart Fill as their author. Check the direction of a dependency as you would for your own. To remove a link, use the relations controls: Smart Fill does not add a removed link back for that pair. To stop new links, turn off **Link related issues** in [your preferences](#smart-fill-preferences). Issues created before this feature, imported issues and issues synced from a repository are indexed gradually in the background, but they never receive links automatically.

Indexing and relation decisions use AI. They count toward the **Automations** share of the account that owns the pass: the account charged for the new issue's Smart Fill, usually its creator; the editor for an edit; and the project owner for background indexing. Usage history lists indexing as **Smart Fill issue index**. A relation decision appears as **AI decision** when the decision model answers it, and as **Smart Fill relations** when the fallback model does. If that budget is exhausted or the provider fails, the pass is skipped and the issue stays unchanged. [Searching issues by meaning](/docs/navigation#search-by-meaning) uses the same index: each new query counts toward the searching account's **Automations** share and appears as **Issue search**.

## Split an issue into sub-issues {#sub-issues}

In the parent issue's side panel, choose **Create a sub-issue** to open the issue creation dialog with this issue already set as parent. The chevron beside it (**More sub-issue options**) offers **Add an existing sub-issue**, to pick an issue of the project and make it a child of this one, and **Ask Numo to split the issue**, which asks Numo to read the issue with its plan and comments and create one sub-issue per independent piece of work; review the sub-issues it creates. A Reader does not see this button. Give each child a distinct outcome. Inspect its project, properties and parent identifier after creation; a hierarchy should make the task easier to track, not replace the description of what each child must achieve.

To attach issues that already exist, press R on a hovered card or in the issue panel, or open **Relations** from a card's right-click menu. **Parent of** lists the issues that can become a sub-issue of this one; **Sub-issue of** lists the top-level issues that can become its parent. Each list only offers what the one-level rule allows: a sub-issue has no **Parent of** entry, and an issue that already has sub-issues has no **Sub-issue of** entry. Choosing an issue that already has another parent moves it under the new one. From a selection of cards, **Sub-issue of** places every eligible selected issue under the chosen parent. In the new-issue form, **Relations** offers the same two entries: **Sub-issue of** creates the issue under the chosen parent, and **Parent of** places the chosen issues under it once it is created. A new issue takes one parent or sub-issues, not both. Typing in the search field of a card's right-click menu or of the issue panel's `…` menu also finds the entries of its submenus, each shown with its path, such as **Relations** › **Mark as blocked by…**.

The hierarchy permits one level: a parent must be a top-level issue in the same project, and a sub-issue cannot itself have children. When no objective is explicitly chosen during creation, the child inherits the parent’s objective; inspect the resulting properties rather than assuming that later parent edits propagate.

A child remains an issue with its own status and discussion. The parent’s progress indicator is weighted by child effort and status completion credit. The sub-issue list’s completed/total counter is a separate raw count. Read the child states alongside both measures. Use a dependency when you mean “must finish before”; use a parent when you mean “part of this larger task”.

![Sub-issue creation field in a demonstration parent issue.](/documentation/en/work-sub-issues.webp)

### Open or remove the parent relationship {#change-parent}

The parent identifier beside the child title opens a menu. Use the open-parent action to inspect the larger task. To detach the child, choose unlink from the parent and read the confirmation before applying it. Successful unlinking removes the parent relationship while retaining the issue.

Do not delete a child merely to reorganize the hierarchy. Check existing parent and child relationships before reparenting, and resolve a rejected relationship rather than forcing a circular hierarchy. If a save fails, reopen the child to see whether the parent change was applied before retrying. Keep completed child work intact when revising the overall plan.

## Maintain an implementation plan {#implementation-plans}

Open the issue's Plan tab. Its description should already state the problem and expected result. Add the implementation steps manually, or [hand the **Generate a plan** prompt](#copy-issue-prompt) to your own coding agent, which explores the repository itself. Numo cannot read the repository: it can sharpen the description and, when you ask, write a basic plan, but any file path or function it names is a guess. A path or function in a plan is evidence only when the repository was actually read.

The plan is edited in place, like the description: click in it and type, without an edit mode or a save button. An empty plan shows a placeholder. Several members, Numo and connected agents can edit the same plan at once, each with a named caret, and a task an agent checks appears in your editor while you write elsewhere. Type `- [ ]` followed by a space at the start of a line, or choose **Task list** in the `/` menu, to add a task. Click a task's box to complete it, or open its menu for the other states.

Press Tab in a task to nest it under the previous one and Shift+Tab to bring it back; in the stored Markdown, each level is indented by two spaces. Nesting organizes steps in the plan and does not create issue parent/child relationships. Each noncanceled work task still contributes to progress, including nested tasks.

The plan uses Markdown task lines: `- [ ]` for pending, `- [~]` for in progress, `- [x]` for completed and `- [-]` for canceled. Put the task text after the marker, for example `- [ ] Check the contact link on mobile`. Canceled tasks are excluded from the completion count. Tasks under a recognized Questions heading are treated as questions and are also excluded from progress, so keep work steps in a separate section of the same heading level. The editor shows these lines as tasks and writes them back in the same format, which Numo and connected agents read. Use pending, in progress, completed and canceled states to reflect what happened rather than to imply verification that has not run.

![Demonstration plan showing two of six work tasks complete.](/documentation/en/work-implementation-plan.webp)

### Preserve progress and concurrent edits {#plan-progress}

Extend or patch the existing plan instead of replacing it with a new unchecked copy. Retain completed steps and explanations of changed scope. Changes made by other members and agents appear in the plan as they are made. A tool that replaces the whole plan still replaces the passages it rewrote, so ask agents to edit only the part they change.

To have the plan implemented, hand the issue's prompt to your own coding agent, as described below. A checked task does not itself prove the code passes tests. Read the result, changes and checks before marking the issue done.

### Hand an issue to your coding agent {#copy-issue-prompt}

To hand an issue to your own coding agent, such as Claude Code, Codex or Cursor, use the **Agent** button at the top right of the issue panel. It opens a menu of the destinations, which the right-click menu of the issue's card lists too: **Launch an agent**, to run minddy's [code agent](/docs/code-agent) on one of your computers, **Open in** each agent app connected to minddy MCP, and **Copy as prompt**. Each offers **Generate a plan** (or **Review the plan** when one exists), **Implement the issue**, **Verify the implementation** and **Custom…**. **Launch an agent** first asks for the computer, the agent and its model, then sends the prompt, as described in [Code work and pull requests](/docs/code-work#external-coding-agents). On a board, point at a card and press Shift+P to hand its implementation prompt to the first connected app, or copy it when none is connected, or Shift+A to launch the code agent on it. Shift+@ opens the code agent on the card with an empty message field instead, for you to write the prompt. With several issues selected, the right-click menu offers **Open in** each connected app and **Copy as prompt**, which put them in one prompt. Handing over a prompt runs no AI model and uses no AI allowance: minddy assembles what it already stores, and the agent explores the repository itself. If **Start the issue or task when I copy its prompt** is enabled in account preferences, handing over the implementation prompt also starts an issue that has not started yet. See [Code work and pull requests](/docs/code-work) for the complete workflow and pull request review.

To hand over an issue as you create it, open the menu beside the create button and choose **Create and launch an agent**, then **Generate a plan** or **Implement the issue**. The window that asks for the computer, the agent and its model opens over the form: the issue is created once you click **Launch**, and closing the window brings you back to the form. When Smart Fill is on, the agent waits until Smart Fill has filled the issue in. The form then closes, even with **Create more** on, and the agent's conversation opens in the assistant. Keep minddy open until then: if you reload the page first, the issue is created without its agent. The entry is absent when none of your computers can run the agent, and in the phone form, which has no menu. Press `⌘⇧↵` (`Ctrl+Shift+Enter` on Windows and Linux) anywhere in the form to create the issue and have the agent implement it; the same window opens first.

When an agent is connected to minddy MCP on your account, the prompt only names the issue and the agent reads the rest through MCP; see [Short prompts and opening in your agent's app](/docs/code-work#short-prompts-and-sending). The rest of this section describes the full prompt, copied when no agent is connected.

The prompt carries the issue's fields, categories, relations, the number of attached resources and the plan's progress, but not the plan text, which the agent reads through the minddy MCP server or asks you for. It also lists the project's linked repositories and every pull request linked to the issue, with its state and branches when known. The agent continues an open pull request on its branch and treats merged or closed ones as history. Without an open pull request, the prompt suggests a branch name made of the issue identifier and a short title, such as `min-42-keyboard-navigation`. This is only a suggestion: the agent checks existing branches and follows the repository's naming convention first. Keeping the identifier in the branch name, the pull request title or a `Fixes MIN-42` line lets minddy attach the pull request to the issue when the repository is linked.

If the pull request information cannot be loaded, the prompt says so instead of claiming there is none. Plan and plan review prompts ask the agent to stop before implementing. A custom prompt keeps your request and its scope as written. The issue's content and your request keep their original language; the surrounding instructions are in English.

## Repeat an issue after completion {#recurring-issues}

Create or open an issue that remains useful each time, such as a periodic dependency check. Set a due date, then choose a recurrence in the issue’s date control: every day, week, month or year, or **Custom** for a step of several units, such as every 2 weeks or every 3 months, up to 99. A recurrence without a due date is rejected. Review the properties and assignee before saving. Project recurrence settings list active series; use them to change the cadence or stop repetition. Choosing one of the four rhythms there replaces a custom step; change a custom step in the issue’s date control.

Recurring issues recreate themselves after the issue is done; the next issue is created in the backlog. Check the next issue's identifier and properties after completing a recurrence.

The next due date comes from the previous due date plus one step of the recurrence, not from the day you completed the task: a series every 3 months due on January 31 comes back on April 30, then on July 31, its own day again. The successor copies title, description, priority, effort, assignee, objective and categories. It does not copy the implementation plan, parent relationship, resources or comments. Recurrence moves to the successor; reopening and completing the old issue again does not create another occurrence. If successor creation fails, the series stops rather than repeatedly retrying on the completed issue. Inspect the result and configure recurrence on the appropriate next task after resolving the failure. Do not assume that a calendar schedule runs code or completes the new issue for you.


![Due-date picker in recurring mode, with the field to type a date above a weekly Sunday preview and optional time.](/documentation/en/issue-date-recurrence.webp)

### Type a date or a rhythm {#typed-dates}

The field at the top of the date control reads what you type: a date such as “next friday”, “in 2 weeks” or “march 7”, or, where the date can repeat, a rhythm such as “every 3 months”, “every other monday”, “every 15th” or “quarterly”. A rhythm can name its first day: “every 3 months from march 7”. Otherwise it starts from the date already set. What the text means appears under the field before anything changes; press Enter or choose the line to apply it. A text with several readings, such as “11/12”, lists each of them and you choose. A text that reads as no date shows **No date matches this text.** and changes nothing. The field reads the six interface languages, yours first.

### Change or stop repetition {#recurrence-change}

Use the recurrence settings to edit or disable future repetition. Inspect already created issues separately: stopping future creation does not mean existing work has been completed or removed.

A Numo routine is a different object: it schedules a conversation and can use the owner's AI budget and configured providers. Choose recurring issues for a repeated tracked task and a routine for an instruction that should execute on a schedule. If the next issue is missing, check whether the previous issue was marked done, whether recurrence remains enabled and whether you are viewing the backlog without restrictive filters.

## Update several issues together {#bulk-issue-actions}

On a board, hold Shift and click each issue card to toggle its selection. With a mouse, you can also drag a selection rectangle from empty board space; Shift, Command or Ctrl makes that gesture additive. Near an edge the board scrolls, and the cards the rectangle passed over stay selected after they scroll out of view. The rectangle gesture is not a touch-screen selection mode. Check the selected count and visible identifiers before opening the bulk actions. Selection is a working set for the action, not a saved view and not a permission grant. Open them with **Actions** on the selection bar, or press Command+K on macOS or Ctrl+K on Windows/Linux while issues are selected.

Choose Actions in the floating selection bar to open the command palette. Choose status, priority, effort or assignee, set the value and confirm the inline form. The objective action appears only for a selection in one project with available objectives. Other actions, such as adding to or removing from a cycle, linking two issues or sending the selection to Numo, appear when the current board supports them. With a mouse, you can also point at a selected card and press S, P, E, A, L, D, O or R: the picker that opens applies to the whole selection, and for assignee, objective, categories and relations to the selected issues of that card's project. When the pointer is not on a card, the same keys open the picker at the first selected card on screen. Right-click a selected card to act on the whole selection: **Copy as prompt**, and **Open in** each agent app connected to minddy MCP, offer **Generate the plans** (**Review the plans** when every selected issue has one, **Generate or review the plans** when only some do), **Implement the issues**, **Verify the implementations** and **Custom…**, each handing over one prompt for every selected issue. **Copy the 3 identifiers**, for three selected issues, copies their identifiers separated by commas, lowest number first. **Relations**, **Link an objective** and **Add a due date** open the same pickers as R, O and D. **Move to trash**, last, moves the whole selection to the trash after the same confirmation as the selection bar. Inspect the affected issues afterward. On a touch-only device without a supported multi-selection gesture, edit each issue through its detail panel.

### Partial results and destructive actions {#bulk-results}

When working across projects, verify membership in every affected project. Read any partial failure result: successful changes may already be saved even if another issue was rejected. Inspect the result before retrying the entire selection.

Deletion affects every selected item, so confirm the set before proceeding. **Move issues to trash** asks for confirmation; the issues, with their comments, files and links, can be restored from the [trash](/docs/trash-and-recovery) for 30 days. Clear selection after the operation when you are moving to unrelated work. If filters change as a result of your update, issues can leave the displayed view while remaining in the project. Search identifiers to verify the new state instead of recreating them.

## Import a CSV backlog after checking its mapping {#import-issues}

The project owner opens Import in project settings. The list at the top names the tool you are leaving, Linear by default: choose yours among Linear, Jira, Notion, GitHub, Trello and minddy to show its export steps under it. GitHub, which has no CSV export, also gets a command to copy, and every tool except minddy a link to its documentation. Then select the CSV export. Linear and Jira layouts are detected; other CSVs use generic mapping. The limit is 5 MiB and 5,000 issues per import. Split a larger export deliberately and keep parent references within the same batch where possible.

Map the title column before importing. Review description, status, priority, effort, due date, categories and assignees. Map people to actual project members and inspect new categories. Parent references match external keys in the batch and support one level. CSV files do not import attached file bytes.

An AI proposal is requested only for mapping gaps. It is editable and a failed or unavailable provider leaves manual mapping usable. A manual correction prevents a late proposal from overwriting your choices.

### Commit and inspect {#result}

Read the issue counts, status distribution and warnings after each mapping change. Correct skipped or invalid rows before committing. Import creates new issues; do not assume reuploading is a deduplicating update. After success, inspect representative issues, assignments, dates and parent links. If the response is lost, inspect the project before retrying the whole file to avoid duplicate work.

![CSV preview with two localized demonstration rows and detected column mappings.](/documentation/en/import-issues-preview-workflow.webp)

## Export issues as CSV {#export-issues}

As a signed-in project member, open the command palette with Command+K on macOS or Ctrl+K elsewhere and search for “Export issues as CSV”. Choose that command, select one project or all accessible projects, and review the status checkboxes. The current project's page preselects that project. Done, canceled and duplicate issues are excluded by default; include them when you need the full history. At least one status must remain selected. Board filters and card selection do not define this export.

Choose Export and check the download confirmation and reported issue count. The UTF-8 CSV contains issue identifiers, titles, Markdown descriptions, statuses, priorities, effort, categories, assignees, objectives, project names, dates and parent identifiers. Access is restricted to your accessible projects. A header-only file can mean there are no matching accessible issues. Treat the downloaded descriptions and names as project data when sharing the file.

### Check completeness and re-import {#export-issues-limits}

The export is capped at 20,000 issues. A truncation warning means the file may be incomplete; narrow the project and status scope, export separate groups and compare counts. Retrying the same scope does not fetch a later page. If the download fails, check the error, your session and project access before retrying.

The format can be [imported into minddy](#import-issues), with the destination owner's permission and a review of field mapping. Import creates new issues; it does not restore the original identifiers or update existing issues. Keep parent rows in the same import batch. CSV is an issue-data format, not a backup of attached files, comments, account settings or credentials. For an account transfer, use the [instance-transfer guide](/docs/transfer-between-instances).
