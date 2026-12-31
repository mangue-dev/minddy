# minddy-runner

Runs minddy's code agent on a machine you keep for it, such as a Mac mini, a
Linux server or a Windows PC, without the desktop app. Conversations you start
from minddy on any device run there with Claude Code, Codex, OpenCode, Google
Antigravity, GitHub Copilot, Kimi Code or another agent that speaks the Agent
Client Protocol, signed in on that machine.

## Install

In minddy, open **Account settings → Code → Computers → Add a computer**. It
shows a command with a single-use pairing code, to run on the machine:

```bash
curl -fsSL https://www.minddy.app/runner/install.sh | sh -s -- --pair ABCD-2345
```

On Windows, in PowerShell (no administrator rights needed):

```powershell
& ([scriptblock]::Create((irm https://www.minddy.app/runner/install.ps1))) -Pair ABCD-2345
```

A self-hosted minddy serves the same scripts from its own address. The script
installs Node.js 24 when it is missing (on Windows, install Node.js first:
Microsoft Defender blocks a script that downloads a program), installs the
runner, pairs it and installs its service. Then sign in to at least one CLI on the machine.

The code works once, for 15 minutes, and only the last one minddy showed works.
Pairing prints the minddy account the machine now belongs to: conversations
started from that account run commands on it, so check that it is yours. A
machine already paired must be removed with `minddy-runner logout` first.

## Commands

| Command | What it does |
| --- | --- |
| `minddy-runner pair <code> --server <url>` | Pairs the machine with the minddy at that address |
| `minddy-runner start` | Runs in the foreground |
| `minddy-runner service install` / `uninstall` | Starts the runner with the machine, as your account (on Windows, at startup once an administrator approves it, otherwise at sign-in) |
| `minddy-runner status` | Shows the pairing, the CLIs found and the service |
| `minddy-runner account add <claude\|codex> <name>` | Adds another account to Claude Code or Codex and signs it in, in this terminal |
| `minddy-runner account login` / `remove <claude\|codex> <name>` | Signs an added account in again, or signs it out and removes it |
| `minddy-runner account list` | Shows the accounts added and whether they are signed in |
| `minddy-runner agent add <name> <command> [arguments]` | Adds an agent that speaks the Agent Client Protocol (ACP) |
| `minddy-runner agent list` / `remove <name>` | Shows the agents added with their commands, or removes one |
| `minddy-runner agent share` / `unshare <name>` | Lets the members this machine is shared with use `antigravity`, `copilot`, `kimi` or an added agent, or keeps it to yourself again |
| `minddy-runner repo add <folder>` | Uses a clone already on the machine for the projects that link its remote; you can also choose the folder from minddy, under the message field of a new conversation, which takes any folder, in git or not |
| `minddy-runner update` | Installs the latest version |
| `minddy-runner logout` | Removes the machine from minddy, forgets its token and removes the service |

Settings, the token and the log are in `~/.config/minddy-runner`
(`%APPDATA%\minddy-runner` on Windows). Repositories are cloned into
`~/minddy`, with the machine's own git access.

## Several accounts

A CLI uses the account it is signed in with on the machine. To add another
Claude or ChatGPT subscription, name it and sign it in there:

```bash
minddy-runner account add claude "Work"
```

minddy then offers the account next to the model of a conversation. Each added
account signs in to a folder of its own in `~/.config/minddy-runner/code-accounts`
and shares everything else with your own CLI: settings, instructions, skills and
saved sessions. The runner never reads its credentials. minddy offers teammates
who share the machine the CLI's own account only. Their agents still run as your
user there, so share it with people you trust with your files.

## Other agents

The runner finds Claude Code, Codex, OpenCode, Google Antigravity, GitHub
Copilot and Kimi Code by itself once they are installed. Any other agent
that speaks the [Agent Client Protocol](https://agentclientprotocol.com) is
added by its command:

```bash
minddy-runner agent add "Qwen" qwen --acp
```

Install it and sign in to it on the machine first. The command runs as your user
each time a conversation uses the agent, and from time to time to read its
models, so it is only ever taken from this terminal, never from minddy. It is
kept in `~/.config/minddy-runner/code-accounts`.

Teammates who share the machine can use Claude Code and Codex, without the MCP
servers you set up in them. They are not offered OpenCode, which cannot leave
those servers out. Google Antigravity, GitHub Copilot, Kimi Code and the agents
you added are yours alone until you share them, each by its name:

```bash
minddy-runner agent share antigravity
minddy-runner agent share "Qwen"
```

The agent then runs for them with its account on this machine. The first three
leave your MCP servers out too; an agent you added keeps its own.
`minddy-runner agent unshare` takes it back; conversations already running with
it go on until they stop. Everyone uses the subscriptions signed in on the
machine, so check that each provider's terms allow it.

## Agent settings kept in the repositories

A repository can carry settings for its coding agents: hooks,
plugins, skills, MCP servers and permissions. The runner loads them, as the
desktop app does. They come with the branch and can run commands on the machine
without asking, with nobody watching: link only repositories whose contributors
you know, and do not start a conversation on a stranger's pull request.

Claude Code and Codex ignore part of these settings until someone accepts the
folder in a terminal. The runner accepts it for you: it sets
`hasTrustDialogAccepted` for the repository in Claude Code's `.claude.json`, and
starts Codex with the folder trusted and its hooks allowed, which changes
nothing in your Codex settings. GitHub Copilot loads a repository's MCP servers,
hooks and skills only once you have trusted its folder in Copilot itself, which
the runner cannot do for you. Rules set by the machine's administrator, such
as Claude Code's `managed-settings.json`, still apply.

The source is in the [minddy repository](https://github.com/mangue-dev/minddy/tree/main/runner).
