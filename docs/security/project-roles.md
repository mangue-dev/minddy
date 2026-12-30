# Project roles: investigation, permission matrix and decisions (MIN-693)

This record is the authorization contract for project roles. It was established
before any role enforcement was written, against revision `cff513d4a`
(`origin/main`, 2026-10-17). Update it with every change to project
authorization.

## 1. Baseline before this change

### Ownership and membership

- The owner is `projects.owner_id`. It is `NOT NULL`, cascades from
  `auth.users`, and `guard_project_content` makes it immutable on UPDATE
  (`20270107720000_project_content_encryption.sql`). No transfer existed.
- The owner has no `project_members` row. Every other person with access has
  exactly one row (`project_id`, `user_id`, `role`, `added_by`, `created_at`).
- `project_members.role` was `text DEFAULT 'member'` with no CHECK. It was
  written once, hard-coded to `'member'`, by invitation acceptance. Nothing read
  it for authorization; member responses rendered every non-owner as `member`.
  Only the local snapshot fingerprint and the account export read it.
- Invitations (`project_invitations`) had no role. Creation goes through the
  owner-only guarded RPCs (plain and encrypted email). Acceptance upserted
  `role: 'member'`, which would also have overwritten an existing row.
- No audit of membership or permission changes existed.

### Authorization primitives

| Layer | Primitive | Rule before MIN-693 |
| --- | --- | --- |
| SQL | `is_project_owner`, `is_project_member`, `can_access_project` | owner, or any member row |
| SQL | `guard_project_actor(project, actor, owner_only)` | owner, or (not owner-only) any member row |
| SQL | `lock_live_project_actor_access(project, actor)` | owner or any member row; only page-content RPCs still call it |
| RLS | `issues_*`, `pages_*`, `objectives_*`, `categories_*`, `issue_relations_*`, `issue_categories_*`, `views_*`, `comments_*`, `page_comments_*`, attachment storage insert | `can_access_project` (any member writes) |
| RLS | `projects_update/delete`, `project_members_insert/update` | owner only |
| TS | `getProjectAccess`, `hasProjectAccess`, `accessibleProjectIds` | owner, or any member row; `isMember` was always true |
| TS | inline `access.isOwner` / `owner_id !== actor` | administration |

Most project writes use the service-role client and authorize in TypeScript
(about 80 call sites of `getProjectAccess`). MCP never uses RLS. Several tables
still accept direct authenticated writes under RLS (projects, members,
comments, page comments, relations, issue categories, views, attachment
storage), so the SQL helpers must enforce the same matrix.

### Member baseline (preserved exactly by the Member role)

A member could do every content operation an owner could do: issues and
sub-issues, plans, relations, categories, objectives, feedback moderation and
public team replies, pages and databases (schema, entries, history restore,
import, duplicate, favorite), comments, resources and uploads, shared views,
view and page publication links, trash and restore of content, smart triage,
cycles, Git/PR operations with their own forge identity, Numo and MCP with the
same tools. A member could leave the project. A member could read routines
and their outcomes, integration summaries (including webhook URLs), share
tokens and the feedback board token.

Owner-only before MIN-693: project settings (name, key, color, automatic assignment),
icon and orb, deletion/restore/purge of the project, invitations and member
removal, integrations and their webhooks, Git link, project import and brief
apply, feedback board settings, routines (create, edit, enable, run, delete),
`propose_backlog`, pending-invitation emails, routine usage percentages and
the feedback SSO secret.

### Read-shaped writes

- `ensureCycles` (`lib/server/cycles.ts`) runs from `GET /api/me/board`,
  `/api/me/cycle`, `/api/me/summary`, MCP `minddy_get_cycle` and Numo
  `get_cycle`. It closes past cycles, rolls open issues forward, and fills the
  current cycle with every open issue assigned to the user, in every project,
  without a membership check. `enforce_issue_cycle` limits these writes to
  issues assigned to the cycle owner.
- `runCycleBlockerPull` assigns a blocker to the cycle owner; `runCycleCapture`
  places another user's issue in that user's cycle.
- `GET /api/projects/[id]/views` seeds baseline views (system bookkeeping).

### Routines, Numo and indirect execution

- Routines are owner-only to manage and always run as `routine.owner_id`, who
  pays. `ensure_numo_routine_occurrence` requires the routine owner to still be
  the project owner, and event processing cancels otherwise.
- `routine_events` records its actor since MIN-926. API routes write through
  the service role, so `getAuthedUser` and its variants fill a request-scoped
  slot (`openRequestActorSlot` in `lib/server/supabase-fetch.ts`) and every
  later write of the request sends the verified user as
  `x-minddy-actor-id`. The database trusts that header from the service role
  only, then falls back to `auth.uid()`, then to the row's authoring column
  (comment author, page editor, issue creator).
- `actor_kind` comes from `withEventActor`, whose innermost scope wins:
  `numo` for a Numo turn (and any comment stored with `via_assistant`),
  `system` for automated news such as Smart Fill or forge sync (service
  role only; it drops the row's author), `maintenance` for re-sealing,
  rollovers and recurrence, `user` for a known person. `numo` and
  `maintenance` are accepted from any caller: forging either only hides the
  caller's own write from teammates' background Numo. The kind is not an
  authorization input and must not become one.
- Background Numo batches (`numo_event_batches`, service-only) route an event
  to every member with access to its project except its actor, members inactive
  for 30 days and members with Numo's memory or `numo_background` off; a
  mention reaches the mentioned member only, and so do a forge review request
  and failing CI when the reviewer or the pull request's author maps to a
  member through their linked forge account (`lib/server/numo/forge-signals.ts`);
  unmapped, every member hears them. A batch holds journal ids only,
  never content, and ignores per-subject visibility (private pages, unpublished
  feedback): whatever reads a batch must check the reader's access to each
  subject again.
- `@Numo` in a comment (issue, objective, page, feedback) or a reply under a
  Numo comment runs a Numo turn as the commenter, with the full tool set,
  billed to the commenter. Tools re-check access on every call
  (`execute-tool.ts`), and turns re-check at execution (`numo/turns.ts`).
- `@numo` in a forge PR comment runs as the owner of a project that links the
  repository and is billed to that owner. The author must be the owner or a
  Member of that same project, recognized by their stable forge account id
  (never by login, never through a demo connection); a trashed project has no
  say. The turn reads that project only and changes nothing: write tools,
  personal tools and other projects are refused on every call
  (`pinnedProjectId` in `execute-tool.ts`). The reply reaches the PR thread
  through the surface, not through a tool.
- The coding agent and native subscription connections were removed by
  MIN-721; no launch, approval or worker stage remains.

### MCP, API and integrations

- OAuth 2.1 tokens resolve to a user and an attribution key only. Every MCP
  call re-evaluates `getProjectAccess` through `requireProject`; nothing is
  cached, so a role change applies on the next call without revoking tokens.
- Project integrations (`mdy_` keys, `/api/v1`) are their own identity, bound
  to one project and one kind. They are not human members and receive no role.
- Public boards, published pages and shared views are capability links,
  unaffected by roles. Creating or revoking a view/page link was open to any
  member.

### Billing and quotas

- Structural limits use the owner's plan: issues per project, guests per
  project (members plus live pending invitations, counted under a project
  lock), storage (through `project_storage_owners`). Project count uses the
  creator's plan and counts owned plus member projects.
- AI is paid by its actor (Numo, comment mentions, dictation, imports), by the
  routine owner (routines), or by the project owner (automatic assignment, feedback
  analysis, embeddings, unattributed Smart Fill). BYOK keys are the payer's.
- There is no per-seat billing.

### Propagation

- Every `project_members` INSERT/UPDATE/DELETE takes the project authority
  lock, rotates the project Realtime generation (`project_members_authority_rekey`
  has no column list), sends `rekey`, and broadcasts the row. Clients reconnect
  and invalidate `["members", id]` and `["projects"]`; in-flight bootstraps are
  cancelled.
- The local snapshot fingerprint includes the member role.
- Signed attachment URLs live 600 seconds (24 hours for published pages) and
  are not re-authorized when used.

## 2. Decisions

| Topic | Decision |
| --- | --- |
| Owner cardinality | Exactly one owner, still `projects.owner_id`. The owner can transfer ownership to an existing Member. |
| Transfer | Atomic RPC: the new owner's member row is removed, the former owner becomes a Member, the former owner's pending invitations are re-attributed to the new owner (those Members sent stay theirs), and the former owner's routines in the project are disabled (they stop paying; the new owner re-creates what they want). Storage moves to the new owner and the transfer fails if their quota cannot hold it. Issue and member limits follow the new owner's plan without retroactive enforcement. Subscriptions, payment methods, BYOK keys and Git identities never move. |
| Last owner | Cannot be lost: the owner cannot leave, be removed or be demoted; only a transfer changes it. Account deletion keeps today's behavior (owned projects are deleted with their files, as the deletion preview warns). |
| Roles | `member` (unchanged baseline) and `reader` on `project_members.role`, enforced by a CHECK. `owner` is never stored in `project_members`. |
| Can comment | `project_members.can_comment`, only meaningful for readers (always false for members). Off by default; reset to off whenever someone becomes a Reader, unless the same change sets it explicitly. |
| Comment scope | With the option, a reader can comment on issues, objectives, internal feedback threads and pages; reply; mention people; attach files inside their own comment; edit and delete their own comments. Not included: public team replies on the feedback board, PR comments and reactions, moderation of other people's comments, standalone resources. |
| Numo for readers | A reader's Numo turns (chat or `@Numo` in a comment they are allowed to post) use read-only tools only, billed to the reader. The reply comment is written as the reader's comment. |
| Routines and reader comments | A comment whose author is a reader does not arm `issue.comment_added` routines, so a reader cannot start owner-authority, owner-billed work. A comment mirrored from the forge does not arm them either: it is stored under the account that linked the repository, but anyone who can comment on the forge wrote it. |
| Forge `@numo` | Only owners and Members (not readers) of the project the review runs in can trigger a PR mention, matched by forge account id. The review is read-only and limited to that project. |
| Assignment | Readers are not assignable, not objective leads, not candidates for automatic assignment, and not routine trigger people. Demotion to Reader unassigns their open issues and clears their objective leads in the same transaction, which also removes those issues from their cycle. Removal and leaving run the same cleanup (`remove_project_member_guarded`), and the cycle overview only lists issues of projects the person can still open. |
| Mentions | Readers stay mentionable (they can read). |
| Plan slots | Readers count against guests-per-project like members, and so do pending reader invitations. No seat billing. |
| Invitations | The owner chooses the role and comment option when inviting and can change them while the invitation is pending. Acceptance applies the invitation's stored role, never a client value, and never overwrites an existing membership. Members invite too and manage the invitations they sent. Leaving, removal and demotion to Reader cancel that person's pending invitations; a resend never revives an expired invitation; an account sends or resends at most 50 invitations a day; invitations to a project in the trash are hidden from the invitee. |
| Invite link | The owner and Members read the project's link, set the role it grants and reset it; Readers cannot. The link has no expiry: it works until it is reset. Removing a member, a member leaving and a demotion to Reader delete the link in the same transaction, and the next read creates a new token, so a person whose access was reduced cannot come back through a link they read earlier. A join counts against the owner's guests-per-project limit like an invitation, never changes an existing membership, and keeps the stronger of the link's role and the role of a live email invitation whose inviter may still invite; that invitation is settled as accepted and its sender is notified. |
| Answering an invitation | Acceptance trusts an invitation only while its inviter is the owner or a `member` of the project. Opening the email link never accepts on its own: the page offers Join, which sends the inbox's own request (live session, origin check). |
| Reader-sensitive reads | Readers do not see integrations (webhook URLs, key prefixes), share tokens or the feedback board token, and cannot publish or revoke links. They keep the member read access to content, members, routines and routine outcomes. |
| Personal bookkeeping | Readers can hide a project, watch pages (presence), manage their notifications, scratchpad, personal views and personal cycle. Page favorites are shared project state and need write access. |
| Revocation timing | Server checks are live on every request, MCP call, Numo tool call and routine/Numo execution. Already delivered data and signed URLs (up to 10 minutes) are not recalled. |
| Audit | `project_permission_events` records role, comment-option and ownership changes with actor, target, old and new values and time, in the same transaction. |

## 3. Permission matrix

`C` = with the reader's "Can comment" option only.

| Action | Owner | Member | Reader |
| --- | --- | --- | --- |
| Read project content, members, routines, outcomes | yes | yes | yes |
| Create, edit, move, trash, restore issues, plans, relations, categories | yes | yes | no |
| Objectives, feedback moderation, promotion, links | yes | yes | no |
| Public team reply on the feedback board | yes | yes | no |
| Pages and databases (edit, import, history restore, duplicate, favorite) | yes | yes | no |
| Comment on issues, objectives, internal feedback, pages; edit/delete own | yes | yes | C |
| Attach files to own comment | yes | yes | C |
| Standalone resources and uploads | yes | yes | no |
| Shared views; publish or revoke view and page links | yes | yes | no |
| Personal views, page presence, hide project, notifications | yes | yes | yes |
| Cycles: plan their own assigned work | yes | yes | not assignable |
| Git/PR actions and PR comments | yes | yes | no |
| Numo and MCP | all tools | member tools | read tools (+ comment tools with C) |
| Integrations: read summaries | yes | yes | no |
| Settings, icon, import, brief, feedback board settings | yes | no | no |
| Integrations, Git link, routines (manage, run) | yes | no | no |
| Invite by email; cancel and resend the invitations one sent; read, reset and set the role of the invite link | yes | yes | no |
| Change roles and comment option, change a pending invitation's role, remove members | yes | no | no |
| Transfer ownership, delete project | yes | no | no |
| Leave the project | no | yes | yes |
| Secrets: list, open, copy, download, history | yes | S | S |
| Secrets: create, rename, replace, delete | yes | S | no |
| Secrets: create through MCP | yes | S | no |
| Secrets: choose who has access | yes | no | no |

`S` = with the access the owner gives (`project_secret_access`, MIN-1277). It
covers every secret of the project, including those other people created, and is
off by default for everyone but the owner. Someone without it sees whom to ask,
and neither the names nor the number of secrets. The row hangs from the
membership: leaving or being removed ends the access, and coming back does not
restore it. A demotion to Reader keeps it, read-only. After a transfer, the new
owner has access as the owner, and the former owner becomes a Member without it.

## 4. Enforcement points

- SQL: `project_role(project, user)`, `can_write_project(project)` and
  `can_comment_project(project)`; content write policies use
  `can_write_project`, comment policies use `can_comment_project`;
  `guard_project_actor` (non-owner mode) and `lock_live_project_actor_access`
  require write access.
- TypeScript: `ProjectAccess` carries `role`, `canWrite`, `canComment`;
  content cores check `canWrite`, comment cores `canComment`, administration
  `isOwner`. `hasProjectAccess` remains the read rule; `userCanBeAssigned` is
  the assignment rule.
- MCP: `lib/server/mcp/tool-capabilities.ts` declares the capability of
  every tool (`user`, `read`, `comment`, `write`, `admin`). Registration
  throws for an undeclared tool, and `requireProject` / `resolveProject`
  enforce the declared capability of the running tool (fail-closed to
  `admin` outside a declared tool).
- Numo: `numoToolCapability` in `lib/server/assistant/tool-policy.ts`
  declares every tool; one gate in `executeTool` enforces it, plus the trash,
  view and cycle branches. `lib/server/numo/turn-tool-access.ts` decides what
  each turn kind offers and refuses: a reader's mention turns are offered only
  read (and, with the option, comment) tools.
- Invitations and the invite link: `accept_project_invitation_guarded` checks
  the inviter's authority at acceptance; `join_project_by_invite_link` checks
  the guest limit, keeps an existing membership and applies the stronger
  role of the link and a live invitation (`lib/server/invite-link.ts`,
  `lib/server/invitation-response.ts`).
- Routines: comment-triggered events from readers are skipped at processing.
- Secrets: `secretAccessOf` in `lib/server/project-secrets.ts` decides, and each
  SQL function checks again in its own transaction
  (`assert_project_secret_actor`). Hidden, foreign and absent secrets get the
  same answer. `minddy_create_secret` is the only MCP tool; it refuses a
  connection limited to one project, and Numo has none.
- Cycles: rollover and fill skip projects where the user cannot write.
- Clients: `Project.my_role` / `my_can_comment` and `MembersResponse.myRole`
  drive UI gating; the server remains authoritative. Project settings are the
  owner's (MIN-962): `canOpenProjectSettingsTab` in `lib/settings-sections.ts`
  leaves members and readers the General tab (read-only identity, hide, leave),
  the read-only Members tab and the Code tab (the project's folder on their own
  computers, MIN-1321), and the command palette and settings search
  offer them no section on another tab. Category and recurrence writes stay
  content operations on the server, reachable from issues.

## 5. Migration, rollout and rollback

- Forward migration only. Existing rows are `role = 'member'`, so every
  current member keeps exactly their access; `can_comment` defaults to false.
  Owners are unchanged.
- Fresh installs and upgrades run the same migration. Invitations get
  `role = 'member'` by default.
- Activation: the Reader role and transfers are assignable only through the
  new owner-only endpoints, which ship together with the enforcing SQL, server,
  MCP, Numo and routine paths in one release. The schema, its CHECK and the
  SQL helpers are enforced in the database, so a reader cannot write through
  PostgREST even from an older client.
- Rollback: reverting the application while reader rows exist would let older
  servers treat readers as members. Before reverting, convert readers to
  removals or confirm with the owners; never revert the SQL helpers alone.

## 6. Verification evidence (2026-10-17)

- The migration was applied on the linked production database inside one
  transaction that always aborts (no commit; objects confirmed absent
  afterwards). Results: a member could write and comment; demotion to reader
  unassigned the member's 4 open issues; the reader could read but not write
  (`can_write_project` false, direct `issues` update denied, `pages` update
  matched 0 rows, `guard_project_actor` and `lock_live_project_actor_access`
  refused); granting the comment option enabled `can_comment_project` only;
  the reader could not promote themselves (direct update matched 0 rows,
  guarded RPC refused); transfer to a reader was refused, transfer to a member
  succeeded and made the former owner a member; a direct `owner_id` update
  outside the transfer stayed refused; acceptance of a missing invitation
  raised `invitation_not_found`.
- `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:tooling`,
  `npm run check:encrypted-access`, `npm run check:encryption-schema`,
  `npm run check:documentation`, `npm run check:knowledge`,
  `npm run check:owned-english` and `git diff --check`.
- Not covered: a browser walkthrough of the new UI, concurrent-transition
  tests against an isolated database, and refreshed documentation
  screenshots (`project-members` is stale in all six locales).

## 7. Known client gaps

The server enforces every rule above. These client surfaces still show
controls to readers and rely on the server refusal: cross-project bulk
actions on the global board, page database cells and history restore,
starting a block comment from a text selection (page-level comments work),
command palette issue actions, standalone resources and PR panel actions.

## 8. Share guests

A share guest is not a role. Roles belong to accounts in `project_members`;
a guest is the visitor of one share link (`view_shares`) and reaches one
branch of pages through it. Guests have no account, do not appear in the
member list and do not count toward the plan's guests-per-project limit.

| Topic | Decision |
| --- | --- |
| What a link grants | `view_shares.access`: `read`, `comment` or `edit`. A public link is always `read`; only a password link grants more. |
| Who sets it | Members who can write. Readers still cannot publish, change or revoke a link, or read its token. |
| Identity | Reading takes the password. Commenting or editing also takes a name, which opens a session in `share_guests` (opaque token in an HTTP-only cookie, SHA-256 digest in the database, name encrypted under the project key). The interface shows it as "Name (guest)". |
| Scope | The shared page, and its live descendants when the link includes sub-pages. Every route checks the branch on each request. |
| Revocation | Changing the password, level or access, or disabling the link, moves `view_shares.generation`: unlock cookies and guest sessions of the older generation stop working on their next request. A member can also remove one guest. A session unused for 30 days ends. |
| Membership changes | None on the link. Removing a member, their departure and a demotion to Reader leave every link open, the ones they created included: without a role they reach a link they know as any visitor does, and edit through one that grants it. This is a decision (MIN-1379): closing links on a departure would cut off the clients using them. The manual tells owners to change the password or disable the link. A personal view's link is the exception: it closes with its owner's right to write (`getPublicShareTarget`). |
| Audit | Publishing, changing, disabling a link and adding or removing a guest write `project_permission_events`. |
| Authorship | Rows a guest writes carry `guest_id` instead of an account id (`page_comments`, `page_versions`, `page_files`, `issue_events`, the collaboration journal, `pages.created_guest_id` and `updated_guest_id`). A CHECK keeps the two author columns exclusive. Deleting the share clears `guest_id`; the history guard treats it as attribution. |

### What a guest can do

The list is closed. Everything else under `app/api/projects/[id]/pages/` is
member-only, and `lib/server/page-route-actors.test.ts` fails when a route is
added without being classified.

| Gesture | read | comment | edit |
| --- | --- | --- | --- |
| Read the page, its sub-pages in the branch, its files and database views | Yes | Yes | Yes |
| Read and write comments; edit and delete their own; resolve a thread | No | Yes | Yes |
| Edit title, body and icon; create, move and trash pages below the shared page; upload files | No | No | Yes |
| Read the names and avatars of the project's members | Yes | Yes | Yes |
| Mention a member, another guest of the link or a page of the branch | No | Yes | Yes |
| Publish and read carets, and the database cell being edited, on the link's channel | No | No | Yes |
| Read the page's activity or versions, restore a version | No | No | No |
| Export the page as Markdown, a branch or a database as an archive, or a database's entries as a CSV table, limited to the pages of the link, and open its print view (`/p/[token]/print/[pageId]`) | Yes | Yes | Yes |
| Trash the shared page itself, restore a page, duplicate, import, search, favorite | No | No | No |
| Change a database's entries, cells and columns | No | No | Yes |
| Share or change a link, see issues, objectives, other pages, member emails or roles | No | No | No |
| Start Numo, arm a routine | No | No | No |

History is the project's: versions and activity show removed text and let it
be put back, so the three version routes are member-only and the activity
route answers a guest with an empty list. A guest's panel holds the comments.

Members are named to guests through `GET /api/projects/[id]/members`, which
answers a guest with `projectMembersForGuest` (`lib/server/share-members.ts`):
`user_id`, resolved display name and avatar seed, with no email address, no
role and no invitation. On a page, the mention menu lists the guests of the
project's page links among the people (`GET /api/projects/[id]/share-guests`;
a guest reads those of their own link). A guest is mentioned by the id of
their session and is never notified: mention notifications go to project
members only. Mention pills resolve through
`POST /api/mentions/resolve`, which answers a guest
(`lib/server/share-mentions.ts`) for members and for pages of the shared
branch only, and for the other guests of the same link; every other target
reads as unavailable. The name an older mention stored (MIN-734) does not
travel to a guest either: `pageForActor` empties it in bodies and database
values, `collaborationForActor` in the live snapshot and steps, and the comment
routes in comments. A member's request names a mentioned guest when the
member can open the guest's project (`nameGuestMentions`). Page answers carry
`updated_guest_name` when a guest wrote last, for the "Edited by" line.

A guest's comment notifies the page's author, the thread and the members it
mentions; the notification carries `guest_id` instead of `actor_id`, and the
inbox and push banners name the guest as "Name (guest)". `@Numo` in a guest
comment is plain text. Database writes (cells, entries, columns, column
conversions) go through three SQL functions that take `p_guest_id` beside
`p_actor_id`: `lock_live_page_writer_access` then accepts a guest session
that is not removed, joined under its link's current generation, on an
enabled password link of the project whose access is `edit`, and the rows
name the guest as their last writer. The server has already checked that the
page is inside the link's branch. The interface shows values, never editors,
to anyone without write access (`lib/use-database-writable.ts`): a project
reader, a visitor, a guest who may only comment.

### Enforcement

- `lib/server/page-actor.ts` (`resolvePageActor`) is the only module that
  knows page shares exist. A signed-in member acts as a member whatever header the
  request carries. Otherwise the request must name a live share of the
  project in the `x-minddy-share` header, hold its unlock cookie at the
  current generation, and target a page of the branch. Mutating guest
  requests must be same-origin.
- A guest's actor id is `share:<share id>` or `guest:<guest id>`, never a
  UUID. It names a guest only inside the request that authenticated it
  (`lib/server/page-guest.ts`), and a code path that writes it to an account
  column fails on the database's UUID check.
- A file fetched by the browser itself (`<img>`, a download) sends no custom
  header: the share is then named by the same-origin referring address
  `/p/<token>`. It only names the share; the cookie and the branch decide.
- Member-only routes call `requireMember`, which answers 403 to a request
  that names a share without a signed-in account.
- The interface is the member's page surface inside
  `components/pages/share-shell.tsx`, which supplies the guest's capabilities
  through `ProjectRolesContext` and an empty project list. It is a
  convenience: the server refuses what the list above does not grant.

### Guests of a shared board view

The link of a board view opens the project's board, read-only, to whoever
holds it. This guest has no session, no name and no write of any kind.

| Topic | Decision |
| --- | --- |
| Actor | `viewShareGuestOfRequest` (`lib/server/view-share-actor.ts`): the `x-minddy-share` header must name a live share of a view of the project the route names, unlocked in this browser when it has a password. |
| Members on the link | Served as guests too. A shared board is read-only for everyone, and what its owner checks by opening the link is what a visitor gets. This differs from a page link, where a member keeps their role. |
| Which issues | The ones the view's filters keep, evaluated on the server against the whole project, without the trash and without `triage`, whatever the filters say (`lib/server/view-share-board.ts`). An "assigned to me" filter reads as the view's owner. Each column is ordered on the server with the board's own comparator and the whole project as context, because the smart sort reads blockers a guest never receives; the guest's board keeps the served order. |
| Which fields | `toGuestIssue`, a closed list: title, description, status, priority, effort, assignee, author, objective, categories, due date, recurrence, the remote issue it mirrors, dates. The plan, the personal cycle, the integration, the duplicate link, the recurrence series and the resource count are withheld. A parent link survives only when the parent is in the view. |
| Around the issues | Relations between two visible issues, the categories and objectives a visible issue carries (name, color and status only), and members as a page guest reads them (name and portrait). |
| Activity | `GET /api/issues/[id]/events` answers through `toGuestEvent`, a closed list: the creation, category changes and the changes of status, priority, effort, assignee, due date and recurrence, with who made them. A change of title or description is told without the text. Events about the plan, the cycle, the objective, parents and relations, pull requests, commits and Numo's work are dropped, like any type the list does not name. 404 for an issue the view does not show. |
| Comments | The route answers a guest with an empty list for a visible issue and 404 for any other. |
| The view itself | `GET /api/shares/[token]/board` returns the view's status columns (never triage), sort and display options. The other filters name records of the project and stay on the server. |
| Mentions | `POST /api/mentions/resolve` names the view's issues, their objectives and the members; every other target reads as unavailable. |
| Everything else | Member-only. Pull requests, resources, code work, the description's live collaboration, views, cycles and every write answer 401. `lib/server/view-share-route-actors.test.ts` lists the issue routes that accept a guest and fails when another one starts to. |

The guest reads through the member's own routes and components
(`components/share-board-shell.tsx`), which supply a reader's capabilities
with no entry for writing. Changes reach an open tab by polling (the issues,
the open issue and the view's columns and order, every 15 seconds while the
tab is visible); a guest does not join the project's realtime channel.

### Links on the collaboration board

A project's collaboration board (`feedback_boards`, `/f/<token>`) lists
the share links placed on it and, when the owner keeps it, **Feedback**, as tabs.

| Topic | Decision |
| --- | --- |
| Source of truth | `view_shares.on_board`, on the link itself. `lib/server/share-board.ts` is its only writer; `lib/server/feedback/public-nav.ts` is the only reader that builds tabs. The board row stores no list of tabs. |
| Who places a link | A member who may write in the project, through `PATCH /api/projects/[id]/shares`. A personal view's link moves only for the view's owner. Numo and the MCP `configure_feedback_board` tools write the same flag. |
| What a tab reveals | The name of the page, database or view, to anyone who has the board's address, including when the link has a password. Placing a link on the board is the decision to publish that name. A link off the board has no tab and its own page shows no navigation. |
| What a tab does not grant | Access. The tab is the link's own URL: a protected link asks for its password there, and a disabled link, a personal view whose owner left the project or became a Reader, or a board turned off has no tab. Changing `on_board` does not move `view_shares.generation`, so it ends no session. |
| Tab order | `feedback_boards.tab_order` lists tab keys (`feedback` or a `view_shares.id`) in display order. It only orders: a key that is not a live link on the board is ignored, and a tab it does not name comes last. Owner only, through `PATCH /api/projects/[id]/feedback/settings`. |
| Feedback is optional | `feedback_boards.enabled` turns the public address on; `feedback_boards.show_feedback` says whether it carries the **Feedback** tab. Every public feedback route (board, post, My feedback, drafts, voice, SSO, server actions) answers only when both are true, through `boardServesFeedback` (`lib/feedback/board-state.ts`). With Feedback off, `/f/<token>` redirects to the first link on the board and answers 404 when there is none. For Numo and the MCP `configure_feedback_board` tools, `enabled: false` clears `show_feedback` only, and the `enabled` they report is `boardServesFeedback`. |
| One code path | Every share page opens through `openShareLink` (`lib/server/share-link.ts`) and unlocks through `unlockShareLink` (`lib/share-unlock-action.ts`), whether the visitor came from a tab or from the link. |

### Statistics

`share_daily_stats` counts views, visitors, active guests, comments and edits
per share and per day. No address, browser or account is stored. A visitor is
told apart for one share and one day by a keyed digest of the address
(`share_visitor_days`), which cannot be joined across days or shares and is
dropped after two days.
