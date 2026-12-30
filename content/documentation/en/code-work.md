---
{
  "id": "code-work",
  "locale": "en",
  "title": "Code work and pull requests",
  "shareHighlights": [
    {
      "text": "pull requests",
      "tone": "sky",
      "icon": "git"
    }
  ],
  "summary": "Hand an issue to your own coding agent with the Agent button and minddy MCP, then review and merge the linked pull request.",
  "topic": "Numo and integrations",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "N03",
    "N04"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 41,
  "sourceRevision": 41,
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
      "lib/pr-code-files.ts",
      "lib/server/agent/pr-security-payer.ts",
      "lib/server/agent/pr-security-scan.ts",
      "components/pull-requests/pr-security-row.tsx",
      "components/agent/build-actions.tsx",
      "components/agent/build-button.tsx",
      "components/agent/use-issue-build.tsx",
      "lib/prompt-delivery.ts",
      "lib/prompt-delivery-context.tsx",
      "components/agent/custom-prompt-dialog.tsx",
      "components/issue-side-panel.tsx",
      "components/comment-follow-up-button.tsx",
      "components/pull-requests/pr-review-comments.tsx",
      "components/settings/account-preferences-section.tsx",
      "components/pull-requests/pr-detail.tsx",
      "lib/pr-review-prompt.ts",
      "components/pull-requests/pr-unresolved-conversations.tsx",
      "lib/server/agent/pr-mention.ts",
      "components/pull-requests/pr-context-actions.tsx",
      "lib/pr-context-menu.ts",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/pull-requests/pr-link-issue.tsx",
      "components/pull-requests/pr-link-target-picker.tsx",
      "lib/bulk-pull-request-links.ts",
      "components/settings/account-issues-section.tsx",
      "components/markdown-image.tsx",
      "components/pull-requests/pr-image-diff.tsx",
      "components/image-viewer.tsx",
      "components/issue-card.tsx",
      "lib/palette-picker.ts",
      "components/use-issue-menu-actions.tsx",
      "lib/use-link-issues-to-pull-request.ts",
      "lib/pr-issue-status.ts",
      "lib/pr-merge-intent.ts",
      "components/issue-pr-context.tsx",
      "components/issue-pr-chip.tsx",
      "components/pull-requests/pr-hover-card.tsx",
      "lib/forge-work-status.ts",
      "lib/server/git/commit-ingest.ts",
      "components/issue-code-work-section.tsx",
      "lib/server/git/commit-link.ts",
      "components/link-commit-dialog.tsx",
      "components/pull-requests/pr-readiness.tsx",
      "lib/code-agent/code-draft.ts",
      "lib/use-my-code-sessions.ts",
      "components/code-agent/code-new-session.tsx",
      "components/issue-pull-requests-section.tsx",
      "lib/server/agent/pr-link.ts",
      "lib/use-pull-request-link.ts",
      "app/api/pull-requests/resolve/route.ts",
      "components/global-pull-request-panel.tsx",
      "lib/pull-request-panel-context.tsx",
      "components/pull-requests/pr-code-sessions.tsx",
      "lib/server/code-sessions/repository.ts"
    ]
  },
  "review": {
    "revision": 41,
    "fact": "agent:claude-code (MIN-1337: the list names the repository when a project links several; checked against app/api/pull-requests/route.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1329: the security scan of pull requests, new #security-scan; checked against lib/server/agent/pr-security-scan.ts, pr-security-payer.ts, pr-security-view.ts and components/pull-requests/pr-security-row.tsx; covered by unit tests; agent review, not human acceptance); agent:claude-code (MIN-1318: the code agent conversations a pull request lists and the one that watches it, in #review-pull-requests; checked against components/pull-requests/pr-code-sessions.tsx and lib/server/code-sessions/repository.ts; covered by unit tests; no figure; agent review, not human acceptance); agent:claude-code (MIN-1358: pull requests open in a side panel outside Code review, in #review-pull-requests, and View pull request opens it; checked against components/global-pull-request-panel.tsx, components/use-issue-menu-actions.tsx and lib/pr-comment-draft.ts; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1331: one **Launch an agent** entry whose window asks for the computer and takes custom instructions; checked against components/agent/build-actions.tsx and components/code-agent/code-launch-dialog.tsx; covered by unit tests; no figure shows it); agent:claude-code (December UI & UX refinements: a link to a pull request minddy holds shows its state icon and its card; checked against components/markdown-link.tsx, components/editor/pull-request-links.tsx and components/editor/link-preview.tsx); agent:claude-code (December UI refinements: #review-pull-requests says that a link to a pull request opens in minddy, and how to open it on the forge, checked against lib/use-pull-request-link.ts, app/api/pull-requests/resolve/route.ts, components/markdown-link.tsx and components/markdown-link-menu.tsx; figure review-pull-requests-workflow recaptured with the labeled sections of the pull request list); agent:claude-code (MIN-1227: #several-pull-requests added for the **Pull requests** row of the issue panel and the status rule with several pull requests, and #link-work and #commits-without-pull-request no longer limit an issue to one open pull request; checked against components/issue-pull-requests-section.tsx, lib/forge-work-status.ts, lib/server/agent/pr-link.ts, lib/bulk-pull-request-links.ts and the locale's catalog; no figure shows these controls); agent:claude-code (UI refinements branch: #external-coding-agents step 3 now says **Launch the agent on** a computer online sends the prompt at once, keeps it in the message field when that computer cannot start the agent (CLI signed out, no repository folder), and opens the issue's running conversation with the prompt in its field instead, checked against lib/code-agent/code-draft.ts, lib/use-my-code-sessions.ts (openDraft), components/code-agent/code-new-session.tsx and components/code-agent/code-sessions-pane.tsx; #link-work points to the Agent menus of notebook and page tasks and sections; rest of the article unchanged; no figure recaptured, the existing figure shows a pull request diff); agent:claude-code (MIN-1206 Agent button: the Build button renamed Agent and turned into a menu with no direct action, the issue panel actions menu without its destinations, and the destinations of the pull request right-click menu, written from components/agent/build-button.tsx, components/issue-side-panel.tsx and components/pull-requests/pr-context-actions.tsx); agent:claude-code (MIN-1206 follow-up: the pull request header button of #review-pull-requests, with Review the pull request and Custom…, written from components/pull-requests/pr-detail.tsx, components/agent/build-actions.tsx and lib/pr-review-prompt.ts); agent:claude-code (MIN-1206: Build button paragraphs of #external-coding-agents, #short-prompts-and-sending, #review-pull-requests and #decision written from components/agent/build-actions.tsx, build-button.tsx, use-issue-build.tsx, lib/prompt-delivery.ts, components/issue-side-panel.tsx, components/pull-requests/pr-detail.tsx, pr-unresolved-conversations.tsx, pr-review-comments.tsx and pr-context-actions.tsx; quoted labels checked against messages/en.json; covered by tests, no browser walkthrough; figure review-pull-requests-workflow not recaptured); agent:claude-code (card menu Merge: the merge confirmation now opens over the current page instead of opening the pull request's tab, checked against components/use-issue-menu-actions.tsx, components/pull-requests/pr-card-merge-host.tsx, components/pull-requests/pr-merge-dialog.tsx and lib/issue-menu-actions.test.ts; merged from a board card in a browser on a local candidate against the preview database with the demo forge; no figure shows this menu, existing figures kept); agent:claude-code (MIN-1069: manual commit link paragraph of #commits-without-pull-request written from lib/server/git/commit-link.ts, components/link-commit-dialog.tsx, components/use-issue-menu-actions.tsx, components/issue-code-work-section.tsx and lib/server/mcp/tools.ts; quoted labels checked against messages/en.json; covered by tests, no browser walkthrough; no figure affected); agent:claude-code (MIN-1067: catch-up sentence of #commits-without-pull-request rewritten from app/api/cron/default-branch-commits/route.ts, vercel.json and the push warning of components/settings/project-git-section.tsx; code_work and reopen sentences checked against lib/server/issue-reads.ts, lib/server/agent/issue-status-sync.ts and lib/server/mcp/tools.ts; quoted labels checked against messages/*.json; rest of the article unchanged; no figure recaptured); agent:claude-code (MIN-1037: commit tracking section #commits-without-pull-request written from lib/server/git/commit-ingest.ts, lib/forge-work-status.ts, lib/server/agent/pr-ingest-core.ts and components/issue-code-work-section.tsx; quoted labels checked against messages/*.json; the receiver was exercised against the preview database; no browser walkthrough; no figure shows this flow; existing figure kept, not recaptured; rest of the article unchanged since the previous review); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1133: fix-prompt sentence of #review-pull-requests written from components/pull-requests/pr-readiness.tsx and pr-detail.tsx, label checked against messages/en.json; figure review-pull-requests-workflow recaptured on a local candidate with response-only demo data and inspected: property pills, branch row, merge state without inner chevron); agent:claude-code (merge state: the merging label shown until the forge confirms the merge, checked against components/pull-requests/use-pr-state-change.ts and pr-readiness.tsx, label checked against messages/en.json; covered by tests, no browser walkthrough; no figure affected); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (en MIN-1337 passage written in English from the code and the catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1329 passage written in English from the code and the catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1318 paragraph self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1358 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1331 wording self-reviewed; agent review, not human acceptance); agent:claude-code (en December UI & UX refinements sentences, written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en December UI refinements passages written in English with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1227 passages self-written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en UI refinements sentences self-written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en Agent button sentences self-written in English; self-reviewed; agent review, not human acceptance); agent:claude-code (en pull request header button sentences of #review-pull-requests self-written in English; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1206 paragraphs self-written in English; self-reviewed; agent review, not human acceptance); agent:claude-code (en card menu Merge clause, self-written in English; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1069 paragraph written from the code and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1067 changed sentences; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1037 section written from the code and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1133 sentence self-written; self-reviewed; agent review, not human acceptance); agent:claude-code (en sentence written from the code; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "issues",
    "minddy-mcp",
    "git"
  ],
  "aliases": [
    "delegate-code-work",
    "plans-and-agents",
    "review-pull-requests"
  ],
  "tags": [
    "Hand an issue to an external coding agent",
    "Review a linked pull request"
  ],
  "figures": [
    {
      "id": "review-pull-requests-workflow",
      "kind": "screenshot",
      "src": "/documentation/en/review-pull-requests-workflow.webp",
      "alt": "Changes tab of the open demonstration PR, with the Security row reading Nothing flagged, the greeting function diff and an unavailable GitHub authorization notice.",
      "caption": "Demonstration PR that remains open and unmerged. Its diff trims the name and uses World for an empty value. This instance cannot request user GitHub authorization; the readiness label does not grant merge permission or prove successful provider CI.",
      "revision": 41,
      "reviewed": true,
      "capturedAt": "2026-12-29",
      "viewport": [
        1528,
        1148
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "review-pull-requests-workflow"
  ]
}
---

minddy tracks the work; your own coding agent, such as Claude Code, Codex or Cursor, changes the code. Hand the issue over with its **Agent** button, let the agent read and update the issue through minddy MCP, then review the linked pull request in minddy before merging. Numo does not write code, open branches or run tests.

## Hand an issue to an external coding agent {#external-coding-agents}

Connect your agent to minddy MCP first so it can read the plan and update its tasks; see [Connect an external assistant to minddy MCP](/docs/minddy-mcp#external-minddy-mcp). The agent runs on your computer or in its own service, with its own subscription or API costs. minddy does not supply it with repository access.

1. Open the issue and describe the expected behavior, constraints and acceptance checks. Write or review the plan in its Plan tab when the work has several steps.
2. Click the **Agent** button at the top right of the issue panel. It opens a menu of where the prompt can go, each with the same choices: **Generate a plan** (or **Review the plan** when one exists) to scope the work without coding, **Implement the issue** to start the change, **Verify the implementation** to have the agent review finished work against the plan and comments, or **Custom…** to write your own instruction. The same destinations appear in the right-click menu of the issue's card.
3. Pick the destination. **Launch an agent** opens a window that asks for the computer, the agent and its model, then a conversation with minddy's [code agent](/docs/code-agent#start-code-conversation) in the assistant's Code mode, and sends the prompt at once. If your agent is already working on the issue, its conversation opens instead, with the prompt in its message field. **Open in Claude Code**, with the name of each agent app connected to minddy MCP, opens the prompt in that app; see [Short prompts and opening in your agent's app](#short-prompts-and-sending). **Copy as prompt** copies it, to paste into your agent in the repository's working copy. Handing over a prompt runs no minddy AI model and uses no AI allowance.
4. Follow the plan progress in the issue as the agent updates its tasks through MCP. Answer its questions in the agent, or add decisions to the issue so the next prompt carries them.

When your agent has commented on the issue through MCP and people comment after it, comments brought in from a linked pull request included, an **Address N new comments** button appears above the comment field. It opens the same destinations as the **Agent** button. The prompt asks the agent to read those comments through MCP and address each one; it does not copy them. A reply under one of the agent's comments keeps waiting until the agent answers in that thread, even if it comments elsewhere on the issue in the meantime; the prompt names those threads and asks the agent to reply inside them. On a board, the issue's card shows how many comments are waiting, clicking that number hands the same prompt to the first destination, and each destination of the card's right-click menu offers **Address the new comments**.

The prompt contents, branch suggestion and language rules are described in [Hand an issue to your coding agent](/docs/issues#copy-issue-prompt).

### Short prompts and opening in your agent's app {#short-prompts-and-sending}

Once an agent is connected to minddy MCP on your account, prompts for issues become short: they name the issue and tell the agent to read it with `minddy_get_issue`, passing the brief for the task. The result starts with that brief, the procedure the full prompt otherwise carries: the plan's status, the branch to continue and what to save and report. Without a connected agent, minddy copies the full prompt. A prompt for **Launch an agent** is always short, since that agent works through minddy MCP. Prompts for pull requests, notebook tasks and setup wizards stay complete.

When Claude Code, Codex or Cursor is connected to minddy MCP, the **Agent** menu offers **Open in Claude Code**, **Open in Codex** or **Open in Cursor** for each one. There is nothing to turn on. The prompt opens in the agent's desktop app as a draft that you check and send yourself. It is copied as well, in case the app does not open, and a prompt too long for the app is only copied. On the mobile layout, minddy offers no app and copies. In the minddy desktop app, opening an app needs an app version that supports it; an older one offers only the copy.

### Keep the work linked to the issue {#link-work}

When the repository is linked to the project, keep the issue identifier in the branch name, the pull request title or a `Fixes MIN-42` line. minddy then attaches the pull request to the issue, and later prompts tell the agent to continue the open pull request on its branch. To attach an issue by hand, use **Link an issue** on the pull request: the command palette opens on the project's issues, and the one you choose is linked once you confirm. Its search accepts an identifier or title words, and a description also lists issues of the project found [by meaning](/docs/navigation#search-by-meaning) under **Related by meaning**.

From a board, right-click an issue and choose **Link to a pull request** to pick, in the command palette, one of its project's open pull requests, drafts included. The entry appears only when that project has at least one such pull request the issue is not linked to yet. With several issues selected, **Actions** offers the same choice for the whole selection, and **Link the other issues to #N** when some of them already have pull request N; right-clicking one of the selected issues offers **Link the other issues to #N** too. **Link to a pull request** links the selected issues that do not have that pull request yet; **Unlink N issues from their pull requests** removes every link of the selection, after you confirm. Links show on the cards immediately, and each card moves at once to the status its pull requests imply, such as **In review** while one is open; a refused link is put back when the board refreshes. A card with an open pull request shows its number, coloured by state, and its merge readiness, the same indicator as on **Code review**; when auto-merge is on, its tooltip adds **Auto-merge** after the state. Hover the number, or the pull request chip at the top of the issue panel, to see the pull request's repository, state and title and, while it is open or a draft, where its checks stand. Click the card to open the pull request.

When an issue has a linked pull request, its right-click menu gathers that pull request's actions in a **Pull request** submenu. **View pull request** opens the pull request in a [side panel](#review-pull-requests) over the board. **Merge** appears when the pull request is open and ready to merge and your provider account can write to the repository; it opens the pull request's usual merge confirmation over the page you are on, where you choose the merge method and commit message or use **Merge with Numo**. **Enable auto-merge** appears while the pull request cannot merge yet and the repository allows auto-merge, and **Disable auto-merge** replaces it once auto-merge is on. **Link to a pull request** links the issue to another open pull request of the project. **Unlink from pull request**, set apart in red at the bottom, removes the link after you confirm.

In **Account settings → Issues → Starting an issue**, **Start the issue or task when I copy its prompt** moves an issue or notebook task that has not started yet into progress when you hand over its implementation prompt, whatever the destination. Leave it off if you copy prompts only to read them. Tasks and sections of the task notebook and of pages offer the same destinations from their **Agent** menus; see the [task notebook](/docs/task-notebook#task-notebook) and [Pages](/docs/pages#page-editor) guides.

### Issues with several pull requests {#several-pull-requests}

An issue can have several pull requests, in any state. The issue panel lists them all under **Pull requests**, open ones and drafts first. Click a pull request to open it. The link icon on that row links another open pull request of the project, and **Unlink pull request #N**, next to each one, removes its link after you confirm without changing the issue's status. The card, the top of the panel and the **Pull request** submenu show one of them: the open or draft one updated last, or the last updated when all are finished.

The issue's status takes all of them into account. While one is open, the issue is in **In review**; when only drafts are left, it is in **In progress**. A merge moves it to **Done** when none of the others is open or in draft, and does not reopen an issue you already marked **Done**. When the last one is closed without a merge, the issue moves to **Done** if another was merged in the meantime. A pull request opened after that puts the issue back in review.

### Work pushed without a pull request {#commits-without-pull-request}

minddy also follows work pushed straight to the linked repository, with the same identifier convention:

- A commit whose message names `MIN-42`, on any branch, is attached to the issue and moves it to **In progress** if it had not started. One commit can name several issues.
- A commit that reaches the default branch with a closing keyword before the identifier, such as `Fixes MIN-42`, `Closes MIN-42` or `Resolves MIN-42`, moves the issue to **Done**. A plain mention on the default branch does not complete it.
- A pushed branch whose name contains the identifier, such as `min-42-keyboard-navigation`, moves the issue to **In progress**.

The issue panel lists these commits under **Commits**, with their title, authors, date and short SHA, and these branches under **Branches**; each one links to the forge. An author who belongs to the project and has connected that forge account appears under their minddy name and avatar; anyone else appears under their forge account. A co-signed commit shows every author. The issue's activity records each push as one line, such as "pushed 3 commits". To name a branch after an issue, open the issue's actions menu and choose **Copy the branch name**.

A pull request keeps priority. Commits pushed to the branch of an open or draft pull request, and the commit its merge produces, belong to that pull request: they are listed there, and the issue's status follows the pull request. A closing commit pushed outside it completes the issue once none of its pull requests is open or in draft. This applies to the issues linked to the pull request: a commit there that names another issue stays that issue's own work. A commit never moves an issue backward, out of **Canceled** or **Duplicate**, or over a status further along. A closed pull request does not send back to **Todo** an issue that a commit completed while the pull request was open.

When a commit's message missed the issue, link the commit by hand: open the issue's actions menu, choose **Link a commit**, then paste the commit's SHA or its URL on the forge. Select **This commit completes the issue** to count it as a closing commit. The link moves the status as a pushed commit does, and the activity records it as "linked commit 8963588". Work that went through a pull request is linked as that pull request: a commit of a pull request linked to the issue is refused, and the message names the pull request. To unlink a commit, select **Unlink commit** on its row under **Commits** and confirm; the issue keeps its status. Numo links and unlinks a commit when you ask, and an agent connected through minddy MCP uses `minddy_link_commit` and `minddy_unlink_commit`.

minddy sees a commit once it is pushed; work that exists only on your computer is not tracked. If a push went unnoticed, minddy reads the default branch again every 15 minutes, and when opening **Code review** refreshes the repository's pull requests. Commits rewritten by a rebase or a force push stay listed. On GitHub, the minddy installation must accept the Push event; until it does, the project's **Git** settings show a link to accept minddy's updated permissions on GitHub, and branch pushes are not seen; on GitLab, minddy turns on push events on the project hook it manages. An agent connected through minddy MCP reads the commits and branches that name an issue, including those of its pull requests, in the `code_work` field of `minddy_get_issue`; changing the status by hand keeps them linked. When a closing commit or a merged pull request completed the issue, an agent that writes another status through `minddy_update_issues` leaves it done, unless it passes `reopen: true` because you asked to reopen the work.

## Review a linked pull request {#review-pull-requests}

Open the pull request linked to an issue, or find it in the pull request list. When a project links several repositories, each row of the list names its repository. Repository access is still required; project membership alone does not grant forge permissions.

Outside **Code review**, a pull request opens in a side panel over the page you are on: from an issue, a mention, a link, a conversation, Home, **Inbox** or the command palette. You can do everything there that its full page offers, then close the panel and carry on where you were. The panel is as narrow as the issue's, so the state of the pull request and its merge are in the **Pull request actions** menu (`…`). **Expand** opens the full page in **Code review**. A comment you started is still there after you expand or close the panel, until you reload minddy. To go to the full page in a new tab instead, hold ⌘ or Ctrl while you click a pull request on an issue.

When you open a link to a pull request from a comment, a page or a Numo answer, the pull request opens in minddy if its repository is linked to one of your projects. The link shows the icon of its state, and pointing at it shows its title and CI. To open it on the forge from a comment or an answer, hold ⌘ or Ctrl while you click.

Read the description and activity, then inspect changed files and diff hunks. Open unresolved conversations and respond in the relevant thread rather than creating an unrelated comment. To hand the remaining feedback back to your agent, open **View conversations** and use **Fix all**, or **Fix** under one conversation. Like the **Agent** button, each opens a menu of **Launch an agent**, each connected app and **Copy as prompt**. The button at the top of an open pull request hands over the whole pull request: in each destination of its menu, **Review the pull request** asks your agent to report problems without changing anything, and **Custom…** takes your own instructions. At **Launch an agent**, you write them in the launch window. When a check fails, a conversation is unresolved, or the branch conflicts or is out of date, the button reads **Fix the pull request**, and each destination offers that fix first: it asks your agent to fix all of it. Otherwise the button reads **Start an agent** in the minddy desktop app and **Agent** elsewhere. File review marks help track your reading; they are not a provider approval. Check commits, CI results and linked issues to confirm the proposed change covers the requested work.

When the code agent worked on the pull request, the page lists those conversations under **Agent conversations**, below its checks and reviews; click one to open it. The conversation that has [**Auto-fix**](/docs/code-agent#code-agent-auto-fix) on for this pull request comes first and says **Watching this pull request**, until auto-fix stops or the pull request is merged or closed. The list holds your own conversations and those the project can read: another member's personal conversation isn't listed.

In a description, a comment or the diff of an image, click an image to open it across the whole window; an image diff opens its **Before** and **After** sides separately. Use **Close** or Escape to return to the pull request.

Mention `@numo` in a pull request comment to ask Numo for a read-only review in a conversation. It reads the pull request and answers; it does not push commits. A mention written on the forge counts only when its author is linked to the owner or a Member (not a reader) of a project that links the repository, and its usage is charged to that project's owner.

What people write on a linked pull request or merge request also appears in the comments of each issue it is linked to: conversation comments, the message of a submitted review, and comments on the code with the file, line and, on GitHub, the excerpt they refer to, replies grouped under them. Bot comments stay on the pull request, except comments on the code. An edit updates the copy, and a comment deleted on GitHub shows as deleted; GitLab does not report deletions. Whenever a pull request gets linked to an issue, by hand or because its branch, title or description names the issue, the comments it already has are brought in with the date they were written, even when that is before the issue existed. Reply under one of these comments to answer on the pull request with your own Git account, as in the pull request view; a code conversation also shows **Resolved** or **Outdated** and offers **Resolve** or **Reopen**. The copies themselves cannot be edited in minddy.

![Changes tab of the open demonstration PR, with the Security row reading Nothing flagged, the greeting function diff and an unavailable GitHub authorization notice.](/documentation/en/review-pull-requests-workflow.webp)

### Security scan {#security-scan}

When a pull request opens in a repository linked to a project, a small AI model reads the code it changes and looks for security risks, such as an injection, a missing access check, an exposed secret or weak encryption. At each new commit, minddy reads again only the files whose changes are new and keeps its result for the others. It scans a draft once it is ready for review. The result is the **Security** row, the first of the pull request's properties. It stays in minddy: nothing is posted on GitHub or GitLab, and the scan never blocks merging.

The row says **Scan in progress**, then **Nothing flagged** or how many files to check. Click it to read, for each flagged file, the kind of risk and a short explanation, and click a file's path to open it in **Changes**. **Dismiss** a finding you have checked: it stays dismissed until those lines change. To hand the findings to an agent, open the **Agent** menu in the same place and choose **Launch an agent**, a connected app or **Copy as prompt**. While a file is left to check, the button at the top of the pull request offers the same thing in its menu: **Fix the security risks**. The prompt says that they come from a small model that is sometimes wrong: the agent checks each one first, and changes nothing for a false alarm. In a conversation where [**Auto-fix**](/docs/code-agent#code-agent-auto-fix) is on for the pull request, minddy sends them by itself.

**Nothing flagged** doesn't mean that the code is safe. The model can flag sound code and miss real problems, so keep reviewing the pull request as usual. It reads code files only, and skips tests, documents, images, lockfiles, translations and generated files. A large pull request is read in several parts, and what a scan had no room for is read at the next commit. Files the scan couldn't read are counted under the result, and the row then says **Nothing flagged, partial scan** if the rest raised nothing.

The scan uses the AI of the pull request's author when their GitHub or GitLab account is connected to the minddy account of a project member, readers excepted. Otherwise, or when the author's AI can't run it, it uses the project owner's. It needs a **Decision model** under [**Decisions**](/docs/ai-settings-and-usage#ai-keys-and-models) in that person's AI settings, and never uses the AI of someone who [hid the project](/docs/projects#hide-project). When neither can run it, the row says **Not scanned** and why. minddy scans a pull request 20 times a day at most.

To turn the scan off, the project owner opens the **Git** tab of the project settings and turns off **Scan pull requests for security risks**. The row then disappears from the project's pull requests.

### Review and merge {#decision}

Use **Request a review** to choose a reviewer when a second review is needed. Check the draft or ready-for-review state, unresolved discussions, requested reviews and provider merge policy.

Merge only after the applicable checks and reviews are satisfied and your provider account has permission. **Merge with Numo** lets Numo write the merge commit title and description from the pull request, then merges as soon as they are ready. The message counts toward your AI usage and appears as **Pull request merge message** in your usage history. When your AI usage is used up, Numo writes nothing and the pull request is not merged: merge it without Numo. While the forge merges, the merge state reads **Merging…**; the pull request shows as merged only once the forge confirms it. A visible action can still be rejected by the forge. If the displayed state is stale, refresh and inspect the provider before repeating an action. A linked preview depends on a real provider deployment.

Right-click a pull request in the list to change its state, merge it or hand it to an agent without opening it. An open pull request offers **Convert to draft** and **Close pull request**, a draft offers **Ready for review** and **Close pull request**, and a closed one offers **Reopen**; each change asks for confirmation. A merged pull request offers no state change. Write actions appear only when your provider account can write to the repository, and stay unavailable until the menu has re-read the pull request. **Merge** appears when the pull request is open, not a draft and ready to merge; it opens the pull request on its usual merge confirmation. An open pull request also lists the destinations of the button at its top, each with **Review the pull request**, **Custom…** and, when a check fails, a conversation is unresolved, or the branch conflicts or is out of date, **Fix the pull request** first. In those cases, **Fix with Numo** appears too: it sends a prompt to Numo with the pull request as context. Numo can read the pull request, answer a review conversation that needs no code change and resolve conversations the branch already addresses, but it does not change code or push commits; for the code changes, use **Fix the pull request**. Permissions and mergeability are checked again when you confirm.
