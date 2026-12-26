---
{
  "id": "code-agent",
  "locale": "en",
  "title": "Code agent",
  "shareHighlights": [
    {
      "text": "agent",
      "tone": "peach",
      "icon": "agent"
    }
  ],
  "summary": "Run Claude Code, Codex or OpenCode from the minddy desktop app: start a conversation on an issue, a pull request or a project, follow the agent's work and answer its requests.",
  "topic": "Numo and integrations",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "N12",
    "N13"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 33,
  "sourceRevision": 33,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-26",
  "compatibility": {
    "version": "0.60.1 (release review)",
    "editions": [
      "Cloud",
      "self-hosted"
    ],
    "profiles": [
      "desktop",
      "web",
      "mobile"
    ],
    "evidence": [
      "lib/code-agent/engine/claude-trust.ts",
      "lib/code-agent/approval-summary.ts",
      "lib/server/code-sessions/agent-conversations.ts",
      "components/code-agent/agents-page.tsx",
      "components/code-agent/agents-session-list.tsx",
      "components/code-agent/code-session-actions.tsx",
      "components/code-agent/code-start-intro.tsx",
      "components/code-agent/code-cloning-step.tsx",
      "components/code-agent/code-chat.tsx",
      "components/code-agent/code-new-session.tsx",
      "components/code-agent/code-no-machine.tsx",
      "lib/code-agent/use-code-machine-choice.ts",
      "components/code-agent/code-model-picker.tsx",
      "components/code-agent/code-approval-card.tsx",
      "components/code-agent/code-file-changes.tsx",
      "components/code-agent/code-next-replies.tsx",
      "lib/code-agent/next-replies.ts",
      "lib/code-agent/agent-context.ts",
      "components/code-agent/code-todo-list.tsx",
      "components/code-agent/code-context-meter.tsx",
      "components/code-agent/issue-code-sessions.tsx",
      "components/code-agent/code-sessions-pane.tsx",
      "components/code-agent/running-agent-pill.tsx",
      "components/code-agent/code-session-keeper.tsx",
      "lib/code-agent/code-activity.ts",
      "components/agent/use-issue-build.tsx",
      "components/settings/account-desktop-section.tsx",
      "lib/settings-sections.ts",
      "lib/code-agent/worktree-cleanup.ts",
      "lib/code-agent/remote.ts",
      "lib/code-agent/live-text.ts",
      "lib/code-agent/engine/worktree.ts",
      "lib/code-agent/engine/own-folder.ts",
      "components/settings/account-code-machines-section.tsx",
      "components/code-agent/add-machine-wizard.tsx",
      "components/code-agent/code-place-picker.tsx",
      "components/code-agent/code-folder-browser.tsx",
      "lib/code-agent/engine/folders.ts",
      "lib/code-agent/runner-install.ts",
      "lib/code-agent/runner-scripts.ts",
      "runner/src/main.ts",
      "runner/src/repos.ts",
      "runner/src/service.ts",
      "components/code-agent/code-machine-share.tsx",
      "lib/code-agent/use-code-machines.ts",
      "lib/server/code-sessions/sharing.ts",
      "runner/src/loop.ts",
      "docs/desktop-electron.md",
      "components/code-agent/wizard-code-folders.tsx",
      "components/create-project-wizard.tsx",
      "components/agent/use-code-agent-launcher.ts",
      "components/agent/use-scratchpad-build.tsx",
      "components/pages/page-task-surface.tsx",
      "lib/code-agent/page-context.ts",
      "lib/code-agent/code-draft.ts",
      "lib/use-my-code-sessions.ts",
      "components/agent/build-actions.tsx",
      "components/code-agent/code-pull-request-button.tsx",
      "components/code-agent/code-pull-requests-button.tsx",
      "components/code-agent/code-create-pull-request.tsx",
      "components/code-agent/code-pull-request-options.tsx",
      "lib/server/code-sessions/auto-fix.ts",
      "lib/server/code-sessions/pull-request-defaults.ts",
      "components/settings/account-code-pull-requests-section.tsx",
      "lib/issue-prompt.ts",
      "components/code-agent/code-launch-dialog.tsx",
      "lib/code-launch-context.tsx",
      "components/settings/project-code-repo-section.tsx",
      "lib/server/mcp/code-folder-tools.ts",
      "lib/server/code-sessions/machine-requests.ts"
    ]
  },
  "review": {
    "revision": 33,
    "fact": "agent:claude-code (MIN-1292: an agent links a folder of its computer to the project, in #code-agent-without-folder; checked against lib/server/mcp/code-folder-tools.ts, lib/server/code-sessions/machine-requests.ts and lib/code-agent/agent-context.ts; covered by unit tests; no figure); agent:claude-code (MIN-1321: the project's folder is chosen in the Code tab of the project settings, on each computer; checked against components/settings/project-code-repo-section.tsx and lib/settings-sections.ts; covered by unit tests; no figure); agent:claude-code (MIN-1331: #start-code-conversation, the window that asks for an agent's settings wherever one is launched; checked against components/code-agent/code-launch-dialog.tsx, lib/code-launch-context.tsx and components/agent/build-actions.tsx; covered by unit tests; no figure shows it); agent:claude-code (MIN-1346: the Auto-open preference in #code-agent-auto-fix; checked against lib/issue-prompt.ts, lib/server/mcp/tools.ts and components/settings/account-code-pull-requests-section.tsx; covered by unit tests; no figure); agent:claude-code (MIN-1344: what a conversation shows while a computer clones the repository; checked against runner/src/loop.ts, lib/code-sessions-api.ts, components/code-agent/code-cloning-step.tsx and the locale's catalog; covered by unit and route tests; no figure); agent:claude-code (MIN-1345: a repository's own agent settings load on an added computer too; checked against runner/src/engine.ts; no figure); agent:claude-code (MIN-1327: the context bar in #follow-code-turn; checked against lib/code-agent/context-usage.ts, components/code-agent/code-context-meter.tsx and Claude Code 2.1.354; covered by unit tests; no figure); agent:claude-code (MIN-1315: #code-agent-auto-fix, the account preferences for auto-merge and auto-fix and what the agent is told about them; checked against lib/server/code-sessions/pull-request-defaults.ts, lib/code-agent/agent-context.ts, components/settings/account-code-pull-requests-section.tsx and the locale's catalog; covered by unit and route tests; no figure); agent:claude-code (December UI & UX refinements: the CI icon stands before the pull request's number, the settings under the message field stay readable once the conversation started, and a notification opens the Agents page; checked against components/code-agent/code-pull-request-button.tsx, components/code-agent/code-place-picker.tsx and lib/code-agent/session-notifications.ts); agent:claude-code (MIN-1325: #follow-code-turn, the mentions in the agent's messages and when it writes plain text instead; checked against lib/code-agent/agent-context.ts and components/assistant/chat-message.tsx; covered by unit tests; no figure); agent:claude-code (MIN-1319: #agents-page and #code-agent-pull-requests, the button that asks the agent for a pull request, where it shows and when it is hidden; checked against components/code-agent/code-create-pull-request.tsx, components/code-agent/code-session-header.tsx, components/code-agent/code-chat.tsx and the locale's catalog; covered by unit tests; no figure); agent:claude-code (MIN-1307: #agents-page, #code-agent-pull-requests and #code-agent-auto-fix, several pull requests in one conversation, how they are found, their order and each one's own options; checked against lib/code-agent/worked-branches.ts, lib/server/code-sessions/repository.ts, components/code-agent/code-pull-requests-button.tsx and the locale's catalog; covered by unit and route tests; no figure); agent:claude-code (MIN-1308: #code-agent-without-folder, #start-code-conversation, #code-agent-share, #agents-page and #code-agent-troubleshooting, a conversation without the project's folder or without a project; checked against lib/code-agent/engine/own-folder.ts, components/code-agent/code-place-picker.tsx, components/code-agent/code-new-session.tsx, app/api/code-sessions/mcp-token/route.ts and the locale's catalog; covered by unit and route tests; no figure); agent:claude-code (MIN-1302: #follow-code-turn, the replies the agent suggests after its last message, how one is sent and who sees them; checked against lib/code-agent/next-replies.ts, components/code-agent/code-next-replies.tsx and components/code-agent/code-chat.tsx; covered by unit tests; no figure); agent:claude-code (MIN-1300: #agents-page, unread conversations under the waiting group, the blue dot, and the shimmer and dot of the Agents icon; checked against lib/code-agent/code-activity.ts, lib/code-agent/session-groups.ts, components/code-agent/code-session-row.tsx and components/app-rail.tsx and the locale's catalog; the article has no figure); agent:claude-code (MIN-1291: #code-agent-setup, #start-code-conversation, #code-agent-worktrees and #code-agent-troubleshooting, the project's folder can be any folder, in git or not, and what a folder without git changes; checked against lib/code-agent/engine/repo-store.ts, lib/code-agent/engine/worktree.ts, components/code-agent/code-folder-browser.tsx, components/code-agent/code-new-session.tsx and the locale's catalog; covered by unit tests; no figure); agent:claude-code (UI & UX refinements: what the changed files, a message sent mid-turn, the CI icon of the pull request and the worktree icon show; checked against components/code-agent/code-file-changes.tsx, components/code-agent/code-chat.tsx, components/code-agent/code-pull-request-button.tsx and components/code-agent/code-place-picker.tsx and the locale's catalog; no figure shows it); agent:claude-code (MIN-1290: #start-code-conversation says what the context pills of a new conversation send to the agent, how to leave one out and where they stay; checked against lib/code-agent/page-context.ts, components/code-agent/code-new-session.tsx, components/assistant/assistant-context-bar.tsx and the locale's catalog; covered by unit tests; no figure); agent:claude-code (MIN-1299: #code-agent-setup, the desktop app no longer asks about a repository's own agent settings, which load as in a terminal, and a runner still leaves them out; checked against lib/code-agent/engine/repo-trust.ts, desktop/src/main.ts and runner/src/engine.ts; no figure shows it); agent:claude-code (MIN-1275: #code-agent-setup says what the app does with a repository's own agent settings, that folders belong to their server and that a server over plain HTTP on the network runs no agent; #code-agent-runner and #code-agent-share say what removing and sharing a computer end and limit; #code-agent-approvals, #code-agent-auto-fix and #code-agent-worktree-cleanup each gain a sentence; checked against lib/code-agent/engine/repo-trust.ts, lib/desktop/ipc-main.ts, lib/server/code-sessions/sharing.ts, lib/code-agent/approval-summary.ts and lib/code-agent/engine/worktree.ts; no figure); agent:claude-code (December UI refinements: #agents-page says how to pin a conversation, checked against components/code-agent/code-session-actions.tsx, components/code-agent/agents-session-list.tsx and the locale's catalog; the section with the coding agents of the other computers is removed from Usage & billing; checked against app/(app)/billing/page.tsx and components/billing/code-cli-usage.tsx; no figure shows it); agent:claude-code (MIN-1253: #code-agent-other-devices, Numo and minddy MCP read the conversations, checked against lib/server/assistant/tools/agent-conversations.ts and lib/server/mcp/agent-conversation-tools.ts; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1252: #code-agent-auto-fix added for the pull request's **Auto-merge** and **Auto-fix** options, linked from #agents-page; checked against components/code-agent/code-pull-request-button.tsx, lib/server/code-sessions/auto-fix.ts and the locale's catalog); agent:claude-code (MIN-1234: #agents-page adds **Group by** with date and project, kept on the account, and the six conversations a group shows before the rest; checked against components/code-agent/agents-page.tsx, lib/code-agent/session-groups.ts and the locale's catalog); agent:claude-code (MIN-1234: #agents-page added for the Agents page, with its groups, filter, conversation menu and shortcut, and its entry in #start-code-conversation; #code-agent-setup and #code-agent-share say that a folder's full path shows on hover, for the members a computer is shared with too; #start-code-conversation says the model list has no default entry; #follow-code-turn shows the context as a bar; checked against components/code-agent/code-context-meter.tsx, lib/code-agent/model-options.ts, components/code-agent/code-model-picker.tsx, components/code-agent/code-folder-name.tsx, lib/server/code-sessions/remote.ts, components/code-agent/agents-page.tsx, components/code-agent/agents-session-list.tsx, components/code-agent/code-session-actions.tsx, components/code-agent/code-start-intro.tsx, lib/keyboard/shortcuts.ts and messages/en.json; walked through in the browser on the preview database with simulated computers; no figure); agent:claude-code (MIN-1233: the agent works in the repository folder unless **Worktree** is on: #code-agent-worktrees rewritten, with the matching sentences of #code-agent-share, #start-code-conversation and the pull request section; checked against components/code-agent/code-place-picker.tsx, components/code-agent/code-new-session.tsx, lib/code-agent/cli-preference.ts, lib/code-agent/engine/worktree.ts, lib/code-agent/engine/session-manager.ts, lib/code-agent/agent-context.ts and messages/en.json; covered by unit tests; no figure); agent:claude-code (MIN-1219: #code-agent-runner links to the new Personal cloud runner guide; rest of the article unchanged; no figure); agent:claude-code (UI refinements branch: #code-agent-setup adds the project wizard's **Folder on your computers** on **Link a repository** (this computer in the desktop app and the person's own runners online, linked once the project exists, an error toast when a link fails) checked against components/code-agent/wizard-code-folders.tsx and components/create-project-wizard.tsx; #start-code-conversation says an issue's prompt is sent at once and stays in the message field when the computer cannot start the agent, and adds Shift+A and the notebook and page entry points (notebook project choice, the page's project only when the person can write to it, pending page changes saved first and **Could not save the page.** stopping the launch) checked against lib/code-agent/code-draft.ts, lib/use-my-code-sessions.ts, components/agent/use-code-agent-launcher.ts, components/agent/use-scratchpad-build.tsx, components/scratchpad/scratchpad-task.tsx and components/pages/page-task-surface.tsx; rest of the article unchanged; the article has no figure); agent:claude-code (MIN-1215: #code-agent-share added for sharing a computer you added with the members who can edit chosen projects (menu item, the wizard's last step, desktop apps and old runners excluded, several conversations at once), what those members can and cannot do there, the agent reaching minddy with the member's own access in that project only and none of the computer's own MCP servers or connectors, OpenCode refusing those conversations, and unsharing; #start-code-conversation lists the computers shared with the project, #code-agent-other-devices points to it, and #code-agent-troubleshooting gains the unshared line; checked against components/code-agent/code-machine-share.tsx, components/code-agent/add-machine-wizard.tsx, components/settings/account-code-machines-section.tsx, components/code-agent/code-place-picker.tsx, lib/code-agent/use-code-machines.ts, lib/server/code-sessions/sharing.ts, lib/server/code-sessions/remote.ts, app/api/code-sessions/mcp-token/route.ts, lib/server/mcp/tool-capabilities.ts, lib/code-agent/claude-protocol.ts, lib/code-agent/engine/opencode.ts, runner/src/loop.ts, runner/src/engine.ts and messages/en.json; covered by unit and route tests; not checked with a real shared runner; no figure); agent:claude-code (MIN-1216: the board sentence of #code-agent-other-devices now describes the pill that replaces the card's plan, pull request and new-comment chips while an agent works: the agent's logo, the starter's avatar only when it is someone else, and the turn's label; checked against components/code-agent/running-agent-pill.tsx, components/issue-card-face.tsx, lib/code-agent/turn-kind.ts and messages/en.json; covered by unit tests; no figure shows it); agent:claude-code (MIN-1214: #start-code-conversation says the Code mode shows for anyone with a project to write to, what it shows in place of the message field with no computer connected, online or with a CLI ready, and the order in which the computer of a new conversation is chosen; checked against components/code-agent/code-no-machine.tsx, components/code-agent/code-new-session.tsx, lib/use-my-code-sessions.ts, lib/code-agent/use-code-machine-choice.ts and messages/en.json; covered by unit tests; no figure); agent:claude-code (MIN-1213: #code-agent-other-devices says the agent's reply shows as it is written on the owner's other devices, and other members see each message once saved; checked against lib/code-agent/live-text.ts, lib/code-agent/use-code-live-text.ts, lib/use-code-session.ts and app/api/code-sessions/[id]/live/route.ts; covered by unit tests; not checked in the running app; no figure shows it); agent:claude-code (MIN-1212: #code-agent-runner added for the runner on another computer (pairing wizard, service at start or sign-in, clones in ~/minddy, repo add, Computers list, update and removal), the computer menu under the message field and per computer in Agent, conversations started from the web or phone, the other computers' usage and the clone and busy failures; checked against components/settings/account-code-machines-section.tsx, components/code-agent/add-machine-wizard.tsx, components/code-agent/code-place-picker.tsx, components/code-agent/code-folder-browser.tsx, components/code-agent/code-new-session.tsx, components/agent/build-actions.tsx, lib/code-agent/runner-scripts.ts, runner/src/ and messages/en.json; covered by unit tests and the runner bundle run unpaired on macOS; no walkthrough with a paired runner yet; no figure); agent:claude-code (MIN-1132: written from the code agent's components, settings and desktop runtime listed in compatibility.evidence and from docs/desktop-electron.md; quoted labels checked against messages/en.json; covered by tests and earlier walkthroughs with a simulated desktop bridge, no walkthrough with a real CLI for this article; no figure yet); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (en MIN-1292 paragraph self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1321 sentences self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1331 wording self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1346 paragraph self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1344 sentences self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1345 passage self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1327 sentences self-written in the locale's register; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1315 paragraphs self-written in English with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en December UI & UX refinements sentences, written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1325 paragraph self-written in English in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1319 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1308 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1302 paragraph self-written in English in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1300 passages self-written in English with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en UI & UX refinements passages self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1290 paragraph self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1299 passage self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1275 passages self-written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en December UI refinements passages written in English with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1253 paragraph in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (en MIN-1252 passages self-written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1234 passages self-written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1233 passages self-written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1219 sentence self-written; self-reviewed; agent review, not human acceptance); agent:claude-code (en UI refinements passages self-written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1215 passages self-written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1216 sentence self-written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1214 paragraph self-written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1213 sentence self-written; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1212 runner passages self-written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en self-written; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-26"
  },
  "related": [
    "code-runner",
    "code-work",
    "minddy-mcp",
    "git"
  ],
  "aliases": [],
  "tags": [
    "Run a coding agent from the desktop app",
    "Follow or continue a code conversation",
    "Run the agent on another computer",
    "Share a computer with a project's team",
    "Find your code conversations on one page",
    "Have the agent fix a failing CI"
  ],
  "figures": [],
  "requiredFigures": []
}
---

The minddy desktop app can run the coding agent installed on your computer, Claude Code, Codex or OpenCode, and show its work as a conversation. The agent runs as it would in a terminal, with your own account, settings and subscription; minddy shows what it does, passes your messages and answers, and keeps the conversation with the issue or pull request it is about. The agent can also run on another computer you keep for it, such as a Mac mini, a server or a PC, without the desktop app: see [Run the agent on another computer](#code-agent-runner). To hand work to an agent outside minddy instead, see [Code work and pull requests](/docs/code-work#external-coding-agents).

## Set up the agent on your computer {#code-agent-setup}

You need the minddy desktop app and at least one of Claude Code, Codex or OpenCode installed on the same computer.

1. Open **Account settings → Code**. Under **Code agents**, each CLI shows its version and whether it is signed in. Click **Sign in** next to one that is not: its own sign-in opens in a terminal. Finish there, then click **Check again**. minddy never sees your credentials. For OpenCode, **Add a provider** opens the terminal to add a model provider; its models then appear in the model picker.
2. Open the project's **Project settings → Code**. Under **Project folder**, click **Choose folder** on the line of this computer and open the folder the agent should work in, then click **Use this folder**. It can be any folder: the clone of the project's repository, or [a folder without git](#code-agent-worktrees). In a folder inside a git repository, minddy takes the top of the repository. Each member picks their own. minddy keeps the folder's name and path: hover its name, here or in **Folder** on any device, to see the full path. **Forget** unlinks it from this computer. The tab lists your other computers too: while [one you added](#code-agent-runner) is online, **Choose folder** opens its folders from any device; on another computer with the desktop app, choose the folder there. When you create a project, its **Link a repository** step also offers **Folder on your computers**: this computer in the desktop app, and each computer you added that is online. **Choose folder** picks the project folder on each one, and minddy links them once the project exists. A folder that cannot be linked then, for example because its computer went offline, shows an error; choose it again from **Folder**, as described in [Start a conversation](#start-code-conversation).

Each conversation gets minddy's MCP tools without any setup, so the agent can read and update the issue. They appear under **Account settings → MCP → Connected apps**, one per computer and CLI, where you can revoke them. If the agent cannot reach minddy, the conversation says so and the agent works without those tools.

A repository, or any other folder, can carry its own settings for coding agents, such as hooks, plugins, skills or MCP servers. In the desktop app they load as they would in a terminal, and they can run commands on your computer before the agent asks you anything: only choose a folder whose contents you trust, and for a repository, its contributors. On a computer you added, they load too, with nobody at its screen: see [Limit what the agent can reach](/docs/code-runner#runner-limit-access).

Project folders belong to the server you chose them from: connect the app to another minddy server, and you choose them again there. The app doesn't run the agent for a self-hosted server whose address on your network starts with `http://`, because anyone on that network could send it commands: serve it over HTTPS. A local instance on this computer isn't concerned.

## Run the agent on another computer {#code-agent-runner}

The minddy runner runs the agent on a computer without the desktop app, on macOS, Linux or Windows. It runs as a service of your user account on that computer, with the CLIs signed in there, and starts with the computer. It needs git, and Node.js 24 or later, which its install command downloads on macOS and Linux when it is missing. On Windows, install Node.js first. To set up a server or a computer at home for it, with an account that holds only what the agent needs, see [Personal cloud runner](/docs/code-runner).

1. Open **Account settings → Code → Computers** and click **Add a computer**.
2. Give the computer a name and an icon.
3. Choose its **System**, copy the command and run it in a terminal on that computer, or over SSH. On Windows, run it in PowerShell; no administrator rights are needed. With **How to install** set to **Prompt for an agent**, you paste a prompt in a coding agent already running there instead. The command carries a pairing code, valid once for 15 minutes; **Regenerate**, next to its time limit, makes another one.
4. The window moves on once the computer reports in. Sign in to at least one CLI on that computer with the command shown; the list updates by itself.

On Linux and Windows, the runner starts when the computer starts, before anyone signs in. On Windows, the install asks once for administrator approval; without it, the runner starts when your account signs in, and `minddy-runner service install` run in a PowerShell opened as administrator makes it start with Windows. On a Mac, it starts when your account signs in: on a Mac kept for it, turn on automatic login. With FileVault on, automatic login is not available: the Mac asks for the disk password at startup, then signs your account in and starts the runner.

The runner clones a project's repository the first time a conversation needs it, into the `minddy` folder of your home folder, with that computer's own access to the repository: an SSH key, the GitHub or GitLab CLI, or a credential helper. While it does, the conversation says **Cloning the repository to the computer…** under your message, and the agent starts once the clone is done: this can take a minute or more. Keep minddy open until then, or you may not see why a clone failed. To use a clone already on that computer, run `minddy-runner repo add` followed by its folder there. You can also choose the folder from any of your devices: see [Start a conversation](#start-code-conversation). minddy shows that computer's folder names, never its files.

**Computers** lists the desktop apps you signed in to and the computers you added, with a green dot on those online. **Update available** shows when a computer's runner is older than minddy: **Update** installs the new version once no conversation is running on it. The menu of a computer renames it, changes its icon or removes it. Removing a computer you added ends its access to your account at once; its conversations stay readable. The connections of its CLIs leave **Account settings → MCP → Connected apps** as well.

### Share a computer with a project's team {#code-agent-share}

A computer you added runs several conversations at once; how many depends on its power. Only you can use it until you share it. **Share with projects**, in its menu, lists the projects you can edit: check those whose members may use it, then click **Save**. The window that adds a computer offers the same choice at its last step, **Share with your team**. A desktop app can't be shared, and a computer whose runner is too old says **Update this computer to share it.**

Members who can edit a checked project then find that computer, your name after its own, in the computer menu of that project only. Their conversations use its CLIs and the accounts signed in on it, and the agent can run any command there with that computer's user account: share it only with people you would trust at its keyboard. **Folder** shows them **Chosen by** and your name, and hovering it shows the full path of that project's folder. They don't see its other folders or its usage, and they can't choose its folders, rename, update or remove it. In their conversations, the agent uses minddy with their own access, in that project only, and can't read their [personal conversations](#code-agent-other-devices). The MCP servers and connectors set up on that computer stay out of their conversations, and OpenCode can't run them: they use Claude Code or Codex there. Unchecking a project refuses new messages from its members at once; their conversations stay readable. A turn they have running on it stops.

The agent can read whatever the computer's user account can read, including the runner's connection to minddy. So once you have shared a computer, its agent reaches minddy in the conversation's project only, in your own conversations too, and without the tools reserved for the project's owner. An agent working there [without a project](#code-agent-without-folder) doesn't reach minddy at all. To lift that limit, or if you no longer trust someone who used the computer, remove it and add it again. A share ends by itself when you can no longer edit the project.

## Start a conversation {#start-code-conversation}

From an issue, a pull request, a page or the task notebook, **Launch an agent** opens a window with the settings of the conversation: the **Computer**, the **Project** and its **Folder**, with **Worktree**, then the **Harness**, which is the agent's CLI, the **Model** with its **Reasoning**, and the **Permissions**. It shows your last choices: change what you need, then press Enter or click **Launch**. The project is the one of the issue, pull request or page and cannot be changed; from the notebook, you choose it there. When the agent cannot start with these settings, for example because the CLI is signed out or the repository folder is missing on that computer, the window says why and **Launch** stays unavailable. Closing the window starts nothing.

- **On an issue**: click **Agent** at the top right of the issue panel, choose **Launch an agent**, then the kind of work. **Custom…** adds a field for your own instructions to the window. Once you launch, the assistant opens in its **Code** mode and sends the prompt at once. If your agent is already working on that issue, its conversation opens instead, with the prompt in its message field. On a board, Shift+A on a hovered card opens the window for its implementation.
- **From the task notebook or a page**: open the **Agent** menu of the notebook's header, of a task or of a section, and choose **Launch an agent**; Shift+A on a hovered task does the same. The conversation starts with the prompt. From the notebook, the window opens on the project on screen when you can write to it, otherwise on the first project you can; the notebook closes when you launch. From a page, the agent runs in the page's project, offered only when you can write to it; the page's pending changes are saved when you launch, and if that fails, **Could not save the page.** appears and nothing starts. See the [task notebook](/docs/task-notebook#task-notebook) and [Pages](/docs/pages#page-editor) guides.
- **On a pull request**: open the menu of the button at the top of an open pull request, choose **Launch an agent**, then what it should do: **Review the pull request** asks it to report problems without changing anything. The branch of a pull request from a fork is not in the repository, so its conversation cannot start with **Worktree** on: a message says so.
- **From the Agents page**: open **Agents** in the rail, then write a message. The sentence above the message field names the model, the computer and the project; click one to change it. See [The Agents page](#agents-page).
- **From the assistant**: open the assistant, select **Code**, then write a message. On the left under the message field, a button shows the project's icon and the computer; the agent is on the right. The button opens the **Computer**, the **Project** and its **Folder** on that computer. The computers listed are yours, this one first, then those other members share with the project, then **Add a computer**; one that is offline cannot be chosen; the models and permissions offered are those of the CLI on the chosen computer. **Folder** shows the name of the project's folder there, and its list also offers [**No folder**](#code-agent-without-folder). On this computer and on a computer you added, **Choose folder**, in the same list, opens the computer's folders: open the one the agent should work in, then click **Use this folder**. On another computer with the desktop app, choose the folder on that computer. **Worktree**, under the folder, gives the conversation [its own copy of the repository](#code-agent-worktrees). An icon after the computer's name marks a conversation that works in a worktree or without a folder.

In a new conversation, context pills above your message show what minddy tells the agent about what you have open: the project, then the issue, pull request, page or other item on screen, the issues or the passage you selected. Click the eye on a pill, **Ignore this context**, to leave that item out, and click it again to put it back; a selected passage has a cross that removes it. The pills go with your first message and stay visible on it; the next messages add none. When you launch the agent from an issue or a pull request, that item and its project appear on the first message in the same way. Items from a project other than the conversation's are not added.

Under the message field, the agent's button opens its choices: **Model and reasoning**, the **Harness** (Claude Code, Codex or OpenCode) and **Permissions**. The model list names models only: a new conversation starts on the one the harness runs by default, and when the harness doesn't say which, **Choose a model** asks you to pick one before you send. **Ask first** asks before anything beyond reading, **Auto** runs routine actions and asks about risky ones, and **Full access** runs everything without asking. Until you pick one, the agent uses your own settings. **Fast mode** appears for models that offer it. You can change the model, reasoning and permissions during a conversation; the model and reasoning apply from the next message, and the permissions can also change [while the agent works](#code-agent-approvals). The harness is fixed once the conversation has started. Your picks are kept for the next conversation, on this computer and the others you sign in to.

The **Code** mode is always there, even without a project and even when none of your computers can run the agent. In place of the message field, it then says **No computer is connected**, that your computers aren't online, with when each was last seen, or that no CLI is ready on them; **Add a computer** opens the steps above. The message field comes back by itself once one of your computers is online. A new conversation starts on the computer last picked for the project while it is online, else on this computer in the desktop app, else on a computer online that has the project's repository.

### Where the agent works {#code-agent-worktrees}

The agent works directly in the project's folder as it is: in a git repository, on the branch checked out there, next to your uncommitted changes, which it is told to leave out of its commits. Conversations on the same project share that folder and its branch.

To keep a conversation apart, turn on **Worktree** under the folder before its first message. It is off at first, then keeps your last choice, on this computer and the others you sign in to. minddy then prepares a git worktree in the repository folder, under `.minddy/worktrees/`, which git ignores. An issue gets one worktree on a branch named after it, such as `min-42-login`, shared by its conversations started with it on and those of its pull requests. A pull request without an issue gets one on its head branch, and a conversation from the assistant gets its own branch. A conversation stays where it started: the button under the message field still opens these settings, which can no longer be changed.

A folder without git has no branch and no worktree: every conversation works directly in it. On this computer, **Worktree** isn't shown for such a folder; on another one, turning it on changes nothing. The files changed at the end of a conversation are then those the agent reported, without their diff, and git keeps no earlier version to go back to.

In both cases, the agent decides what to do with git; minddy does not commit or push.

### Without a project or a folder {#code-agent-without-folder}

A conversation can do without the project's folder, for a question, some research or a personal task. Under **Folder**, choose **No folder**: the agent works in an empty folder that minddy keeps for this conversation on the computer, with no repository and no worktree. The conversation still belongs to its project. A new conversation starts this way by itself when the chosen computer has no folder for the project. An issue or a pull request is about the project's code, so minddy asks first: choose the folder, or click **Continue without a folder**.

Under **Project**, **No project** starts a conversation that belongs to you alone: it runs on one of your own computers, without a folder, and nobody else can open it. Numo can read it while it is open on the **Agents** page. The agent still reaches your projects through minddy's MCP tools, except on a computer you have shared. A conversation keeps the project it started with, or none.

The files the agent writes without a folder stay on that computer, even after you delete the conversation. Ask the agent for their path, or ask it to save them where you want them.

The agent can also give the project its folder. Ask it to start the project in a new folder, or tell it where the code already is: it creates the folder if needed, then links it to the project on that computer, as you would in **Project settings → Code**. The project's next conversations on that computer work in this folder; the current one keeps its own. If the project already has another folder there, the agent is told to ask you before replacing it. On a computer another member shares with you, it can't link a folder.

## The Agents page {#agents-page}

**Agents**, under **Code review** in the rail along the left edge of the window, opens a page for your code conversations; so does G then C. On a phone, open it from the menu in the bar at the bottom of the screen.

The list on the left holds your conversations from all your projects, in three groups: **Waiting for you**, when the agent asks a question or needs permission, or when a conversation ended and you have not opened it since, **Running**, and **Inactive**. A blue dot marks those unread conversations. **Group by**, at the top of the list, arranges them by date or by project instead, with those that have none under **No project**; the choice is saved to your account and applies on all your devices. A group shows its first six conversations; **Show more** displays the rest. A conversation you pin with **Pin conversation**, in its menu, leaves its group for **Pinned**, at the top of the list, until you unpin it; your pins are saved to your account and no one else sees them. Each conversation shows its title, its CLI, its pull request or its issue, and its model and reasoning. The field at the top filters them by title, project, CLI, issue or pull request, and **New conversation**, next to it, starts another one.

While one of your agents works, on this computer or another one, the **Agents** icon shimmers in the rail. Then a dot stays on it until you open the conversation: blue when the agent finished or stopped on an error, orange when it is waiting for your answer. Opening the conversation on one device clears the dot on the others. On a phone, **Agents** shows the same signals in the menu.

An open conversation shows its title at the top, with a link to its pull request once it has one. Until then, once the agent has changed files, **Create PR** takes that place in a conversation you started, except one without a folder: click it to [ask the agent for a pull request](#code-agent-pull-requests). While that pull request is open, an icon before its number shows where its CI and its merge stand. The arrow next to the link opens its [automatic options](#code-agent-auto-fix) for the person who started the conversation. When the conversation has several pull requests, a button such as **3 pull requests** takes the link's place and lists them with their number, branch and state; the **⋯** button next to an open one opens its own options. **Conversation actions**, at the top right, pins or renames the conversation, opens it in a new tab, copies its link, opens its issue or deletes it; right-click a conversation in the list for the same actions. Only the person who started a conversation can pin, rename or delete it, and it cannot be deleted while its agent works or waits for an answer. A deleted conversation cannot be recovered; the code the agent wrote stays.

The assistant's **Code** mode lists the same conversations, so you can follow one from any other page.

## Follow and steer the agent {#follow-code-turn}

The conversation shows the agent's text and each action as a line, such as **Ran**, **Edited** or **Called** a tool on a server, with a command's output folded under it. A sub-agent has a row of its own at the point where the agent launched it, such as **Sub-agent running** with its task. Click it to open its conversation in a side panel: what the agent asked it, its actions, its answer and, when the agent reports them, its model and reasoning. You can read it but not write to it. If the agent ends its turn while a sub-agent still works, the row stays above the agent's answer until the sub-agent finishes. A command the agent leaves running, such as a development server, has a row too, **Command running in the background**, which stays above the answer in the same way. Click it to see the whole command, and **Stop** to end that command without stopping the agent. OpenCode shows these rows from version 2. When the agent keeps a task list, **Agent's tasks** stays above the message field with its progress. A small bar to the right of the model, under the message field, shows how full the agent's context is; hover it for the percentage and the tokens. It moves as the agent works. When the agent does not say how much context it has, the number of tokens used shows instead. When the agent summarizes its conversation to free up context, a line says so. When the agent is done, the files it created, edited or deleted show at the end of the conversation, five at first; **Show more** displays the others. Click one to see its diff.

When the agent names something in minddy, such as an issue, a pull request, a page or an objective, it shows as a mention with its current name, as in Numo's answers: click it to open it. The agent needs minddy's tools for this; without them, or for something it did not find in minddy, it writes plain text or a link.

After its last message, the agent can suggest up to three replies above the message field, such as opening a pull request, running the tests or answering the question it ended on. Click one to send it exactly as it reads; what you had started to write stays in the message field. The suggestions disappear once you send a message, and only a person who can write in the conversation sees them. The agent writes them itself and leaves them out when none stands out.

Use **Stop** to interrupt a turn. While the agent works, you can still write: **Send when the agent is done** queues the message (**Queued**, with **Remove from queue**), and the send button either adds it to the current turn (**Send now**) or, when the agent does not accept that, stops it first (**Stop the agent and send**). A message added to the current turn shows among its steps, at the point where you sent it. Type `/` to list the agent's own commands. You can attach files to a message; the agent receives them with it.

When minddy's window is not in front, the desktop app shows a system notification when an agent finishes, stops on an error, or is waiting for you, whichever computer runs the conversation. Click it to open the conversation on the Agents page. The notification goes away once you open the conversation, on this computer or on another device.

When no desktop app is open on any of your computers, for example while a [runner](#code-agent-runner) works, the notification goes to your phone or tablet instead, or to your other registered devices if you have none. [Enable notifications on the device](/docs/applications#devices-and-notifications) first. While the desktop app is open, your phone gets nothing, even if the computer is locked.

### Open a side chat {#code-side-chat}

A side chat is a second conversation beside the one you are in: ask a question about the work, or try an idea, without interrupting the agent or adding to its conversation. It works with Claude Code, Codex and OpenCode. Click ⋯ at the top of the conversation, then **Side chat**. A panel opens over the conversation: it lists the side chats of that conversation, and your first message in the field at the bottom starts another one.

Its agent knows the main conversation up to that moment and works in the same folder, so it can read and edit the same files. It continues the main conversation: it uses the same model, reasoning and permissions, and follows them when you change them there. What you write in the side chat stays out of the main conversation.

The two agents can send each other short notes, for example when a file the other one uses has changed. A note shows in both conversations, as **Sent to the main conversation** in one and **From a side chat** in the other. An agent at work reads it during its turn when its CLI accepts messages then; otherwise it reads it with your next message. A note never starts a turn, and an agent sends three at most between two of your messages.

Side chats show only in this panel, not among your conversations. When one finishes or asks you something while it is closed, its main conversation is marked unread and a dot appears on ⋯. In an open side chat, the arrow leads back to the list, and its own ⋯ menu renames or deletes it. A side chat cannot have side chats, and deleting the main conversation deletes the ones it has.

### Answer questions and permission requests {#code-agent-approvals}

When the agent asks a question or needs permission to use a tool, a card replaces the message field. Answer the question, or choose **Allow** or **Deny**. A request that the agent stopped waiting for, after an interruption, shows as expired. A request too long to show in full can only be denied.

You can change **Permissions** while the agent works, even with a request open. With Claude Code and OpenCode 2, the change applies from the agent's next action; a request already shown still waits for your answer. With Codex, the running turn keeps its permissions and the change applies from the next one: the picker then says **Applies once the agent finishes this turn**. To restrict Codex right away, use **Stop**.

## Pull requests {#code-agent-pull-requests}

Ask the agent to commit, push and open a pull request when you are ready; minddy does not do it for it. On the **Agents** page, **Create PR**, at the top of a conversation without a pull request where the agent changed files, sends that request for you as a message in the conversation. The button is hidden while the agent works or waits for an answer. Once the forge reports the pull request, minddy finds it from the branch the agent worked on, shows it in the conversation and links it to the issue, as for any branch named after an issue. In the project's folder, that branch is the one the agent switched to, committed on or pushed. Review and merge it as described in [Review a linked pull request](/docs/code-work#review-pull-requests).

A conversation can have several pull requests: the agent fixes something after a merge, or splits its work over two branches. At the end of each turn, minddy notes every branch the agent committed to and shows the pull request of each one, as soon as it exists. This includes the branches of the worktrees the agent made itself. A branch without a pull request isn't listed. A merged or closed pull request stays, after those still open. Each open one has its own [automatic options](#code-agent-auto-fix).

### Merge and fix the CI automatically {#code-agent-auto-fix}

On the **Agents** page, a conversation you started shows its pull request at the top. While that pull request is open, the arrow next to its link opens two options. When the conversation has several pull requests, open their list and use the **⋯** button next to one: you set each pull request separately.

- **Auto-merge** has the forge merge the pull request as soon as it is ready, like the option on the pull request's page. It is unavailable for a draft, for a pull request that can merge now, and in a repository that doesn't allow it.
- **Auto-fix** sends the agent a message when the pull request's CI ends with a failed check. The agent looks for the cause, fixes it and pushes to the pull request's branch. It works with Claude Code, Codex and OpenCode, on the conversation's computer, with its model and permissions: with **Ask first**, the agent still waits for your approval. It is unavailable for a pull request from a fork, whose code comes from outside the repository. The agent may run code that other people pushed to that branch while you aren't watching: keep the option on only if you trust everyone who can push to it.

minddy waits for all the checks to end, then asks for one fix per commit. If the agent is working, the message waits for the end of its turn. If the computer is offline, minddy looks at the CI again when it is back online. Canceled checks don't ask for a fix. After three fixes in a row without a passing CI, **Auto-fix** stops; turn it on again to continue. Only one conversation fixes a pull request: turning **Auto-fix** on in another one turns it off in the first.

By default, **Auto-fix** is on and **Auto-merge** is off for the pull requests opened during your conversations. To change this, go to **Account settings → Code → Pull requests**: what you choose there applies to each pull request opened from then on during your conversations, and its own menu still changes it. **Auto-merge** then waits for a draft to be marked ready and, on GitLab, for a pipeline to start; it applies only to pull requests opened with the GitHub or GitLab account you connected to minddy, and stops waiting if a new commit is pushed. A pull request opened before the conversation, or from a fork, keeps both options off.

minddy tells the agent that these options decide, even when the repository's instructions say otherwise: it doesn't watch the CI or turn on auto-merge by itself, unless you ask it to in the conversation.

**Auto-open** is in the same settings and is off by default. When it is on, the prompt that implements an issue asks the agent to push its work and open the pull request by itself once it is done. If the issue already has an open pull request, the agent pushes to it. The repository's instructions keep priority over this option: if they forbid opening a pull request, the agent follows them. It applies to every prompt that implements an issue, including those you copy or send to another agent, and to no other request: planning, verifying and custom prompts stay the same.

## Read or continue from another device {#code-agent-other-devices}

Every member of the project can read an issue's conversations, and those of its pull requests, live, with who started them and the agent, model and permissions they use. They are in the issue panel's **Code** tab. A conversation started outside an issue, or on a pull request linked to none, is personal: only the person who started it can open it, even with its link. On a board, the card of an issue an agent is working on shows a pill in place of its plan, pull request and new comments: the agent's logo, the avatar of the member who started it when that is not you, and what it was asked to do: **Planning**, **Reviewing** or **Working**. Its tooltip names every agent at work on the issue and says whether each one is working or waiting for an answer. Only the person who started a conversation can write in it; for others, the message field is disabled and says so.

[Numo](/docs/numo#continue) can read your conversations too, and those of the other members on an issue or on a pull request linked to an issue. An assistant connected through [minddy MCP](/docs/minddy-mcp) reads the same ones with `minddy_list_agent_conversations` and `minddy_get_agent_conversation`. Neither can list or read a conversation another member started outside an issue.

A conversation runs on the computer chosen when it started. While that computer is online, with the desktop app open or the runner running, you can continue it from the web or your phone: send messages, stop a turn and answer requests. The agent's reply appears there as it writes; other members see each message a few seconds later, once it is saved. When that computer is offline, the conversation is read-only elsewhere. From the web or your phone, you can also start a conversation on any of your computers online, or on one shared with the project: see [Share a computer with a project's team](#code-agent-share).

## Clean up worktrees {#code-agent-worktree-cleanup}

minddy removes a worktree by itself once its pull requests are merged or closed, its issue is closed, or after 30 days without use. It keeps any worktree with uncommitted changes, or where an agent is working, and the branch always stays. **Account settings → Code → Worktrees** lists them with the space they take on disk: **Clean up now** runs the cleanup at once, and the remove button removes one after confirmation. The next message in its conversation makes the worktree again. Files that git ignores, such as a `.env` file or build output, don't count as changes and are deleted with the worktree.

**Usage & billing** shows, under **Coding agents**, the plan usage that each signed-in agent reports, when you click **Show coding agents’ usage**. The agent's work counts against its own plan, not minddy's AI allowance.

## When the agent cannot start {#code-agent-troubleshooting}

- The agent isn't installed or isn't signed in on this computer: open **Account settings → Code**, install or sign in, then click **Check again**.
- **No folder for this project on this computer**: choose the folder in **Project settings → Code**, or, for a new conversation, click **Continue without a folder**.
- **Choose this project's folder on the computer running this conversation.**: on a computer you added, click **Choose folder** and open the project's folder on it. On a computer with the desktop app, choose the folder there.
- **Couldn't prepare the worktree.**: git's own message follows. Check the project's folder, then send the message again.
- **The minddy version on this computer only takes git repositories. Update it to use this folder.**: update the desktop app or the runner on that computer, then choose the folder again.
- **Update minddy on the chosen computer to work without a folder.**: update the desktop app or the runner on that computer, or choose the project's folder.
- The previous session couldn't be resumed: the agent's earlier session is gone, so the conversation continues in a new one, without the earlier context.
- The agent no longer offers the conversation's model: pick another one.
- **The computer couldn't clone this project's repository. Check its access to the repository.**: on that computer, check that git can clone the repository with its SSH key or credentials, or run `minddy-runner repo add` with an existing clone.
- **The computer is busy. Try again in a moment.**: the runner is waiting to update and starts no new conversation until it has.
- A computer you added stays offline: on it, `minddy-runner status` shows its pairing, the CLIs it finds and whether its service is installed.
- **This computer is no longer shared with this project. Nothing was sent.**: its owner unchecked the project. Start a conversation on another computer.
