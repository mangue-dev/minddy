---
{
  "id": "task-notebook",
  "locale": "en",
  "title": "Task notebook",
  "shareHighlights": [
    {
      "text": "notebook",
      "tone": "butter",
      "icon": "note"
    }
  ],
  "summary": "Write quick notes and checkboxes in your personal minddy notebook, then promote a task to a project issue with Numo when it needs tracking.",
  "topic": "Plan and find work",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "W17"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 15,
  "sourceRevision": 15,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-26",
  "compatibility": {
    "version": "0.60.1 (release review)",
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
      "components/scratchpad/scratchpad-modal.tsx",
      "components/scratchpad/start-tasks.ts",
      "components/scratchpad/scratchpad-task.tsx",
      "components/scratchpad/task-item-view.tsx",
      "lib/keyboard/shortcuts.ts",
      "lib/keyboard/keyboard-context.tsx",
      "components/scratchpad/scratchpad-trigger.tsx",
      "components/editor/rich-editor.tsx",
      "components/editor/document-editor.tsx",
      "components/editor/comment-editor.tsx",
      "components/scratchpad/scratchpad-editor.tsx",
      "lib/scratchpad-search.ts",
      "components/command-palette.tsx",
      "components/editor/mobile-editor-toolbar.tsx",
      "components/editor/find-bar.tsx",
      "lib/keyboard/find-shortcut.ts",
      "components/pages/blocks/math.ts",
      "components/editor/math-edit-menu.tsx",
      "components/editor/block-selection.ts",
      "lib/use-mention-sources.ts",
      "lib/use-numo-mentionables.ts",
      "components/agent/build-button.tsx",
      "components/agent/build-actions.tsx",
      "components/agent/use-scratchpad-build.tsx",
      "components/agent/use-code-agent-launcher.ts",
      "components/scratchpad/section-copy-extension.ts"
    ]
  },
  "review": {
    "revision": 15,
    "fact": "agent:claude-code (MIN-1331: one **Launch an agent** entry whose window also asks for the project; checked against components/agent/use-code-agent-launcher.ts and components/code-agent/code-launch-dialog.tsx; covered by unit tests; no figure shows it); agent:claude-code (UI refinements branch: #task-notebook replaces **Copy all as prompt** and the copy controls with the header's **Agent** button (launch minddy's code agent on a computer, open in a connected app, copy as prompt), the ⋯ menu reduced to **Remove done and dropped tasks**, the heading button **Send the section to an agent** opening the same destinations for the section, a task's **Agent** submenu, Shift+A and Shift+P on a hovered task with typing keeping its letters, and the start-on-copy option applying whatever the destination, checked against components/scratchpad/scratchpad-modal.tsx, components/agent/build-button.tsx, components/agent/build-actions.tsx, components/agent/use-scratchpad-build.tsx, components/agent/use-code-agent-launcher.ts, components/scratchpad/task-item-view.tsx, components/scratchpad/section-copy-extension.ts, components/scratchpad/scratchpad-editor.tsx and messages/en.json; rest of the article unchanged; figure task-notebook-steps not recaptured and now shows the header without the Agent button); agent:claude-code (MIN-899: the notebook's `@` menu offering the pages of every non-hidden project with their project's name, opening a cited page in its project, and leaving out the notebook itself checked against lib/use-mention-sources.ts, lib/use-numo-mentionables.ts, lib/use-numo-mentionables.test.tsx and components/scratchpad/scratchpad-modal.tsx; the other mention types listed checked against lib/use-feature-mentions.ts; rest of the article unchanged since the previous review; no figure recaptured, the existing figure shows no `@` menu); agent:claude-code (Command/Ctrl+F find and replace bar in the open notebook checked against components/scratchpad/scratchpad-editor.tsx, components/editor/find-bar.tsx and lib/keyboard/find-shortcut.ts; equations (the `/` Equation entry, `$…$` typed in a line, click to edit the LaTeX with a live preview in a popover or phone sheet, red error, empty save removing it, `$… and `$` fence Markdown with prices kept as text) checked against components/pages/blocks/math.ts, components/editor/math-edit-menu.tsx and lib/pages-math.test.ts; the pointer to block selection (drag, Escape, Command/Ctrl+A) in the shared editor checked against components/editor/block-selection.ts and components/scratchpad/scratchpad-editor.tsx; rest of the article unchanged since the previous review; no figure recaptured, the existing figure does not show the changed controls); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 1 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (en MIN-1331 wording self-reviewed; agent review, not human acceptance); agent:claude-code (en UI refinements passages self-written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-673 summary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-26"
  },
  "related": [
    "issues",
    "numo",
    "pages"
  ],
  "aliases": [],
  "tags": [
    "Capture notes in the private notebook"
  ],
  "figures": [
    {
      "id": "task-notebook-steps",
      "kind": "screenshot",
      "src": "/documentation/en/work-task-notebook.webp",
      "alt": "Localized demonstration tasks in the personal notebook.",
      "caption": "The notebook keeps personal steps outside the project issue hierarchy. The sample task states remain unchanged.",
      "revision": 15,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        1156,
        1048
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "task-notebook-steps"
  ]
}
---

## Capture the thought {#task-notebook}

Open the task notebook from the personal application controls, or use Command+Shift+K on macOS and Ctrl+Shift+K on Windows/Linux when focus is outside editable text. It is an account-owned scratchpad for notes and checkboxes. Add context, organize it into sections if useful, and use task checkboxes to track small personal steps before they become project issues.

To find a task again, open the command palette with Command+K on macOS or Ctrl+K on Windows/Linux and type words from it. Tasks still to do appear under **Task notebook**, with their section; completed and canceled tasks and questions do not. Choose one to open the notebook on that task. Before you type, the palette does not list notebook tasks.

The notebook uses the same editor as project pages, with the same block handles: hover a block to drag it, open its menu or add a block with **+**. Type `/` to insert a task, listed first, or a heading, list, quote, **Callout**, code block, **Equation**, **Toggle** or divider, or choose **Dictate a task** to speak tasks aloud. The notebook is still saved as Markdown, so Numo and connected agents read the same tasks and states. Select text to format it or add a link. Select whole blocks the same way as on a page, by dragging across them, with a selection rectangle drawn from beside or below the notes, with Escape or with Command/Ctrl+A, as described in the [Pages guide](/docs/pages#editor-formatting). Paste or drop an image or a video, or choose **Image** or **Video** in the `/` menu, to insert it in a note. Other kinds of files belong in pages. On a phone, the toolbar above the keyboard replaces the block handles, the selection toolbar and the typed `@` menu; the [Pages guide](/docs/pages#editor-formatting) describes it. Command+F on macOS or Ctrl+F on Windows/Linux opens the same [find and replace bar](/docs/pages#find-and-replace) as on a page while the notebook is open.

Type `@` in a note to mention a person, project, issue, objective, page, pull request, routine, cycle, MCP server or date, from any of your projects. The menu lists the pages of every project, each followed by its project’s name so two pages with the same title stay apart. Hidden projects are left out. Click a mention to open what it points to, such as a page in its project.

The **Agent** button at the top of the notebook hands the whole notebook to a coding agent. Its menu offers **Launch an agent**, which runs minddy's [code agent](/docs/code-agent#start-code-conversation) on the computer and in the project you choose, and closes the notebook, **Open in** each agent app connected to minddy MCP, and **Copy as prompt**. **Launch an agent** appears when one of your computers can run the agent in a project you can write to. The **Notebook actions** menu (`…`) offers **Remove done and dropped tasks**. Removal asks for confirmation, deletes completed and canceled tasks with the headings they leave empty, and keeps tasks to do or in progress.

To hand over less, rest the pointer on a heading and click the button beside it, **Send the section to an agent**: it opens the same destinations for the section, from the heading down to the next heading of the same or a higher level. A task's menu (`…`) and its right-click menu have an **Agent** submenu with the same destinations, for the task, its subtasks and the headings above it. While the pointer rests on a task, Shift+A launches the code agent on it and Shift+P hands it to the first connected app, or copies it when none is connected; while you type in the notebook, these keys write their letters. If **Start the issue or task when I copy its prompt** is enabled in **Account settings** → **Issues**, handing over a prompt, whatever the destination, also moves its pending tasks to in progress.

The notebook is private rather than a project wiki. Choose a project page for information that colleagues must share. Numo can read or update the notebook when you request it, but another member's project membership does not make your notebook a shared document.

![Localized demonstration tasks in the personal notebook.](/documentation/en/work-task-notebook.webp)

## Promote a task {#promote-note}

Promotion uses Numo and needs available AI usage or a compatible personal key.

1. Open the task’s menu and choose **Promote to issue**. The notebook closes and Numo opens with a prepared request containing the task and its subtasks.
2. Check the destination project. The current project is used when you are browsing one; from a global surface, specify it in the conversation.
3. Review and send the request. Opening the conversation alone has not created an issue.
4. After Numo reports creation, open the issue and check its identifier, scope and properties. Check that the task’s context was preserved and add any missing acceptance conditions. The prepared request also asks Numo to remove the task from the notebook once the issue exists, so look for it in the issue rather than in the notebook.

If creation fails or the result is unclear after a network error, search for the resulting issue before promoting again. Keep unrelated notebook sections intact when asking Numo to change a task, and read the result to confirm it changed the intended checkbox rather than replacing the whole notebook.
