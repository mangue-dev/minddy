---
{
  "id": "objectives",
  "locale": "en",
  "title": "Objectives",
  "shareHighlights": [
    {
      "text": "Objectives",
      "tone": "lavender",
      "icon": "objective"
    }
  ],
  "summary": "Group the issues of a minddy project around an outcome with an objective, then read its progress, dependencies and momentum and link it to feedback.",
  "topic": "Projects and issues",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "W10",
    "W11"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 28,
  "sourceRevision": 28,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-22",
  "compatibility": {
    "version": "0.60.0 (MIN-1242 release review)",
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
      "content/knowledge/core-tracker.md",
      "components/objective-dialog.tsx",
      "components/objective-creation-properties.tsx",
      "lib/creation-properties.ts",
      "components/objective-field-shortcuts.ts",
      "components/objective-detail.tsx",
      "components/objective-relations-section.tsx",
      "components/objective-momentum.tsx",
      "lib/relation-constants.ts",
      "lib/server/issue-relations.ts",
      "lib/objective-momentum.ts",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/editor/rich-editor.tsx",
      "components/editor/document-editor.tsx",
      "components/editor/comment-editor.tsx",
      "lib/server/description-collaboration.ts",
      "lib/use-description-collaboration.ts",
      "docs/document-collaboration.md",
      "components/creation-project-select.tsx",
      "lib/use-resource-mentions.ts",
      "lib/keyboard/shortcuts.ts",
      "lib/objective-order.ts",
      "components/objective-label.tsx",
      "components/editor/mobile-editor-toolbar.tsx",
      "lib/palette-picker.ts",
      "components/palette-picker-rows.tsx",
      "app/(app)/projects/[id]/page.tsx",
      "components/objectives/objectives-page.tsx",
      "components/app-sidebar.tsx",
      "lib/objective-forecast.ts",
      "lib/server/objective-forecast.ts",
      "app/api/objectives/[id]/forecast/route.ts",
      "lib/server/smart-fill-objective.ts",
      "lib/server/smart-assign-objective.ts",
      "lib/server/objectives.ts",
      "lib/smart-assign-config.ts",
      "components/settings/account-smart-fill-section.tsx",
      "lib/smart-fill.ts",
      "lib/server/assistant/execute-tool.ts"
    ]
  },
  "review": {
    "revision": 28,
    "fact": "agent:claude-code (MIN-1250: the new-objective form shows set properties as pills, with an Add property menu and a Smart Fill switch; checked against components/objective-dialog.tsx, components/objective-creation-properties.tsx, lib/creation-properties.ts and messages/en.json, and in a browser on desktop and phone sizes); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against components/objective-dialog.tsx and lib/smart-assign-config.ts and messages/en.json); agent:claude-code (MIN-977: Numo's get_objective now returns the estimated finish date from the same server forecast as the Momentum panel; one sentence added to the estimated finish date paragraph); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (en MIN-1250 passages written in English with catalog UI labels; self-reviewed); agent:claude-code (en MIN-1251 passages written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en changed sentence; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-673 summary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "issues",
    "personal-cycle",
    "personal-statistics"
  ],
  "aliases": [
    "objective-dependencies-and-momentum"
  ],
  "tags": [
    "Track an outcome with an objective",
    "Interpret objective dependencies and momentum"
  ],
  "figures": [
    {
      "id": "objectives-steps",
      "kind": "screenshot",
      "src": "/documentation/en/reader-objectives.webp",
      "alt": "Unsubmitted objective-creation dialog in the Aurora project with a demonstration result name and the Create objective button.",
      "caption": "Name the result before choosing the lead, target date and status. This dialog has not created a second objective.",
      "revision": 28,
      "reviewed": true,
      "capturedAt": "2026-12-22",
      "viewport": [
        720,
        342
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "objectives-steps"
  ]
}
---

An objective groups a project’s issues around an outcome. Create it and attach the relevant work, then inspect progress, blocking dependencies and momentum before adjusting the target or closing the objective.

## Track an outcome with an objective {#objectives}

Open the project's Objectives destination and create an objective. When you create it from elsewhere in the app, choose its project in **Create in**, at the top left of the form (next to the **New objective** title on a phone); changing it removes the lead and relations chosen for the previous project. On a computer, Command/Ctrl+Shift+P opens that menu, even while you type the name or description; once you choose a project or close the menu, the cursor returns exactly where it was. The pill shows this shortcut, which exists only when more than one project can be chosen; a phone shows no shortcut hint. Name the result you want and add useful context. As in the new-issue form, the row under the description shows the **Status** and the properties you have set, each as a pill you click to change or clear; **Add property** lists the others: **Lead**, **Relations**, **Target date** and **Color**. On a computer, Command/Ctrl+Shift+F opens that menu, even while you type, and the same keys as an issue's fields open each picker once the cursor leaves the name and description: S status, A lead, D target date, R a relation, and C the color; each picker's tooltip shows its key. The lead is the person responsible for the outcome; choosing a lead does not transfer project ownership. Only the owner or a Member can lead an objective, and a lead whose role changes to Reader is removed from it. An objective belongs to a project; it is distinct from a personal cycle spanning several projects.

The objective description and its comments use the same editor as project pages, without the block handles: type `/` to insert blocks and `@` to mention a person, issue, objective or page. The `@` menu also lists the resources attached to what you are writing: the issue or objective for its description and plan, a comment for its own files, or a creation dialog for the files added in it. A mention of a resource attached elsewhere shows as **Unavailable**. Several people can edit the description at once, with each person's caret shown with their name and color. Select text to format it or add a link. Paste or drop an image or a video, or choose **Image** or **Video** in the `/` menu, to insert it in the description. On a phone, the toolbar above the keyboard replaces the selection toolbar and the typed `@` menu; the [Pages guide](/docs/pages#editor-formatting) describes it.

Open each relevant issue and choose the objective in its properties, or use the objective's issue controls. The objective picker lists open objectives before done and canceled ones; within each group, those that received the most issues over the last 30 days come first. Each one shows its status and its name in its color. Check that the intended work appears under the objective. Use its discussion and resources for decisions and reference pages that apply to the whole outcome.

![Unsubmitted objective-creation dialog in the Aurora project with a demonstration result name and the Create objective button.](/documentation/en/reader-objectives.webp)

On the objectives page, hold Shift and click objectives to select several; a click on the list's empty space clears the selection. **Actions** in the floating bar, or Command+K on macOS or Ctrl+K on Windows/Linux, offers **Change status**, **Change lead**, **Change color** and **Move to trash**, which asks for a confirmation first. **Ask Numo** opens Numo with every selected objective in its context.

### Let Smart Fill complete an objective {#objective-smart-fill}

With Smart Fill on for your account, the **New objective** form shows a **Smart Fill** switch, as the new-issue form does; **Fill created objectives**, in **Account settings** → **Smart Fill**, decides whether it starts on. While it is on, describe the objective: Smart Fill picks its color by what the colors mean, sets the target date when the name or description gives one, such as "ship by the end of January", with its time when the text gives one, such as "November 30 at 7:30 pm", and, with **Write missing names** on, writes a short name when you leave the name empty, keeping what identifies the objective, such as a version name or a technical identifier. **Add property** then lists the target date and the color under **Smart Fill, unless you set them**: set one there and Smart Fill keeps your value. **Title** in the same group brings the name field back. Smart Fill only fills what you left empty, never sets a date the text does not give, and leaves the status to you. The objective appears once it is filled, and its activity names Smart Fill. The pass counts toward your **Automations** share. When your budget is exhausted or the provider fails, the objective is created as you wrote it, named after the first line of its description if you left the name empty. Switching Smart Fill off for the objective brings the name field back and leaves every property to you. Objectives created from a brief are not filled.

When the project assigns automatically, the lead pickers show **Smart Fill** in place of an empty lead: in the creation form, the objective panel, the objective's menu in the list, and **Change lead**. An objective created without a lead receives one: the member whose assigned issues are closest to its name and description, or the project owner when no such issue exists. Choosing **Smart Fill** for an existing objective removes its lead and lets Smart Fill choose again. **Done** and **Canceled** objectives keep **No lead**. The activity names Smart Fill. Finding the closest issues counts toward the project owner's **Automations** share and uses the issue index when the owner allows it; otherwise it compares words, at no cost.

### Read progress before closing {#objective-progress}

Review completed and active issues alongside the objective's progress. A progress indicator summarizes attached work; it cannot determine whether a product outcome is acceptable. Inspect missing tasks and canceled or duplicate work before marking the objective complete. The objective's board shows open work first: select **Done** and **Canceled** in its **Status** filter to review closed issues there. On a computer, while the board shows one objective's issues, the sidebar stays on the objectives list, under the **Objectives** back row, with that objective highlighted; choose another objective in that list to switch the board to it.

Use the objective lifecycle to distinguish planned, underway, completed and canceled outcomes. A target date is a goal, while a forecast is an estimate based on activity. If the objective appears empty, check issue membership and view filters instead of recreating it. Deleting an objective uses the recoverable trash workflow rather than being an ordinary status change.

## Interpret objective dependencies and momentum {#objective-dependencies-and-momentum}

Open the objective and its relations. On the objective page, R opens the relation type choice outside a text field. Once the type is chosen, the issue or objective is picked in the command palette, as on an issue. Check which outcome depends on another and read blocking issue relationships where they explain the constraint. Parent-child organization, a related link and a blocking dependency answer different questions; inspect the direction before changing a relation.

A blocking relation may connect an issue or another objective to this objective, within the same project. Its open member issues inherit the unresolved blocker: the displayed relation identifies both the actual prerequisite and the objective passing it on. This is not a new direct relation stored on every issue. Closing the blocker or the blocked objective, or removing an issue from that objective, removes the corresponding inherited blockage. Resolve the actual prerequisite or correct an obsolete relation. Merely changing an objective's target date does not complete its blocking issues.

### Interpret the momentum signal {#momentum}

The Momentum panel appears only when the objective has a target date. Removing that date hides the panel, including its history, pace statistics and estimated finish date. Add a target date to show it again; the overall progress indicator remains available without one.

Momentum summarizes recently completed work. It can be accelerating, steady, slowing or stalled, with separate states for not-started, complete and canceled objectives. Use it to identify an outcome needing attention, then read the underlying issues and activity.

An estimated finish date comes from the people doing the work. For each person assigned to linked issues, minddy learns their usual activity hours from when they complete issues, measures the effort they deliver across all their projects, and estimates the share of that effort going to this objective from their recent completions and their open work. The estimate advances only during those active hours, so nights and weekends add no progress, and unassigned work is shared among the contributors. It is computed on the server: issues from other projects and each person's figures are never shown, only the resulting date. Numo reads the same date when it opens the objective, so you can ask it whether the objective will meet its target date.

A person counts once they have completed at least two issues in the last six weeks. Without such a person, the estimate falls back to the objective's own pace, which requires at least two completions, a full observed week, positive delivered effort and remaining work. Only currently linked issues contribute to momentum; completions before objective creation do not count as recent momentum.

- With a valid target, history spans creation to that date. Throughput uses observed time since creation, including time after a missed target.
- If a target date is set but does not define a valid period after creation, the calculation uses a rolling eight-week history and a 28-day forecast window.

Sparse history or a recent scope change makes the estimate less useful. It is not a promised deadline and excludes work you have not attached. Compare the target date, remaining work and actual constraints before changing commitments.


## Choose an objective for feedback {#objective-feedback}

In the objective properties, the feedback count opens the project’s Feedback destination filtered to this objective, including resolved requests. The row is hidden while no request belongs to the objective. Requests remain separate from issue progress and momentum.

Feedback can also belong to an objective without becoming an issue. In the project’s Feedback destination, choose the objective in a request’s properties. These requests do not contribute to issue progress or momentum. When promoted, the new issue inherits the selected objective and feedback categories, subject to changes in the creation form.
