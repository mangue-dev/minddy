---
{
  "id": "scheduled-routines",
  "locale": "en",
  "title": "Routines",
  "shareHighlights": [
    {
      "text": "Routines",
      "tone": "lavender",
      "icon": "routine"
    }
  ],
  "summary": "Run Numo on a schedule, an issue event, feedback or a new database entry: create a routine, add conditions and review its runs.",
  "topic": "Numo and integrations",
  "type": "guide",
  "audiences": [
    "owner"
  ],
  "workflows": [
    "N06"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 24,
  "sourceRevision": 24,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-31",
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
      "content/knowledge/productivity.md",
      "components/routines/create-routine-wizard.tsx",
      "components/routines/routine-detail.tsx",
      "components/routines/routines-panel.tsx",
      "components/routines/routines-home.tsx",
      "components/routines/use-routine-actions.tsx",
      "lib/server/numo/routine-history-prompt.ts",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/project-nav-model.tsx",
      "lib/routine-schedule.ts",
      "components/routines/routine-schedule-fields.tsx",
      "components/project-context-actions.tsx",
      "lib/server/numo/turn-tool-access.ts",
      "lib/server/code-sessions/routine-runs.ts",
      "lib/code-agent/routine-settings.ts",
      "components/routines/routine-code-fields.tsx",
      "components/workflows/routine-workflow.tsx"
    ]
  },
  "review": {
    "revision": 24,
    "fact": "agent:claude-code (MIN-1281: the agents a routine can start; checked against components/routines/routine-code-fields.tsx; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1280: the account a routine's agent runs with; checked against components/routines/routine-code-fields.tsx and lib/code-agent/routine-settings.ts; covered by unit and route tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1381: a board column that becomes empty as a trigger, in #scheduled-routines, checked against lib/server/routine-event-processing.ts, supabase/migrations/20270109200277_routine_column_emptied.sql, components/routines/routine-trigger-fields.tsx and messages/*.json; covered by tests, not walked through in a browser; the figure shows the editor on another event, unchanged, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1377: code examples and workflows on the Routines page, checked against components/routines/routine-examples.ts, components/routines/routines-home.tsx and messages/*.json; covered by tests, not walked through in a browser; the figure shows the trigger editor, unchanged, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1284: the workflow a code agent routine can follow, checked against components/workflows/routine-workflow.tsx; existing figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1362: routines run by a code agent, in #code-agent-routines, and the Chat or Code choice in #scheduled-routines; checked against lib/server/code-sessions/routine-runs.ts, lib/code-agent/routine-settings.ts and components/routines/routine-code-fields.tsx, and walked through on a local build with a simulated computer; the figure shows the trigger editor of a Chat routine, unchanged, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-865: late scheduled runs and the local-instance note, checked against app/api/routines/[id]/runs/route.ts, lib/routine-schedule.ts, components/routines/routine-schedule-fields.tsx and messages/*.json; not walked through in a browser; figure shows the trigger editor, unchanged, not recaptured); agent:claude-code (MIN-1100 routines moved into each project: Routines is a row of a project's sidebar, its list shows that project's routines and a new routine is created in it, without choosing a project; checked against components/project-nav-model.tsx, components/routines/routines-panel.tsx, app/(app)/projects/[id]/routines/page.tsx and messages/*.json; not walked through in a browser; the figure shows the trigger editor, which did not change, kept); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 1 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-924: routine runs never ask questions, and when they notify the owner, source audit against the change; no browser walkthrough; existing figures checked against the change and kept, not recaptured); agent:claude-code (MIN-983: routines home with the Numo composer, examples and Start from scratch; source audit against the change and catalogs; no browser walkthrough of the procedures; existing figure shows the trigger editor, unchanged, not recaptured); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1068: one sentence in the notifications paragraph on occurrences reading the last five earlier occurrences and the messages they sent, source audit against lib/server/numo/routine-history-prompt.ts, lib/server/routine-runs.ts and lib/server/numo/turns.ts; covered by tests, no browser walkthrough; no figure affected; existing figures kept, not recaptured); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-863: without a scheduler no New routine and no resume, checked against lib/server/routines.ts, components/project-context-actions.tsx, components/routines/routines-panel.tsx and messages/*.json; not checked on a running instance; no figure recaptured); agent:claude-code (MIN-1172: MCP connections in routines by trigger and the note on steps an occurrence could not do, checked against lib/server/numo/turn-tool-access.ts, lib/server/assistant/tool-policy.ts and lib/server/numo/turn-input.ts; covered by tests, no browser walkthrough; no figure affected, existing figures kept, not recaptured); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (original English text; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1280 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1381 passage self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1377 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1284 passage self-written in English; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1362 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-865 passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1100 sentences on routines living in each project, self-written in English; self-reviewed; agent review, not human acceptance); agent:claude-code (en changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-924 passage; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-983 passages, UI labels checked against messages/en.json; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-673 summary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1068 sentence; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-863 passage written from the code with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1172 sentences on MCP connections in routines, self-written in English; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-31"
  },
  "related": [
    "repository-skills",
    "automation-settings"
  ],
  "aliases": [],
  "tags": [
    "Schedule and inspect a Numo routine"
  ],
  "figures": [
    {
      "id": "scheduled-routines-workflow",
      "kind": "screenshot",
      "src": "/documentation/en/scheduled-routines-workflow.webp",
      "alt": "Scheduled and event modes, one condition group, app icons and discreet information buttons.",
      "caption": "Local demonstration of the actual trigger editor. No routine was saved or executed.",
      "revision": 24,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        788,
        910
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "scheduled-routines-workflow"
  ]
}
---

## Create a routine {#scheduled-routines}

Only the project owner can create, edit or enable a routine. Routines belong to a project: open the project, then **Routines** in its sidebar. With no routine selected, the page shows the Numo composer and example routines; the **+** at the top of the list also leads there. Describe the routine in the composer, what Numo should do and when, and send it: the conversation with Numo takes the page, Numo asks for what is missing, then sets the routine up in this project. An example under **Featured**, **Triage**, **Follow-up**, **Reports** or **Planning** fills the composer with its instruction, which you can adjust before sending. The examples that work on the code, under **Code** and some under **Featured**, and those under **Workflows** [start a code agent](#code-agent-routines) instead. To set it up yourself, choose **Start from scratch** and write the instruction Numo should receive. Mention relevant issues, pages or objectives. Without an AI provider, the page has no composer and an example opens **Start from scratch** with its instruction. Each occurrence has a private Numo conversation, history and minddy tools. Routines organize and track work, for example a weekly triage, a review of stale issues or a weekly summary. Numo does not change repository code: for that, [run a code agent](#code-agent-routines).

In **Start from scratch**, keep **Chat** for a routine run by Numo, then choose **Scheduled** or **Event**. Database arrivals are an option in the event list.

- **Scheduled:** choose daily, weekly or monthly, the time and your timezone. Check the first-run preview.
- **Event:** choose issue creation, entry into a target status, a board column becoming empty, assignment, a comment on a followed issue, feedback receipt, or a new database entry. Choose the target status, person or followed issue where requested. A status trigger includes issues created directly in that status. Assignment requires an actual change of assignee. A comment written by a reader does not start a comment routine.

To act when a column runs out of issues, choose **Column becomes empty**, then the **Column** to watch: for example Todo, with an instruction that moves five issues up from the backlog. The routine starts when the last issue in the project leaves that status, including for the trash. It counts every issue in the project, whatever filters your board uses. Moving several issues out together starts it once. Creating or reopening an issue in the column, or changing an issue in another column, does not start it, and neither does a column that was already empty when you created the routine. Conditions apply to the last issue that left. An issue entering the column during the delay, or while the conditions wait, cancels the wait.

For a database arrival, choose **New database entry** in the event list, then a page database in this project. A creation, duplicate, database import or move into that database counts as an arrival. Restoring an entry does not create a new arrival.

**Conditions** are optional: without them, every matching event can start the routine. Set the delay separately under **Start timing**. The small information buttons explain waiting behavior and timing. Pickers use the same status, priority, category and person indicators as the rest of minddy. Use arrow keys and Enter; longer lists include search.

Set the delay after an event if needed, from 0 to 120 minutes. Keep your timezone for Numo's context. Event and database routines listen for future arrivals and have no next scheduled date. Automatic processing requires the instance scheduler; a manual run remains available. Without a scheduler, the project offers no **New routine** and a paused routine cannot be resumed.

## Build conditions that can wait {#conditions}

Use **Add condition** to build one group of up to 16 conditions. Choose **All conditions** (AND) or **Any condition** (OR) for the whole group. Select issue status, assignee, category, priority or effort; for a database, select its typed property. Choose a compatible operator and value. People, categories and databases must belong to this project. Nested groups cannot be added. Saved nested rules keep their meaning; if they cannot be shown as one equivalent group, **Replace conditions** clears them so you can build a new group.

For example: entry into Triage, with all conditions requiring category Backend and priority High. An issue arriving without a category stays waiting. Adding Backend later can start the occurrence. Once consumed, that waiting item cannot start a second occurrence. Leaving the target status cancels it; entering again creates a new waiting item. A reassignment similarly replaces its waiting item.

An entry created without its required property stays waiting until an edit satisfies the filter. Removing a referenced property or changing its type shows a filter error: correct the routine's conditions before continuing. The delay is also respected when a filter becomes true. Feedback receipt includes private and pending feedback; running Numo does not publish it or bypass moderation.

![Scheduled and event modes, one condition group, app icons and discreet information buttons.](/documentation/en/scheduled-routines-workflow.webp)

## Run a code agent on a schedule {#code-agent-routines}

A routine can start [Claude Code, Codex, Antigravity or another coding agent](/docs/code-agent) on one of your computers instead of Numo, for work on the code itself: for example, update the dependencies every Monday, or fix the tests that failed during the week. In **Start from scratch**, choose **Code** and write the instruction. Then choose the computer, the folder, the agent, its [account](/docs/code-agent#code-agent-accounts) when it has several, its model and its reasoning. **Worktree** is on at first, so a run doesn't touch what you have open in the project's folder. On an existing routine, the owner switches between **Chat** and **Code** next to **What runs this routine**, and changes these choices under **Agent and computer**.

To start from an example, choose **Code** on the project's **Routines** page: a card opens **Start from scratch** with the instruction, the day and the time filled in, and you can change them all. **Workflows** lists the workflows worth repeating, the project's own and minddy's. Open one to read its steps, then choose **Make it a routine**.

- **Trigger:** a code agent runs on a schedule only. Choosing **Code** on a routine started by an event replaces that trigger with its schedule.
- **Computer:** one of yours, with minddy or its runner in version 0.60.3 or later. A computer a member shares with you can't run your routines.
- **Workflow followed:** optional. The agent then follows [one of your workflows](/docs/workflows#workflow-routine) at each run, and the instruction can stay empty.
- **Usage:** each run uses your own subscription to the agent, not minddy's AI, so there is no **Spending cap**.
- **Setup:** you do it yourself. Numo and MCP connections can't create such a routine, nor change its instruction or trigger.

The agent has full access to the computer and nobody is there to answer it. It never waits for a permission or a reply: it takes the most reasonable option and says so at the end. Only schedule instructions you would let run unattended, on a repository you trust. See [Limit what the agent can reach](/docs/code-runner#runner-limit-access).

A run starts only while the computer is on, with the desktop app open or the runner running. Otherwise it reads **Waiting for the computer** and starts when the computer is back. If several were missed, only the latest one runs. After 7 days, or at once when **Catch up on a missed run** is off, it reads **Missed: the computer was off**. **Run now** needs the computer to be online.

Open a run in the routine's history to read its conversation and continue it. Only you can open it, and it doesn't appear on the **Agents** page or in the assistant. Other members see when the routine ran and how it ended. You are notified only when a run fails: to hear about the others, ask the agent to open a pull request or comment on an issue.

## Manage and verify runs {#runs}

Open the routine to inspect waiting conditions, change its instruction or trigger, pause it, or review occurrences. On its page, the owner writes the instruction in place (it is saved as you type and stays the same across your open tabs and devices, even while Numo rewrites it), unfolds **Trigger** to change it, chooses the **Spending cap**, and switches between **Active** and **Paused** from the state badge at the top. Pausing, deleting or changing its configuration invalidates waiting items. Re-enabling listens to future events without replaying old arrivals. A manual run can start any trigger type without waiting for its event and also consumes usage.

Right-click a routine in the list to open its latest run without selecting it first; **Open latest run** stays unavailable until the routine has run. The project owner can also choose **Run now**, **Pause** or **Resume**, **Edit** or **Move to trash** from the same menu. **Resume** is unavailable when the instance cannot schedule routines. Other members only see entries that leave the routine unchanged. To create a routine, right-click **Routines** in the project's sidebar and choose **New routine**: the page opens on the composer.

Hold Shift and click routines in the list to select several; a click on the list's empty space clears the selection. **Actions** in the floating bar, or Command+K on macOS or Ctrl+K on Windows/Linux, runs the selected routines you own now, pauses or resumes them, or moves them to the trash after a confirmation; routines of projects you do not own are left unchanged, and each run consumes usage. **Ask Numo** opens Numo with every selected routine in its context.

Each occurrence uses the owner's AI budget with a 15% monthly-budget cap by default, including every Numo call of that occurrence. Open its conversation to inspect the source and outcome. An occurrence runs without you and never asks questions: when a choice is not Numo's to make, such as trashing or merging, it leaves it to you in a message. Write instructions that do not wait for your answer. An occurrence that runs on schedule or that you start with **Run now** can call your [MCP connections](/docs/numo#numo-mcp-connections); one started by an event or a new database entry cannot, because any action in the project can trigger it. When a step cannot be done, for example because a connection fails, the occurrence names the checks it did not make and leaves you a message. Inspect saved results before adjusting a cap or retrying. When ownership is [transferred](/docs/projects#transfer-ownership), the former owner's routines in the project are paused and cannot start new work; the new owner creates the routines that should continue.

An occurrence that ends normally does not notify you. When it finds something you need to act on, Numo leaves you a [message](/docs/notifications-and-inbox#notifications-and-inbox) that opens the item concerned. Each occurrence reads what the routine's last five occurrences found and the messages they sent you, so the same finding reaches you once, and again only when it changes. You are notified automatically when an occurrence fails, is stopped or runs out of budget, and when a scheduled or event occurrence cannot start. The **Routines** switch in your [notification settings](/docs/notifications-and-inbox#notification-preferences) controls these notifications, and **Messages from Numo** controls the messages.

A scheduled occurrence starts only while the instance’s scheduler runs. If the instance was stopped at the scheduled time, or a local instance’s computer was asleep, the occurrence runs once when the instance is back, and its run reads **Ran late: the instance wasn't running at the scheduled time**. Several missed occurrences give one late run, not one each. On an instance that runs on your own computer, the cadence fields of a routine say so.

The cap applies when an included monthly budget is available; an uncapped personal-key mode does not acquire an artificial monthly allowance. A self-hosted instance has no included budget, so its routines show no **Spending cap**.

Project automations from earlier versions no longer run and are not converted into routines. Read the [transition guide](/docs/automation-settings) to recreate a workflow as a routine.
