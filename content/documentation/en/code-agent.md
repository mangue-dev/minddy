---
{
  "id": "code-agent",
  "locale": "en",
  "title": "Code agent",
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
  "revision": 1,
  "sourceRevision": 1,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-18",
  "compatibility": {
    "version": "MIN-1132 (unreleased)",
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
      "components/code-agent/code-chat.tsx",
      "components/code-agent/code-new-session.tsx",
      "components/code-agent/code-model-picker.tsx",
      "components/code-agent/code-approval-card.tsx",
      "components/code-agent/code-file-changes.tsx",
      "components/code-agent/code-todo-list.tsx",
      "components/code-agent/code-context-meter.tsx",
      "components/code-agent/issue-code-sessions.tsx",
      "components/code-agent/code-sessions-pane.tsx",
      "components/code-agent/running-agents-badge.tsx",
      "components/code-agent/code-session-keeper.tsx",
      "components/agent/use-issue-build.tsx",
      "components/settings/account-desktop-section.tsx",
      "lib/settings-sections.ts",
      "lib/code-agent/worktree-cleanup.ts",
      "lib/code-agent/remote.ts",
      "desktop/src/code-agent/worktree.ts",
      "docs/desktop-electron.md"
    ]
  },
  "review": {
    "revision": 1,
    "fact": "agent:claude-code (MIN-1132: written from the code agent's components, settings and desktop runtime listed in compatibility.evidence and from docs/desktop-electron.md; quoted labels checked against messages/en.json; covered by tests and earlier walkthroughs with a simulated desktop bridge, no walkthrough with a real CLI for this article; no figure yet)",
    "language": "agent:claude-code (en self-written; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-18"
  },
  "related": [
    "code-work",
    "minddy-mcp",
    "git"
  ],
  "aliases": [],
  "tags": [
    "Run a coding agent from the desktop app",
    "Follow or continue a code conversation"
  ],
  "figures": [],
  "requiredFigures": []
}
---

The minddy desktop app can run the coding agent installed on your computer, Claude Code, Codex or OpenCode, and show its work as a conversation. The agent runs as it would in a terminal, with your own account, settings and subscription; minddy shows what it does, passes your messages and answers, and keeps the conversation with the issue or pull request it is about. To hand work to an agent outside minddy instead, see [Code work and pull requests](/docs/code-work#external-coding-agents).

## Set up the agent on your computer {#code-agent-setup}

You need the minddy desktop app and at least one of Claude Code, Codex or OpenCode installed on the same computer.

1. Open **Account settings → Code**. Under **Code agents**, each CLI shows its version and whether it is signed in. Click **Sign in** next to one that is not: its own sign-in opens in a terminal. Finish there, then click **Check again**. minddy never sees your credentials. For OpenCode, **Add a provider** opens the terminal to add a model provider; its models then appear in the model picker.
2. Open the project's **Project settings → General**. Under **This computer**, click **Choose folder** next to **Repository folder** and pick the folder where the project's repository is cloned. The folder must be in a git repository. Its location stays on this computer and is never sent to minddy; each member picks their own. **Forget** unlinks it.

Each conversation gets minddy's MCP tools without any setup, so the agent can read and update the issue. They appear under **Account settings → MCP → Connected apps**, one per computer and CLI, where you can revoke them. If the agent cannot reach minddy, the conversation says so and the agent works without those tools.

## Start a conversation {#start-code-conversation}

- **On an issue**: click **Agent** at the top right of the issue panel, choose **Launch the agent**, then the kind of work. The assistant opens in its **Code** mode, with the prompt in the message field: check it, then send it. If your agent is already working on that issue, its conversation opens instead.
- **On a pull request**: click **Start an agent** at the top of an open pull request. The first message asks the agent to read the pull request and report before changing anything. A pull request from a fork cannot be checked out and shows a message.
- **From the assistant**: open the assistant, select **Code**, then write a message. The project is shown on the left under the message field, the agent on the right.

Under the message field, the agent's button opens its choices: **Model and reasoning**, the **Harness** (Claude Code, Codex or OpenCode) and **Permissions**. **Ask first** asks before anything beyond reading, **Auto** runs routine actions and asks about risky ones, and **Full access** runs everything without asking. Until you pick one, the agent uses your own settings. **Fast mode** appears for models that offer it. You can change the model, reasoning and permissions during a conversation; they apply from the next message. The harness is fixed once the conversation has started. Your picks are kept for the next conversation, on this computer and the others you sign in to.

### Where the agent works {#code-agent-worktrees}

minddy prepares a git worktree in the repository folder before the first message, under `.minddy/worktrees/`, which git ignores. An issue gets one worktree on a branch named after it, such as `min-42-login`, shared by all of its conversations and those of its pull requests. A pull request without an issue gets one on its head branch, and a conversation from the assistant gets its own branch. After that, the agent decides what to do with git; minddy does not commit or push.

## Follow and steer the agent {#follow-code-turn}

The conversation shows the agent's text and each action as a line, such as **Ran**, **Edited** or **Called** a tool on a server, with a command's output folded under it. A sub-agent shows as a block with its own actions. When the agent keeps a task list, **Agent's tasks** stays above the message field with its progress. A percentage under the message field shows how full the agent's context is; when the agent summarizes its conversation to free up context, a line says so. After a turn, the files it created, edited or deleted show under its answer; click one to see its diff.

Use **Stop** to interrupt a turn. While the agent works, you can still write: **Send when the agent is done** queues the message (**Queued**, with **Remove from queue**), and the send button either adds it to the current turn (**Send now**) or, when the agent does not accept that, stops it first (**Stop the agent and send**). Type `/` to list the agent's own commands. You can attach files to a message; the agent receives them with it.

When the window is not in front, a system notification tells you that the agent finished, stopped on an error, or is waiting for you.

### Answer questions and permission requests {#code-agent-approvals}

When the agent asks a question or needs permission to use a tool, a card replaces the message field. Answer the question, or choose **Allow** or **Deny**. A request that the agent stopped waiting for, after an interruption, shows as expired.

## Pull requests {#code-agent-pull-requests}

Ask the agent to commit, push and open a pull request when you are ready; minddy does not do it for it. Once the forge reports the pull request, minddy finds it from the conversation's branch, shows it in the conversation and links it to the issue, as for any branch named after an issue. Review and merge it as described in [Review a linked pull request](/docs/code-work#review-pull-requests).

## Read or continue from another device {#code-agent-other-devices}

Every member of the project can read a conversation, live, with who started it and the agent, model and permissions it uses. An issue's conversations, and those of its pull requests, are in the issue panel's **Code** tab. On a board, a card shows the avatar of each member whose agent is working on it, and its tooltip says whether that agent is working or waiting for an answer. Only the person who started a conversation can write in it; others see a line saying so.

A conversation runs on the computer that started it. While the desktop app is open on that computer, you can continue it from the web or your phone: send messages, stop a turn and answer requests. When that computer is offline, the conversation is read-only elsewhere. New conversations start only in the desktop app.

## Clean up worktrees {#code-agent-worktree-cleanup}

minddy removes a worktree by itself once its pull requests are merged or closed, its issue is closed, or after 30 days without use. It keeps any worktree with uncommitted changes, or where an agent is working, and the branch always stays. **Account settings → Code → Worktrees** lists them with the space they take on disk: **Clean up now** runs the cleanup at once, and the remove button removes one after confirmation. The next message in its conversation makes the worktree again.

**Usage & billing** shows, under **Coding agents**, the plan usage that each signed-in agent reports, when you click **Show coding agents’ usage**. The agent's work counts against its own plan, not minddy's AI allowance.

## When the agent cannot start {#code-agent-troubleshooting}

- The agent isn't installed or isn't signed in on this computer: open **Account settings → Code**, install or sign in, then click **Check again**.
- **No repository folder for this project on this computer**: choose the folder in **Project settings → General → This computer**.
- **Couldn't prepare the worktree.**: git's own message follows. Check the repository folder, then send the message again.
- The previous session couldn't be resumed: the agent's earlier session is gone, so the conversation continues in a new one, without the earlier context.
- The agent no longer offers the conversation's model: pick another one.
