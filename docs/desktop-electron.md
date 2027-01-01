# A desktop app for minddy — framing

> **Date**: 2026-08-13 · **Ticket**: MIN-285 · **Status**: exploration, none
> Electron code written.
>
> **Four decisions taken before writing**, and this document does not reopen them:
> the deliverable of MIN-285 is this text, not a prototype; **the agent who acts on
> the local repository is the subject**, the wrapper is only the vehicle; the
> notifications were initially limited to the open app (replaced by
> APNs in MIN-356); macOS was the only target until the Linux distribution in
> MIN-418.
>
> **What was read to write it**, rather than assumed: the harness of the
> microVM and its protocol ([vm/protocol.ts](../lib/server/agent/vm/protocol.ts),
> [vm/local-host.ts](../lib/server/agent/vm/local-host.ts),
> [vm-launch.ts](../lib/server/agent/vm-launch.ts)), the control plane gate
> ([app/api/agent-vm/[...path]/route.ts](<../app/api/agent-vm/[...path]/route.ts>)),
> the network policy ([network-policy.ts](../lib/server/agent/network-policy.ts)),
> the key by run ([run-key.ts](../lib/server/agent/run-key.ts)), the existing push
> ([public/sw.js](../public/sw.js), [lib/push/](../lib/push/)) and the
> login ([login-form.tsx](../components/auth/login-form.tsx)).
> **Nothing has been measured**: none of the durations in this document are a probe, and
> the places where it is missing are said at the end.
>
> **Status after MIN-721 (2026-10-16)**: Numo's code capability has been removed.
> There is no code worker, server sandbox, Agent VM, self-hosted runner or
> desktop-local execution any more, and the desktop app no longer ships the run
> log, the local run diff reader or the **Copy Diagnostic Report** command. The
> agent sections below (notably §4) are kept as the historical design record;
> the files they link under `lib/server/agent/vm/`, `app/api/agent-vm/` and
> `app/api/desktop/` no longer exist. The desktop app remains the vehicle for the
> web workspace, native notifications, the server choice and the local runtime.

---

## What the ticket believed, and what the repository said

Two premises of MIN-285 do not hold as is. One takes away his
first argument, the other makes it much more constructible than it seems.

**Web Push is not available in Electron.** Electron is not built on Chromium
but on *Chromium Content*, a subset which **does not include the service of
push**. Measured in a real window in MIN-291, and the nuance matters: the API,
it is there — `PushManager` exists, `pushManager` is on the prototype of
`ServiceWorkerRegistration`, and `/sw.js` register normally. It's
`subscribe()` which fails, on `AbortError: Registration failed - push service not
available`. Practical consequence, and it is not cosmetic:
`isPushSupported()` ([lib/push/client.ts](../lib/push/client.ts)) makes **`true`**
in the app, so the settings switch would be displayed there like everywhere and
would fail on an unreadable error. Hence the desktop branch of
[account-push-devices-section.tsx](../components/settings/account-push-devices-section.tsx)
said it explicitly until MIN-356.
But minddy already has the real web push from MIN-183 — service worker, VAPID, transmitter
server — and it rings **even when the app is closed**, in Chrome as in
Safari. Packaging the web app in Electron does not improve it: it deletes it. The
The replacement delivered in MIN-356 is the Apple APNs (`pushNotifications`,
**macOS only**): entitlement on the signed app, token associated with the account
by the authenticated page and second server-side issuer. VAPID remains unchanged
for the web; no unofficial FCM enters the shell.

**You already have an installable app.** [app/manifest.json](../app/manifest.json),
icons 192/512, the service worker: "window without URL bar, icon in the
dock, notifications even closed" is a PWA, it is within reach, it costs neither
signature, notarization or maintenance of a Chromium binary. **All that a
wrapper Electron also provides comfort of use, the PWA already provides it** — except
one thing, and it is the one that justifies the project: the PWA will never touch your
disk.

**The harness is already half local.** Since MIN-224 the agent loop
no longer lives in a function: it is an **autonomous Node bundle** produced by
[scripts/build-agent-vm.mjs](../scripts/build-agent-vm.mjs), written to disk
the microVM and launched by `node main.js`. He writes his files and launches his commands
by [local-host.ts](../lib/server/agent/vm/local-host.ts) — `node:fs` and
`node:child_process`, nothing else — and it only talks to the backend over HTTPS, via
[control-plane-client.ts](../lib/server/agent/vm/control-plane-client.ts). Do it
running on a Mac instead of a microVM `iad1` is not a rewrite: it is a
change of host, with **three locks** (§4) and a waiver (§4.4).

---

## 1. What Electron brings, and what it takes away

| | PWA installed | Electron Wrapper |
| --- | --- | --- |
| Dedicated window, dock icon | yes | yes |
| Notifications **app closed** | **yes** (Web Push) | **macOS:** yes (APNs); **Windows/Linux:** pending platform transport |
| Open app notifications | yes | yes, native |
| Global shortcut (⌥ Space) | no | yes |
| Native menu, encrypted dock badge | partial | yes |
| **Execute code on your machine** | **never** | **yes** |
| Entry cost | zero | signature + notarization + update channel |
| Recurring cost | zero | ~$99/year, and an Electron major every 8 weeks |

The line that decides is the sixth. The first five are discussed; that one
has no substitute. **The desktop app folder is the local agent, and
nothing else.** If the local agent is not done, the PWA must be treated and closed
this ticket — it's less work and a better result on notifications.

One consequence to keep in mind throughout: **the shell must remain thin**. All this
that it contains must be signed, notarized, distributed and updated on the
people's machines, at a pace that is not that of `git push`. A shell of
300 lines is updated twice a year; a shell that has screens of its own
becomes a second app to maintain.

---

## 2. The shell

**Current implementation: one product `BrowserWindow` loads minddy Cloud or an
explicitly selected self-hosted origin.** The product UI is never bundled in the
app, so the desktop and web clients still render the same interface. The shell
bundles one isolated local page for self-hosting, served from
`minddy-app://welcome/`. It accepts HTTPS origins, HTTP for loopback
(`localhost`, `127.0.0.1`, `[::1]`), and HTTP on a private IPv4 address once the
page has warned that the connection is not encrypted and the person has
confirmed (`lib/desktop/server-origin.ts`). minddy Cloud's address, with or
without `www`, selects Cloud instead of a self-hosted server. It stores the choice in
`userData/server.json`, and exposes no general-purpose bridge to that page.

Settings that cannot be discussed:

- `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`. The renderer
  load of **remote code**: it must only be able to call what a `preload`
  exposed by name by `contextBridge`, and this surface must be read in thirty
  seconds.
- A **navigation guard** (`will-navigate`) which refuses everything that is not
  our origin, and a `setWindowOpenHandler` which sends the rest into the
  system browser. Without that, a link to a third party site opens this site *in*
  minddy, with our `preload` loaded.
- A user agent suffix (`minddy-desktop/<version>`), so that the server and
  the UI both know that we are in the app.

### The bridge contract (MIN-938)

The page reaches the shell only through `window.minddy`
([lib/desktop/bridge.ts](../lib/desktop/bridge.ts)), and every member is one
channel of [lib/desktop/ipc-contract.ts](../lib/desktop/ipc-contract.ts). Each
entry gives the channel's kind (`invoke` answers, `send` does not, `state` is
a value the main process holds and replays to each new subscriber, `event` is
a plain notification), its sender policy, its argument parser, and for
`invoke` the answer a refused call gets. The preload builds its members from
the contract's helpers ([ipc-renderer.ts](../lib/desktop/ipc-renderer.ts)),
and the main process registers one handler per channel through
`registerDesktopIpc` ([ipc-main.ts](../lib/desktop/ipc-main.ts)), which
applies the policy and the parser before the handler runs: a channel without
a handler does not compile, and no handler sees an unchecked sender or raw
arguments.

The handlers live in `desktop/src/*-handlers.ts`, one module per concern
(`navigation-handlers.ts`, `local-handlers.ts`, `update-handlers.ts`,
`notification-handlers.ts`, `window-handlers.ts`, `code-handlers.ts` for the
code agent, and `server-choice.ts` for the self-hosting page). Each exports a function that takes the getters and
actions it uses and returns its part of the handler map; `main.ts` builds
those dependencies once and spreads the parts into `registerDesktopIpc`.
`lib/desktop/main-handlers-ipc.test.ts` drives them through the registry
with fake senders and checks that every channel has exactly one handler.

Every policy requires the main window's top frame, then:

| Policy | Documents | Channels |
| --- | --- | --- |
| `window` | any document there: the selected server's pages, `minddy-app://welcome/`, the shell's `data:` recovery pages | external links, the server picker, window chrome, focus, storage flush, replays of window and update state |
| `app` | a page of the selected server | notifications, badge, native push, Linux background, updates, agent app links, window material preference, local model discovery, sign-in links |
| `code` | the same, unless the selected server is reached over plain HTTP on a private address | the code agent (`minddy:code:*`) |
| `local` | the local instance this app installed, while selected | its managed session and restart |
| `welcome` | the bundled self-hosting page | `serverChoice` |

The code agent's channels (`minddy:code:*`, MIN-1132) take a path in two
calls only, the folder browser and the link of a folder to a
project (§4.5). The link is kept in `code-repos.json` under the app's data
folder, with the server it was made from: a page of another server sees no
folder of it, and the sessions running for one server answer to that server's
pages only. Over plain HTTP on the local network, anyone on the path could put
their own page in the server's place, so the app offers no code agent there
(MIN-1275). A session never takes a path. The main process chooses
the CLI's executable, its arguments and the folder it runs in; the page sends ids, a model and effort
that the CLI declared, and bounded text. A session runs in the project's
folder as it is, and minddy runs no git command that changes it. That folder is
the top of a git repository or any other folder (MIN-1291). Without `.git` in
it, there is no worktree to make: a session that asks for one runs in the folder
itself, the page hides the switch when it knows (this computer only: a
heartbeat does not say), the agent is told that the folder is not in git, and a
turn reports the files its CLI named, without a diff.

A session can also run without the project's folder, or without a project at
all (MIN-1308, `code_sessions.without_folder`, `project_id` null). It works in
`code-conversations/<sessionId>/` under the app's data folder, or under the
runner's, which only the account that runs minddy can open
([own-folder.ts](../lib/code-agent/engine/own-folder.ts)). It keeps that folder
for good, because a CLI finds its session again by the folder it started in; a
folder that stayed empty for a week is pruned at startup, and one that holds a
file is never touched. No worktree is made and no repository cloned. A pull
request never attaches to it by branch name, since a repository the agent makes
there may be any other. The page
offers it on this computer when the bridge declares `code.withoutFolder`, and
elsewhere when the machine's version is recent enough
(`canRunCodeWithoutFolder` in [remote.ts](../lib/code-agent/remote.ts)); the API
checks that version again. A session without a project is its owner's alone:
only a machine of theirs runs it, its content is sealed under their user key,
and on a runner that was ever shared its CLI starts without minddy's MCP tools,
since no project limits their token.

With the **Worktree** switch of the composer's place popover (MIN-1233), off until
someone turns it on and then kept with the other composer preferences
(`minddy.code-agent.worktree`), a new session runs in a worktree the
main process makes with `git worktree add` under `.minddy/worktrees/` in that
repository (excluded through `.git/info/exclude`): one per issue, shared by the
issue's conversations and those of its pull requests that asked for one, one per
pull request branch without an issue, and one per free conversation. A session
that started in a worktree goes back to it, whatever the switch says since. A pull
request's head is checked out from the remote and never made from the default
branch; a worktree for one in a fork is refused, because the repository's remote
does not have it. The page names an
issue id, a branch name that both the parser and `git check-ref-format` accept,
a kind and whether a worktree is wanted; the worktree paths, and the one each session uses, stay in
`code-repos.json`. The same file holds a random id for
the installation, which each session stores: a session's CLI runs only on the
device that started it. Its owner drives it from any other device while that
one is online; everyone else reads it.

minddy finds a conversation's pull request by the branch its CLI reports. In a
worktree that is the branch checked out there. The repository folder may sit on
the branch of someone else's work, so its branch counts only when it is the one
the conversation is for, or once a turn switched to it, committed on it or
pushed it (`workedOn` in
[session-manager.ts](../lib/code-agent/engine/session-manager.ts)).

That branch says where the folder ends up, not where the agent has been. No CLI
reports the branches it changed, so git does (MIN-1307): each worktree keeps a
reflog of its `HEAD`, which tells on which branch each commit was made
([worked-branches.ts](../lib/code-agent/worked-branches.ts)). At the end of a
turn, `workedBranches` in
[git-state.ts](../lib/code-agent/engine/git-state.ts) reads the entries written
since the turn started, in the conversation's folder and in the worktrees its
agent made or named in a command. The default branch and fast-forward updates
count for nothing. While another conversation runs a turn in the same folder,
that folder's reflog is left out, since it does not say who committed. The
worktrees and branches the turn's own commands made, or that no other turn
running at the time named, still count (MIN-1402, `claimsWorktree` and
`claimsBranch`); one that two turns name and neither made goes to no one, for a
wrong link could share a personal conversation. A branch claimed by name is
read in the repository's own reflogs, so it is found even when the worktree it
was made in was removed before the turn ended. A branch checked out in another
conversation's worktree is never claimed.
The result
travels as `worked`, an optional field of the `branch` event: an older server
drops it, and an older app or runner never sends it.

Nobody removes a worktree by hand. A minute or two after the app starts, then
every six hours, the session keeper lists the worktrees under
`.minddy/worktrees/` of every linked repository (`minddy:code:worktrees:list`,
by `<projectId>/<folder name>` ids, never paths) and asks
`POST /api/code-sessions/worktrees` where each one's work stands, from the
caller's own sessions that started in it and the issue it was made for. A
worktree goes when every pull request of it is merged or closed, or its issue
is closed, and no conversation started in it since; or when nobody used it
for 30 days and none of its work is open
([worktree-cleanup.ts](../lib/code-agent/worktree-cleanup.ts)). The main
process checks again before each removal: one with uncommitted changes, new
files included, or where a CLI of the app runs stays. Removing one keeps its
branch and every commit, and the next message makes the worktree again.
Account settings → Code shows the same list with the room each worktree takes
on disk, runs the cleanup on demand and removes one at once, after a
confirmation that says how many uncommitted changes go with it.

The main process runs the sessions and the page records them. The page lists
the running ones through `minddy:code:live` when it loads, and a recorder
mounted with the app saves their events even when no conversation is open.
While a turn runs or waits for an answer the recorder stamps the session's
heartbeat every minute; one silent for five minutes no longer shows as working.
When the app starts, each session stored as working on this computer that the
main process does not hold goes idle, and its open turn ends as `interrupted`.
Quitting the app, signing out and selecting another server stop the CLIs.

A CLI left at rest is closed too, in the app as on a runner (MIN-1399): it
holds memory, often a git watcher, and keeps the cleanup from removing its
worktree. The session manager closes it once nothing happened for 15 minutes
(`CODE_SESSION_IDLE_MS`): no event, no message, nobody who opened the
conversation. It never closes one during a turn, while a sub-agent, a workflow
or a background command runs, while a question or an approval waits, or while
the agent has a turn scheduled for later (Claude Code's `ScheduleWakeup` and
`CronCreate`, which end with its process). An ACP agent counts as such while a
command it says it left running (Qwen Code's `is_background`) has not ended, for
four hours at most since not every agent tells the end, and while a job set with
Kimi Code's `CronCreate` is due. Time the computer spent asleep does
not count. The conversation shows nothing of it. The manager keeps the
session's events and the CLI's own session id, and the next message starts the
CLI again on that session. One sent while the CLI is still stopping waits for
it, then does the same.

Google Antigravity, GitHub Copilot, Kimi Code and the agents a person adds share
one adapter (MIN-1281), since they all speak the Agent Client Protocol (ACP):
JSON-RPC 2.0, one message per line on the process's standard streams.
[acp-protocol.ts](../lib/code-agent/acp-protocol.ts) holds the client and
[acp-parser.ts](../lib/code-agent/acp-parser.ts) turns `session/update` into
events. minddy declares neither the file system nor the terminal methods, so the
agent uses its own tools. What the protocol leaves open is in one profile per
agent ([acp-profiles.ts](../lib/code-agent/acp-profiles.ts)): the arguments that
start it, which of its settings make each permission mode, whether a second
`session/prompt` joins the running turn, how a saved session is deleted. Adding
an agent minddy knows means a profile, a value in `CODE_AGENT_CLIS`, its
detection, its logo, and both `CHECK` constraints of the database.

An agent the person adds is filed under the CLI `acp`, as an account of it
([accounts.ts](../lib/code-agent/accounts.ts)): its id and name reach the
server like an account's, and its command stays in `agent.json` in its folder on
the computer ([custom-agents.ts](../lib/code-agent/engine/custom-agents.ts)).
The command comes from the page once (`minddy:code:agents:add`), and the main
process shows it whole in a native dialog, with **Cancel** as the default,
before it keeps it. The runner takes it from its own terminal only
(`minddy-runner agent add`), and keeps the program's full path, since its
service may not have the terminal's `PATH`. No command from the server or
another device carries one, and none goes through a shell. A computer declares
the models of its first added agent only, so another one's are read when it
runs. The heartbeat of an app or a runner newer than its server would be refused
for a CLI name it does not know: the runner then sends it again without these
agents.

The protocol adds minddy's MCP server to the agent's own servers and cannot turn
those off. An agent that speaks ACP runs for the teammates a machine is shared
with only once its owner ran `minddy-runner agent share` there: the choice is
kept in `shared-agents.json` of the runner's data folder for the three minddy
knows, and as `shared` in the `agent.json` of an added one. The heartbeat
declares it with the accounts. The server shows teammates the shared agents
only and refuses their messages to the others and to OpenCode (`not_shared`),
and the machine checks again before it starts one. For such a conversation
(`mcpAlone`), [acp-alone.ts](../lib/code-agent/engine/acp-alone.ts) turns the
owner's servers off at launch, as the agent's profile says (`alone`), and
refuses the start when it cannot. GitHub
Copilot starts with its built-in servers off and one `--disable-mcp-server` per
server that `copilot mcp list --json` names. Antigravity (`--gemini-dir`) and
Kimi Code (`KIMI_CODE_HOME`) get a stand-in for their settings folder, in
`code-guests/<cli>` of the runner's data folder: links to the owner's files,
sign-in included, without the MCP configuration and the plugins. The
conversations stay in the owner's folder, where they are resumed and deleted
(`conversations`), and a sign-in the agent renews by a new file goes back there.
Windows lets an ordinary account link folders, by junctions, but not files:
those are hard links there, or copies when the folder is on another disk, but
for the databases, which the agent then keeps apart. An added agent has no such
profile and runs for teammates with its own servers.

The session's server is named `minddy_session`, since the person may have a
`minddy` of their own, and GitHub Copilot and Antigravity then listen to that
one only. The chat shows it as `minddy`. An ACP agent saves the MCP servers it
is given with the session, Antigravity with their headers in clear. It therefore
never gets the person's token: `openMcpRelay`
([mcp-relay.ts](../lib/code-agent/engine/mcp-relay.ts)) listens on a random port
of 127.0.0.1 for the length of the session, takes a token made for it, refuses
any request with an `Origin` or another `Host`, and forwards one path to minddy
with the real token.

Claude Code and Codex can have several accounts on one computer (MIN-1280). The
main one is the CLI's own, `null` everywhere. The others are made in
Account settings → Code, or with `minddy-runner account`, and listed in
`code-accounts.json` under the app's data folder, or the runner's
([accounts.ts](../lib/code-agent/engine/accounts.ts)). Each has a folder there,
`code-accounts/<cli>-<id>`, given to the CLI as `CLAUDE_CONFIG_DIR` or
`CODEX_HOME`: the CLI signs in to it and keeps its credentials there or in the
system's keychain, and minddy never reads them. The settings, instructions,
skills and saved sessions in that folder are links to the person's own, checked
before each start. Claude Code keeps MCP servers and folder decisions in the
file that also says who is signed in, so those are copied (`carryClaudeSettings`
in [claude-trust.ts](../lib/code-agent/engine/claude-trust.ts)). An added
account starts without the API keys and tokens of the environment, which would
pay in its place. A key or provider set in the CLI's own `settings.json` or
`config.toml` is shared like the rest and still comes first. Removing an account
unlinks what it shares before its folder is deleted.

A session stores its account (`code_sessions.cli_account_id`), and the machine
takes it from there: no command names one. The heartbeat declares the accounts
that are ready, by id and name (`code_devices.cli_accounts`, sealed under the
owner's key). A machine that declares none, not even an empty list, predates
them: the server refuses to send it a session with an added account. An account
that is gone fails the start with `account_missing`, and no other one runs in
its place. Claude Code changes account between two turns, since its transcripts
are shared: the manager stops the CLI and starts it again on the same session
(`switchAccount` in its capabilities). What Codex saves of a conversation opens
only with the account that wrote it, so a started session keeps its own; the
page and the API both hold to that. minddy offers a
teammate on a shared runner the main accounts only; as for the owner's files, no
boundary on the machine keeps their agent from the other account folders.

The owner drives a conversation from another device too (MIN-1200). While
the app is open, the session keeper sends a heartbeat every minute
(`PUT /api/code-devices/<installation id>`): the CLIs installed and signed in,
and what each one declares (models, reasoning levels, permission modes) when
that changed, read again every half hour. Closing the window says the
installation is gone at once (`DELETE`). A row of `code_devices` per account and
installation holds it; an installation silent for 150 seconds is offline. A
machine is available, on the server's terms
([remote.ts](../lib/code-agent/remote.ts)), when it is online with at least one
CLI ready. Every device reads the account's machines
(`GET /api/code-devices`, refetched when one comes online or leaves) to decide
what to show: on the web and the phone, the issue's Code tab and the
assistant's Code mode appear while a machine is available; with none, they
show only the conversations there are to read. Since MIN-1212 a conversation
starts on any available machine, picked under the composer and remembered per
project ([start-session.ts](../lib/code-agent/start-session.ts)): the device
creates the session for that machine, then sends it a `start` command that
carries the first message, and the empty session goes away when the machine
refuses it or never takes it. A machine is either an installation of the
desktop app or a runner (§4.6).

On a device that is not the one running it, the owner's conversation keeps its
composer while that installation is online. A message, a stop or an answer to a
question or an approval goes to the server as a command
(`POST /api/code-sessions/<id>/commands`); only the owner sends one (403 for
another member) and only while the installation is online (409
`device_offline`, nothing kept to run later). The command's payload is sealed
like the session's events, its files must be in the owner's own chat storage,
and it never names a path on the computer. The installation that runs the
session claims its commands (`POST /api/code-devices/<id>/commands`, on its
realtime topic and every 30 seconds): each command is taken once, and one
nobody took within a minute is never run. The keeper runs it as the chat would
([remote-commands.ts](../lib/code-agent/remote-commands.ts)): it starts the CLI
if needed, joins the running turn when the CLI takes that, queues the message
for the end of the turn when asked, or stops the turn and sends it first. It
reports `done` or `failed` with a reason (`PATCH /api/code-commands/<id>`),
which the sending device polls and shows. A change of model, reasoning or
permission mode is saved on the session and applies from the next message on
every device. A permission mode picked while a turn runs is a command as well
(`permission_mode`, MIN-1317), when that installation's CLI declares
`livePermissionMode`: the sending device saves it on the session once the CLI
took it. Commands are deleted after a day, and desktop installations
silent for 30 days by the retention job; a runner stays listed until its owner
removes it.

On an open pull request, "Start an agent" opens the assistant's composer on
it, filled with a first message that asks the CLI to read the pull
request and report before changing anything
([pull-request-target.ts](../lib/code-agent/pull-request-target.ts)); nothing
starts until the person sends it. With a linked issue the agent reads it
through `minddy_get_pull_request`, which takes an issue; without one, through
git and the forge's own command line tool. Like Build, it shows the person's
agent already at work on it instead of a second composer. A
worktree checks out the pull request's head from `origin`, so a head that is
not there (deleted after a merge, or a pull request of the demo forge) stops
with git's own message.

A new conversation starts with the model and reasoning last used with its CLI
(`minddy.code-agent.models`, next to the CLI preference), while the CLI still
offers that model; otherwise with the CLI's default model at the standard
reasoning level, never a lighter one. A pick of CLI or model, in a composer or
in a conversation, applies at once to every composer of the app, in this window
and the others ([cli-preference.ts](../lib/code-agent/cli-preference.ts)).
The page reads them from `localStorage`, and
[CodePreferencesSync](../components/code-agent/code-preferences-sync.tsx) keeps
them on the account as well (`user_metadata.code_agent_preferences`): a
sign-out sweeps the local copy like any account key, and the next sign-in, on
this computer or another, writes the account's picks back. The first sign-in of
an account that has none gives it this computer's. A copy of the account that
only repeats what was last seen changes nothing, so a pick made here is never
put back by an older copy. The repository folder linked to a project stays on
the computer (`code-repos.json`), since a path only means something there.
These picks sit in
the agent's popover under the composer, a column of labeled selects: the model
(searchable, each with its logo) and its reasoning level, then under a line the CLI and the permission mode
([code-model-picker.tsx](../components/code-agent/code-model-picker.tsx)).

A conversation's permission mode is picked in that popover, among three
kinds whatever the CLI: `ask` (asks before anything beyond reading), `auto`
(routine actions run, risky ones ask) and `full_access` (everything runs
without asking). Each CLI files its own modes under them in `permissionModes`;
picking a kind switches to the first mode filed under it, and the others are
modes the CLI may report, shown under their kind (MIN-1198). The interface
never shows the CLI's vocabulary. The choice is saved on the session
(`permission_mode`) and goes with each message; the main process passes on
only a declared mode, and the adapter switches to it before the turn when the
CLI runs in another.

| Kind | Claude Code | Codex | OpenCode 2 |
| --- | --- | --- | --- |
| `ask` | `default` (also reports `plan`, `dontAsk`) | `untrusted`, `workspaceWrite` sandbox | every rule `ask` |
| `auto` | `auto` (also reports `acceptEdits`) | `on-request`, `workspaceWrite` sandbox | no rule of its own |
| `full_access` | `bypassPermissions` | `never`, `dangerFullAccess` sandbox | every rule `allow` |

Claude Code takes `set_permission_mode`, and starts with
`--allow-dangerously-skip-permissions` so that `bypassPermissions` (its
"dangerously skip permissions") is one of the modes to switch to, not the one
it starts in. Codex takes an approval policy and a sandbox with `turn/start`,
its "dangerously bypass approvals and sandbox" for full access; a mode that
asks routes its requests to the person, not to Codex's automatic reviewer.
OpenCode 2 sets rules on the session (`PATCH /api/session/{id}`,
`permissions`) over the agent's and the person's. OpenCode 1 declares no mode.
An ACP agent's modes are in its profile, and only those the running version
offers are declared. Antigravity's most careful mode edits the working folder
without asking, so it has no `ask`. One the person added has `auto`, its own
settings as they are, and `full_access`, where minddy allows what it asks.

The mode can change while a turn runs (MIN-1317), the other settings between
turns only. A CLI that takes it mid-turn declares `livePermissionMode`: Claude
Code and OpenCode 2 read the mode again before each tool, so the change holds
from the next action, whichever way it goes, sub-agents included. An ACP agent
takes it through the request that changes its settings. An OpenCode
one has its own copy of the rules and can be sent more work once finished, so
minddy changes every session OpenCode lists under the conversation's, and says
so in the conversation when it cannot. A request already
shown keeps waiting for its answer, unless the pick is full access. Codex has no
such request (`turn/settings/update` takes neither an approval policy nor a
sandbox): its running turn ends in the mode it started in, the pick goes with
the next `turn/start`, and the popover says so. Full access is the exception
(`liveFullAccess`): minddy allows what the running turn still asks. The popover
also says "next turn" for an app or a runner that predates the
`minddy:code:permission-mode` channel. A mode picked while a message is on its
way wins over the message's own.

In full access, the CLI may still ask: Claude Code to start on a plan it wrote,
Codex in a turn that started in another mode. The session manager answers for
the person (MIN-1360): it allows the request without recording or showing it,
so the conversation never waits and nobody is notified; the tool call itself
shows as usual. Picking full access also allows the requests on screen, with
their `approval_resolved`. It goes by the mode the run reports
(`permissionMode` in [adapter.ts](../lib/code-agent/engine/adapter.ts)), which
an agent that enters plan mode by itself does not change. The agent's questions
still wait for the person.

A mode the CLI refuses shows in the CLI's words, and the session goes back to
the mode it had; a message sent with one starts no turn;
`turn_started.permissionMode` reports the mode each turn ran in, which the
session then holds. The kind last picked, in a composer or in a conversation,
is kept like the CLI and the model
(`minddy.code-agent.permission`): every new conversation, with whichever CLI,
starts in that CLI's mode of the same kind, full access included. Picking full
access asks for a confirmation that says so; a conversation that starts in it
because it was picked before does not ask again. Until one is
picked, a conversation starts in the person's own CLI settings.

Pull requests are the agent's to open, when the person asks it to: minddy
neither pushes nor calls the forge, and offers no button for it. A conversation
holds every pull request whose head is a branch its agent wrote to, in
`code_session_pull_requests`. Both sides look for them, because either can be
stored first: the session when it saves its branches (`recordWorkedBranches`,
`findPullRequestByHeadBranch`), and the webhook and the repository sweep when
they store a pull request (`followPullRequests`). A third way does not wait for
the end of the turn: when a `gh pr create` or `glab mr create` prints the
address of a pull request, `appendCodeEvents` marks the conversation as the one
that `opened` it (MIN-1363). The output is only text, so the server accepts the
project's own repository, a pull request opened since the command started, and
one conversation for each
([opened-pull-requests.ts](../lib/server/code-sessions/opened-pull-requests.ts)).
A branch without a pull
request is kept, sealed, in `code_sessions.worked_branches` and shown nowhere.

When the project links several repositories (MIN-1337), a branch name alone
does not tell whose it is: a front end and its back end often share one. The
`branch` event therefore carries the repositories the folder's git remotes name
(`gitRemotes`, never the remotes' addresses, which can hold a password), kept
in the same column, and the search stays within the linked repositories among
them. A computer that does not report them gets no pull request by branch name
in such a project; one its agent opens is still found by its address.

`code_sessions.pull_request_id` is the one the conversation leads with: it
decides which issue's readers may open the conversation. A pull request held only in
`code_session_pull_requests` shares nothing. The lead stays until it is merged
or closed; another live one then takes its place.

A pull request's page lists the conversations that hold it, led with or not
(`GET /api/code-sessions?pullRequestId=`), among those the viewer can already
open, and marks the one whose auto-fix is on for it
([pr-code-sessions.tsx](../components/pull-requests/pr-code-sessions.tsx)).

Each session's CLI is told where it runs, in a short text added to its own
system prompt and never shown in the conversation
([agent-context.ts](../lib/code-agent/agent-context.ts)): that it runs in
minddy, whose person may read it from another device; whether its folder is a
worktree or the person's own repository folder, whose uncommitted changes it
leaves alone, and the branch it starts on, or that it is a folder minddy made
for a conversation without code to look at; the issue it is about and minddy's MCP tools to read it,
when that server is connected; that it stops only the
processes it started, since a signal can reach minddy and the person's apps;
that minddy finds the pull requests opened
from the branches it committed to; and that auto-merge and auto-fix are the
person's to set in minddy, before the repository's instructions, so it neither
watches the CI nor turns on auto-merge unless asked in the conversation. Claude Code takes it with `--append-system-prompt`, Codex as
the thread's `developerInstructions`, OpenCode 1 as each message's `system`,
and OpenCode 2 as the session's `minddy` instruction entry. An ACP agent takes
it in its system prompt when it has a way to add to it, else before the first
message.

A new conversation also tells the CLI what the person had open in minddy, and
shows it as pills in the composer and on the first message
([page-context.ts](../lib/code-agent/page-context.ts)). The page's context is
the one Numo gets, reduced to the project the agent works in; what is open in
another project is dropped. A conversation launched from an issue or a pull
request carries that record instead of the page behind it. The engine stores
what was sent as `context` on the first `user_message` event and adds it as
text after the message, so a message that starts with `/` stays a command. An
empty `context` means the person turned every pill off; none at all comes from
a page or a computer that predates the field. The system prompt names the
issue or the pull request only while its pill is on (`issueHidden` and
`pullRequestHidden` on the workspace request), when the session starts and
when it resumes. Later messages carry no context.

What a turn changed is read by git, whatever tool made the change
([turn-diff.ts](../lib/code-agent/turn-diff.ts)). The main process records the
working folder as a tree (`git add --all` into a temporary copy of the index,
then `git write-tree`, leaving the person's own staging untouched) before it
hands the CLI a message that starts a turn, and again when the turn ends; the
next message waits for that second record. `git diff` between the two trees
gives each changed file and its patch, saved with the conversation as a
`file_diff` event, so the diff reads the same from any device, once the
worktree is removed and after the work is committed. A binary file, a change
of more than 4,000 lines or one past the turn's budget keeps its counts
without a patch. When another conversation worked in the same folder during
the turn, only the files the CLI reported are kept. A turn git could not read
keeps the files its CLI reported, without a diff. In the conversation, each
file of the changed-files card opens its own diff in a popover.

The agent can offer up to three replies at the end of a turn
([next-replies.ts](../lib/code-agent/next-replies.ts)). The same system text
asks it to close its last message with them in a `<minddy-replies>` block, so
every CLI can, without a tool call or a second model. The session manager
takes the block out of the text before it is shown, saved or sent to another
device, live text included, and keeps the replies as `suggestions` on the
`text` event: an instance that predates the field drops it and still stores
the text. A sub-agent's replies are dropped. The chat offers, over the composer,
those of the last message of a turn that ended well, to whoever can write in
the conversation, until the next message or turn. Each button shows the whole
message it sends: the agent may have read hostile content, so nothing it wrote
goes out under another label, and a reply that is too long or holds invisible
characters is left out. The CLI's own history, read in a terminal, keeps the
block.

A side chat (MIN-1279) is a conversation of its own, whose
`code_sessions.side_chat_of` names its main conversation. The server copies the
project, issue, pull request, CLI, computer and branch from the main row, whose
owner alone may open one, and refuses a side chat of a side chat. The CLI starts
from a copy of the main conversation's own session, even during a turn:
`--resume --fork-session` for Claude Code, `thread/fork` for Codex,
`POST /session/:id/fork` for OpenCode and `session/fork` for an ACP agent that
declares it, which GitHub Copilot does not. Kimi Code makes the copy through the
main conversation's client when one is running, then resumes it. A copy that
fails refuses the start rather than open a chat that knows nothing. Later starts
resume the side chat's own session. It works in the main conversation's folder
or worktree and never makes one
([codeFolderSessionId](../lib/code-agent/desktop.ts)). No list shows it: the
panel its main conversation's menu opens reads `?sideChatsOf=`, for its owner
alone, and deleting the main conversation archives it too. It has no settings of
its own to change: its chat applies the model, effort, fast mode and permissions
of the main conversation. The bridge declares `code.sideChat`, and another
machine needs the version `canRunCodeSideChat` reads.

Deleting a conversation deletes its CLI's own session too (MIN-1361), on the
computer that ran it, whichever device asked. The server archives the row and
sets `cli_delete_after`
([cli-deletions.ts](../lib/server/code-sessions/cli-deletions.ts)); the
computer takes the deletion when it claims its commands (`?deletions=1`), stops
the CLI if it still runs, deletes the session and confirms it with
`POST /api/code-devices/<id>/deletions`. One it does not confirm is handed over
again six hours later, until retention purges the row after 30 days, so a
computer that was off catches up. Codex takes `thread/delete`, OpenCode
`DELETE /api/session/:id` (`DELETE /session/:id` before version 2). Claude Code
has no command for one session, so
[claude-sessions.ts](../lib/code-agent/engine/claude-sessions.ts) removes the
transcript and the sub-agents' folder that its SDK's `deleteSession` removes.
Antigravity takes `agy conversations clean`, which leaves the transcript and the
files sent to the agent in `~/.gemini/antigravity-cli/brain/<id>`: minddy removes
that folder too. Kimi Code takes `session/delete`.
GitHub Copilot has no way to delete one, and a conversation does not name the
added agent that holds it: those deletions are never confirmed, and the dialog
says that the agent keeps its copy.
Side chats go with their main conversation. The agent's files, branches and
worktrees stay, and so do the sessions of conversations deleted before this
existed. The bridge declares `code.deleteSession`; an older app or runner never
asks for deletions, and they wait for its update.

A run of a routine (MIN-1362) is a conversation nobody follows, whose
`code_sessions.routine_id` names its routine. The clock of
`/api/cron/routines`, or the computer's return, sends it the same `start`
command another device sends, and `code_routine_runs` holds the run before it
has a conversation: it waits there for its computer
([routine-runs.ts](../lib/server/code-sessions/routine-runs.ts)). It starts in
the CLI's full access mode and with `neverAsks`: the session manager answers
what the CLI still asks, allows its approvals and tells it so in its context,
so no run waits for a person. Only its routine's history shows it, to its owner
alone. The bridge declares `code.neverAsks`, and another machine needs the
version `canRunCodeRoutine` reads.

The two agents write to each other in `<minddy-note>` blocks
([side-chat.ts](../lib/code-agent/side-chat.ts)), for the reason the replies
use one: every CLI can. The session manager takes them out of the text, keeps
them as `notes` on the sender's `text` event and saves a `note` event in the
other conversation. A note joins a running turn when the CLI takes messages
then, and otherwise waits for the person's next message: it never starts a turn.
An agent sends three at most between two messages of the person, so that two
agents cannot answer each other without end. The receiving agent is told that a
note is information and allows nothing. Notes that wait are kept in memory, and
are lost to the agent when the app quits; both conversations still show them.

The agent's task list is saved as `todos` events
([todos.ts](../lib/code-agent/todos.ts)) and pinned over the composer while
it has work left or a turn runs. Each CLI keeps it its own way, and minddy
turns its list tool on where the CLI leaves it off: Claude Code's
`TaskCreate` and `TaskUpdate` change one task at a time by id
(`CLAUDE_CODE_ENABLE_TODO_TOOLS`, off in `-p`); Codex sends the whole plan on
`turn/plan/updated` (`tools.update_plan.enabled` in the thread's config);
OpenCode 1 sends the whole list on `todo.updated`; OpenCode 2 sends it in its
`todowrite` tool (`experimental.todo`, added to the person's own
`OPENCODE_CONFIG_CONTENT`, which OpenCode 1 ignores). These tools show no
line in the thread, and a sub-agent's list is left out.

A sub-agent's `subagent_started` event carries what the CLI reports of it:
`prompt`, `model` and `effort`, all optional, which the chat shows in the
sub-agent's side panel. Claude Code names the model it really runs on in its first
message, saved as a `turn_started` whose `parent` is the sub-agent, and gives
no reasoning level; Codex gives no prompt; OpenCode gives all three. No CLI
lets minddy write to a sub-agent, so that panel's composer is unavailable.

A command the agent leaves running while it goes on is a `background_command`
event on the call that started it (MIN-1334): `running`, then `done`, `error`
or `interrupted`. The chat gives it a row of its own, which moves between the
work and the answer when it outlives the turn. It does not keep the session at
work: the status is idle, and the recorder goes on sending the heartbeat so that
other devices know the command still runs. Interrupting a turn does not close
it; its own end, or that of the CLI, does.

| CLI | In the background when | Stopped with |
| --- | --- | --- |
| Claude Code | `task_started` (`local_bash`) says `is_backgrounded`, or `background_tasks_changed` lists it | `stop_task` |
| Codex | its item is still open when the model, a step later, calls another tool, or when the turn is done; Codex does not announce it | `thread/backgroundTerminals/terminate` |
| OpenCode 2 | the tool succeeds with `status: "running"` and a `shellID` | `DELETE /api/shell/{id}` |
| Kimi Code | its call is still open when the turn ends | not possible |

A command that starts a local server gets a box of its own (MIN-1375,
`lib/code-agent/dev-server.ts`). No CLI says so: the chat recognizes the
command, then reads the address from the events it already has. It takes the
line the server printed ("Local: http://localhost:3000") when a later command
or log read shows it, else the port written in the command, else the address
the agent names in a message while a single server lacks one. Only loopback
addresses count, and the link shows only on the computer that runs the session.

The shell shows the server's page in that box: once the address is known, the
session manager asks for it and
`desktop/src/code-agent/server-page.ts` draws it in a hidden window, then keeps
its title and a JPEG of its top. The result travels in the `page` field of a
repeated `running` event, so the other devices show it, and an empty `page`
says that there is nothing to show: an error, an API, a blank page, a page
elsewhere. The page is the repository's code, so the window is sandboxed, has
no preload, and uses a session of its own, in memory and without cache, that
has none of the app's cookies and denies every permission, download, dialog and
new window. It only navigates to loopback addresses. A headless runner draws none.

Codex alone reports what the command printed when it ends. Interrupting a Codex
turn also ends its background commands (`thread/backgroundTerminals/clean`).
OpenCode's server serves several conversations, so closing one stops its shells.
OpenCode 1 has no background commands, and Antigravity and GitHub Copilot keep
their turn open until theirs end. When one of Kimi Code's ends, the agent takes
a turn by itself, with no `session/prompt` to answer: the translator opens that
turn at its first update and closes it on the `usage_update` Kimi Code sends
last, or after 15 seconds of silence with nothing running. The **Stop** button
goes through the `minddy:code:stop-command` channel, or the `stop_command`
command from another device, and shows only when the CLI's capabilities declare
`stopCommand`.

A model that offers a fast mode gets a **Fast mode** switch under its
reasoning level. Claude Code declares it per model (`supportsFastMode` in
`initialize`, while `fast_mode_disabled_reason` says the account may opt in):
a session starts with `--settings '{"fastMode":true}'` and a turn that
changes it sends `apply_flag_settings`, flag settings of the session that
leave the person's own settings file alone. Codex lists each model's
`serviceTiers`; the tier named Fast goes in `serviceTier` of the `turn/start`
that turns the mode on or off, and Codex keeps it for the turns after.
OpenCode has none. The choice is saved on the conversation (`fast_mode`),
like the effort, and as the CLI's default for new conversations; the main
process keeps it only for a model that declares it (`codeFastFor`).

Usage & billing and the sidebar's usage popover show, in the desktop app,
how much of their plan the signed-in CLIs have used
([code-cli-usage.tsx](../components/billing/code-cli-usage.tsx),
[usage.ts](../lib/code-agent/usage.ts)). The main process starts a CLI
without sending it a message and asks: Claude Code's `get_usage` control
request, Codex's `account/rateLimits/read`. Claude Code starts without the
person's MCP servers and hooks, and `skip_behaviors` leaves out its analysis of
the local transcripts, which takes seconds. A read is reused for 20 seconds and
dropped when a turn of that CLI ends. The usage indicator keeps the plans
current whether or not a view is open: from the page's first idle moment, it
reads them every minute while the window is visible, when the window shows
again and after each `turn_finished`, so the popover opens without a read. A
failed read keeps the last figures for 15 minutes. Percentages and reset times
only: the money fields both CLIs return stay in the main process. An
account without a plan (an API key) shows nothing, and neither OpenCode nor an
ACP agent has a plan to read. Whether the section shows, and which agents it
hides, is a preference of the device (`minddy-code-cli-usage` in
`localStorage`).

The web and the phone show the plans of the account's online computers instead
(MIN-1431). A computer, desktop app or runner, reads every account that is
ready when a turn ends and when asked, never on a timer, since each read starts
a CLI ([usage-publisher.ts](../lib/code-agent/usage-publisher.ts)). It sends
them with `PUT /api/code-devices/<id>/usage`; the server keeps the last reading
in `code_devices.usage` and, when a figure changed, broadcasts a content-free
`code_device_usage` message to the owner's topic. A device reads them with
`POST /api/code-devices/usage`
([use-machine-usage.ts](../lib/code-agent/use-machine-usage.ts)): every minute
while a view shows them, every five minutes otherwise, and on that message. The
same request asks each computer whose reading is over 50 seconds old for a new
one, through a `usage` row of `code_machine_requests` that the reading deletes,
so the number of devices watching does not change how often a CLI starts
([usage.ts](../lib/server/code-sessions/usage.ts)). A reading older than 15
minutes, or from an offline computer, is not shown. No account identity leaves
a computer, so a subscription signed in on two of them is recognized by its
reset times. A member a runner is shared with never receives its plans.

How full the agent's context is shows next to its model, as a small bar
([context-usage.ts](../lib/code-agent/context-usage.ts)). A reading is what a
top-level model call read and wrote, cache included: the message's `usage` for
Claude Code, `last.totalTokens` for Codex, the step's tokens for OpenCode. It
travels as `contextUsage` on the next stored event, whatever its type
([context-reading.ts](../lib/code-agent/context-reading.ts)), so the bar moves
during a turn, and as `context` on `turn_finished`. The window comes with it
from Claude Code and Codex (`modelContextWindow`), and from the model list's
`limit.context` for OpenCode, whose readings name their model. Claude Code can
work in a smaller window than its model's: minddy asks for it at the start of
each turn (`get_context_usage`, `maxTokens`), since the result's
`modelUsage[model].contextWindow` gives the model's own, used only when the
CLI does not answer. A compaction that reports its size after lowers the
reading; without a window, the tokens show instead of the bar.

Typing `/` at the start of a message opens the CLI's commands
([commands.ts](../lib/code-agent/commands.ts)): the built-ins worth typing in
minddy (`/compact`, `/init`, `/review` and Claude Code's `/code-review` and
`/security-review`), then the person's own commands, skills and MCP prompts.
The other built-ins are left out: minddy already shows the model, effort,
permissions, context and task list, and `/clear`, `/resume` or `/rewind`
would break the conversation. Each CLI lists and runs them its own way:
Claude Code lists them in its `initialize` answer and reads them as typed;
Codex runs `/compact` and `/review` through `thread/compact/start` and
`review/start` and takes a skill as a `skill` input item; OpenCode 1 lists
`/command`, summarizes for `/compact` and runs the rest through
`/session/{id}/command`, whose answer comes when the turn ends (a timeout
there is not a failure); OpenCode 2 lists `/api/command` and `/api/skill`, read again until two
readings agree because a server that just started finds the repository's
skills in the background, and runs `/api/session/{id}/compact`, `/api/session/{id}/command` or a prompt
with the skill attached. A command typed during a turn waits for its end.

A workflow (MIN-1284) is a method the agent follows up to a result: minddy's
own are in [builtin-workflows.ts](../lib/server/builtin-workflows.ts), a
project's in `project_workflows`. The message that starts one holds the
person's words and a single instruction
([workflow-prompt.ts](../lib/workflow-prompt.ts)): call `minddy_get_workflow`,
whose `brief` is the method followed by the rules every workflow shares
([conduct.ts](../lib/workflows/conduct.ts)). The agent ends with
`minddy_publish_result`; the chat draws its arguments as a result card
([result-of-call.ts](../components/workflows/result-of-call.ts)), so the card
lives in the recorded tool call and has no table. OpenCode 2 can call the tool
from a script: its parser turns each such call into an event of its own. A
workflow is written the same way, by the `write-workflow` method and the
`minddy_create_workflow` and `minddy_update_workflow` tools. A routine follows
the copy its owner accepted (`routine_workflows`), never a member's later
change. An imported workflow is untrusted text:
[workflow-import.ts](../lib/server/workflow-import.ts) reads a minddy link or
a public GitHub file through `safeFetch`, and the person sees it whole before
anything is saved.

Every conversation opens in the assistant's Code mode. An issue's Code tab
lists every member's conversations on that issue, over the composer that
starts a new one; a click, a link or a start from that composer opens the
conversation in the assistant. The conversations popover of Code mode lists
all of the person's own, issue conversations included. A conversation outside
an issue, or on a pull request linked to none, is personal: other members
cannot open it, even from its link (`authorizeCodeSession`,
`code_sessions_select`). The Agents page
(`/agents`) lists them too, grouped by what they wait for, with its own open
conversation and drafts. Code mode opens on a composer, for anyone signed in,
with or without a project, and for an account without AI too: it uses the
person's own CLI.
`codeSessionHref` builds a conversation's link: the project board with
`?issue=&session=` for an issue, where the panel hands it to the assistant,
`/agents?session=` otherwise.

The code composer offers the same "@" mentions as Numo's. A mention is stored
as a link without a name, which the chat shows as a live pill; the main
process hands the CLI the message with each mention named by what it points
to and its id, which minddy's MCP tools take
([cli-message.ts](../lib/code-agent/cli-message.ts)). A project without its
folder on this computer shows the app's empty state with the
action that chooses it, and the one that does without it, above a new
conversation's composer and above an issue's conversations. A new conversation
about no issue or pull request does without it by itself. ⌘⇧P opens the project picker of a new conversation in
the assistant, as it does in the creation dialogs.

The rail's Agents button shimmers while one of the person's conversations works
and carries a dot once one ended unseen, orange when the CLI waits on an
answer; the Agents tab and the phone's menu row carry the same. Numo's launcher
signals them as it does Numo's own, while the panel is closed: the beam while a
turn runs, then the dot until the conversation shows; a click opens it. The
Agents page shows those conversations itself: there the launcher keeps the beam
for Numo's own work. With the panel open, the Chat and Code tabs carry the same
beam and dot for the mode not shown. All of them read `/api/code-sessions/activity`
([code-activity.ts](../lib/code-agent/code-activity.ts)), so they cover every
computer and runner of the person and survive a reload. The database marks a
conversation unread when its status leaves `running` or `waiting_input`
(`code_sessions.unread_since`), whichever machine recorded it; a chat on a
visible screen marks it read, on every device at once. Only its owner sees
that state, which also files the conversation under "Waiting for you" on the
Agents page.

A message typed while the agent works goes into the running turn, which takes
it at its next step, and the thread shows it among that turn's steps: Claude
Code reads it from its standard input, Codex gets it through `turn/steer`,
OpenCode adds it to the run, Antigravity takes a second `session/prompt`, and an
ACP agent that declares steering takes `_session/steering`. A CLI that does not
declare `steer` in its capabilities, as with an older desktop app, has its turn
stopped and the message sent first once it has. The send button's menu offers
the other way: the message waits in a queue above the composer, where it can be
removed, and leaves when the turn before it ends; a failed turn holds the queue.
The page keeps the queue in memory
([message-queue.ts](../lib/code-agent/message-queue.ts)), and the recorder that
hears every session sends it, so it leaves with the conversation closed; a
reload drops it.

Each message says whether the agent has read it (MIN-1406). The `user_message`
event carries a `messageId`, and a `message_read` event names it once the CLI
gives the message to its model. In between, the chat shows **Delivered**. A
`message_failed` event names one that will never get there, because the CLI
refused it or stopped first: the chat then shows **Not delivered**, and the
error says why. The other two show on hover, between the time and the copy
button. The session manager counts the message that starts a turn as read at the agent's
first step in it, for a CLI that says nothing of it (`/compact`). A
conversation recorded before then shows no state. An instance older than its
runner refuses the new event types: the runner then saves everything but these
events ([event-persister.ts](../lib/code-agent/event-persister.ts)).

A message cannot be read while a command or a sub-agent holds the agent. When
one the main agent waits for has run for three seconds and a message waits, the
session manager asks the adapter to move it to the background
(`backgroundCalls` in [adapter.ts](../lib/code-agent/engine/adapter.ts)),
and asks again every second until the CLI does. A shorter one is left to
finish, and nothing moves while a question or an approval is on screen.

| CLI | A message is read when | A command moves with | A sub-agent |
| --- | --- | --- | --- |
| Claude Code | `command_lifecycle` says `started` for its `uuid` | the `background_tasks` control request, refused during a command's first seconds | moves with the same request; its call is answered at once, and its report starts a later turn |
| Codex | the `userMessage` item with its `clientId` starts | `turn/interrupt` without cleaning the terminals, then `turn/start` with the waiting messages | always runs in the background; a message ends `wait_agent` |
| OpenCode 2 | `session.inbox.delivered` names its inbox id | `POST /api/session/{id}/background` | always runs in the background |
| OpenCode 1 | an assistant message has it as `parentID`; its text finds its id | not possible: the message is read when the command ends | not possible either |
| ACP agents | the model starts its next message, else when the turn ends | not possible | not possible |

Codex has no request to move a command, so minddy does what Codex's terminal
does, and only while commands are all the turn waits for. Codex drops the
steered messages with the interrupted turn, hence the second send. The
translator keeps both of Codex's turns under one turn of the conversation, which
does not show as interrupted.

**Stop** leaves an unread message to each CLI. Claude Code starts a turn with it
at once, and OpenCode 1 and 2 keep it for the next message, so it stays
**Delivered** until then. Codex and the ACP agents drop it with the turn: the
client emits `message_failed` for each one it had not read.

Files attached in the code composer (MIN-1203) follow Numo's path: up to five,
20 MB each, uploaded to the person's `chat/{uid}/…` storage, and the user
message keeps them as `attachments`, which the chat shows above the bubble.
The code composer takes any type, since the CLI reads a file from its path.
At send time the page fetches each file back and passes its bytes, never a
path, over `minddy:code:send`
([send-files.ts](../lib/code-agent/send-files.ts),
[desktop.ts](../lib/code-agent/desktop.ts) checks the storage path, name, type
and size). The main process writes them under
`<userData>/code-attachments/<sessionId>/`, outside every repository, and
prunes folders older than seven days at startup
([files.ts](../lib/code-agent/engine/files.ts)). The CLI's message lists
their paths; images also go in each CLI's own form: `image` content blocks on
Claude Code's standard input (which also gets `--add-dir` for that folder),
`localImage` inputs to Codex, `file` parts or `files` to OpenCode 1 and 2, and
image blocks to an ACP agent that takes them.

Images reach the chat as previews the main process makes with `nativeImage`
([image-preview.ts](../desktop/src/code-agent/image-preview.ts)): at most
1600 px, PNG when it fits and JPEG otherwise, as `data:` URLs within the
`images` field of `tool_finished` and `text` events, so a conversation keeps
them when it is read again on any device. Each parser reports the images a
tool returned (Claude Code's image blocks, Codex's `imageView` items and MCP
image content, OpenCode's `file` parts); a read of an image file that returned
none previews the file it read. A text's local references (`![…](path)`,
`<img src>`, a link to an image file) are previewed too, and keep the address
the agent wrote in `src`. Only a file inside the session's folder or its
attachments folder is read, and its name is shown relative to that folder. A
text may also cite an image outside them that the agent read during the
session or that the person named by its absolute path in a message: the CLI
already has it, and the chat shows its file name alone, never the path. An
event with images waits for its previews, at most ten seconds, and the events
after it wait behind it so their order holds. Eight previews per event, about
600 KB in all, and the rest is counted in `moreImages`. The chat shows a
call's images as thumbnails at the end of its line, at the line's height and
in the image's own shape, with a count of the others past four. A folded step
shows on its summary line every image its calls read, in order, and the reader
moves through all of them (`groupTrailing` of the tool presenter). It draws a text's
references with their preview, or the file name alone when there is none;
one reader per answer moves through its previews in their order
([markdown-cited-images.ts](../lib/markdown-cited-images.ts)). An image stored
in minddy (`/api/attachments/file?…` or a page file) is not a local reference:
it is drawn from its own address.

The recorder that hears every session also asks for the native banners
([session-notifications.ts](../lib/code-agent/session-notifications.ts)): when
a turn ends or fails, and when the CLI waits for an answer or a permission.
None shows while the window has the focus or for an event older than a minute,
which a reload replays. Answering, or a new turn, takes the banner down.
Clicking it loads the conversation's link in the window, as for inbox banners.

Conversations that run on a runner or another computer get the same banners
(MIN-1304, [use-code-session-notices.ts](../lib/code-agent/use-code-session-notices.ts)):
the window compares each reading of the account's activity with the one before
and asks `GET /api/code-sessions/[id]/notice` what the agent last said. A
banner goes away once a chat shows its conversation in the focused window, or
once it is read on another device. A chat behind another window marks its
conversation read, but keeps its banner.

A notice reaches one device (MIN-1341, [section 3](#3-notifications-web-push-apns-and-wns)).
Before showing a banner, the window asks the server whether this computer is
the one to notify. On its side the server waits five seconds, drops the push if
the conversation was read or works again, then pushes unless the first device is
an open desktop app, which shows the banner itself
([notices.ts](../lib/server/code-sessions/notices.ts)).

Each session gets minddy's MCP server without any setup. The main process asks
the selected server for an access token (`POST /api/code-sessions/mcp-token`)
with the page's session cookie, and keeps it in memory only. It is an ordinary
OAuth grant, one per person, computer and CLI: it appears under Connected apps,
where it can be revoked, and minddy attributes what the CLI does to that CLI. A
token still held is extended rather than replaced, because a grant has a single
access token and replacing it would cut the sessions already running. The token
reaches each CLI in the message that configures it, never as an argument, in
the environment or in a file: `mcp_set_servers` on Claude Code's standard
input, the `config` of `thread/start` and `thread/resume` for Codex, and on
OpenCode's local server `POST /mcp` (OpenCode 1) or
`PUT /api/experimental/mcp/minddy` (OpenCode 2), held in that server's memory
for the folder and never written to the person's configuration. The person's
own permission settings in each CLI apply to these tools. Without a token or a
connection, the session still runs and the conversation says that minddy's
tools are missing.

The same server gives the agent the person's MCP connections (Settings → MCP →
MCP for Numo, MIN-1365), with `minddy_list_mcp_tools` and
`minddy_call_mcp_tool`
([mcp-connection-tools.ts](../lib/server/mcp/mcp-connection-tools.ts)). minddy's
server makes the call through the executor Numo uses, so no credential of the
service reaches the computer and an installed app or runner needs no update.
The two tools answer only a token that names one of the person's own computers
(`oauth_grants.machine_id`) and is not limited to a project: an external MCP
client, a teammate's conversation and a computer that was ever shared are
refused. A CLI sees one tool whatever the service does with the call, hence its
destructive annotation: a CLI that asks before a write asks for it.

OpenCode runs as one `opencode serve` process on 127.0.0.1, shared by every
OpenCode session of the app.

That server takes a random password from its environment, which the agent's
commands would inherit. minddy reads `opencode --version` first and has the
password removed before a command runs (MIN-1283): OpenCode 2 does it itself
with `serve --stdio`, and OpenCode 1 loads a one-line plugin that minddy writes
to a private temporary folder and declares in `OPENCODE_CONFIG_CONTENT`. With a
plugin to load, OpenCode 1 waits for its own npm package on the first call that
names a folder, hence its longer request timeout. The plugin stays out when the
person set `OPENCODE_PURE` or an `OPENCODE_CONFIG_CONTENT` that is not plain
JSON. This only ends the inheritance: a command runs as the same user and can
still read another process's starting environment where the system allows it.

OpenCode 2 replaced that server's API: its old
routes now return the web interface, and the "v2 API" lives under `/api/`. When
the server starts, the main process asks `GET /api/info`, which only OpenCode 2
answers with its version, and picks a client for the server's lifetime:
[opencode-protocol.ts](../lib/code-agent/opencode-protocol.ts) for OpenCode 1,
[opencode-v2-protocol.ts](../lib/code-agent/opencode-v2-protocol.ts) and
[opencode-v2-parser.ts](../lib/code-agent/opencode-v2-parser.ts) for OpenCode
2. In the v2 API each call names its folder with `location[directory]`, the
model and its variant belong to the session (`POST /api/session/{id}/model`,
sent only when they change), questions are forms, and a single `/api/event`
stream carries every folder's events. A server that has just started lists no
model for a moment, so the model list is asked again until it fills. Two
behaviors of OpenCode 2 shape the translation: a sub-agent runs in the
background, so the turn stays open until the main session has answered with
every sub-agent's result (a finished sub-agent the agent gives more work runs
again in the same session, and holds the turn open again), and an MCP tool is called from a short script
(`execute`), whose `tools.<server>.<tool>` call names the tool shown in the
conversation. The recorded streams the tests replay are in
`lib/code-agent/fixtures/opencode-v2/`.

The values the bridge needs before the first render (version, caption
controls, notification capabilities, window material) reach the preload in a
single launch flag on the renderer command line
([launch-state.ts](../lib/desktop/launch-state.ts)), written by the main
process from the same `notificationCapabilities()` it uses for its own
decisions.

Pages are deployed separately from installed shells, and self-hosted servers
run web releases from 0.10.19
([compatibility.json](../deploy/self-hosted/compatibility.json)). The shell
therefore keeps accepting old pages: pages of 0.10.19 to 0.10.30 call
`setWindowButtonsVisible`, `localRepo`, `chooseLocalRepo` and
`forgetLocalRepo` without checking they exist, so the preload keeps harmless
stubs for them. The local folder attachment and the page's request to hide the
window buttons are otherwise gone. In those pages `localRepo` never settles, so
the settings card for a local folder stays hidden, but the agent composer
still offers "My machine": choosing it answers `none` and does nothing, as it
already did since local runs left the shell (MIN-721). On macOS those pages
also keep the window buttons drawn over their collapsed rail and dialogs. The
web, in turn, checks each optional member before calling it.

### Application tabs and window chrome (MIN-536)

The authenticated web and desktop workspace has a 44 px application bar above
both sidebars and content. It is hidden below 768 px. The sidebar inset, content
header, and secondary sidebar header are all 50 px tall. Their single source of
truth is `APP_CONTENT_HEADER_HEIGHT` in
`lib/app-chrome-layout.ts`, exposed globally as `--app-content-header-height`;
placeholders and Home loading/content spacing use the same value. The inset
contains the existing New issue and notebook actions; its collapsed rail
contains only the creation “+”. Search,
inbox, sidebar visibility, application tabs, and update controls belong to the
new bar. The sidebar toggle remains disabled below 1200 px.

The bar's navigation section is 256 px wide with the primary sidebar alone or
with navigation hidden, and 376 px with a docked secondary sidebar. A temporary
hover reveal does not resize it. Native caption controls and the update action
retain their space while the tab list scrolls. The application content header
remains an additional desktop drag surface.

Tabs are personal to an account. IDs, destinations, custom names, pins, and order
synchronize between devices; the active tab and lightweight working filters are
local to each window. Regular tabs are 200 px wide and pinned tabs are square.
Pinning changes presentation only: every sidebar click navigates in the current
tab. Create another tab first to keep a separate destination. New tabs start at
Home, and the final tab cannot be closed. There is no collection-size limit.
Drag a tab to reorder it within its pinned or regular group; Alt+Shift+Left/Right
provides the same action from the keyboard. Regular-tab name tooltips appear
only when the label overflows. Pinned tabs always expose their hidden name.

Switching tabs restores the page and its published view/selection, including
consumed query parameters, and closes the transient issue panel. Mounted wiki
editors, including database previews, must finish saving before an active tab
can be switched or closed. A failed save keeps its content open. Notebook and
Numo composer state remain shared. An explicit startup deep link takes priority
over window restoration; when it names an issue or a conversation on a board a
tab already shows, that tab and its view are restored and the issue opens there.
Browser Back/Forward follows the window's chronological
history in the active application tab; there are no dedicated Back/Forward UI
buttons. Cmd/Ctrl+W still hides the desktop window.

Remote destination changes never navigate the current window. A remote close
is applied only after local editor saves succeed; failed saves retain a recovery
tab. Mutations are serialized within a window and checked against the database
revision, with the returned canonical row applied on success. Network writes
do not block the navigation queue. Creation and
closure update the strip after departure guards succeed. Failed creates retain
the same ID and local content for retry; failed closes restore the tab without
redirecting the active editor. Reorders are optimistic and roll back on failure.
Conflicting actions can be repeated using the new revision; destination writes remain pending for
retry. The account collection is fetched in pages and excluded from the general
localStorage query snapshot. Only the active tab's restoration metadata is stored
in account-scoped sessionStorage and removed on sign-out.

macOS uses native traffic lights at x=19, y=15, independently of sidebar state.
Modal holds and fullscreen acknowledgements remain in place. On Windows and
Linux, only a main document from the selected origin advertising
`x-minddy-desktop-chrome: 1` opts into Electron's hidden title bar with a 44 px native title-bar overlay, theme
synchronization, and Chromium's title-bar safe-area geometry. A bare Alt opens the
main-process application menu, including server recovery actions, even when the
remote server cannot load.
When the document capability changes, the shell replaces the window after the
load completes, preserving committed session cookies, bounds, visibility, and
maximized/fullscreen state. The replacement has the appropriate frame before it
is shown.

Frame style is a constructor option, so a replacement loads the document a
second time. To avoid that on every launch, the shell keeps the frame that the
selected origin's last successful (2xx) main document asked for in
`window-chrome.json` under `userData`, and creates the first window with it
when the origin is the same. A first launch, another origin (custom server,
local runtime) or a missing or unreadable file starts with the
native frame for compatibility with older self-hosted renderers. The stored
value is a cached observation of that origin's own document; no capability is
inferred from the origin name or app version, and a document that disagrees
still triggers the replacement above.

Login, signup, and the server-unavailable screen have minimal native-control
clearance and a drag surface, without application tabs. Interactive controls,
menus, dialogs, and tooltips are non-draggable. On macOS, the traffic lights stay native
and never leave for a page reason: dialogs, palettes and drawers leave them in
place, and the window stays manipulable behind whatever covers it; nothing is
hidden in full screen either, macOS manages them there. The old root drag band is disabled
when the authenticated desktop bar owns that region.

Before releasing a new desktop build, verify native controls, fullscreen, zoom,
DPI changes, and Alt menu access on actual Windows and Linux systems. Also check
Alt with an unavailable server and Windows Snap at the supported minimum window
size. Browser layout tests and desktop builds alone do not establish those
platform behaviors.

**SITE doesn't follow in the window — and "site" means ALL
site** (tightened to MIN-292). The desktop app only shows two things:
authentication, and app. Prices, MCP server documentation,
comparisons, new features, legal pages, download page, and
public tokenized surfaces — feedback board, published page, shared view —
open in the BROWSER. A public feedback board in a window
installed, it's the website in a window.

The only exception is **landing**, which does not go outside but returns to
the entrance: we don't go there, we FALL there, through a logo that points to `/`. Throw a
browser with each logo click would be a punishment.

The decision is derived from `PUBLIC_ROUTES`, so one more public page comes out
from the window without anyone thinking about it
([window-routes.ts](../lib/desktop/window-routes.ts)). And she asked
**four** hook points, two of which we don't find when thinking:
`will-redirect`, because the feedback board is reached by a redirection
SERVER (`/feedback` sets a JWT and returns to `/f/<jeton>`, no link
never points to it), and `did-navigate-in-page`, for SPA navigations. This
last is NOT cancelable: it can only bring back to the entry, and undo the
navigation was tried twice without success (`canGoBack()` makes `false` just
after a `pushState`; the promise of `executeJavaScript("history.back()")`
rejects, navigation destroying the context that expected it). Hence the sharing
roles: the main process guarantees that no public page is displayed, and
it’s the PAGE that avoids getting there — the legal notices on the screen
registration opens the browser themselves rather than browsing.

The cookie banner: a bar pinned to the page that asks permission
to measure is aimed at someone who has just arrived from nowhere, and in a
app installed it only says one thing — “this is a website in a
window”. The choice does not disappear. It arises **once**, in the center, in the
app language — two straight answers, no exit without answering, so that
the question never rests (the very fault of the headbands that are replaced) —
and it then lives in the settings (Data tab), where any desktop app
met, REVERSIBLE, which it was not as long as the blindfold was the only way.

Leaving it only in the settings had been tried for an hour: no one there
would have gone, and the measure would have remained extinguished for everyone without this
or a choice. As long as no response is given, consent is worth `null`
and PostHog remains cookie- and identity-free — nothing is surreptitiously measured.

**On macOS, the buttons stay native.** Native traffic lights cannot sit
below a renderer dialog because no CSS `z-index` can cover them — so the
opposite choice was made: nothing on the page asks to hide them. A dialog, a
palette or a drawer leaves them in place, drawn over its veil; the window
stays closable behind whatever covers it. Their slot stays reserved so the
layout does not jump. The MIN-536 experiment with renderer-owned HTML controls
was removed in MIN-545 — those fake controls ended up permanently on screen
outside dialogs too — and the modal hold of MIN-291 was dropped with it: the
buttons simply never leave anymore.

Their geometry is **noted on a pixel-decoded system screenshot by
pixel**, and not deducted: left edges at 19, 42 and 65, top at 22, **14 px from
diameter**, so 23 px from center to center. The first version included
the origin given to `trafficLightPosition` and an assumed step of 20 px — the only
of the three values which was correct was the origin, and the shift could be seen.

**In full screen, the buttons are never hidden.** macOS takes them to the top of the
screen under its own care; hiding them there removes the mouse's standard exit.
The page learns that state so it releases their reserved slot
through a round trip over the bridge
([lib/use-window-buttons.ts](../lib/use-window-buttons.ts)); it is the only
state, besides the initial replay, that the page listens to.

**The only real pitfall is authentication.** minddy suggests Google and GitHub
([login-form.tsx](../components/auth/login-form.tsx)), and Google policy
is to **refuse OAuth from an embedded browser**: the “this browser or
app may not be secure. The MIN-290 probe qualified the fact without changing the
decision: in an ordinary `BrowserWindow` (user agent Chrome + `Electron/43`),
the Google identification screen **is displayed normally**, no refusal — we have not
not carried out the trick to the end with real identifiers. It is a detection
which we cannot control and which can tighten overnight; lean
above, it means making the connection dependent on a third-party policy. Falsify
the user agent to pass is fragile and against this policy. The path
correct is the same as all desktop apps:

1. the app asks for the authorization URL without navigating (`signInWithOAuth` with
   `skipBrowserRedirect`), and opens it with `shell.openExternal`;
2. system browser cycles around, returns to `/auth/callback`, which — **when
   the request comes from desktop** — redirects to `minddy://auth?code=…` instead of
   place a cookie;
3. the app receives the deep link (`app.setAsDefaultProtocolClient` + `open-url`, and
   `CFBundleURLTypes` in the Info.plist), and exchanges the code for a session
   in its own partition (`exchangeCodeForSession`, PKCE stream).

**This path is necessary anyway**, even without OAuth: a magic link
received by email opens in the default browser, never in Electron. So we
builds it once and all three entry paths use it. Only the
password login works without it.

What remained to check in a real window — ⌘K palette, clipboard,
image collage in tiptap, drag and drop, realtime in background — has been
verified: see §7.1. Nothing breaks; we need an application menu of our own.

**Built in MIN-291**, and two things to know before you touch it. The shell
lives in [desktop/](../desktop/README.md) and contains only cabling: the
decisions — navigation guard, deep link content, deck surface — live
in `lib/desktop/` and are tested there, because a folder that is not compiled
that with Electron installed cannot be installed after the deposit. And
**`minddy://` is not tested before packaging**: outside packaged apps,
`app.setAsDefaultProtocolClient` registered *Electron.app* with LaunchServices,
not our instance, and a `open minddy://…` therefore achieves nothing. It's
`CFBundleURLTypes` that settles it, and he arrives with the `.dmg` of MIN-292 — the
first real connection by external link is verified there.

---

### Self-hosting from the app (MIN-781)

The app starts on minddy Cloud, like the web: a first launch opens Cloud's
sign-up. Self-hosting is chosen in the main window, on a page of the web app
(`components/desktop/server-choice.tsx`) that ships INSIDE the desktop app:
`scripts/build-desktop.mjs` bundles it without Next.js (`next-intl` resolves to
`use-intl`, only the `DesktopWelcome` namespace of each catalog is imported)
and compiles the product's Tailwind tokens for its files into
`dist/welcome/`, which the shell serves from the privileged
`minddy-app://welcome/` scheme (a closed list of four files). It works
offline, so a local or self-hosted setup never depends on Cloud to choose or
change its server. **Self-host minddy** under the auth forms
(`DesktopServerFooter`), **Connect to a Server…** and Settings open it. One
button above each step leads back: **Back to the app** loads the selected
server from the first screen (and from the removal the app's menu opens), and
**Back** returns to the previous step elsewhere. It is absent while an
installation runs, which has **Cancel**, and while the local instance starts or
updates. The minddy logo is only the brand, placed and tinted like the sign-in
screens' (`.auth-logo-row`). The page follows the system's language and theme:
there may be no account yet.

The page talks to the shell through `DesktopBridge.serverChoice`. The main
process (`desktop/src/server-choice.ts`) answers it only from the main window's
top frame on `minddy-app://welcome/`, so no server's page, Cloud's included,
can reach it. The bridge carries an address, a tool id or a Docker fix from a
fixed list, never a path. Installer and runtime messages reach the page only
as `DesktopWelcome` catalog codes, which it translates; a line a command
printed goes to the instance's `runtime.log`, and the page's **View log** link
opens that folder. A kit failure that the page should name ends with a
`[minddy:<code>]` marker, which the shell maps to its catalog code.
The runtime status (`starting`, `confirm-update` with both releases, `updating`
with its step, or `failed` with the fix it offers) reaches the page through
`onRuntimeStatus`, which shows the question, the update steps or the failure
with its button. The page answers the question through `answerUpdate`.

The built-in installer (`desktop/src/local-installer.ts`, decisions in
`lib/desktop/local-installer.ts`) installs missing tools first
(`desktop/src/local-toolchain.ts`, decisions in `lib/desktop/local-toolchain.ts`
and `lib/desktop/local-docker.ts`): the Supabase CLI binary of the pinned
version without admin rights in `userData/toolchain` (checked against the
SHA-256 the app carries), and Docker through the system's own consent (Docker
Desktop with its code signature checked, or one `pkexec` prompt on Linux),
installed, updated below Engine 27.0, started in the background or granted to
the account. The managed folder goes first on PATH for minddy's processes only.

Since MIN-1147 nothing is cloned or built. The instance lives in
`userData/instances/default` (`desktop/src/local-instance-store.ts`, state
format, ports and key lists in `lib/desktop/local-instance.ts`) and runs through
`desktop/src/local-backend.ts`: the release's server image, pinned by digest at
build time, and a scheduler container, both on the instance's own Supabase
network, beside a Supabase stack whose project id (`minddy_desktop_<8 hex>`)
gives it its own volumes. The bootstrap scripts ship as a signed kit in
`Resources/self-host` (`scripts/desktop-self-host-kit.mjs`); the app checks the
kit against the manifest digest injected by the build, then runs
`scripts/desktop-kit-runner.mjs` in an Electron utility process (the `runAsNode`
fuse stays off) with `MINDDY_SELF_HOST_ROOT` set to the instance folder. Durable
keys are sealed with `safeStorage` per Supabase project, so a reinstall over
kept volumes reuses them. The installer records `ADMIN_EMAILS`, applies the
migrations, hands over to the local runtime (`desktop/src/local-runtime.ts`),
and creates the instance's owner (`desktop/src/local-account.ts`, decisions in
`lib/desktop/local-account.ts`): the service key in the instance's `.env.local`
creates `owner@local.minddy.app`, or resets its password when the data survived
a reinstall, and the generated password is kept with `safeStorage`. Whenever the
window shows that instance, the auth screens ask `bridge.localSession()`; the
main process answers only the managed origin's top frame while it is the
selected server, performs the password grant itself and returns the session
tokens, never the password. Leaving the page cancels an installation in
progress.

The runtime starts the instance and, when the app ships another release, asks
before updating it (MIN-1368). "Later" is held in memory until the app quits;
"Skip this version" is `skippedRelease` in the instance's state. An instance that
stays behind starts through `startInstalled` on its own image, with the database
stack only: the kit the app ships would apply the newer migrations. An adopted
clone has no image to stay on, so its first start updates without asking, and a
restore always ends on the app's release. The runtime runs an accepted update (backup through the ops image, pull, migrations, start, `/api/health`, back to
the previous image when the new server fails to start or to answer; a cancel
such as quitting rolls nothing back), checks it every minute and restarts it
after two failed checks with a growing delay, at most five times in a row; then
the window returns to the status page with its retry. A server container that
exits or restarts in a loop ends the health wait at once. Every
`supabase stop` names the instance's project, so a restore that fails before
its new project starts can never stop, or delete, the current one. Tools run
without a shell on every platform; on Windows each is looked up on absolute
`PATH` folders. Quitting the
app awaits the stop of the containers and of the Supabase stack, never Docker
itself. The **Local Instance** submenu (`desktop/src/menu.ts`) runs an update that
was put off, restarts, backs up, restores, exports a redacted diagnostic and uninstalls. A folder the person
owns, opened through **Use an existing installation › On this computer**, keeps
the former launcher lifecycle (`lib/desktop/local-runtime-lifecycle.ts`); a
clone an app release up to 0.50 installed is adopted as an instance with the
same project, ports and keys.

### Cache size and renderer recovery (MIN-651)

Optional query-cache persistence has a 2 MiB serialized UTF-8 budget, checked by
`fitsQuerySnapshotBudget` before `JSON.stringify`. A bounded traversal counts
escaped strings and repeated references, and rejects cycles, accessors,
unsupported prototypes, excessive depth and excessive value counts. Oversized
snapshots remove the previous query-cache envelope and fence queued/in-flight
writes. Queries remain available in memory and load from the server after a
restart. Separate draft storage is unaffected. The server's 8 MiB request limit
alone cannot protect the renderer because it applies after serialization.

`configurePayloadRetention` gives full PR details, commit diffs and page bodies
a one-minute inactive GC window. These
payloads are excluded from disk persistence; ordinary board caches keep their
existing persistence window. Active query observers prevent GC. Tab labels
subscribe to compact PR projections through `createPullRequestTabLabels`
without observing the full detail or retaining its patches; the latest compact
label survives payload eviction and continues to track cached title changes.

Each window handles unexpected `render-process-gone` events by deferring a single
local recovery-document load. After a crash it never reloads the remote app by
itself: the page may be what crashed.

A renderer lost with the reason `killed` and the exit code 15 or 9 was stopped
by SIGTERM or SIGKILL (`forcefullyCrashRenderer` also gives `killed`, with the
code 2). Its last route reloads without the recovery document (MIN-1410). Code
agents run as the same user as the app, and a loose process match reaches it:
on macOS,
`pkill -f "next-server" -n` reads `-n` as a second pattern, which matches the
`--num-raster-threads` of every Chromium renderer, minddy's and Chrome's alike.
SIGTERM leaves no crash report. The operating system also kills a process that
takes too much memory, so a second kill within a minute shows the recovery
document. The reload applies only while the window shows the app, not a local
document. Agents are told to stop only what they started
([agent-context.ts](../lib/code-agent/agent-context.ts)).

`loadLocalRecoveryDocument` matches completion/failure to that local URL, ignores
only a late abort inherited from a replaced stream, and bounds local loading to
15 seconds. New navigation, destruction or another renderer crash cancels it.
**Reload window** returns to the latest main-frame/SPA route on the current
selected origin, falling back to `/home` if the origin changed. The page also
offers **Check server settings** through the existing preload bridge. Unsaved
changes may be lost after a native crash; this is not an editor save guarantee.
Clean exits, quitting, updater relaunches and destroyed windows do not recover.
A newer remote navigation cancels deferred recovery; a crash or failed load of
the local recovery document produces one native error message asking the user
to quit and reopen minddy, without a recovery loop.

`createWindowStallRecovery` offers a parented native dialog after a remote
main-frame load remains pending for 30 seconds, or five seconds after Electron
reports the window as unresponsive. **Wait** is the default/cancel action and
does not interrupt requests or edits. **Recover window** explicitly stops a
stalled load or forcefully terminates a hung renderer, then reuses the deferred
local recovery page. The dialog warns that unsaved changes may be lost.
Completion, responsiveness, newer document navigation, destruction and quitting
cancel obsolete dialogs/actions. A continuing episode gets one prompt rather
than repeated interruptions; a new navigation or responsiveness resets it.
The grace period avoids prompting for brief transient hangs. Diff highlighting
runs in workers, but diff construction and parsing can still block the renderer;
native recovery is independent of that JavaScript thread.

Native failure diagnostics record only termination reason and exit code, never
URLs or content. `child-process-gone` records the same, with the process type,
for the GPU, network and utility processes, which Electron restarts. Run `npm --prefix desktop run build` followed by
`node scripts/desktop-renderer-recovery.integration.mjs` to verify the actual
shell with a loopback fixture, an isolated temporary profile and forced renderer
crashes. The probe verifies local recovery, absence of automatic remote reload
after a crash, the reload after a SIGTERM and its one-minute limit,
SPA-route retry, stalled streaming responses, native Wait/Recover window
actions, a real blocked renderer and the recovery-document failure stop. Native
dialog arguments/actions are automated; the probe does not validate operating
system sheet appearance. It does not reproduce
the original account's allocation pressure or prove the absence of other OOMs.

## 3. Notifications: Web Push, APNs, and WNS

MIN-291 used the real-time inbox feed and renderer notifications. MIN-474 moves
native banners behind a validated main-process IPC and exposes an explicit
capability contract. Windows and Linux use that relay while the process is
running or hidden; they do not advertise a background push transport, notification
settings action, or unread badge until their platform transports provide one.

Packaged macOS builds register with APNs at launch. The signed bundle token goes
through the Electron bridge, then through the authenticated web session, and
joins `push_subscriptions` with `transport = 'apns'`. The row is tied to the
web session that registered it and leaves when that session ends (MIN-1025).
**Change server** in the desktop settings card also removes this computer's
row on the server it leaves, keeping the system registration; closing the
picker reloads that server, which registers the computer again. The app menu's
server entries do not do this yet: the old server keeps pushing until its
session ends.

Each notification goes to one device (MIN-1341), chosen by
[routing.ts](../lib/server/push/routing.ts). Every signed-in device reports when
it was last used ([presence.ts](../lib/push/presence.ts)) into
`notification_devices`, one row per session. Among the devices used in the last
five minutes, the desktop app comes first, then the phone, then the browser; one
left more than two minutes before another was used falls behind it. With none in
use, the phone comes first, then the desktop app, then the browser. A device
that refuses the push passes it to the next. The desktop shell answers
`computerUse()` from Electron's `powerMonitor`: idle time in any app, and
whether the session is locked or going to sleep. A shell without it counts as
used while it is open.

The choice is made once, before the inbox line is inserted. When it falls on a
desktop app that shows its own banners, `notifications.banner_device_id` names
it, nothing is pushed, and only that app shows the line. A code agent's notice
has no line: the open desktop apps ask the server whether it belongs on them
before showing it.

When inserting an inbox line, the server always constructs a single
wording. `sendPushToDevices` then uses VAPID for a browser or APNs
for the macOS app. macOS displays the APNs alert itself, whether the app is
closed, in the background or in front. The shell must not create a banner on
`received-apns-notification`: the person would see two (MIN-1303). It looks up
the delivered banner instead, so that its click opens the transported route
([push-banners.ts](../desktop/src/push-banners.ts)). The app reports that it shows no
inbox banner itself when the selected server advertises configured APNs
support, so the same event cannot display twice. Without that server configuration, packaged macOS retains local
native banners while the process runs, including while its window is hidden.
This fallback ends when the process quits. The macOS Dock badge remains
powered by the real-time list: it represents an exact state, not an APNs event.

Opening the inbox clears its notifications from the device it is opened on
(MIN-1424, [dismiss.ts](../lib/push/dismiss.ts)); the rows stay unread. Every
push carries its channel, `inbox` or `agents`, so that code agent alerts, which
have no inbox line, stay. A browser reads it from the notification's `data`. For
APNs it is the `thread-id`, which `clearInboxNotifications()` passes to
Electron's `Notification.removeGroup`. The banners the desktop app shows itself
are dismissed one by one. A WNS toast is not cleared.

The account's other devices clear them too
([inbox-seen.ts](../lib/server/push/inbox-seen.ts)). `POST
/api/account/inbox-seen` stores the time in `notification_devices.inbox_seen_at`
and broadcasts it on the user's realtime topic, which an open desktop app hears
even with its window hidden. iPhones get a silent push. A device that missed
both asks with a `GET` when minddy starts or comes back on screen. Only
notifications sent until that time go. Electron gives no date for a delivered
APNs banner, so for the macOS app the server answers nothing to clear once a
newer push reached it.

The repository contains a dormant C++/WinRT helper around Windows App SDK
`PushNotificationManager`, but managed builds currently leave its Entra and
server variables unset. Normal Store packages therefore omit the helper and COM
activator, advertise no WNS transport, and continue using the real-time native
banner relay while Electron is running. The opt-in package path is retained for
later activation.

When configured, every launch of an installation that the user previously
enabled asks the helper for a fresh WNS channel URI. The authenticated renderer
refresh then rotates the server row by stable installation ID without turning a
disabled row back on. The helper also becomes the MSIX COM server registered
under the Entra AppId for background delivery.

In that configured mode, the server sends cloud-sourced adaptive toast XML with a `minddy://open?next=`
protocol activation. Windows displays it without an Electron process. Clicking
it starts minddy or reaches the running single instance through the same argv
deep-link path as authentication and other external opens. The real-time relay
is disabled only when the package contains the WNS helper and the selected
server advertises configured WNS support, preventing
duplicate banners. The renderer unread count then uses the packaged Windows
badge platform; it never calls the macOS Dock API.

What it opens on the other hand, and which does not exist on the web: clicking on a
notification wakes up the window on the correct ticket, the badge is an exact number,
and the global shortcut opens the palette without using the browser.

---

## 4. The local agent

This is the subject. Today, an agent's trick is played like this: the function creates a
microVM, writes `main.js` and `job.json`, launches `node main.js` detached, and returns the
main ([vm-launch.ts](../lib/server/agent/vm-launch.ts)). The VM clones the repository with
an ephemeral token, makes the model work, pushes a branch and opens a sweater
request, and reports to the control plan.

**What must change for this same trick to be played on a Mac: the launcher, and
three locks.** The rest — the loop, the tools, the ledger, the wire — does not move
almost none, and that’s what makes the project reasonable.

> ### ⚠ The toggle criterion has changed (MIN-363)
>
> This paragraph said *“the product is identical, only the machine changes”*,
> §4.3 repeated it in full (“This is the tipping point”), and MIN-293
> wore it as an acceptance criterion. **He is dead.** The audit of 2026-08-14
> measured it, and code written since has confirmed it. Leaving him there would be a trap
> for the next person who opens this file: he would cut lots on a promise
> which the filing already contradicts.
>
> **The criterion that replaces it:** *the local run renders the same WORK — same thread,
> same events, same ledger, same pull request — and the differences it carries are
> those in the list below, named, assumed, and said in the interface where
> the user encounters them.* A deviation that is not in this list is a
> default; a gap that is there but that the interface is silent is also a fault.
>
> | The gap | Why it is irreducible |
> | --- | --- |
> | **Live broadcast drops** | [`/api/agent-runs/[runId]/diff`](<../app/api/agent-runs/[runId]/diff/route.ts>) reads the **microVM** via RPC while the tower is running — this is the only place that knows what the agent just wrote. The backend has **no access** to the user's disk: on a local run, only the forge remains, so the work is **pushed**. During the tour, the diff view shows the state before; in the first round, it shows nothing (the branch does not exist yet). This is not a regression to be repaired, it is a consequence of the topology. |
> | **Type-check can shut up** | `detectTypeChecker` ([diagnostics.ts](../lib/server/agent/diagnostics.ts)) requires an `./node_modules/.bin/tsc` **executable** and returns `null` otherwise — without raising, by design. On a user repository whose dependencies are not installed, the release gate says nothing rather than saying "it compiles". A silence that feels like a green light. |
> | **The end of the turn changes shape** | In current repository mode (D2 of the audit, [current-repo.ts](../lib/server/agent/current-repo.ts)), we do not touch the index, nor the HEAD, nor the user tree: the commit is made in a disposable index, hooks to `refs/minddy/run/<id>/work` and leaves by sha. **No local branch is created**, `git add -A` no longer exists, and a file that the human edits at the same time as the agent is said to the thread instead of slicing. Same PR at the finish, different path. |
> | **The pull request becomes a gesture** | Decision D2bis-B, taken on 2026-08-15 upon seeing the first real local tour: **the tour commits nothing and pushes nothing**, its deliverable is the working tree. It pushed a branch at the end of each round — by sha, from a disposable index, therefore not found in the user's `git branch`. Opening a pull request remains possible and remains `create_pr`; it’s just not the end of a round anymore. |
> | **Containment no longer exists** | §4.4 below, and the audit §2 the figure: out of thirty commands targeting a non-repository file, **twenty only publish a `bash`** permission, which `command-guard` — which only targets git — lets pass. Opencode approvals are an accident proof, not a boundary. An “agent wants out of file” card plugged into `external_directory` alone would teach a false guarantee. |
>
> Sections §4.1 to §4.4 describe a run model that MIN-721 removed and remain
> only as design history. **§4.5** describes what replaced it: the code agent,
> which drives the person's own CLI from the main process (MIN-1132).

### 4.1 Lock 1 — prove which run you are on

Today the VM does not carry **any** token: the Vercel Sandbox forwarde firewall
its requests by adding an OIDC signed by the platform, whose claim
`sandbox_name` is `agent-<run.id>`. The `runId` is therefore never read in the body
— it is *derived* — and a VM cannot claim anything other than its own run.
On a Mac, there is no firewall to sign anything.

**Decision: a run token, carried by the customer, and a second admission route
in the only road that depends on it.** The separation made in MIN-223 serves us
exactly there: `handleControlPlaneRequest` already takes `runId` **as a parameter
input** ; it's
[app/api/agent-vm/[...path]/route.ts](<../app/api/agent-vm/[...path]/route.ts>)
which derives it from the claim, and it is the only file to touch. An opaque token, drawn
at launch, stored on the `agent_runs` line (hashed), for the life of the round,
sent as `authorization` — and `handleControlPlaneRequest` sees no
difference.

**What we lose, and which must be written**: a token on a disk is stealable, a
Platform OIDC is not. The damage remains limited to *this run*, during *this
turn there* — but the invariant “the machine which executes carries no secrets” ceases
to be true, and the contrary should not be claimed elsewhere in the code.

### 4.2 Lock 2 — the model key

Same problem, one step higher. Today the loop sends a **placeholder**
in `authorization` and it is the firewall which sets the real key after exiting
the VM ([network-policy.ts](../lib/server/agent/network-policy.ts)); the local proxy
of opencode ([vm/llm-proxy.ts](../lib/server/agent/vm/llm-proxy.ts)) relays without anything
to hold. On a Mac, a real key must exist somewhere.

**Decision: the key per run at hard ceiling, that of
[run-key.ts](../lib/server/agent/run-key.ts) — it is already written.** A key
OpenRouter issued for this run, with `limit` in dollars and `expires_at`, held by the
supplier and not by our code. What the machine holds is then not *our*
key but a right to spend the budget for this run, which the user already has.
This is exactly the doctrine that `run-key.ts` states for the VM, applied to a
machine where the hypothesis of compromise is *stronger*.

**Consequence not to be missed** (historical: `run-key.ts` and the
`OPENROUTER_PROVISIONING_KEY` variable were removed with code work in MIN-721):
`run-key.ts` **degraded voluntarily** when `OPENROUTER_PROVISIONING_KEY` was missing — it falls on the platform key, without
ceiling. This degradation is reasonable in a disposable microVM; on the machine
from a user it is unacceptable. **On the local path, the absence of mint
must refuse the run**, not uncapped it. It's a line of code and it's the
kind of line you don't write if no one has said it.

The alternative — relay all completions through our backend, which would pose the
key — keeps the invariant intact but gives us a just-in-time proxy over the entire
of the traffic of a run, with its latency, its bill and a function duration to
monitor. We don't take it; we note it as a fallback if the mint becomes
unavailable.

### 4.3 Lock 3 — what repository, and where

Three possible shapes, and the choice is not cosmetic.

- **In your working copy.** No. The agent would write there while you work there,
  on your branch, in your index finger.
- **A fresh clone in the app folder.** Safe, but it throws precisely what
  what we came for: your toolchain, your caches, your `node_modules`.
- **A `git worktree` managed by minddy** (`~/Library/Application Support/minddy/…`).
  Same git objects, separate branch, separate index: the agent can't walk you
  on it, and the machine remains yours. **That's the one.**

Two consequences that the worktree does not resolve, and which must be addressed:

1. **`node_modules` is not shared** between worktrees. The first round pays a
   installation — like microVM today, so not a regression, but not
   the gain we imagine. The real gain is in the *second* round: the worktree,
   survives.
2. **Unversioned files are missing** — `.env`, `.env.local`. But “the
   dev server starts and the tests see the real variables" is one of the
   local arguments. It is therefore necessary to make an adjustment **explicit and per project**: the
   list of ignored files to copy into the worktree. Explicit, because
   copying secrets into a directory where a model runs the shell is a
   decision, not a fault.

The round ends with a push and a pull request, with a fresh forge token
requested from the control plane (`/repo-auth`): **it is the work rendered which is the
same** — same thread, same events, same PR. The PATH is not the same, and
it is the rewritten criterion at the top of §4 which says it: no live diff during
the turn, a type-check which can be silent, and an end of turn which, in deposit mode
current, no longer goes through the index or a local branch.

### 4.4 What we lose: confinement

It must be written in full, because all the security reasoning of
the agent rests on it. Today, the accepted doctrine is *“the microVM is
compromised by hypothesis »*: the model executes arbitrary shell there, and it is
without consequence because the VM is disposable, without secrets, and it dies when
end of the round. **On your Mac, none of these three sentences are true.** The model has
access to your SSH keys, your tokens, your other repositories, your keychain.

This is not prohibitive — this is what you already accept by launching a
code locally — but this is not implied:

- **explicit opt-in, per project**, with a screen that says what this allows, and
  never a fault;
- `command-guard.ts` (removed by MIN-492) and
  [repo-path.ts](../lib/server/agent/repo-path.ts) still applies, but
  we must stop describing them as “comfort”: on the local path, they are
  the only remaining safeguards;
- **the network policy no longer applies at all.** It is a property of the
  Vercel firewall, not harness.

A hardening path, to be explored later and not in v1: launch the process
under a *seatbelt* macOS profile (`sandbox-exec`) restricting writing to
worktree. This is what Chrome and serious code brokers do; the API is
formally depreciated but very much alive.

### 4.5 The code agent's runtime and its security surface (MIN-1132)

The local execution this section once described is gone. MIN-519 moved Numo's
code work to a server sandbox and MIN-721 removed it altogether, with the
desktop run log, the local run diff reader and the
`POST /api/desktop/local-turn` tombstone; MIN-938 removed the last bridge
members of that path. Run folders left on people's machines are not deleted,
and nothing reads them. Its launcher, harness bundle and cloud fallback have no
successor: what runs on the computer now is the person's own coding agent.

**What runs.** The code agent drives the CLI the person installed and signed in
to (Claude Code, Codex, OpenCode or an agent that speaks ACP) from the main process, as a terminal would.
minddy ships no model and no harness, and adds no dependency to do it: Claude
Code speaks `stream-json` with its control protocol on standard input and
output, Codex its `app-server` JSON-RPC over stdio, and OpenCode `opencode
serve` on 127.0.0.1 with a random password, over `fetch` and server-sent
events. The pure parts (the `CodeEvent` format, the parsers, the capabilities,
the worktree rules) live in `lib/code-agent/` and are bundled into the shell;
the code that starts processes lives in `lib/code-agent/engine/`
([session-manager.ts](../lib/code-agent/engine/session-manager.ts),
[process.ts](../lib/code-agent/engine/process.ts), one adapter per CLI). The
live stream reaches the page through the `minddy:code:event` channel, never
through the database; the page saves finished events through
`/api/code-sessions` and the `code_sessions` row is what the realtime bridge
broadcasts. §2 describes the channels, worktrees, remote driving and
permission modes in detail.

**What changes for the shell's trust model.** Until MIN-1132 a page of the
selected server could not start a program. Now a page with the `app` policy can
start the person's CLI in a folder the person picked in minddy's folder browser, and
that CLI can read and write the folder and run commands with the person's
rights. The boundary that holds it:

| What the page cannot do | What holds it |
| --- | --- |
| Name a program, or a folder for the agent | The page names folders only to minddy's folder browser (MIN-1212): `minddy:code:folders:list` lists a folder's subfolders (names, and whether each is a git repository) and `minddy:code:repo:link` links a folder to a project, in git or not (MIN-1291). The main process checks that the folder exists and records the top of the repository that holds it (`git rev-parse --show-toplevel`), or the folder itself outside git; a start or a send never carries a path, and the agent starts only in a linked folder or a worktree of it. Opening the system's terminal (`minddy:code:terminal`, MIN-1278) names a conversation, never a folder or a command: the main process finds the folder that conversation works in, makes nothing, and runs nothing in the terminal. An app without these channels uses `dialog.showOpenDialog` (`minddy:code:repo:choose`). Worktree removals name `<projectId>/<folder name>` ids that the parser checks, and a `.minddy/worktrees` that is a link is refused. |
| Choose the executable or its arguments | The main process finds the CLI on the login shell's PATH or in its installer's folder and builds every argument. The one exception is an agent the person adds (MIN-1281): the page proposes a command, which is refused with control or direction-changing characters, or as a relative path, and is kept only once the person accepts it, shown whole, in a native dialog. After that the page names it by id. The page sends a session id, a CLI name from a fixed list, a model, a reasoning level and a permission mode that the CLI itself declared, and bounded text. |
| Delete a file of its choice | `minddy:code:delete-session` takes a CLI name and a session id made of letters, digits, `-` and `_`, never a path. For Claude Code the id must be a UUID, and only the two entries named after it in the CLI's own `projects` folder go. |
| Run git with its own arguments | Branch names pass the IPC parser and `git check-ref-format`; git runs without a shell. Once the worktree exists, minddy only reads it (status, the changes of a turn), without entering its submodules, whose git settings the agent can write, and removes it when its work is over, never with uncommitted changes. |
| Reach another person's computer | A session's CLI runs only on the installation that started it (`device_id`). Another device sends commands through the server, accepted from the session's owner only and only while that installation is online; each command is claimed once and one nobody took within a minute is dropped. |
| Read the CLI's credentials | Sign-in happens in the system terminal, through the CLI's own command. Claude Code's `get_settings` answer is reduced to its `applied` field and OpenCode's `key` and `options` are removed in the main process, because both carry the person's secrets. |
| Have a repository run its own programs | Not prevented by the app: a repository can carry settings that start hooks, plugins and MCP servers before any approval, and a CLI loads them as it would in a terminal. The person chooses the folder in a native dialog or the app's folder list, and the app never asks about its settings (MIN-1299). A runner loads them too (MIN-1345). Nobody is there to accept a folder in a terminal, so the engine does (`trustFolders` in [adapter.ts](../lib/code-agent/engine/adapter.ts)): it records the repository in Claude Code's `.claude.json` ([claude-trust.ts](../lib/code-agent/engine/claude-trust.ts)), without which its allowed commands are ignored, and trusts the folder for the Codex process alone, hooks included. In the desktop app the person's own answer to each CLI counts. |
| Hide what an approval covers | A request is shown as the CLI will run it, whole; one too long to show can only be denied. In full access nothing is asked, so requests are allowed without being shown ([approval-summary.ts](../lib/code-agent/approval-summary.ts)). |
| Leave CLIs running for someone else | Signing out, a session that ends by itself, another account and a lost access all stop the conversations of the account that started them. |
| Hand minddy's token to a command | The MCP token stays in the main process's memory and reaches the CLI in the message that configures it, never as an argument, an environment variable or a file that the agent's commands could read. An ACP agent, which would save it, gets the address of a relay on 127.0.0.1 and a token that dies with the session. |

What the shell does not provide is confinement. A CLI in full access mode runs
any command, inside or outside its folder, exactly as it would in a terminal;
in the other modes, its own approval prompts are the only gate, and they appear
as cards in the conversation. The interface says which mode a session runs in,
and the CLI reports it on every turn.

**Windows.** npm installs each CLI as a `.cmd` shim, which Node refuses to start
without a shell. The PATH lookup tries `PATHEXT`'s extensions, then a `.ps1`
script, and looks in npm's global folder and Claude Code's native one after
PATH. A shim npm or pnpm wrote is read, and the script it names starts under
Node (the shim's own `node.exe` first), so each argument reaches it unchanged;
any other batch file goes through `cmd.exe /d /s /c` with its arguments escaped
twice, and a lone `.ps1` through `powershell.exe -File`
([windows-command.ts](../lib/desktop/windows-command.ts)). Stopping a CLI ends
its process tree with `taskkill /t /f`. Worktree paths compare without case,
since git lists them with forward slashes. Sign-in opens a console with
`start` and `cmd.exe /k` on the executable found. These paths are covered by
tests only: a real session on Windows and Linux remains to be run.

---

### 4.6 The runner on another machine (MIN-1212)

The runner is the same engine without a window, for a machine its owner keeps
for it (a Mac mini, a Linux server, a Windows PC). It is the `minddy-runner`
npm package, built from `runner/` by `scripts/build-runner.mjs` into one ES
module with no dependency to install, at the app's version. It drives the CLIs
with `lib/code-agent/engine/` and runs the shared session code the desktop
keeper runs (`remote-commands.ts`, `session-recorder.ts`,
`worktree-cleanup.ts`); `runner/src/engine.ts` answers the desktop bridge in
process, so nothing on the runner reimplements a session.

**Pairing.** Account settings → Code → Computers creates a `code_devices` row
of kind `runner` and a pairing code (`POST /api/code-runners/pairings`):
eight characters, stored as a hash, valid once for 15 minutes; a new code
expires the ones before it. The install
script the instance serves (`/runner/install.sh`, `/runner/install.ps1`, from
[runner-scripts.ts](../lib/code-agent/runner-scripts.ts)) installs Node 24
when missing, checked against nodejs.org's SHA-256 list (the shell script
only: Microsoft Defender blocks a PowerShell script that downloads and unpacks
a program, as `VirTool:PowerShell/MaleficAms`, so the Windows one asks for
Node.js to be installed first), installs the runner
at the instance's version into a prefix of its own, then runs
`minddy-runner pair`, which trades the code for a machine token
(`POST /api/code-runners/pair`, rate limited per address) and prints the account
the machine now belongs to. A machine already paired refuses another code until
`minddy-runner logout`, which also removes it from minddy. The token (`mdr_`
and 43 base64url characters) is stored as a hash on the server and in
`credentials.json` on the machine, readable by the account only (mode 600, or
an ACL granting the account's SID and SYSTEM through `icacls`).

**What the token reaches.** `runner-auth.ts` accepts it on the runner's own
routes only: its heartbeat, claims and reports of commands, the sessions it
runs (events, state, the working ones to settle), the work of its worktrees,
minddy's MCP token for its CLIs, the text its CLIs are writing (§4.7), its
owner's chat files for a message, where a
project's repository is cloned from, and the answers to its owner's folder
requests. Every request carries
`x-minddy-runner-version`; below `RUNNER_MINIMUM_VERSION` the instance
answers 426 and the runner stops taking commands until it is updated. Removing
the machine revokes the token at once, with the MCP access its CLIs hold for
its owner. Suspending the account refuses the token within a few minutes. The runner sends its token to the
origin it paired with only, never follows a redirect, and never logs
conversation content.

**Work.** A long poll (`POST /api/code-devices/<id>/commands?wait=25`) brings
commands at once. A `start` or `send` for a project without a repository on
the machine clones it first, into `~/minddy/<project short code>`, over HTTPS
through the machine's credential helper and then over SSH in batch mode; git
never prompts. `minddy-runner repo add <folder>` links a clone already there
to the projects of the owner that link its remote. While it clones, the runner
says so on the command every 30 seconds (`PATCH /api/code-commands/<id>` with
`{ "status": "taken", "cloning": true }`, MIN-1344). The device that sent it
shows it under the message and waits for as long as that lasts, instead of
counting the conversation as started after 90 seconds. A clone not reported
for 150 seconds reads as `device_offline`. A failed one is reported by its
reason alone (`clone_failed`): git's output stays in the runner's log, since it
can name the owner's folders and a teammate may have sent the command.

**Folder requests.** A runner usually has nobody at its screen, so its owner
chooses a project's folder on it from another device: the composer's computer
and project popover, the start banner and the Code tab of the project settings
(`project-code-repo-section.tsx`, MIN-1321) open `code-folder-browser.tsx`. Each
step is a request in `code_machine_requests`
([machine-requests.ts](../lib/server/code-sessions/machine-requests.ts)):
`browse` lists the subfolders of a folder (names only, the git repositories
marked, at most 1,000, from
[engine/folders.ts](../lib/code-agent/engine/folders.ts)) and `link_repo`
links a folder to a project: its repository's top, or the folder itself
outside git (MIN-1291), which `repo add` cannot take, for it finds the projects by
the remote. The sender
posts it to `/api/code-devices/<id>/requests` (its own runner, online, and for
`link_repo` a project it can write to); the runner takes it in the same long
poll as its commands, answers once with `PATCH /api/code-machine-requests/<id>`,
and the sender reads the answer, which deletes the request. The folder asked
for and the answer are sealed under the owner's user key; an unanswered request
reads as offline after a minute, and retention deletes what is left after a
day. On the computer that runs the desktop app, the same browser lists folders
through `minddy:code:folders:list` and `minddy:code:repo:link` (§4.5) rather
than through the server. The desktop app takes no requests from other devices:
its folder is chosen on that computer.

An agent links the project's folder itself (MIN-1292), once the person named or
confirmed it, with the MCP tool `minddy_link_project_folder`
([code-folder-tools.ts](../lib/server/mcp/code-folder-tools.ts)). The computer
is the one its token was issued for (`oauth_grants.machine_id`), never a
parameter: another MCP client has none, and a teammate's agent on a shared
runner gets none, since those folders are the owner's. The server makes a
`link_repo` request to that computer and waits up to 40 seconds for its answer,
then withdraws it. A runner takes it as any other. The desktop app is woken by a
`code_machine_requests` broadcast on its owner's topic, claims it with its
commands (`POST /api/code-devices/<id>/commands?requests=1`), links the folder
through the same bridge call as the folder browser and answers with
`PATCH /api/code-machine-requests/<id>?device=<id>`; it refuses `browse`. The
tool refuses a folder minddy made for one conversation (a worktree, or the
folder of its own), and replaces another linked folder only with `replace`. It
knows the linked folder from the heartbeat, which both machines therefore send
as soon as a folder changes, wherever it was chosen. A running conversation
keeps the folder it started in.

The heartbeat of both carries the name
of each linked folder (`repoFolders`) and its full path
(`repoPaths`, MIN-1234), sealed together in `code_devices.repo_folders`, so the
popover shows the name from any device and the path on hover
(`code-folder-name.tsx`). A member a runner is shared with reads the paths of
the projects it is shared for, and no folder name.

An `update` command waits
until no turn runs, installs the latest published version with npm and exits for the
service to start it again.

**Sharing.** A member's agent runs under the runner's own account, so it can
read whatever that account can, the runner's token included. The server
therefore limits what the token gives rather than hiding it: from the first
share on, the machine gets an MCP token for one conversation's project at a
time, for its owner too, and the access it held for the whole account is
revoked (`code_runner_credentials.shared_at`). Only a new pairing lifts the
limit. A share counts while its owner can write in the project and ends with
that right; ending it, or removing or demoting a member, stops the
conversations that depended on it, and each turn asks again before it starts
([sharing.ts](../lib/server/code-sessions/sharing.ts)). An `interrupt` goes to
those at work and to the idle ones heard from in the last five minutes, which
may have left a command in the background. After an `interrupt`, the runner
asks whether the conversation may still run there (`mayRun`) and otherwise
closes its CLI, which ends that command. A heartbeat is answered with `mayRun`
too, so a conversation that missed the `interrupt` ends within a minute of the
machine reaching the instance. The owner's own MCP
servers stay out of a member's conversation.

**Service.** A systemd user unit with lingering on Linux (`loginctl` turns it
on, asking for an administrator in a terminal where polkit wants one), a
LaunchAgent on macOS (it starts at login: a Mac kept for it logs in
automatically, or, with FileVault on, once its disk is unlocked at startup; a
LaunchDaemon would start before any login but could not read Claude Code's
sign-in, kept in the login keychain), and on
Windows a scheduled task at startup under the installing account, without its
password stored (the S4U logon type), which runs Node itself so that ending the
task stops the runner. Creating that task takes administrator rights: the
installer asks Windows once (UAC), and when that is refused it falls back to a
hidden task at logon. The runner runs as the account that installed it, the one
signed in to the CLIs, with the same lack of confinement as the desktop app
(§4.5). Only one runner runs per account: the first holds a named pipe on
Windows or a socket file elsewhere
([single-instance.ts](../runner/src/single-instance.ts)), and another one,
from the service or by hand, waits a few seconds for it to end, then stops.

---

### 4.7 Live text on the owner's other devices (MIN-1213)

The CLI's `text_delta` events are never persisted: the final `text` replaces
them, and the recorder saves events in batches (every 1.5 s on a runner, 5 s
in the desktop app). Without more, the owner's other devices would see each
message only once it is saved. So the machine that runs the session, a runner
or the desktop app, also sends the text being written
([live-text.ts](../lib/code-agent/live-text.ts)):

- **Taking in.** The recorder takes consecutive `text_delta` events in batches
  of 100 ms (`CODE_TEXT_BATCH_MS`), because each batch re-reads the whole
  conversation. Any other event is taken at once, after the text before it.
- **Sending.** `CodeLiveTextPublisher`, held by each session's recorder,
  collects the deltas and posts them to `POST /api/code-sessions/<id>/live`
  every 200 ms, one request at a time. An item carries a message's text from
  an offset; each message goes whole on its first send and every 2 s after
  (up to 32,000 characters), so a page that joined late, or lost a batch,
  catches up. A message whose final text arrived, or whose turn ended, is no
  longer sent. A failed send is not retried.
- **Sealing.** The route takes the same actors as the events route: the
  session's owner, or the runner of the machine that runs it. It derives the
  session's live key with HKDF-SHA256 from the owner's user content key, bound
  to the owner, the session and the key version
  ([live-text.ts](../lib/server/code-sessions/live-text.ts)), seals the batch
  with AES-256-GCM (additional data: session, owner, key version) and
  broadcasts it on the owner's private `user:<id>` topic, which only the
  owner's pages join, through `broadcast_private_realtime` like the other
  private broadcasts. Realtime keeps the sealed message in its own
  short-lived partition; no application table holds it, and the running
  machine never holds a key. An instance without a
  content key answers `live: false`, and the machine stops sending for that
  session; it also stops on a 404, from an instance without the route.
- **Following.** The realtime bridge hands each `code_live` broadcast to the
  chat that follows its session
  ([live-signals.ts](../lib/code-agent/live-signals.ts)). There,
  `useCodeLiveText` fetches the session's key from
  `GET /api/code-sessions/<id>/live` (the owner's signed-in pages only, not a
  runner or another member, `no-store`), keeps it in memory, opens each batch
  with Web Crypto and shows the text as `text_delta` events, which
  `mergeCodeEvents` drops once the saved `text` arrives. A batch that does not
  open is ignored.

The key opens that one session's live text, nothing else, and is never stored
on the device. Bounds: 20 messages and 200,000 characters of JSON per batch,
900 batches a minute per account, 120 key reads a minute. Other members of the
project still read the saved messages only.

### 4.8 Fixing a pull request's CI (MIN-1252)

A conversation's owner can have its agent fix the CI of each of its pull
requests. The server watches and the agent receives an ordinary message, so no
CLI and no machine needs code of its own
([auto-fix.ts](../lib/server/code-sessions/auto-fix.ts)):

- **State.** `PUT /api/code-sessions/<id>/auto-fix` (the owner, from a page,
  with the pull request) writes `auto_fix` on the conversation's row in
  `code_session_pull_requests`, which also holds that pull request's count. A
  unique index allows one conversation per pull request. A change that shows
  is followed by a write to `code_sessions`, whose broadcast has open pages
  refetch.
- **Default.** Two account preferences (`code_auto_fix`, on until turned off,
  and `code_auto_merge`, off until turned on)
  turn on auto-fix and auto-merge once for each pull request opened after the
  conversation started, in the conversation that `opened` it, or else in the
  first one linked to it
  ([pull-request-defaults.ts](../lib/server/code-sessions/pull-request-defaults.ts)).
  When the opener is found second, the defaults move to it, except what a person
  set (`auto_fix_by_hand`, `auto_merge_by_hand`).
  `auto_merge_head_sha` keeps the merge waiting while the pull request is a
  draft or, on GitLab, which would merge at once, while no pipeline runs. Later
  events of the pull request and its CI try again. The merge is signed by the
  owner, so it is set only on a pull request their own forge account opened,
  and another commit ends the wait; setting auto-merge by hand
  in minddy clears it.
- **Opening.** A third preference, `code_auto_open_pr` (off until turned on),
  adds a sentence to the implementation prompt of an issue, and to no other
  prompt: open the pull request without asking, unless the repository's
  instructions say otherwise ([issue-prompt.ts](../lib/issue-prompt.ts)). The
  short prompt gets it from the `implement` brief of `minddy_get_issue`, which
  reads the preference of the account that calls it. That brief cannot tell
  minddy's agent from another one, so the preference covers both.
- **Triggers.** A completed GitHub check suite, a final commit status, a
  finished GitLab pipeline, the option being turned on, and the first
  heartbeat of a machine after a silence of 75 seconds. Each one reads the
  whole CI at the forge, after the response. An instance that receives no
  webhook from the forge only has the last two.
- **Decision.** Nothing happens while a check runs. A red CI counts when a
  check failed; `inconclusive` ones (canceled, stale, waiting for an action)
  don't. That row is claimed for that head commit with a conditional
  update, so concurrent events send one message. A claim is released when the
  machine is offline, and a command nobody took is sent again on its return.
- **Limit.** Three fixes in a row, the count starting over on a green CI.
  The next failure stops it until the owner turns it on again.
- **Trust.** The owner's right to write in the project is checked again before
  each message. The message carries the pull request's number, its commit and
  the number of failed checks, never a check's name or output: those are
  written by whoever can run something on the pull request, and the message
  speaks with the owner's authority. The agent runs with the conversation's
  permission mode. A pull request from a fork is refused, when the option is
  turned on and before each message: its author, outside the project, would
  choose the code the agent runs on its owner's machine.

---

## 5. Distribute on macOS

> **Built in MIN-292.** Everything this paragraph describes is hardwired:
> [desktop/electron-builder.yml](../desktop/electron-builder.yml) door
> bundle identity, hardened runtime and notarization;
> [desktop/src/updater.ts](../desktop/src/updater.ts) updates;
> [scripts/publish-desktop.mjs](../scripts/publish-desktop.mjs) the publication of
> flow; `/download` the page. Only the gestures that demand an account remain
> Apple, and they have their way in the internal signing procedure.
>
> One thing that this framing had not said, and which matters: **the IDENTITY of
> the app arrives here and nowhere before**. As long as we launched from the depot,
> macOS read the `Info.plist` from `Electron.app` — Electron icon in the dock,
> “Electron” in the menu bar, and a `minddy://` which did not reach
> no one because LaunchServices was registering Electron.app. This is the bundle that
> speaks, not code.

Nothing here is optional: outside the App Store, macOS refuses to launch an app not
notarized, and the message it displays scares people away.

- **Apple Developer Program: $99/year.** *Developer ID Application* certificate,
  *hardened runtime* activated, signature, then notarization (`notarytool`) and
  stapling the ticket. It's mechanical once plugged in, and that's another secret
  in CI.
- **Updates**: `electron-updater`, with a stream served from storage
  any (a blob is enough). Squirrel.Mac **requires** a signed app: signature
  is not just a first launch formality, it is what allows
  the app to update afterwards.
- **Weight**: around 100 MB, Chromium included — to display a site that
  Safari already displays. This is the price of §4, not that of §2.
- **Maintenance**: one Electron major every 8 weeks, three majors
  supported — approximately six months before a version stops receiving support
  security fixes. A binary that embeds Chromium and lives in people does not
  does not allow itself to freeze.
- **No App Store.** Apple rejects thin web wrappers, and App Sandbox
  would specifically prohibit §4. Direct distribution, from a `.dmg` linked to the
  landing.

---

## 6. What this framing puts outside the perimeter

- **All offline mode and all local data.** The ticket says so and that's it
  good decision: the service worker deliberately has no `fetch` handler
  ([public/sw.js](../public/sw.js)), and giving it one would make us
  responsible for what is displayed.
- **Windows and Linux.** To reopen when a user requests it, not before.
- **APNS.** See §3.
- **The App Store.** See §5.

---

## 7. What this framing did not do

Four things are written in the conditional because they were not measured.
None calls into question the management; all must fall before the lot
corresponding.

1. ~~**What breaks in a real window.**~~ **Measured (MIN-290), and the answer
   is: nothing.** A throwaway shell on Electron 43.4.0 loaded
   `https://www.minddy.app` to `sandbox: true` / `contextIsolation: true`,
   connected by password. Work as is: ⌘K and ⌘P (the menu by
   default carries 19 accelerators, none touch ⌘K, ⌘P nor ⌘ ;) ; the
   clipboard in both directions, permissions already granted; the collage
   an image from the system clipboard in tiptap, uploaded and inserted; the
   deposit of a real file on the editor (`Input.dispatchDragEvent`), uploaded
   and inserted at the point of release; `new Notification()` from the renderer, without
   request for permission; the session, which persists in the partition.
   **Realtime survives in the background**: hidden window 7 minutes, the
   WebSocket Supabase remains open and the beat keeps its rhythm (~2/min),
   with `backgroundThrottling` to `true` as well as `false` — no need to cut it.
   What remains to be done, and it's work, not a risk: **a menu
   application to us**, because the default menu gives ⌘W to “close the
   window” and ⌘R to “reload”, two gestures that an app should not offer
   on an authenticated SPA.
   Two honest caveats: seven minutes is not a night, and the keyboard has
   was injected by Chromium on part of the tests — menu arbitration
   native, it was read in the menu rather than struck.
2. **The real gain of the local.** Nobody has quantified what the trick gains from turning
   on a Mac rather than in `iad1`. The backrest does not rest on it (it rests
   on *“the agent sees your machine”*), but you should not reserve a number
   which we don't have.
3. ~~**Electron Node against the bundle target.**~~ **Measured (MIN-290):**
   Electron 43.4.0 ships **Node 24.18.1** — the `node24` target of the bundle,
   line for line.
4. **Installation of opencode on a machine without npm.** Today the VM does
   `npm i opencode-ai` in ~10.6 s; on a user machine, one must decide
   if we depend on npm or if we download the pinned release.
