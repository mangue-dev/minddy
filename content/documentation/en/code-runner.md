---
{
  "id": "code-runner",
  "locale": "en",
  "title": "Personal cloud runner",
  "shareHighlights": [
    {
      "text": "cloud runner",
      "tone": "sky",
      "icon": "cloud"
    }
  ],
  "summary": "Turn a server you rent or a computer at home into a dedicated computer for minddy's code agent, set up so that the agent reaches only what you give it.",
  "topic": "Numo and integrations",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "N14"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 9,
  "sourceRevision": 9,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-31",
  "compatibility": {
    "version": "0.60.2 (release review)",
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
      "runner/src/agents.ts",
      "lib/code-agent/engine/claude-trust.ts",
      "lib/server/code-sessions/sharing.ts",
      "lib/code-agent/runner-scripts.ts",
      "lib/code-agent/runner-install.ts",
      "runner/README.md",
      "runner/src/main.ts",
      "runner/src/service.ts",
      "runner/src/credentials.ts",
      "runner/src/paths.ts",
      "runner/src/api.ts",
      "runner/src/loop.ts",
      "runner/src/repos.ts",
      "runner/src/single-instance.ts",
      "lib/code-agent/engine/opencode.ts",
      "components/code-agent/code-folder-name.tsx",
      "lib/server/code-sessions/remote.ts",
      "app/api/code-sessions/mcp-token/route.ts",
      "components/code-agent/add-machine-wizard.tsx",
      "components/code-agent/code-machine-share.tsx",
      "components/settings/account-code-machines-section.tsx",
      "components/documentation/documentation-send-to.tsx",
      "lib/documentation-send.ts",
      "runner/src/accounts.ts"
    ]
  },
  "review": {
    "revision": 9,
    "fact": "agent:claude-code (MIN-1281: the agents a runner works with, its agent commands, the agents members can use and the repository settings GitHub Copilot leaves out; checked against runner/src/agents.ts and lib/server/code-sessions/sharing.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1280: the runner's account commands, and the added accounts members never use; checked against runner/src/accounts.ts and lib/server/code-sessions/remote.ts; covered by unit and route tests; no figure; agent review, not human acceptance); agent:claude-code (MIN-1365: the services connected under MCP for Numo, until the computer is shared, checked against lib/server/mcp/mcp-connection-tools.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1345: a repository's own agent settings load on a runner, the trust given to Claude Code and Codex, and the risk; checked against runner/src/engine.ts, lib/code-agent/engine/claude-trust.ts and lib/code-agent/codex-protocol.ts, and by starting Claude Code 2.1.358, Codex 0.180.0 and OpenCode 1.19.6 with empty settings; no figure); agent:claude-code (MIN-1308: where a conversation without a folder works on the runner, and one without a project on a shared computer; checked against runner/src/engine.ts, lib/code-agent/engine/own-folder.ts and app/api/code-sessions/mcp-token/route.ts; covered by unit and route tests; no figure); agent:claude-code (MIN-1275: the account shown after pairing, the project limit of a shared computer, repositories' own agent settings and the shorter removal steps; checked against runner/src/main.ts, lib/server/code-sessions/sharing.ts, lib/server/code-sessions/remote.ts and lib/code-agent/engine/repo-trust.ts; no figure); agent:claude-code (MIN-1234: minddy keeps the path of a computer's repository folders as well as their names; checked against components/code-agent/code-folder-name.tsx, lib/code-agent/remote.ts and lib/server/code-sessions/remote.ts; covered by unit and route tests; no figure); agent:claude-code (MIN-1233: conversations on one repository share its folder unless **Worktree** is on; checked against lib/code-agent/engine/worktree.ts and components/code-agent/code-place-picker.tsx; rest of the article unchanged; no figure); agent:claude-code (MIN-1219: written from the runner's install scripts, service, credentials, paths and API client, the instance's machine removal and MCP token routes, and the Computers settings listed in compatibility.evidence; quoted labels checked against messages/en.json; the outgoing-only connection, the account the runner runs as, the token file and its mode, the 15-minute single-use pairing code, the unsupported 32-bit processors and the MCP apps kept after removal checked in the code; the operating-system commands (adduser, ufw, unattended-upgrades, loginctl) are standard Ubuntu and Debian commands, not run for this article; no walkthrough on a real VPS or home computer; no figure); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (original English text; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1280 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1365 passage self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1345 passage self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1308 sentences self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1275 passages self-written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1234 sentence self-written; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1233 passages self-written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en self-written with catalog UI labels; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-31"
  },
  "related": [
    "code-agent",
    "minddy-mcp",
    "git"
  ],
  "aliases": [],
  "tags": [
    "Run the code agent on a VPS",
    "Run the code agent on a computer at home",
    "Secure a runner computer",
    "Remove a runner"
  ],
  "figures": [],
  "requiredFigures": []
}
---

A runner is a computer that runs minddy's code agent without the desktop app: Claude Code, Codex, Google Antigravity and the [other agents minddy runs](/docs/code-agent#code-agent-supported) work there while you follow and steer them from minddy on any device. This guide sets one up as a computer of its own, either a server you rent (a VPS) or a computer you keep at home, with an account that holds only what the agent needs. The pairing itself, sharing and day-to-day use are in [Code agent](/docs/code-agent#code-agent-runner). To have an assistant walk you through the steps, open **Send to** at the top of this page and choose one: it receives a link to this article.

## Choose a computer {#runner-choose-computer}

The runner works on macOS, Linux and Windows and needs git. On macOS and Linux, its install command needs a 64-bit Intel, AMD or ARM processor and downloads Node.js 24 when it is missing; on Windows, install Node.js 24 or later first. The runner runs several conversations at once, so give it the disk space of the repositories it clones and the memory of the tests the agent will run. Conversations on the same repository share its folder unless they start with [Worktree](/docs/code-agent#code-agent-worktrees) on.

| | Server you rent (VPS) | Computer at home |
| --- | --- | --- |
| Online | All the time, on the provider's network | While it is on and your connection works |
| Cost | A monthly fee | The computer you already have and its electricity |
| Physical access | The provider's staff | Anyone in your home |
| Remote administration | SSH, already set up by the provider | Optional; a VPN is safer than opening a port on your router |
| Suited to | Agents running at any hour, a team sharing it | Your own use, builds that need a Mac |

Either way, use a computer, or at least a user account, that holds nothing else of value. The agent can run any command that account can, so anything that account can read, the agent can read too.

## What the runner can reach {#runner-security-model}

- **Connections.** The runner only makes outgoing HTTPS requests to your minddy: it keeps one request open to wait for work and reports in every minute. No port needs to be open for it, at home or on a server, and it accepts no connection from the network. Some agents need a local address, which listens on `127.0.0.1` only and takes a random password or token.
- **Account.** It runs as a service of the user account that installed it, and the agent's commands run with that account's rights. In **Full access**, the agent runs them without asking; **Ask first** and **Auto** ask you first, as described in [Start a conversation](/docs/code-agent#start-code-conversation). With an [agent you added](/docs/code-agent#code-agent-added), **Auto** follows that agent's own settings, which may not ask.
- **Token.** Pairing stores a machine token in `~/.config/minddy-runner/credentials.json` (`%APPDATA%\minddy-runner` on Windows), readable by that account only. The pairing code in the install command works once, for 15 minutes; nothing else in the command is secret. Removing the computer in minddy refuses its token at once. Once paired, the runner prints the minddy account the computer belongs to: check that it is yours, since conversations started from it run commands there.
- **minddy access.** In your conversations, the agent reaches minddy through its MCP tools with your own access. Each computer and CLI shows under **Account settings → MCP → Connected apps**, where you can revoke it. In a conversation of a member you shared the computer with, the agent has that member's access, in that project only. On a computer you have shared, even once, your own conversations reach their project only too. A conversation without a project doesn't reach minddy there. Until you share the computer, the agent also reaches the services you connected under [MCP for Numo](/docs/numo#numo-mcp-connections), without their credentials being on it.
- **Repositories.** The runner clones a repository with the computer's own git access, into the `minddy` folder of the account's home folder. minddy shows the names and paths of that computer's folders, never its files. A conversation [without a folder](/docs/code-agent#code-agent-without-folder) works in an empty folder that the runner keeps with its own data.

## Set up a server you rent {#runner-vps}

These steps use Ubuntu or Debian, which most providers offer. Any Linux with systemd works; use its own package and firewall commands.

1. Create the server with an SSH key, not a password, and sign in as the administrator account the provider gives you.
2. Install the updates, then turn on automatic security updates:

   ```bash
   sudo apt update && sudo apt upgrade -y
   sudo apt install -y git curl unattended-upgrades
   sudo dpkg-reconfigure -plow unattended-upgrades
   ```

3. Block every incoming connection except SSH. If your provider has a firewall in its console, you can set the same rule there instead.

   ```bash
   sudo ufw allow OpenSSH
   sudo ufw enable
   ```

4. Check that `/etc/ssh/sshd_config` and the files in `/etc/ssh/sshd_config.d/` set `PasswordAuthentication no`, then run `sudo systemctl restart ssh`. Keep your current session open until you have signed in again with your key.
5. Create the account the runner will use, without administrator rights, let it sign in with your SSH key, and let its services start when the server starts:

   ```bash
   sudo useradd --create-home --shell /bin/bash agent
   sudo install -d -m 700 -o agent -g agent /home/agent/.ssh
   sudo install -m 600 -o agent -g agent ~/.ssh/authorized_keys /home/agent/.ssh/authorized_keys
   sudo loginctl enable-linger agent
   ```

6. Sign out, then sign in directly as that account: `ssh agent@your-server`. Run the next steps there, not through `sudo` or `su`, so the runner's service is installed for this account.
7. Install the [agent](/docs/code-agent#code-agent-supported) you want to use, such as Claude Code or Codex, with its own instructions, without `sudo`.
8. In minddy, open **Account settings → Code → Computers → Add a computer**, choose the **Server** icon and **Linux** under **System**, then paste the command in the server's terminal. The installer says **The runner starts when the computer starts, before anyone logs in.**
9. Sign in to the CLI with the command the window shows, such as `codex login --device-auth`. The sign-in gives you a link or a code to finish in a browser on your own device.
10. Give the account access to your repositories: see [Limit what the agent can reach](#runner-limit-access).

If the installer says the runner starts when the account logs in, step 5's `loginctl enable-linger` was skipped: run it from the administrator account.

## Set up a computer at home {#runner-home}

The runner only makes outgoing connections, so your router needs no change. Use a computer that stays on, such as a Mac mini, a desktop PC or a Raspberry Pi with a 64-bit system; a 32-bit system is refused at install.

1. Create a user account for the runner, without administrator rights: a standard user on macOS or Windows, an account outside the `sudo` group on Linux.
2. Turn on disk encryption, so a stolen computer gives away neither the runner's token nor the code: FileVault on a Mac, BitLocker or Device Encryption on Windows, the disk encryption offered at install on Linux.
3. Set the computer not to sleep on its own.
4. Sign in as the runner's account, install the [agent](/docs/code-agent#code-agent-supported) you want to use, then add the computer from **Account settings → Code → Computers → Add a computer**, as in [Run the agent on another computer](/docs/code-agent#code-agent-runner).

When the runner starts depends on the system:

- **Mac.** The runner starts when its account logs in, since Claude Code keeps its sign-in in that account's keychain. Turn on automatic login for that account in **System Settings → Users & Groups**. With FileVault on, automatic login is not available: after a restart, the Mac waits for the disk password, then logs the account in and starts the runner. Installed over SSH, with no one logged in to the Mac's screen, the runner starts at the next login.
- **Windows.** The installer asks once for administrator approval, so the runner starts with Windows, before anyone signs in. Without it, the runner starts when its account signs in.
- **Linux.** As on a server: run `sudo loginctl enable-linger` followed by the account's name from an administrator account.

To administer the computer from outside your home, prefer a VPN to forwarding a port on your router.

## Limit what the agent can reach {#runner-limit-access}

- **Git access.** Give the runner's account access to the repositories it works on, and nothing more. On GitHub, a deploy key with write access opens a single repository; for several, a fine-grained personal access token limited to those repositories, saved with `gh auth login` and used by git after `gh auth setup-git`. On GitLab, a project deploy key or a project access token does the same. Protect your main branch on the forge, so the agent's work reaches it through a pull request you review.
- **Nothing else on the account.** Keep cloud provider credentials, production SSH keys, password managers and browser sessions off it. An MCP server or connector set up in a CLI on that computer is available to the agent in your conversations there.
- **CLI accounts.** The conversations use the subscription or API key signed in to each CLI on that computer, including those of members you share it with. An [account added](/docs/code-agent#code-agent-accounts) to Claude Code or Codex on it stays yours: minddy offers members the CLI's main account only. Check that each provider's terms allow you to share a subscription.
- **Sharing.** Share the computer only with people you would let use its keyboard: see [Share a computer with a project's team](/docs/code-agent#code-agent-share). Members can use Claude Code and Codex there. Google Antigravity, GitHub Copilot, Kimi Code and the agents you added are open to them only once you [share them from the terminal](#runner-maintenance), and OpenCode never is.
- **Agent settings in repositories.** The hooks, plugins, skills, MCP servers and permissions kept in a repository load with the first conversation. Each branch brings its own, and they can run commands on the computer without the agent asking, with nobody at the screen. Link only repositories whose contributors you know, and don't start a conversation on a stranger's pull request. On a computer you share, this applies to every member's conversations. To load them, the runner records the repository as trusted in Claude Code's settings and has Codex run its hooks without a review. Rules set by the computer's administrator, such as Claude Code's `managed-settings.json`, still apply. GitHub Copilot loads a repository's MCP servers, hooks and skills only once you have trusted its folder in Copilot itself: the runner can't do that for you.
- **An existing clone.** To use a clone already on the computer instead of letting the runner clone, run `minddy-runner repo add` followed by its folder.

## Keep the runner up to date {#runner-maintenance}

**Account settings → Code → Computers** shows **Update available** when the runner is older than minddy; **Update** installs the new version once no conversation is running. Keep the system updated as well, with automatic security updates on a server.

The installer puts `minddy-runner` in `~/.local/share/minddy-runner/bin` (`%LOCALAPPDATA%\minddy-runner` on Windows), outside the `PATH`: add that folder to the account's `PATH` or type the full path. On that computer:

- `minddy-runner status` shows the pairing, the CLIs it finds, whether its service is installed and whether minddy accepts the computer.
- `minddy-runner update` installs the latest version by hand.
- `minddy-runner account add claude "Work"` adds [another account](/docs/code-agent#code-agent-accounts) to Claude Code, named Work, and signs it in from this terminal; put `codex` for Codex. `minddy-runner account list` shows the accounts added, `account login` signs one in again and `account remove` signs it out and removes it.
- `minddy-runner agent add "Qwen" qwen --acp` adds [another agent](/docs/code-agent#code-agent-added), named Qwen here: the name comes first, then its command and arguments. `minddy-runner agent list` shows the agents added with their commands, and `agent remove` removes one by its name.
- `minddy-runner agent share` followed by `antigravity`, `copilot`, `kimi` or the name of an agent you added lets the members you share the computer with use it, with its account there. An agent you added also keeps its MCP servers. `agent unshare` keeps it to yourself again; conversations already running with it go on until they stop.
- The runner's log is `runner.log`, next to its token. It holds no conversation content. On Linux, `systemctl --user status minddy-runner` shows whether the service is running.

## Remove a runner {#runner-remove}

1. In **Account settings → Code → Computers**, open the computer's menu and remove it. Its token and its CLIs' connections to minddy stop working at once; the conversations it ran stay readable.
2. On the computer, `minddy-runner logout` removes the service and the token. If you skipped the first step, it also removes the computer from minddy.
3. Revoke the git access you gave it (deploy key or token) and sign out of the CLIs, then delete the `minddy` folder of the account, or the whole server.
