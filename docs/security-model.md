# Security threat model

## Scope and attacker model

Minddy treats source code, routes, database migrations, role names, public
keys, opaque identifiers, and internal protocols as known to an attacker. The
attacker may hold an ordinary authenticated account, control a public-board
visitor, operate an OAuth or MCP client, send webhook and cron requests, author
forge comments or pull request content that Numo reads, push to a branch the
code agent works on, share a runner or start conversations on one shared with
them, or use a direct
Supabase REST or Storage client. They cannot obtain server environment variables, a legitimate third-party
signature, or a platform operator credential unless a separate compromise has
occurred.

The protected assets are tenant data, authorization decisions, account and
admin privileges, integration and OAuth credentials, uploaded files, billing
state, and the authority to make Numo act on a user's behalf. Numo no longer
executes repository code (MIN-721): the agent VM, server sandboxes and the
agent control plane were removed, and their retained run records are dormant
data protected like other tenant rows.

The code agent (Code mode) runs on a machine its owner keeps, never on minddy's
servers: the desktop app or `minddy-runner` drives the CLI installed there. Its
assets are that machine and its accounts, the conversations, and the minddy
access handed to the CLI. minddy confines nothing on the machine: the agent
can do what its system account can, within the CLI's own permission mode.

## Trust boundaries and controls

| Boundary | Required control |
| --- | --- |
| Browser or direct Supabase client to tenant data | RLS, column grants, and immutable tenant keys protect every public table and Storage prefix. |
| Browser or direct Supabase client to a server-only table | A table with RLS and no policy belongs to the service role alone and grants nothing to `anon` or `authenticated`; revoke the default grants when creating one. The Supabase advisor `rls_enabled_no_policy` lists these tables by design. CI fails when a public table has RLS disabled, in the migrations (`lib/schema-guardrails.test.ts`) or in the database they produce (`scripts/self-hosting-migrate.integration.test.mjs`). |
| Route handler to service-role client | The service role is server-only and bypasses RLS; each use must establish the caller and project access before its query. |
| Authenticated user to privileged actions | Server-side membership, ownership, reauthentication, and admin checks decide authority; UI visibility and TypeScript types are never authorization. |
| Untrusted callback to webhook or cron work | Authenticate the sender with a scoped secret or signature, reject invalid or missing credentials, and make delivery processing replay-safe. |
| OAuth or MCP client to an account | Enforce registered redirect URIs, PKCE, consent, short-lived single-use codes, hashed tokens, and per-token scopes. |
| Public link or integration key to a project | Treat tokens and keys as bearer credentials, scope them to one project and capability, keep them out of browser bundles and logs, and rotate or revoke on compromise. |
| Share guest to a page branch | A link that grants commenting or editing needs a password and a named guest session; resolve the actor in `lib/server/page-actor.ts`, keep it inside the shared branch on every request, and end its cookies when the link changes ([share guests](security/project-roles.md#8-share-guests)). |
| Share guest to a board view | The link of a view opens the board read-only. `lib/server/view-share-actor.ts` resolves the guest on every request, a member included, and `lib/server/view-share-board.ts` serves only the issues the view's filters keep, never triage, and their activity, each as a closed list of fields; every other issue route stays member-only ([view guests](security/project-roles.md#guests-of-a-shared-board-view)). |
| User upload or URL-derived input to server resources | Authorize the object and project before access; validate path, size, media type, redirect target, and destination so untrusted input cannot become path traversal, SSRF, or a credential leak. |
| Code session to the machine that runs it | Only the session's starter commands it, on their own machine or on a runner its owner shares with the project. The server checks write access and the share when a command is stored, when the machine takes it and before each turn. The machine alone records the transcript, and names its CLI's native session. |
| Runner shared with a project | Sharing lets every member who can write in the project run any command as the runner's system account: it is a trust decision about the machine, not a sandbox. A shared runner's token gives minddy access to one project at a time, for good, and never admin tools; unsharing it, or a member losing access, stops their conversations and ends their agent's access to the project. Someone who ran commands there may have copied the runner's own token, which only removing the runner revokes. |
| Machine token | `mdr_` tokens are stored hashed, work on the runner's routes only, for the machine they name, and stop when the machine is removed or its account suspended. The machine sends its token to the origin it paired with and follows no redirect. |
| Repository content to the code agent's machine | On the person's own computer, the desktop app loads a repository's own hooks, plugins, skills and MCP servers as a terminal would, without asking: choosing the folder, in git or not (MIN-1291), and checking out a branch in it, is trusting whoever wrote it. A runner loads them too (MIN-1345), unattended and for every member it is shared with, and answers the trust prompts of Claude Code and Codex for the folder. So whoever can write a branch a conversation works on, a fork's pull request included, can run commands as the runner's system account. No setting turns this off: the controls are the repositories linked, the account's own access and the CLIs' administrator policies, which still apply. git commands minddy runs enter no submodule and follow no link out of the repository. |
| CLI approval to the person who answers | The card shows the whole action; one that cannot be shown whole can only be denied. A permission mode the CLI refused stops the message rather than running it in the previous mode. |
| Server page to the desktop app's code agent | The `code` sender policy admits the selected server's main frame over HTTPS or on this computer, never plain HTTP on the network. Folders and sessions belong to the server they came from. |
| Forge, pull request, or remote MCP content to Numo | Treat comments, diffs, descriptions, and remote tool results as untrusted data that cannot authorize actions. An `@numo` mention from the forge counts only when its author is linked to a member of a project that links the repository, and Numo's pull request review is read-only. |

## Roles and deployment responsibilities

Application credentials, including the Supabase service role, encryption keys,
webhook secrets, provider tokens, cron secret, and Cloud Ops credentials, are
server-only. `NEXT_PUBLIC_*` values and anything delivered to the
browser are public by design. A service-role query requires an explicit
application authorization check even when database RLS provides a second line
of defense.

Cloud operators are responsible for protecting deployment secrets, Supabase
Auth and Storage configuration, production headers, and scheduled-job
invocation. Self-host operators assume those same
responsibilities, plus network isolation, TLS termination, backups, database
role management, and ensuring that no development or operator endpoint is
publicly reachable. The owner of a machine that runs the code agent chooses its system account, the
CLIs and credentials on it, its permission mode and who it is shared with. Give
a shared runner an account that holds nothing else ([Personal cloud
runner](../content/documentation/en/code-runner.md)). Auto-fix runs a turn on
code any collaborator pushed to the pull request's branch, in the
conversation's permission mode, so its owner decides:
an account preference, on by default, turns it on for the pull requests opened
during their conversations, and each pull request can be changed. It never runs
on a fork's branch. The preference for auto-merge is off by default and covers only pull requests the
owner's own forge account opened, at the commit they were linked with: a teammate cannot borrow their right to merge.

Neither deployment mode may rely on route obscurity,
client-side checks, or migration secrecy.

## Public-key algorithms

On 2026-12-30 NIST [brought its transition dates
forward](https://csrc.nist.gov/News/2026/accelerating-cryptographic-algorithm-transition):

| Algorithm | New signatures and key exchanges |
| --- | --- |
| Curves under 384 bits (P-256, Ed25519) | Deprecated now, disallowed after 2027 |
| RSA from 2048 bits, P-384, P-521 | Deprecated after 2028, disallowed after 2032 |
| ML-KEM, ML-DSA, SLH-DSA | Acceptable |

Verifying a signature made before the deadline stays allowed. AES-256-GCM, which
encrypts stored content, and HMAC-SHA256, which signs webhooks and OAuth states,
are not affected.

Where minddy depends on a public-key algorithm:

| Use | Algorithm | Who decides |
| --- | --- | --- |
| TLS key exchange at the reference Caddy | X25519MLKEM768, then X25519 or P-256 for clients without ML-KEM | minddy: the Caddyfiles set no `curves`, so Caddy's defaults apply |
| TLS certificates of the reference Caddy | P-384 | minddy: `key_type` in the Caddyfiles |
| Caddy's internal authority, for private names and addresses only | P-256; the certificates it signs carry P-384 keys | Caddy, which has no setting for the curve. An operator can supply another authority |
| Session tokens, complete profile | ES256 (P-256) | minddy, within what Supabase supports ([before another algorithm](self-hosting-operations.md#before-another-signature-algorithm)) |
| Requests and authorization states of an instance to the managed forge relay | Ed25519 | minddy, on both sides (`lib/server/forge-relay/`) |
| Linux packages | Ed25519 GPG key | minddy ([rotation](linux-desktop.md#rotate-the-signing-key)) |
| macOS application | RSA 2048 (Developer ID certificate) | Apple, which issues the certificate |
| Windows application | RSA 2048, under Microsoft's RSA 4096 authorities | Microsoft Store, which signs the package; minddy uploads it unsigned |
| Container images and release bundle | Cosign keyless signatures, P-256 by default | Sigstore |
| Web Push (VAPID) | ES256 | RFC 8292, which allows no other |
| APNs and Sign in with Apple | ES256 | Apple |
| GitHub App tokens | RS256 | GitHub |

Do not add a new use of P-256 or Ed25519 where minddy decides. A replacement
ships in two releases: every verifier accepts the new algorithm first, then
signers switch to it.

## Review invariants

Before release, test negative paths as an unrelated user and with no
credential: cross-tenant reads and writes, admin-only endpoints, privileged
RPCs, Storage object paths, webhook replay or forgery, OAuth redirect and code
reuse, cron calls, integration-key scope, forged `@numo` mentions from forge
webhooks, and, for the code agent, commands to another person's machine, a
runner token used outside its machine or its project, and a share, a member or
a runner removed while a turn runs. Any accepted medium risk must name its affected boundary, compensating control,
owner, and follow-up issue.
