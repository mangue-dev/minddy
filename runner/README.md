# minddy-runner

Runs minddy's code agent on a machine you keep for it, such as a Mac mini, a
Linux server or a Windows PC, without the desktop app. Conversations you start
from minddy on any device run there with Claude Code, Codex or OpenCode, signed
in on that machine.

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

## Commands

| Command | What it does |
| --- | --- |
| `minddy-runner pair <code> --server <url>` | Pairs the machine with the minddy at that address |
| `minddy-runner start` | Runs in the foreground |
| `minddy-runner service install` / `uninstall` | Starts the runner with the machine, as your account (on Windows, at startup once an administrator approves it, otherwise at sign-in) |
| `minddy-runner status` | Shows the pairing, the CLIs found and the service |
| `minddy-runner repo add <folder>` | Uses a clone already on the machine for the projects that link its remote; you can also choose the folder from minddy, under the message field of a new conversation |
| `minddy-runner update` | Installs the latest version |
| `minddy-runner logout` | Forgets the machine's token and removes the service |

Settings, the token and the log are in `~/.config/minddy-runner`
(`%APPDATA%\minddy-runner` on Windows). Repositories are cloned into
`~/minddy`, with the machine's own git access.

The source is in the [minddy repository](https://github.com/mangue-dev/minddy/tree/main/runner).
