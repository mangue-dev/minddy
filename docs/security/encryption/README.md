# Global encryption inventory and delivery requirements

MIN-591 is one application-wide delivery. The existing invitation implementation
is a small converted surface, not the production rollout boundary. Do not enable
production migration on the strength of crypto unit tests or this inventory.

## One application-wide activation switch

`MINDDY_CONTENT_ENCRYPTION_ENABLED=true` enables all converted content domains,
including invitations, private files, Agent/Numo copies, credentials, and their
bounded migration, rotation and cleanup workers. Provision a recoverable
`MINDDY_DATA_ROOT_KEY` before enabling it. Domain-specific encryption flags and
the three related cleanup/scrub flags are retired and ignored, including when
an old configuration explicitly sets them to `false`. Dated checkpoints below
record their former names; they are not current configuration instructions.

With the global switch disabled, maintenance does not run and legacy sources
are not newly opted in. Existing ciphertext remains readable with its keys;
protected rows and activated SQL scopes still require encrypted writes. Pausing
the switch does not reverse activation or authorize a plaintext downgrade.
Missing keys fail closed. The single switch does not waive the coordinated
DB/Storage restore, retained-copy inventory or staging activation checks.

## Retired Agent data after MIN-721

MIN-721 removed Numo's code capability, the Agent VM, server sandboxes and the
self-hosted agent runner. Migration
`20270109200049_drop_code_agent_schema.sql` then dropped the code-agent schema:
the run, event, journal, message, input-request, runtime, turn, artifact,
conversation, chain, sandbox-allocation, erasure-fence, native-connection,
automation-operation and preference tables, every `agent_*_encryption_scopes`
activation table, the worker columns of `notifications`, `numo_conversation_ids`,
`numo_assistant_turns`, `numo_tool_operations` and `assistant_messages`, the
`numo_work`, `numo_work_origins`, `numo_contexts` and `numo_artifacts` views,
and the SQL functions that served them. Their retained rows were deleted with
the tables.

The matching bounded backfills, `run-*` codecs, the encrypted journal codec,
the readiness families for run checkpoints, runtime checkpoints and journals,
and their regression fixtures were removed from the application at the same
time. `mark_agent_backfill_attempt` now accepts only the
`agent_routines` routine-content queue, and `mark_numo_content_attempt` no
longer accepts the `automation` kind. The critical-family readiness scan now
covers seven families: pull requests, OAuth clients, OAuth codes, API keys,
integrations, push subscriptions and billing identities.

Routines (`agent_routines` and `agent_routine_content_encryption_scope`) and
the usage-budget watermark (`agent_quota_resets`) remain and stay classified in
the data policy. The dated Agent checkpoints below, including the sandbox
allocation, reservation and cleanup material, are historical evidence of
retired behavior, not current inventory. Dropping the tables does not erase
copies that older deployments may have left outside the database: see
[Agent execution storage retirement](agent-ephemeral-storage.md).

## Retired palette bookmarks after MIN-725

MIN-725 removed the command palette's personal saved views. Migration
`20270109200068_drop_saved_views.sql` dropped the `saved_views` table, its
`saved_view_bookmark_encryption_scope` activation marker and the
`guard_saved_view_bookmark` and `activate_saved_view_bookmarks` functions; the
retained bookmarks were deleted with the table. It also rewrote
`record_encryption_backfill_progress` and `migrate_verified_content_backfill`
without their `saved_views` branch.

The bookmark repository, codec, bounded backfill, API routes and SQL regression
were removed from the application at the same time. Account export no longer
writes a `saved_views` section, and import ignores the section in older files.
Board views (`views` and `view_shares`) are unaffected. The dated bookmark
checkpoint below is historical evidence of retired behavior, not current
inventory.

## Current corrective checkpoint: review of `2ddcbbd4e`

The current code and evidence are recorded in the
[closure matrix](closure-matrix.md) and
[local client copy inventory](local-client-copies.md). They supersede remaining
code and test-count claims in dated checkpoints below. Those sections are
historical evidence, not cumulative production-closure assertions.

Forge migration now authenticates and compares the replacement bytes before
retiring a recoverable original, including resumed migrations. Rotation
authenticates current objects too, and attempts cannot certify successful proof.
Restored registrations lose their prior byte-proof marker. The application
readiness endpoint includes a separate forge-byte scan and explicitly returns
`globalReadiness: "not_assessed"`: the critical families (seven since MIN-721), even with forge objects,
are not the whole application or its retained copies.

Retired since MIN-721 (sandbox allocation no longer happens; the reservation
rows are dormant): Agent allocation used a durable reservation, unique physical generation,
revocation, current binding checks and provider-key intent before external calls.
Account/project erasure cannot report success with unresolved reservations,
including a late allocation after a provider 404. Unknown provider outcomes are
durable blockers retried for cleanup, never inferred clean from age or absence.
See [Agent retirement and coordination](agent-ephemeral-storage.md).

Private provider bodies, exceptions and command stdout/stderr are replaced by
controlled codes/statuses and opaque identifiers at the reviewed entry points
and their analogues. Production sentinel fixtures test these paths; old logs,
vendor telemetry and endpoint backups still need independent retirement.

New device content snapshots are server-sealed with bounded retention. Legacy
draft recovery is explicit and preserves the original until sealing succeeds.
Auth imports use a bounded product-key allowlist. Login email, intentionally
public member display names and bounded product preferences are distinct
documented identity/metadata exceptions, never arbitrary-content exemptions.

Per-row migration uses an authenticated atomic ciphertext replacement and
clears sensitive source columns; it does not dual-write a retained clear copy.
Vault currently provides a separate privilege-hardening control, not the root
key service and not a prerequisite to moving every credential into Vault.
Application credentials use the scoped envelope repositories. Root keys remain
outside Postgres; deployment statement logging is an operator control.

No production migration, provider-data exercise, deployment, merge or flag
change was performed. Do not assume any production data is already encrypted.
Keep MIN-591 in progress and PR #289 in draft. Representative search, latency,
key-cache and load measurements are staging gates before activation, not
production measurements required to validate this code PR.

## Historical security review of `4e9268554` on draft PR #289

The reviewed SHA preceded this corrective tranche. The local code now decrypts
trashed page, issue and objective labels before visibility decisions; protected
app-tab and backlink labels use authorized decoders. The dynamic-reader CI
guard and encrypted fixtures cover these paths. Forced AI tool calls and the
Agent drain log controlled error codes and opaque IDs rather than provider
bodies, JSON parse fragments, decrypted deployment URLs or raw exceptions.

PR URL/content, Agent checkpoint/journal and analogous row workers now keep
attempt timestamps separate from successful verification. Current-format
ciphertext is authenticated before `checked_at` can be set. Failed rows and
CAS conflicts move behind healthy work without losing their blocker state.
Historical false checks are invalidated, old generic row-worker marker calls
cannot recreate proof, and a read-only readiness scan decrypts the four
critical PR/checkpoint/journal families. That scan is not transactional:
repeat it with stable counts while staging writers are quiescent.

Feedback erasure now revokes sessions and pending codes atomically with the
identity scrub. A retry revokes any surviving session, erased identities cannot
authorize sessions, and concurrent creation serializes on the identity row.
The application fails closed when a historical identity cannot be decrypted.

The final isolated PostgreSQL schema is
`minddy_min591_security_final_20260927`, cloned from the verified empty v3
template and advanced through migrations `20270108120000`, `08140000`,
`08150000` and `08160000`. The older `minddy_min591_final_review` is a
pre-correction replay source, not the final schema. On the final clone, 95
post-migration SQL regressions, 70 independent restore scenarios and the
PostgreSQL search oracle pass. The full suite passes 8,728 tests, with 103
skipped; typecheck, lint, build and the encryption/English CI checks pass.
Separate pre/post migration replays and
two-session write-fence and Feedback-erasure races pass on isolated clones.
The SQL fixtures exercise database metadata and guards; Storage byte tests
use simulated objects. A backup and restore of the actual Storage service
remains unverified.

These proofs establish code behavior on isolated fixtures. They do not show
that any production row, object, log sink or retained backup is encrypted.
Keep MIN-591 in progress and PR #289 in draft. Preserve all historical roots
and data keys until old backups and long-running live snapshots expire or are
retired. Representative search, latency and key/cache load measurements are
staging gates before activation, not conditions for accepting the code fixes.
Supabase Auth login email remains the narrow provider-identity exception;
application identity copies and invitation email remain encryption targets.

## Review of `0ee91f97a` on draft PR #289

The reviewed SHA passed CI but did not establish code closure. This follow-up
repairs seven reproduced defects: historical Numo events tied to a previous
worker; forge attachments lacking a persistent writer fence; webhook and billing
values returning to clear storage after a paused flag and a NULL transition;
attachments lost during a twin-PR repository rename; Agent journal duplicate
digests lost on a second key rotation; Feedback queues starved by failing first
pages; and page-search ordering changed by presence-only ranking. The adjacent
Feedback merge queue and stale-snapshot writer fences were repaired too.

The final-schema local PostgreSQL rehearsal passes all 69 independent
parent/child restore scenarios with historical content-key versions, cold
caches, foreign-key validation and wrong-root rejection. Its attachment and
icon fixtures remove already-created bucket metadata through the isolated
Storage maintenance setting before replaying their data-only dumps. The
history and push SQL fixtures were updated for current guards; the separate
push integration uses actual owner-bound ciphertext for both transfer
directions. The Realtime regression creates an effective partition, reproduces
the old durable sentinel before applying the corrective migration in one
isolated transaction, then verifies purge and old-writer refusal. The forge
object codec and root-key rewrap are exercised locally; a real Storage-service
backup and restore remains unverified.

`ManagedDataKeys.current` reads the current-key registry on every encrypted
write to observe another instance's rotation. The in-process TTL limits
unwraps per scope/version, not registry reads. A retained per-process version
high-water mark refuses a registry regression; the database rotation RPCs
enforce durable monotonicity in normal operation. Budget database lookups per
write and unwraps per scope/version/TTL separately in the
[preactivation protocol](preactivation-performance.md).
Its probe now requires an explicit expected status, ordered IDs and exact
excerpts; nonmembers legitimately return 404 with an error-only response.
The local PostgreSQL oracle compares 9,200 deterministic match/rank/order
cases and exercises the real `search_pages` function under RLS and `limit=1`,
including exact excerpts. The in-memory `simple` lexer covers the measured
punctuation, email, IP and CJK classes; it is not a formal port of every
PostgreSQL token class. The staging oracle must include the actual authorized
query and content mix, especially other unusual tokens, before activation.
Cold observations require a
fresh application process for each single request, while warm measurements
follow two discarded warm-up passes.

Historical Numo rows created before run-parent columns may lack a stored
run ID. They are quarantined until an operator independently checks the
event, run, turn, conversation and project in the source records and registers
that exact association through the service-only reviewed-binding RPC. Its
reference is an audit pointer, not proof by itself. Opaque event/checkpoint
revisions invalidate a review when the source changes; maintenance uses
exact-value CAS. New events still require the currently active worker.

These are code and local-recovery proofs. They do not show that any production
row, Storage object or retained backup has been converted. Production flags
remain disabled. Before a separately authorized migration, inventory every
source and copy, retain every required historical key and root, verify Storage
service restoration, and rehearse concurrent maintenance. Before activation,
prove zero remaining clear targets and copies, the writer fences and completion
checks, authorized search parity, and the staging latency/load gates. Supabase
Auth login email remains the sole identity-provider exception; invitation
email and application copies are not exempt. MIN-591 stays in progress and the
PR stays in draft. No production migration, deployment, flag change or merge
was performed.

## Review correction after `2645bc129`

The 27 September code-closure claim was premature. An isolated review found
durable clear Agent Realtime messages, clear forge PR objects, an attachment
truncation downgrade, unguarded invitation and push legacy writers, stalled Numo
checkpoint conversion, incomplete historical rotation and mixed-state page
search regressions. The [closure matrix](closure-matrix.md) records these source
and copy paths, and the [preactivation protocol](preactivation-performance.md)
defines executable staging measurements. A passing schema inventory or the
earlier 69 PostgreSQL restores did not detect these faults.

The branch contains code and migrations for review; it is not evidence that
production data is encrypted. Production flags are disabled, no production
migration or Storage rewrite has run, and old database backups still contain
their original plaintext. Supabase Auth login email remains the narrow identity
provider exception; it does not cover invitation email or any application copy.
The production activation gate remains separate from code verification.

The forge PR bucket migration makes the existing bucket private. Published
historical proxy URLs keep reading the old object during the bounded rewrite;
the rewrite verifies a new encrypted immutable copy, registers an opaque
capability, then removes the clear object. The service-only
`forge_attachment_migration_complete()` check must return true before
activation. A legacy readable URL is a transition reader, not an exception to
the encryption target. The local Storage fixtures exercise the rewrite and
rotation logic, but no Storage service backup and restore was available. Keep
the matching historical content keys and root-key material for old backups.
If a historical PR repository belongs to more than one project, the worker
does not guess an encryption owner. Record the reviewed PR/project binding in
the service-only `forge_attachment_legacy_owners` table using the SHA-256 of
the old path, then migrate that object under the chosen project key. The
completion check remains false while it is unresolved. The worker deletes the
binding after removing the old object. Deleting a project cascades its forge
registrations; orphan cleanup then removes the object.

## Inventory and reproducibility

The current source, copy, writer, reader, migration and proof status is tracked
in [the closure matrix](closure-matrix.md).

- `schema.json` records 219 application tables and 2,014 columns, their primary
  keys and foreign keys. It contains schema metadata, not application rows.
- `../../../lib/server/encryption/data-policy.json` classifies every recorded
  column exactly once. Its 180 encryption targets include the original content,
  derived copies, arbitrary user JSON, private identities, credentials and share
  tokens. The relay audit detail target was removed by an action-specific SQL
  guard and historical scrub; opaque attachment object paths replace two path
  encryption targets; merge undo JSON was replaced by guarded UUID relations;
  forge mention and provider-operation resource identities
  now use purpose-separated one-way equality digests. This is a target
  policy, not evidence that those columns are encrypted.
- `consumers.json` records 2,033 TypeScript/JavaScript table, view, RPC and object-store
  access candidates. Dynamic table names remain explicit `null` entries requiring
  caller review. Array and Buffer constructors are excluded.
- `sql-consumers.json` records 535 functions, six views and 403 application triggers. Function
  and view hashes pin the observed definitions without copying their bodies.
  Relation references are conservative text matches, not a SQL data-flow proof.
- `migrations.json` pins migration inputs. CI rejects added or changed migrations
  until the schema audit is refreshed, and rejects changed access candidates
  until the consumer inventory is reviewed. Moving a call to another line alone
  does not invalidate the inventory.
- `scripts/check-encrypted-column-access.mjs` (`check:encrypted-access`) fails
  when a table with a sealed column in the data policy has no access rule.
  Tables that need a narrower list keep a hand-written rule; the others, and the
  backfill and readiness workers, are limited to the files `consumers.json`
  records, so a new reader shows up as an inventory change in review. Demo
  seeds under `captures/world/seed/` are checked by column: a seed that selects
  no sealed column passes, and the seeds that do are listed by table. The
  check reads the `select` of the same statement, so a seed that builds its
  query across statements or passes the columns in a variable needs review.

The dated checkpoint sections below record the state when each tranche landed;
later checkpoints supersede their remaining-work statements.

The first 104 migrations were replayed on the isolated local Supabase stack;
the objective, category, project-draft and feedback-post migrations were applied
to successive schema-only clones of that replay.
No production rows were copied. Migration
`20270106910000_numo_history_drop_detail_href.sql` previously failed because
`CREATE OR REPLACE VIEW` cannot remove columns. It now recreates the three
known views and two dependent active-conversation policies transactionally,
without CASCADE, preserving invoker security and explicit read grants. The
Numo regression verifies private-history isolation and denial of inaccessible
active-conversation targets. Function grants in this snapshot reflect the
fresh replay's migration owner (`postgres`), rather than the earlier manually
restored schema's owner (`supabase_admin`). Foreign-key ordering is deterministic.

An instance that already recorded that migration will not automatically rerun
an edited historical file. Verify the three view definitions and two policies
during rollout; the fresh-replay correction is not evidence that production was
changed. The source and SQL consumer review remains unfinished even though the
complete schema can now be reproduced.

To reproduce against an isolated database, run `scripts/encryption-schema-audit.sql`
with `psql -At` and save its JSON output outside the repository. Review its
`tables` against `schema.json` and the policy, then run:

```sh
node scripts/write-encryption-sql-inventory.mjs /path/to/schema-metadata.json
node scripts/check-encryption-schema.mjs --write-consumers
npm run check:encryption-schema
```

Refresh the migration SHA-256 manifest only after reviewing the corresponding
schema and consumer changes. These checks prevent accidental inventory drift;
they do not certify unconverted access paths or replace database permissions.

## Plaintext decisions

| Policy group | Reason and restriction |
| --- | --- |
| `routing_identity` | Opaque primary/foreign identifiers, issue numbers and routing keys needed for joins, access checks and scheduling. Human-authored repository names are excluded. |
| `timestamp` | Lifecycle, retention and scheduling timestamps remain queryable. |
| `bounded_metadata` | Numeric counters, budgets, positions, booleans and bounded scheduler values. Arbitrary JSON is excluded. |
| `operational_configuration` | Status/provider/model/locale enums and reviewed structured settings, such as recurrence and sandbox pricing. New free-text fields require reclassification. |
| `public_identity` | Product-public display identities and avatars, public board slugs. A private email or share capability is not a public identity. |
| `one_way_authentication` | High-entropy token digests, salted password verifiers and server-keyed authentication proofs. A plain digest of a six-digit OTP does not meet this rule. |
| `encryption_metadata` | Wrapped keys, ciphertext, blind indexes and version fields; never plaintext key material. |
| `token_digest` | The invitation capability is retained only as a digest after conversion. The legacy format still needs its existing migration path. |
| `remove_projection` | Existing page plaintext search text and vectors must be removed when the source is encrypted, then rebuilt in the authorized application search path. This is a removal target, not permission to retain a plaintext copy. |

Supabase-owned Auth identity fields are outside the application-table snapshot.
Login email remains in Auth as required by the identity provider; application
copies do not inherit that exception. Public display names remain public. Object
bytes, object paths, external exports and observability are not SQL columns and
must be checked separately.

## Rollout boundary and implementation inventory

This table describes the current code paths and the remaining rollout gates.
The dated implementation checkpoints below record work at their respective
commits; their older “remaining work” sentences are historical. Use the
[closure matrix](closure-matrix.md) and the latest review checkpoint for the
current source and copy status.

| Surface | Required work and proof of completion |
| --- | --- |
| Projects, issues, pages and views | Project names, automation rules, smart-assignment rules, pages and their database cells now have converted repositories, authorized projections and activated old-writer guards. Review any remaining sensitive derived copies before global activation. Objectives and category names have converted repositories and bounded migrations; representative production-scale validation remains a pre-activation check. |
| Histories and derived copies | Page versions, issue events, statistics, Numo conversation/tool content and their listed derived copies have protected repositories and bounded migration paths. The Agent journal, event and checkpoint copies were dropped by MIN-721. Every current-format candidate still needs authenticated verification; the latest review records the corrected queues and the remaining staging gate. |
| SQL functions and views | The recorded SQL consumers remain review candidates. Content transformation and search use authorized repositories where the source is protected; SQL retains atomic claims, counters, revisions and guards. The Numo view replay and RLS regression pass on isolated PostgreSQL. A schema inventory alone cannot certify every consumer. |
| Search and equality | Authorized application search and purpose-separated equality indexes are implemented for the classified targets. The PostgreSQL oracle tests ranking, excerpts and permissions; representative query/content parity and latency remain staging gates. Blind-index rotation requires a coordinated index rewrite. |
| Forge data | Forge mention throttle identities and private repository names use stable system blind indexes. Names have a recoverable encrypted registry and guarded equality keys across linked copies. Default branches use project-bound envelopes. Relay instance configuration, singleton self-hosted provisioning, brokered user deliveries, persistent OAuth grants, repository hook secrets and personal MCP connections are sealed; the unused relay mirror secret copy is removed. Review remaining forge sidecars. The generic row codec deliberately refuses sensitive primary keys. |
| Files and images | Attachment, page-file and project-icon server paths use opaque names, ciphertext bytes and authorized download routes. The forge PR bucket is made private by the new migration; its historical objects need a separate verified Storage rewrite. The icon bucket switches to private only after its object queue is empty. Public avatars have an explicit public-use exception. A real Storage-service backup and restore remains a preactivation gate; the local object tests use a memory fixture. |
| Feedback and sharing | Feedback posts, private visitor identities, board SSO secrets and recoverable share tokens have protected repository and migration checkpoints below. Erasure must revoke sessions and pending codes atomically, including retries and concurrent session creation. Owner dialogs retain authorized share URLs. Production copies still require inventory and conversion. |
| Credentials and configuration | `app_config.value`, BYOK credentials, endpoints and private model choices, and billing email/admin notes have bounded CAS envelopes and activated old-writer guards. Migrate remaining legacy environment-key envelopes and secret/configuration stores; verify Vault privileges and deployment-level statement logging. Never treat arbitrary configuration JSON as automatically public. |
| Migration and recovery | Restartable batches, compare-and-swap writers, old-writer fences and local restore fixtures cover the recorded targets. Failed attempts must never become successful `checked_at` evidence; completion requires an authenticated scan of ciphertext, not a timestamp alone. Retain historical wrapped keys for long-running rows and older backups. |
| Root key and operations | Provision a dedicated root key outside the database and rehearse key backup and restore. The offline root-key rewrap procedure is implemented and tested on isolated PostgreSQL; production rehearsal and application-scale latency remain. Production deployment and migration require a later explicit deployment request. |

The common row codec is connected to personal notes, statistics, activity, page
versions, comments (including page quotes), objectives, categories, project
creation drafts, feedback post content, and the issue source paths described below.
It authenticates the real primary key, table and owner, requires complete rows,
distinguishes legacy and encrypted states, clears protected columns and rejects
remaining plaintext search projections. Parent-owned records still require a
trusted repository to resolve and authorize their scope before calling it.

New encrypted values use envelope format 3. Each write derives a fresh AES-256
key with HKDF-SHA-256 from the cached scope DEK, a random 256-bit salt and the
complete authenticated context. That context includes the owner, table, column,
primary key, DEK version and JSON/binary encoding. A random 96-bit GCM nonce is
then used under that derived key. This avoids accumulating every scope write
under one AES key; a cache TTL alone would not limit that key's lifetime use.
Derivation is local and adds no external key-service calls. Independent WebCrypto interoperability
and tampering tests exercise both encryption directions. See
[RFC 5869](https://www.rfc-editor.org/info/rfc5869/) for HKDF. This is Minddy's own
versioned envelope format.

Formats 1 and 2 remain readable. Format 2 introduced authenticated key versions;
format 1 lacks that binding and must eventually be rewritten. Converted row
backfills upgrade old formats as well as old DEK versions. Invitation maintenance
now selects legacy and historical-key rows in a fair bounded queue, verifies
the old ciphertext and status before a CAS rewrite, and purges terminal rows.
Rollback binaries must understand format 3 after any
format-3 writes. JSON strings cannot be reliably erased from JavaScript memory;
the store wipes the mutable plaintext/key buffers that it owns.

## Converted personal content and migration rehearsal

`MINDDY_CONTENT_ENCRYPTION_ENABLED=true` enables staging writes and maintenance
for `user_scratchpad`, `stat_events`, `issue_events`, `page_versions`, comments,
objectives, categories and project drafts. Keep it disabled in production until the
application-wide gates are satisfied. It is independent of the invitation flag.
Disabling it pauses backfill and new-record opt-in; already encrypted notes still
require decryption and encrypted writes. Task-completion snapshots derived from
those notes remain encrypted even with the flag disabled. Root-key failures never
fall back to plaintext. Statistics retain their existing best-effort delivery
contract; account imports instead surface failures.

The shared note repository serves the API, MCP and agent operations and account
transfer. Notes retain their optimistic revision check: migration advances the
revision and obsolete edits conflict. Imports no longer bypass that check or
silently truncate oversized notes. Realtime sends only invalidation metadata,
including on legacy rows. Statistics protect the project name, issue title and
task label together; their user scope remains valid after source deletion. The
current SQL aggregates only need clear ledger metadata. Project names in those
aggregates still need conversion with their source table.

The shared row worker reads a bounded batch, decrypts and verifies its newly
encoded replacement, then commits under repository-specific revision/ownership
checks. It counts failed/conflicted rows without logging their content. Attempt
ordering revisits failures without starving subsequent rows. Maintenance processes
at most 50 rows each for notes, statistics, activity, page versions, comments,
page comments, objectives, categories and project drafts per run,
alongside the invitation batch.
Each repository reports failure independently. Constraints reject plaintext in
converted rows, version inconsistencies, revision rollback and identity changes.

An opt-in local integration test uses real PostgreSQL key-registry RPCs and a
real `pg_dump`/restore of notes, statistics, wrapped keys and fixture users into
disposable databases. A second rehearsal covers project activity and page
snapshots, comments and page quotes across key rotation. These tests recover mixed legacy/current/historical versions
with empty caches, and reject the wrong wrapping key. The test uses the same local
root-key wrapper as production. This is a restoration proof for those tables,
not a full application recovery rehearsal. Source projects/issues/pages in the
history fixture remain plaintext and have no nested hierarchy; restoration of
the eventual encrypted sources and arbitrary self-referential trees still needs
a full-application rehearsal. No production rows are used.

After applying the migrations to a schema-only `minddy_min591_full_audit`
database in the local `supabase_db_minddy-encryption-test` Docker container:

```sh
docker exec -i supabase_db_minddy-encryption-test psql -v ON_ERROR_STOP=1 -U supabase_admin -d minddy_min591_full_audit < scripts/encryption-scratchpad-regression.sql
docker exec -i supabase_db_minddy-encryption-test psql -v ON_ERROR_STOP=1 -U supabase_admin -d minddy_min591_full_audit < scripts/encryption-statistics-regression.sql
docker exec -i supabase_db_minddy-encryption-test psql -v ON_ERROR_STOP=1 -U supabase_admin -d minddy_min591_full_audit < scripts/numo-history-view-regression.sql
docker exec -i supabase_db_minddy-encryption-test psql -v ON_ERROR_STOP=1 -U supabase_admin -d minddy_min591_full_audit < scripts/encryption-history-regression.sql
docker exec -i supabase_db_minddy-encryption-test psql -v ON_ERROR_STOP=1 -U supabase_admin -d minddy_min591_full_audit < scripts/encryption-comments-regression.sql
docker exec supabase_db_minddy-encryption-test createdb -U supabase_admin -T minddy_min591_full_audit minddy_min591_objective_audit
docker exec -i supabase_db_minddy-encryption-test psql -v ON_ERROR_STOP=1 -U supabase_admin -d minddy_min591_objective_audit < supabase/migrations/20270107090000_objective_encryption.sql
docker exec -i supabase_db_minddy-encryption-test psql -v ON_ERROR_STOP=1 -U supabase_admin -d minddy_min591_objective_audit < scripts/encryption-objectives-regression.sql
docker exec supabase_db_minddy-encryption-test createdb -U supabase_admin -T minddy_min591_objective_audit minddy_min591_category_audit
docker exec -i supabase_db_minddy-encryption-test psql -v ON_ERROR_STOP=1 -U supabase_admin -d minddy_min591_category_audit < supabase/migrations/20270107100000_category_encryption.sql
docker exec -i supabase_db_minddy-encryption-test psql -v ON_ERROR_STOP=1 -U supabase_admin -d minddy_min591_category_audit < scripts/encryption-categories-regression.sql
docker exec supabase_db_minddy-encryption-test createdb -U supabase_admin -T minddy_min591_category_audit minddy_min591_draft_audit
docker exec -i supabase_db_minddy-encryption-test psql -v ON_ERROR_STOP=1 -U supabase_admin -d minddy_min591_draft_audit < supabase/migrations/20270107110000_project_draft_encryption.sql
docker exec -i supabase_db_minddy-encryption-test psql -v ON_ERROR_STOP=1 -U supabase_admin -d minddy_min591_draft_audit < scripts/encryption-project-drafts-regression.sql
docker exec supabase_db_minddy-encryption-test createdb -U supabase_admin -T minddy_min591_draft_audit minddy_min591_feedback_audit
docker exec -i supabase_db_minddy-encryption-test psql -v ON_ERROR_STOP=1 -U supabase_admin -d minddy_min591_feedback_audit < supabase/migrations/20270107120000_feedback_post_encryption.sql
docker exec -i supabase_db_minddy-encryption-test psql -v ON_ERROR_STOP=1 -U supabase_admin -d minddy_min591_feedback_audit < scripts/encryption-feedback-posts-regression.sql
MINDDY_ENCRYPTION_DB_TEST=true npm test -- lib/server/encryption/database-recovery.integration.test.ts
```

The SQL rehearsals roll back all fixtures and check RLS, obsolete writers,
constraint failures, metadata-only Realtime, statistics aggregation and snapshot
survival after source deletion. The recovery test creates and drops only its
uniquely named databases and requires an empty audit template. Default tests
skip this integration test. Policy-wide serialization
round trips cover 73 supported protected tables; they are not proof that those
repositories are converted or authorized. `ai_decision_evaluations` has no
primary key; it needs a stable identity before the row codec can protect it.

## Activity and page history repositories

`issue-event-store.ts` is the activity persistence/read boundary for all four
parents: issues, objectives, feedback posts and pages. It resolves the parent
project before encryption; database composite foreign keys bind that project
to the actual parent, including service-role writes. Parent IDs, row IDs and
scope are immutable. Routes retain their authorization/RLS checks and MCP
reads pass caller metadata to the codec. Successful decryptions do not emit
console events; decryption failures still propagate to the caller. Webhooks
receive the logical in-memory event after a successful insert, never the stored
ciphertext.

The PR echo/burst guards now filter metadata in SQL, then compare decoded
values in 500-row pages. They do not apply a one-row limit before a protected
value comparison. The SQL cycle-duration aggregate uses the bounded
`starts_work` boolean instead of comparing the encrypted `to_value`; the
migration initializes it for old activity without broadcasting plaintext.
Realtime events carry invalidation metadata only. Queue attempts and
re-encryption do not produce user activity notifications.

`page-version-store.ts` protects complete title/icon/document snapshots and
serves both history previews and restore operations. History lists still omit
document bodies from the response, but must decrypt each full envelope to recover
titles. They first pin up to 200 metadata IDs, then fetch/decrypt at most ten
snapshots at a time to bound peak memory and avoid pagination drift. Measure
large-history memory and latency before production;
these tests are correctness checks, not production benchmarks. Retention only
reads IDs/timestamps and deletes rows through existing cascades.

The migration adds explicit row state, revision/CAS guards, fair retry queues
and scheduled 50-row batches for both tables. Once a project has a content key,
new histories remain encrypted even with the rollout flag off. Without root-key
configuration, stale legacy writers are rejected by the database rather than
allowed to leak new snapshots. History writes retain their existing best-effort
contract; provider/database failures produce generic error logs and no plaintext
fallback. Deployment must drain old writers and monitor those failures.

Only the metadata initialization (`project_id` and `starts_work`) is performed
inside the schema migration. Its table-lock duration must be measured on a
representative staging database. Content conversion itself remains bounded,
verified and resumable. These changes do **not** yet encrypt the current issue,
page or feedback bodies; the global activation remains
blocked on their conversion and the other surfaces listed above.

## Comment repositories and streams

`comment-store.ts` is the shared boundary for issue, objective, feedback and page
comments. The caller's authorization client, parent/author/visibility predicates,
ordering and limits remain intact. Only metadata predicates and explicitly
reviewed projections/joins are accepted. Content projections decode a complete
stored envelope before projecting the requested fields; metadata-only reads do
not fetch or decrypt bodies. CI rejects direct table and forge-content RPC access
outside this repository; dynamic accesses remain part of the separate audit.

The database binds every comment to its actual parent project. Row IDs and key
scopes cannot change, and encrypted rows cannot revert to plaintext. Complete
page bodies and quotes share one envelope. Body edits merge the existing quote
under a revision comparison; stale edits fail instead of losing content. Account
imports retain their metadata and authorization checks and now encode comments
before insert/update. API, MCP and agent reads use the same boundary; important
AI context reads report storage failures instead of treating them as empty threads.

Forge synchronization still writes its remote-identity sidecar and comment in
one locked transaction. Encryption uses a predetermined row ID. If two initial
deliveries race, the loser reloads that ID and encrypts again; SQL also rechecks
local edits and remote timestamps after encryption. Neither a partial sidecar
nor ciphertext authenticated for a different row is accepted.

Both comment tables have fair, bounded migration/re-encryption queues. A narrowly
scoped service-only RPC compares row revision, project and old key version, then
replaces ciphertext without changing the user's modification time or broadcasting
a user edit. This matters for GitHub conflict detection. It also handles comments
on soft-deleted pages while normal edits continue to require a live page.

Numo partial answers now persist through the repository at most once per 900 ms,
with serialized tool/final writes. `realtime.send` can retain its payload in the
database, so comment text is no longer sent through private live topics. SQL rejects
those retired stream calls; comment broadcasts contain routing metadata only.
Existing invalidation/polling retrieves authorized plaintext from the API. Failed
final persistence is reported. This adds database traffic compared with the old
broadcast-only stream; measure end-to-end latency, query load and flush behavior
under representative staging concurrency before activation. Other AI stream
families remain part of the unconverted scope. Historical Realtime retention,
logs and backups still require the global rollout audit; old copies are not
retroactively encrypted by changing new broadcasts.

Validation covers real cipher round trips, all comment parent types, quotes,
key rotation/flag rollback, tampering, concurrent edits, imports, forge identity
races, streaming failure/order, cron errors and PostgreSQL dump/restore. The SQL
rehearsal checks RLS, client/Numo immutability, timestamps, trashed pages, obsolete
writers, metadata broadcasts and the atomic forge RPC. The first 104 migrations
replayed on isolated Supabase. Application-scale latency and full recovery remain unverified.

## Objective source content

`objective-store.ts` protects objective names and descriptions under the project
key. The query adapter preserves RLS and caller filters, fetches complete rows
for protected projections, and strips ciphertext before returning API, MCP, agent,
board, search-index, public-share, notification and export data. Metadata-only
queries do not decrypt. Exact-name resolution still compares authorized decoded
rows in the application. Assistant comment triggers read routing metadata and
check project access before decrypting the objective. Account imports encode both
fields and compare revisions when replacing an existing row.
Objective reads for prompt context and smart fill stop before model execution
when the repository reports a storage failure, instead of presenting an incomplete
objective list as if it were authoritative. Smart triage only reads objective
IDs and statuses for deterministic dependency rules; it does not execute a model.

The guarded create/update RPCs keep project and lead membership checks. Creation
assigns the row ID before encryption; protected edits merge complete content
under a revision check so concurrent updates cannot overwrite each other.
Database constraints bind envelope version and row state, reject downgrades and
stale plaintext writers after a project key exists, and remove direct anonymous
and authenticated writes. Realtime broadcasts contain routing metadata only.
The statistics RPC now returns objective IDs and counts; the authorized server
repository hydrates names and sorts the result. This removes its SQL dependency
on plaintext objective names.

The hourly worker converts and re-encrypts at most 50 objectives per run. Its
service-only RPC marks fair attempts, compares project, revision and key version,
and preserves user modification timestamps. An isolated SQL regression checks
the migration CAS, guarded writes, revoked privileges and redacted broadcasts.
Repository tests cover encryption, projection, tampering and encryption after
the rollout flag is disabled for a project that already has a key. Production
flags remain off; no production backfill has run.

## Category source names

`category-store.ts` protects category names with the project content key. The
repository preserves RLS or an already authorized project scope, decodes names
for the board, authorized search, public views, exports, API, MCP and AI, and
never returns ciphertext in those payloads. Exact-name matching and name sorting
run after authorized decryption. A paged scan covers names beyond the first
1,000 database rows. ID-only membership checks remain metadata queries.

Default seeding, forge/import reconciliation, category creation, rename and
account transfer encode complete rows before writing. Renames use a revision
check; database state constraints reject plaintext in encrypted rows and stale
plaintext writers once a project content key exists. Client mutation grants are
removed; deletion rechecks project access inside a guarded SQL function. Realtime
broadcasts carry only routing metadata. Category
activity uses IDs, so it does not retain copied names.

The statistics RPC now returns category IDs and counts; the authorized server
repository hydrates names and merges equal labels for the existing presentation.
The hourly worker converts or re-encrypts at most 50 categories with verified
compare-and-swap and fair retry ordering. Isolated SQL verifies state, grants,
CAS, redacted broadcasts and metadata-only statistics. A disposable PostgreSQL
dump/restore test recovers category names across two project-key versions with a
cold cache and rejects an incorrect external root. Representative staging
latency and the application-wide recovery rehearsal remain outstanding.

## Project creation drafts

`project-draft-store.ts` protects the draft name and the complete arbitrary
wizard state under the owner's user content key. This includes the seed brief,
selected repository name and any compressed icon data URL held in the draft.
The only durable consumer is the authenticated draft API: its list filters by
owner under RLS, decrypts before returning the existing response shape, and
keeps ciphertext and revision fields out of the response. Draft deletion still
uses the owner's RLS policy. These drafts have no content search, history, MCP
or AI reader, and no derived database copy; the browser keeps only a draft ID
pointer across an external Git authorization redirect.

The guarded save function checks ownership and a row revision atomically after
the server encrypts the complete draft. The migration permits mixed legacy and
encrypted rows, rejects plaintext writes once a user has a content key, and
removes direct client insert/update grants. An unmigrated preview can still
save legacy drafts while the staging flag is off; a flag-enabled write fails
closed if the schema is unavailable. Hourly maintenance scans at most 50 rows,
verifies replacement plaintext before a revision and owner scoped compare-and-
swap, revisits failed rows, and preserves the user's edit timestamp. The SQL
regression covers owner isolation, stale writers, permissions, revision conflicts
and migration timestamps. A disposable PostgreSQL dump/restore test recovers
drafts across two user-key versions with an empty cache and rejects the wrong
root. No production draft migration or activation has occurred.

## Object codec status

The shared object codec encrypts file bytes and filename/MIME metadata, using
1 MiB chunks and an encrypted manifest binding each chunk's digest, position and
size. Tests cover empty files through the existing 20 MiB attachment limit,
truncation, reordering, substitution and owner/path changes. **No production
upload or download path uses it yet.** Remaining work includes authorized and
hosting-compatible upload transport, opaque paths, downloads for app/AI/export,
cross-project copies, all metadata rows, and verified object migration. A codec
unit test does not protect existing objects or make signed plaintext URLs safe.

## Implemented protection against authentication through a database dump

Previously a password-share cookie was `SHA256(token + ':' + password_hash)`.
Both inputs were stored in the database, so a reader could generate a valid
unlock cookie without knowing the password. Feedback OTPs also used an unkeyed
digest of the public row ID and a six-digit code, allowing offline enumeration.

Both now use domain-separated HMAC proofs with the server's required service
credential. The credential never enters a SQL expression or row. Tests reject
the former database-only proof, preserve valid authentication and check secret
rotation. This does not claim protection when the application credential is also
compromised, and does not replace content encryption or root-key separation.

Deployment invalidates existing share-unlock cookies and outstanding feedback
OTP codes: visitors must unlock again or request a new code. Do not accept the
old proof as a fallback; that would preserve the demonstrated bypass. Drain old
application instances during the eventual rollout. Service-credential rotation
also invalidates these authentication proofs; no long-lived content depends on them.

## Key rotation status

Hourly maintenance now selects at most 20 current **content** keys older than
90 days and advances them through the registry's compare-and-swap operation.
The scheduled candidate's version is checked again, so concurrent or delayed
jobs cannot rotate it twice. Historical keys remain available for reads. One
tenant failure does not stop the rest, and failures return a non-success status
to the scheduler without logging provider error details or key material.
An attempt timestamp is persisted before wrapping, and unattempted/older
attempts are selected first. Repeated failures therefore cannot permanently
occupy the head of a bounded queue. The service role can update only this
timestamp directly; wrapped keys and versions still require the guarded RPCs.
The migration explicitly revokes the broader service-role grants inherited from
Supabase defaults; adding a SELECT grant alone had not removed those privileges.
`scripts/encryption-rotation-regression.sql` verifies queue fairness and column
privileges on an isolated migrated database, inside a rolled-back transaction.

This schedules key advancement for every recorded content scope. It does not
yet implement re-encryption of all historical rows or objects. That migration
work remains required. Maintenance runs when either the invitation or staging
content flag is enabled; only converted repositories are registered for backfill.
Blind-index keys are excluded from this job to preserve equality lookup.

## Backfill recheck floor (MIN-1139)

Each row backfill stamps its attempt column on every row it reads, sealed or
not, and the stamp moves the row behind the rest of its queue. Before
MIN-1139, a table smaller than one batch went through its whole queue on every
hourly pass: each sealed row was verified and written again every hour, which
raised its `content_revision` and left a dead tuple and WAL for no change of
content. Scans that order by an attempt column now also filter on
`dueForBackfill` (`lib/server/encryption/backfill-recheck.ts`): a row is read
again only if it was never attempted or its last attempt is more than 24 hours
old. New rows are still sealed on the next pass. A key rotated every 90 days
reaches existing rows within one more day, and a failed row is retried the next
day instead of the next hour. Readiness checks only require a non-null
`*_checked_at`, so the floor does not change their result.

The maintenance cron runs at minute 47 rather than 15, so it no longer starts
together with `billing-sync`, the `*/5` and `*/15` jobs.

## Feedback post source tranche

The feedback post repository now encodes the canonical and submitted title/body,
translations, moderation reason and embedding together under the project's content
key. Creation through the public board, integration API and internal channel assigns
a stable ID before encryption. Team edits and AI review merge protected fields under
a guarded revision check; metadata-only status, voting and merge transactions remain
queryable. The hourly worker scans 50 posts with fair attempt ordering, verifies
replacement content and uses compare-and-swap for migration and key-version
rewrites, including trashed posts. Existing encrypted rows remain encrypted when
the staging flag is disabled. Legacy plaintext inserts or edits are rejected after
the project has a content key. Realtime broadcasts only IDs and project routing
metadata, even for legacy posts.

Repository reads cover the public board and private-author detail, team API/MCP
lists, review/AI context, issue promotion, dashboard, inbox, push and trash. Public
visibility is filtered before decryption. Feedback comment bodies and activity
events were already converted. SQL vector matching was removed; authorized server
search now scans and decrypts project rows in 200-row pages, computes cosine
similarity and ranks across the whole result set. Public suggestions filter to
published, public, non-spam posts before decryption. This preserves correctness
without a plaintext vector index, but its full-scan latency and key/cache load
must be measured on representative staging data before activation.
`feedback_posts.embedding_version` names the model of each vector in clear, as
`issue_embeddings.index_version` does; a vector of another version is recomputed,
never compared.

This is **not a completed feedback domain**. The later identity and attachment
checkpoints replace the earlier clear identity and object paths described here.
Recoverable share tokens and other board copies remain open. Promotion uses the
shared issue creation path, which can encode the new issue title and description
only when the separate staging issue
source flag is enabled; production flags remain off and existing issues have not
been migrated. The remaining sharing, object and issue paths need conversion
before the feedback boundary can be declared complete. The branch's
staging content flag is not a production rollout flag; both production encryption
flags remain disabled. No production data or objects were migrated.

Validation on the isolated `minddy_min591_feedback_audit` schema: the migration
and rolled-back SQL regression cover state constraints, obsolete writers, revision
conflicts, preserved edit time, grants, removal of SQL similarity, and metadata-only
Realtime payloads. The opt-in PostgreSQL dump/restore test recovers encrypted post
content and embeddings across two project-key versions with a cold cache and rejects
the wrong external root. Unit tests cover row/scope tampering and multi-page public
similarity search. These fixtures do not establish production-scale performance or
restore of feedback identities and files.

## Issue source tranche in progress

`issue-store.ts` encodes title, description, plan, remote URL and automation
override together under the project key. The shared creation path covers API,
MCP, agents, forge imports, recurrence and feedback promotion; bulk CSV/brief
imports and account transfer now encode before insert or upsert. The shared
update path merges protected fields after project authorization and retains its
`updated_at` compare-and-swap. Agent checklist synchronization compares the
source revision before replacing the plan. API, board, export, public-share,
MCP, AI, forge and notification readers now use the issue adapter, or explicitly
decode complete rows after their existing RLS/project check. Issue search scans
project rows in 200-row pages and compares decoded title and description in
application code. The Numo history view no longer selects `issues.title`; its
invoker-scoped reader hydrates the issue fallback through the repository.

Migration `20270107130000_issue_source_encryption.sql` adds row state, a
revision, content clearing, metadata-only Realtime, a fair queue and a
service-only compare-and-swap operation. An issue-specific project marker is
committed with the first encrypted issue. A project key made by another domain
does not by itself reject legacy issue writes; after the marker is committed,
plaintext inserts and source edits from old writers fail. The isolated SQL
rehearsal verifies these rules, client privileges, unchanged edit timestamps,
CAS conflicts and invoker security. Hourly issue backfill is capped at 50 rows
and runs only with both `MINDDY_CONTENT_ENCRYPTION_ENABLED=true` and
`MINDDY_ISSUE_SOURCE_ENCRYPTION_ENABLED=true`. The latter defaults off and must
remain off in production. An already encrypted issue still requires encryption
when either flag is disabled. A new plaintext issue in a marked project is
rejected by the database if encryption cannot be performed.

**This is not a completed issue boundary.** Service-role readers without a
project filter still need an authorization review before decryption; the shared
adapter preserves each caller's existing query but cannot prove authorization
itself. Some metadata-only issue updates remain direct, and the allowed demo
seed fixtures still write plaintext. Derived agent conversation/run and
pull-request titles, attachment links and object bytes, forge sidecars, and
external push/webhook/export destinations require a copy-by-copy retention and
authorization audit. An isolated dump/restore covers one encrypted parent and
child issue over two key versions, but the application-wide restore rehearsal
does not include encrypted issue sources or arbitrary parent trees. Application search needs
representative staging latency and key/cache-load measurements. Do not activate
the issue flag or describe the domain as converted until those paths and the
remaining SQL/RPC, imports/exports and old-writer checks are closed. Feedback
visitor identities, OTP email and files remain clear as above.

### Issue boundary follow-up — 24 September 2026

Service-role issue reads now bind the known project before decoding in Smart
Assign, automations, agent plan synchronization, PR review context and push
hydration. An interactive issue-anchored agent launch first reads only routing
metadata, confirms the user's current project access, then decodes the title in
that project. Account export now limits created/assigned issue content to projects
the exporting user currently owns or belongs to. PR review comments are decoded
only after the linked issue has been found in the run's project.

Nested PostgREST joins no longer request `issues.title` in agent-run lists,
agent-branch cleanup, project PR tools or the user PR list. These callers batch
up to 200 issue IDs and 100 authorized project IDs through `issueStore` before
displaying titles. Missing or foreign issue titles do not become a visible
linked issue. The encrypted-access CI guard rejects new nested selections of
protected issue columns. Capture-world issue seeds now fail before their legacy
plaintext writes when the target project has an active issue encryption marker.
The database guard continues to reject stale application writers. The isolated
issue SQL regression passed again; the PostgreSQL dump/restore rehearsal now
recovers two roots and five children across two key versions, with cold caches
and a wrong-root rejection.

**The issue boundary is still open.** The following paths can retain issue
content or sensitive related data in clear form:

| Path | Remaining work |
| --- | --- |
| Agent state | Run prompt, title, checkpoint and delegation input now have separately gated encrypted paths, with their conversation, initial-message and current-runtime copies protected. Steering and system messages, input answers, delegation results, outcome text, branch/PR metadata and other runtime fields still persist readable content. Durable replay batches and run events have separately gated encrypted paths; event-triggered summary and question copies follow the event ciphertext. Convert the remaining agent rows, SQL copies, Numo views, Realtime, imports and historical rows together. |
| Forge and external delivery | `pull_requests.title`, branch/repository names and URLs, GitHub issue metadata/sidecars and forge relay payloads remain clear in the application database. GitHub/GitLab issue synchronization, PR publication, webhooks, push and downloaded exports deliberately disclose content to their recipients or providers; review authorization, retention and provider controls for each destination. |
| Resources and objects | Issue attachment URLs, filenames, storage paths and file bytes remain clear. Direct upload/download, AI resource reads, account exports/imports, copy and orphan cleanup still need an authorized opaque-path object transport, migration and restore. MIME and size are currently classified as operational metadata. |
| Search and SQL | Application issue search reads through the repository, but representative latency and key/cache load are unmeasured. The SQL consumer inventory is a candidate list, not proof that every function or RPC has a safe content flow. |
| Recovery and rollout | The seven-node fixture exercises the schema's supported one-level parent hierarchy with children and parents in separate COPY statements in reverse dependency order. The data-only restore suppresses triggers, then recreates the parent foreign key to validate every restored link. PostgreSQL restores and decrypts them, but `pg_dump` still warns about self-referential foreign keys in data-only restores. A full application restore with every linked table and object remains unverified. No representative Minddy staging database or credentials were available in this session. |

The source flag and global content flag remain disabled in production. This
follow-up does not convert the remaining agent, forge, object or page sources, and is not an
issue-domain completion claim. Feedback visitor identities, pending OTP email
and feedback objects remain clear. No production data was migrated or deployed.

## Durable agent journal tranche — 24 September 2026

`agent_run_journal` is the first converted agent storage boundary. The server
resolves the owning run's project before encrypting an OpenCode replay batch.
Its gzip payload and original SHA-256 digest are authenticated inside a
project-key envelope bound to the run ID, session ID and stored lookup value.
The database stores a project-keyed HMAC for idempotent batch retries; the
blind-index key is independent of the content key and is not rotated by the
content-key scheduler. It must not be rotated without a coordinated lookup
rewrite of every stored journal row. Existing compressed and JSON retries are
checked before an encrypted insert. The first legacy JSON batch receives the
normal keyed lookup; identical historical duplicates receive a row-specific
lookup during migration so both the retry identity and the replay sequence
remain intact.

`loadRunJournal` reads the project scope from the run and decrypts before
bounded replay. Tampered rows or missing keys abandon automatic replay rather
than sending an incomplete session. The journal has no Realtime publication or
content broadcast; the SQL regression verifies that fact. A project-specific
marker rejects old plaintext inserts after the first encrypted batch. Direct
client mutations are revoked. Moving a parent run to another project after it
has encrypted journal rows is rejected so the ciphertext scope cannot silently change.
The hourly worker processes at most five rows per
pass, verifies plaintext equality before a version-checked replacement, and
revisits old envelope or content-key versions. The journal has no content search.

The isolated SQL regression passes state, stale-writer, CAS, privileges and
Realtime checks. Unit tests cover protected append/replay data, scope tampering,
legacy duplicate identities and key rotation. A real PostgreSQL dump/restore
recovers two encrypted batches across two project-key versions, with both
content and blind-index keys, cold caches and wrong-root rejection. The issue
restore fixture now deliberately reverses its COPY rows; children are restored
before parents within Minddy's enforced one-level hierarchy. This is still not
a full application/object recovery rehearsal.

The next agent boundary is the run event/message pair:
`agent_run_events.payload` is copied by the SQL
`capture_agent_assistant_message` trigger into
`agent_messages.content`. Its API and delegation readers now share a
project-bound event query which fails on storage errors; this is only the
first read-side step and the payload and trigger copy are still plaintext.
Those paths, conversation/run titles, prompts,
checkpoints, queued messages and input requests remain in clear form. The
journal tranche therefore does not close the issue boundary. No staging
connection or representative staging data was available: the available
Supabase project listing shows only the Minddy production project, while the
local database is a schema-only clone populated with small fixtures. Issue search latency and
project key/cache load cannot be inferred from those fixtures and remain
unmeasured. Both production encryption flags and the new journal flag remain
disabled; no production deployment or data migration occurred.

## Run events and event-triggered copies — 24 September 2026

`agent_run_events.payload` now has a separately gated project-key envelope.
The event writer resolves its parent run's project, allocates the event ID
before encryption and stores a format-3 ciphertext bound to that ID and run. The
authorized run API and delegation reader decrypt through one project-bound
repository. The live event broadcast uses the in-memory logical payload after
the database insert; the event table has no Realtime publication. An activated
project rejects obsolete plaintext event writers and cannot move an encrypted
run to another project. Older preview schemas retain a read-only legacy
fallback while the event flag is off.

The SQL summary trigger copies the event ciphertext into
`agent_messages.content`; Numo conversation detail and account export resolve
the source event after authorization and return the logical summary. The input
trigger copies the same ciphertext into `agent_run_input_requests` instead of
persisting the question array, while retaining only question/call routing IDs.
The status endpoint decrypts the pending question after its RLS read. Guards
reject new plaintext summary and question copies after project activation.
One service-only compare-and-swap RPC converts or rotates an event and both
derived copies in the same transaction. Hourly maintenance attempts at most
20 events with fair retry ordering and verifies the replacement before commit.
`MINDDY_AGENT_EVENT_ENCRYPTION_ENABLED` and the global content flag must both
be true for new opt-in writes or maintenance; both remain off in production.

The isolated SQL regression covers legacy and encrypted triggers, migration
CAS, stale writers, scope moves, copy guards and privileges. A real PostgreSQL
dump/restore recovers encrypted summary and question events across two content
key versions, their SQL-created copies and cold keys; a wrong root fails. The
issue recovery fixture now restores children and parents in separate COPY
statements with children first, then recreates the parent foreign key to
validate restored references. These are small, isolated fixtures, not a full
application or object restore. The Supabase CLI project listing contains the
Minddy production project but no identified Minddy staging project. No staging
connection or representative staging rows were supplied, so issue search
latency, event write throughput and project-key/cache load remain unmeasured;
fixture timings cannot establish production behavior.

This closes the event payload and its two event-triggered plaintext copies,
not the agent or issue boundary. The later run-title, checkpoint and delegation
input conversion is described below. Steering and system messages, pending
input answers, delegation results and Numo projections remain clear.
The next queue tranche has begun by making failed pending-message claims stop
the worker instead of silently appearing empty. Feedback visitor identities,
OTP email and feedback objects also remain clear. Production flags stay off;
no production migration or deployment occurred.

## Agent launch prompt checkpoint — 24 September 2026

`agent_runs.prompt` and `prompt_mentions` now share a project-key envelope
authenticated to the assigned run primary key. New run creation assigns that ID
before encryption; the managed-budget SQL RPC accepts the encrypted fields while
retaining its reservation and creation in one transaction. The SQL first-turn
trigger copies the ciphertext into `agent_messages.content` for the initial
prompt. Run reads, the issue and agent lists, Numo detail, and account export
decode only after their existing visibility checks. Imported transcript entries
without a source run receive their own message-ID-bound envelope and are decoded
after a conversation-scoped read. Legacy previews retain a read fallback while
the new flag is off.

A project marker rejects old plaintext run and initial-message writers after
the first encrypted launch or imported initial message. The guarded service RPC
converts an existing run and every run-linked initial-message copy together,
checking the run ID, project, conversation, and prior version. Hourly maintenance
attempts at most 20 rows with fair retry ordering, verifies the new envelope,
and rewrites historical key or envelope versions. The separate
`MINDDY_AGENT_LAUNCH_ENCRYPTION_ENABLED` flag and global content flag remain
disabled in production. The isolated SQL regression covers direct and
managed-budget creation, obsolete writers, copy mismatch, immutable scope,
client privileges, and Realtime absence. A real PostgreSQL dump/restore recovers
two launch prompts and their copies across two project-key versions with empty
caches; the wrong root fails. The issue restoration now commits children and
parents in separate reverse-order batches before restoring its parent FK.

**The agent boundary remains open.** The later run-title, checkpoint and
delegation-input conversion is described below. Initial system content,
steering and queued messages, input answers, delegation results, other runtime
fields, Numo projections, and any content they copy remain readable in SQL.
Imports of other agent message sources still need the general agent-message
boundary; encryption of run-linked initial prompts does not establish that the
whole transcript is protected. PR and forge data,
files, feedback visitor identities, OTP email, and feedback objects remain
clear as recorded above. No production deployment or migration occurred.

The accessible Supabase project listing on 24 September 2026 contains one
linked Minddy project and no identified Minddy staging project. The isolated
schema clones hold only synthetic one- and two-run fixtures and cannot estimate
production search latency, write latency, or project-key/cache load. Those
measurements remain outstanding until representative staging data and access
exist. Production flags stay off.

## Agent run title, checkpoint and delegation input — 24 September 2026

Three new project-key gates extend the converted agent boundary. `agent_runs.title`
and `agent_conversations.title` use ciphertext authenticated to the shared
conversation ID. The run creation path, including its atomic managed-budget
RPC, writes the title ciphertext before the SQL conversation trigger copies it.
The title-sync trigger preserves ciphertext on updates. Authorized run, Numo,
inbox, push and account-transfer readers decode the title after their existing
access checks; SQL Numo views and Realtime do not expose a clear copy. The
service-only migration RPC converts each run and its conversation copy under
one compare-and-swap, and a second RPC covers conversation rows without a run.

`agent_runs.checkpoint` uses a run-ID-bound envelope. The runtime-session
trigger copies the same ciphertext into `agent_runtime_sessions` while a run
owns the session; SQL resume checks now recognize ciphertext without examining
its contents. The run write and bounded migration update the run and its
current runtime copy in one transaction. Orphan runtime sessions have a
separate bounded compare-and-swap path. Clearing a finished checkpoint removes
both the clear value and ciphertext. Authorized run readers decrypt for resume.

Delegated briefs and attachment metadata share a run-ID-bound envelope in
`agent_runs.encrypted_delegation_input`; their clear SQL columns are null and
an empty array. Both ordinary and atomic managed-budget launch paths accept
the envelope. Run reads decode for the worker only after scope checks. A
service-only bounded compare-and-swap converts and rotates historical delegated
runs. Project activation markers and guards reject obsolete clear writers,
scope changes and version downgrades for these three surfaces. The opt-in flags
are `MINDDY_AGENT_TITLE_ENCRYPTION_ENABLED`,
`MINDDY_AGENT_CHECKPOINT_ENCRYPTION_ENABLED` and
`MINDDY_AGENT_DELEGATION_ENCRYPTION_ENABLED`, each requiring the global content
flag. All remain disabled in production. A deployed binary must support these
envelopes before enabling any gate; rolling back to a plaintext-only binary
after activation will be rejected by the database.

Isolated SQL regressions exercise clear-copy removal, old-writer rejection,
managed-budget creation, compare-and-swap conflicts, Realtime exclusion and
client privilege denial. Unit tests verify authenticated project and row
bindings. Real PostgreSQL dumps restore run/conversation, run/runtime and
delegation/parent-turn references with child rows loaded in independent earlier
transactions, then revalidate their foreign keys. Two data-key versions
decrypt with a cold cache; a different root fails. These fixtures contain at
most two runs per test. The Supabase CLI lists one linked Minddy project and
no identified staging project; representative staging search, write latency
and key/cache-load measurements could not be run. Fixture timings do not
establish those performance bounds. No production data or migration was used.

The agent boundary remains open. `agent_messages.content` for `system` and
`steering`, `agent_run_messages.content/mentions`, and
`agent_run_input_requests.answer` remain clear, as do `agent_runs.delegation_result`,
`outcome`, `error_message`, `verdict`, `base_branch`, `branch_name`, `pr_url`
and `deployment_url`; `agent_runtime_sessions.base_branch/work_branch`,
`agent_turns.error_message/outcome`, `agent_conversation_contexts.snapshot`,
`agent_artifacts.ref/url` and related Numo, notification and forge copies need
their own source-and-derived conversion. `numo_assistant_turns.outcome` and
the two agent outcome fields were moved into the policy's encryption targets
because they can contain authored summaries. The issues and feedback
boundaries remain open; in particular `feedback_users.email/name/external_id`,
`feedback_otp_codes.email`, feedback attachment objects and any remaining
derived copies are still clear. MIN-591 must stay in progress.

## Root-key setup and recovery

`MINDDY_DATA_ROOT_KEY` is a dedicated 32-byte random key encoded as 64 hex
characters. Generate it with `openssl rand -hex 32`. Keep it in the hosting
platform's protected server configuration, separate from PostgreSQL and its
backups. The self-hosted installer generates it for each installation. Never
reuse `VAULT_ENC_KEY`, a database credential, or another application secret:
those have independent lifecycles and may be rotated for unrelated reasons.

The application derives distinct wrapping keys for content and blind indexes
from the root and uses AES-256-GCM to wrap random tenant data keys. The wrapped
format and associated data authenticate the purpose and scope. The root key is
available to the application runtime, so runtime compromise can expose it;
database-only compromise cannot recover the data keys. Protect the runtime
configuration and never put the root key in Git, SQL, logs or client bundles.

Keep a protected recovery copy of the root key. The full self-hosted cold backup
includes the environment file and therefore needs strong outer encryption and
strict access control. A restore must use the original key. A different key fails closed; it cannot
recover old content. Keep the root stable across upgrades and redeployments.
The [offline root-key rotation procedure](root-key-rotation.md) rewraps every
recorded data key in one guarded PostgreSQL transaction while all Minddy
processes are stopped. An isolated database test covers rollback on mismatch,
content recovery with the new root and rejection of the old root. A production
rehearsal and backup recovery check are still required. The scheduled 90-day
data-key rotation is separate and does not replace root-key rotation.

## Standalone agent transcript checkpoint — 24 September 2026

Imported transcript messages without a run, event or queue parent, plus
run-linked `system` messages without a source event or queue entry, now use the
project-key envelope already bound to `agent_messages.id`. Account import
encodes them; authorized Numo and account-export reads decode after scope
checks. A project marker rejects new plaintext messages and edits by obsolete
writers. A 20-row maintenance pass verifies and compare-and-swaps legacy rows,
then revisits old key and envelope versions. SQL also prevents moving a
conversation with encrypted messages to another project. The Numo view retains
only ciphertext for converted messages, and `agent_messages` is not published
to Realtime.

An isolated SQL regression checks stale-writer rejection, compare-and-swap,
scope immutability and the absence of clear message text in the source and
Numo projection. A real PostgreSQL dump and restore recovers two key versions
with cold caches, rejects the wrong root, and loads child messages before
their parent conversation in separate committed batches. These fixtures have
two messages and do not measure representative search, latency or key-cache
load. `supabase projects list` identifies one linked Minddy project and no
Minddy staging project; no staging credentials are present in the environment.

The agent boundary is **still open**. Queue-backed `agent_messages.content`
for `steering`, `agent_run_messages.content/mentions`, and
`agent_run_input_requests.answer` remain clear, as do
`agent_runs.delegation_result/outcome/error_message/verdict/base_branch/
branch_name/pr_url/deployment_url`, `agent_runtime_sessions.base_branch/
work_branch`, `agent_turns.error_message/outcome`,
`agent_conversation_contexts.snapshot`, `agent_artifacts.ref/url`, and
their Numo, notification, forge and account-transfer copies. PR/forge data,
attachment objects, feedback identities (`feedback_users.email/name/
external_id`), `feedback_otp_codes.email` and feedback objects remain open.
No production flag was enabled, and no production deployment or data migration
was performed.

## Queued steering and mediated answer checkpoint

Queued `agent_run_messages.content/mentions` now use a project-key envelope
bound to the queue message ID. The SQL capture trigger copies the same
ciphertext and key version into `agent_messages.content`. Direct writes and the
atomic latest-run/resume RPCs persist the protected version; an activated
project refuses old plaintext writers. Claims decode after resolving the run's
project, and Numo plus account export hydrate the SQL copy after authorized
reads.

Mediated Numo steering and answers also protect the parent
`assistant_messages` copy, including its context and non-routing metadata.
`agent_run_input_requests.answer` uses a separate request-ID-bound envelope.
The resume and steering RPCs keep their status, budget and message
transactions while accepting ciphertext. One service-only compare-and-swap
operation converts or rotates the queue row, transcript copy, answered
request and parent message together, refusing missing or changed copies. A
bounded 20-row maintenance pass verifies replacements. Parent conversation,
AI history, attachment lookup, routine transcript, Numo detail and account
export decrypt after their authorization checks. The parent row retains only
the worker run/question routing marker in JSON metadata. SQL guards reject
plaintext worker copies and version rollback after project activation.

The isolated SQL regressions check copy equality, stale-writer refusal, scope
immutability, compare-and-swap conflicts, SQL and Numo plaintext absence,
and atomic mediated RPC writes. Real PostgreSQL dump/restore fixtures recover
queue and answer copies under two project-key versions with cold caches and
wrong-root rejection. They commit transcript, queue, answer, parent assistant,
run and conversation rows in independent child-first batches and revalidate
selected foreign keys. These fixtures contain only two messages and cannot
estimate search latency, write latency or key/cache load. `supabase projects
list` still shows one linked Minddy project and no identified Minddy staging
project; no staging credentials are available in the environment. Production
encryption flags remain disabled; no production deployment or data migration
occurred.

The agent boundary remains open: `agent_runs.delegation_result/outcome/
error_message/verdict/base_branch/branch_name/pr_url/deployment_url`,
`agent_runtime_sessions.base_branch/work_branch`, `agent_turns.outcome/
error_message`, conversation contexts, artifacts and their Numo projections
are still plaintext. Other PR/forge copies and attachment object bytes are
unconverted. Feedback identities (`feedback_users.email/name/external_id`),
`feedback_otp_codes.email` and feedback objects remain plaintext. The issue
boundary and MIN-591 remain in progress, and PR #289 remains a draft.

## Agent context snapshot checkpoint

`agent_conversation_contexts.snapshot` now uses a project-key envelope bound
to the stable conversation/kind/resource tuple. Encrypted rows retain only an
empty JSON object in the source and `numo_contexts` view. Account import
encrypts snapshots; account export and authorized Numo detail reads decrypt
them after the source row's access policy. SQL-generated context links have
empty snapshots and remain metadata-only. An activated project rejects direct
legacy inserts, including empty inserts, and content changes; SQL trigger
creation of empty links remains permitted. A 20-row service-only maintenance
pass verifies ciphertext and uses a compare-and-swap RPC to convert or rotate
snapshots. A parent project move is rejected when it would invalidate the
encryption scope.

The isolated SQL regression checks obsolete-writer rejection, source and Numo
plaintext absence, parent scope and CAS. A real PostgreSQL dump/restore test
loads context children before their parent conversation in separate committed
batches, revalidates the foreign key, recovers two project-key versions from
cold caches and rejects the wrong root. The fixture contains two snapshots
and cannot estimate representative latency or key/cache load. Production
flags remain disabled; no production deployment or data migration occurred.

The agent boundary remains open: run and turn outcomes/errors/results, branch
and PR fields, runtime branch copies, artifacts, Numo projections and other
agent content listed in the policy still need conversion. The issue boundary
still includes forge and PR copies, attachment links and object bytes, external
outputs and old writers. Feedback identities and objects remain open. MIN-591
and the draft PR remain in progress.

## GitHub issue metadata sidecar checkpoint

The `github_issue_sync_metadata.milestone` and `metadata` JSON fields now
share an issue-ID-bound project envelope. Their SQL columns hold only `NULL`
and an empty object after conversion. The GitHub sync writer encrypts before
an atomic timestamp-guarded RPC; older timestamped webhook deliveries cannot
replace a newer sidecar. Authorized issue API and MCP reads decrypt after issue access
checks, while exports do not include this provider-specific sidecar. A
project marker rejects obsolete plaintext inserts and edits. A bounded
20-row CAS pass converts or rotates legacy rows and preserves concurrent sync
updates. The parent issue cannot move projects after the sidecar is encrypted.

The isolated SQL regression checks stale delivery, old-writer refusal, CAS,
source plaintext absence and client/Realtime privileges. A PostgreSQL dump
and restore test loads sidecars before encrypted issue parents in separate
committed batches, revalidates their foreign key, recovers two key versions
from cold caches and rejects a wrong root. Its two-row fixture is insufficient
for latency or key/cache estimates. Other issue copies, attachment metadata
and bytes, PR/forge data, external outputs and feedback identities/objects
remain open. Production flags remain disabled and no production data was
changed.

## GitHub issue comment link checkpoint

`github_issue_comment_syncs.html_url` now stores a project-key envelope bound
to the issue and stable remote comment ID, including when the link is absent.
The encrypted URL travels through the same atomic comment synchronization RPC
as the body; the RPC preserves stale-delivery and comment-ID conflict checks.
Issue API and MCP readers decrypt only after their issue access checks. An
activated project rejects the older plaintext RPC writer and direct edits.
A bounded 20-row CAS worker converts and rotates historical links while
preserving concurrent sidecar updates.

The SQL regression checks source ciphertext, obsolete writers, migration CAS,
stale deliveries and client/Realtime privileges. The PostgreSQL recovery
rehearsal loads comment-link rows before encrypted comments and issue parents
in separate committed batches, revalidates their foreign keys, recovers two
key versions from cold caches and rejects a wrong root. Its two-row fixture
does not measure staging latency. PR/forge copies, attachment objects,
external outputs and feedback identities/objects remain open; the issue and
agent boundaries are still incomplete. No production flags or data changed.

## Agent verification verdict checkpoint

`agent_runs.verdict` now uses a run-ID-bound project envelope. The agent tool
and guarded run writer encrypt before persistence; run hydration and the legacy
automation-chain reader decrypt after their existing scope checks. The SQL
column becomes `NULL` and Numo views have no verdict projection. An activated
project rejects obsolete plaintext verdict inserts and edits, identity changes
that would break authentication, and key-version rollback. A service-only
20-row compare-and-swap pass verifies historical conversion and rotation.

The SQL regression checks plaintext absence, old-writer refusal, CAS,
client privilege and Realtime exclusion. A real PostgreSQL dump/restore test
loads turns, runs and conversations in separate child-first batches, recovers
two key versions with cold caches and rejects a wrong root. Its two-row
fixture cannot measure representative throughput or key/cache load. Other
run results, errors, delegation results, branch/PR/runtime/artifact fields,
Numo automation outcomes, issue PR/forge copies, attachment objects and
feedback identities/objects remain open. Production flags are disabled; no
production data migration or deployment occurred.

## Agent deployment affinity checkpoint

`agent_runs.deployment_url` now stores an opaque format-3 project-key envelope
bound to the run ID for preview deployments. Its same-column value carries a
system-keyed HMAC equality prefix and the envelope key version; the preview
URL itself is absent from SQL. The common production/local queue retains
`NULL`. This layout keeps the managed-budget insertion RPC atomic without a
second SQL copy. Both local and cloud drains query legacy exact URLs and the
encrypted equality prefix during conversion. The production dispatcher
decrypts due preview URLs before waking deployments. Authorized run hydration
also decrypts after its existing access checks.

A project marker rejects obsolete plaintext preview writers once an encrypted
run exists, plus scope changes and key-version rollback. A service-only
20-row compare-and-swap worker converts and rotates historical preview URLs.
The blind-index key is separate from content keys and remains stable across
content-key rotations, as with invitation email equality indexes. Rotating
that system blind-index key would require a coordinated index rewrite before
new drains could locate existing runs.

The SQL regression checks legacy-writer rejection, equality lookup, the
managed-budget RPC, CAS, key rollback and Realtime absence. A PostgreSQL
dump/restore test loads turns, runs and conversations in independent
child-first batches, recovers two content-key versions and the blind-index
key from cold caches, and rejects a wrong root. The fixture contains two
runs and cannot estimate representative drain latency or key/cache load.
Other run/turn results, branch/PR/runtime/artifact fields and Numo copies,
issue PR/forge and attachment copies, and feedback identities/objects remain
open. Production flags remain disabled; no production migration or deployment
occurred.

## Agent base branch checkpoint

`agent_runs.base_branch` now stores a run-ID-bound format-3 project envelope
in the existing text column. The runtime synchronization trigger copies the
same ciphertext into `agent_runtime_sessions.base_branch` atomically. A
runtime trigger checks that an encrypted copy matches its current run and
rejects direct plaintext edits after project activation. Run creation,
managed-budget creation and guarded stamps encrypt before SQL; authorized
run, issue-panel and inherited-work reads decrypt after their access checks.
Detached runtime sessions use a separate conversation-ID binding. A runtime
copy retains its original run ID after its run is deleted while the
conversation survives, so its ciphertext remains decryptable and rotatable.

The two service-only compare-and-swap workers convert or rotate runs and
detached runtime copies in bounded 20-row batches. A project marker rejects
old plaintext writers, scope changes and key-version rollback. The SQL
regression proves that source and runtime copies lack the branch text and
that older run and runtime writers fail. A PostgreSQL dump/restore test loads
turns, runtime sessions, runs and conversations in separate child-first
batches, revalidates runtime foreign keys, recovers two key versions from
cold caches and rejects a wrong root. Its two-run fixture cannot estimate
staging latency or key/cache load. `branch_name`, `pr_url`, turn outcomes,
delegation results, artifacts and Numo copies, as well as issue PR/forge and
attachment copies and feedback identities/objects, remain open. Production
flags are disabled; no production data was changed.

## Agent work branch and delegated result checkpoints — 24 September 2026

`agent_runs.branch_name` now uses a run-bound project envelope and a
purpose-separated system blind index for equality lookup. Its current runtime
copy carries the same ciphertext; branch artifact refs contain only the blind
index and retain a bound run ID for recovery after run deletion. Detached
runtime and artifact rows use their own stable IDs for encryption. The live
run, PR inheritance, Numo detail, delegation and account-transfer readers
decrypt only after resolving the authorized project. SQL sync writes the
encrypted run value to its copies in the same transaction. A project marker
rejects new plaintext branches and invalid copy writes. Bounded service-only
compare-and-swap passes convert and rotate run, runtime and artifact rows.

`agent_runs.delegation_result` now stores a run-bound ciphertext. The
worker-result event and its turn checkpoint carry an event-bound ciphertext
with clear run, event and project routing IDs. Bounded compare-and-swap
passes cover historical results, events and checkpoints, including a
checkpoint whose event row has been removed. The event pass updates an exact
matching checkpoint in the same transaction. The Numo reader decrypts after
the authorized turn read. The stale-turn recovery routine now resumes
terminal workers through the application repository so SQL does not rebuild
a plaintext worker result from protected run columns. An activated project
rejects plaintext worker payloads and clear sidecars on new writes.

Isolated SQL regressions check copy equivalence, compare-and-swap conflicts,
stale-writer rejection and the Numo view. PostgreSQL dump/restore rehearsals
recover two project-key versions with cold caches, child-first committed
batches and a wrong-root rejection. They do not measure representative search,
latency or key/cache load; those measurements are a prerequisite to production
activation, not to review of this code. Production flags remain disabled and
no production migration or deployment has run.

The agent boundary remains open. In particular, run and turn outcomes/errors,
`agent_runs.pr_url`, non-branch artifact refs and artifact URLs, PR/forge
copies, and the other targets listed above still require coordinated
conversion. Issue attachment links and bytes, feedback identities and
feedback objects also remain plaintext. The code PR must remain a draft until
these conversions and their proofs are complete.

## Agent run and turn summary checkpoint — 24 September 2026

`agent_runs.outcome/error_message` now use run-bound project envelopes in
their existing columns. The turn synchronization trigger copies the same
ciphertext atomically into the latest `agent_turns` row. Earlier turn values
retain their own encrypted values under the same run binding. Archived turns
imported without a live run use a turn-ID binding; the import now stores them
with a nullable `run_id` instead of failing the old non-null constraint.
Authorized run, issue-panel, Numo-detail and account-export readers decrypt
after access checks. The status writer and stalled-preview writer encrypt
before updating a run. A project marker rejects obsolete plaintext run and
turn edits; guarded, bounded compare-and-swap workers convert and rotate both
tables.

The isolated SQL regression checks the source, turn and Numo projection,
old-writer refusal, archived-turn import and stale CAS rejection. A real
PostgreSQL dump/restore loads turns before runs and conversations in separate
committed batches, revalidates foreign keys, recovers two key versions with
cold caches and rejects a wrong root. Representative latency and key/cache
measurements remain a prerequisite to production activation. Other agent
fields and the issue, forge, attachment and feedback boundaries remain open;
production flags remain disabled.

## Agent pull-request URL checkpoint — 24 September 2026

`agent_runs.pr_url` now uses a run-bound project envelope. The SQL runtime
trigger copies that ciphertext into the current pull-request artifact in the
same transaction, and the artifact retains the bound run ID if the run is
deleted. Detached artifacts use their own ID binding. A project marker rejects
obsolete plaintext run and artifact URL writers, key-version rollback and
scope moves. The artifact and run compare-and-swap workers operate in bounded
batches; the artifact pass runs first so a clear copy cannot survive a run
conversion. Authorized run lists, issue panels, Numo work and artifact views,
delegation output and routine history decrypt after their access checks.

The isolated SQL regression checks the run, artifact and Numo copy, old-writer
refusal and CAS. A PostgreSQL dump/restore loads artifacts before runs and
conversations in independent committed batches, revalidates a foreign key,
recovers two project-key versions from cold caches and rejects a wrong root.
This does not convert the separate `pull_requests` table, forge sidecars or
external provider URLs. Those issue-bound copies and the remaining agent
references still require conversion. Production flags remain disabled; no
production migration or deployment occurred.

## Shared pull-request URL checkpoint — 24 September 2026

`pull_requests.url` now uses a system-key envelope bound to the stable PR ID.
The monotonic forge upsert supplies that ID before encryption, checks for an
existing row and retries a concurrent first insert with its established ID.
Repository renames keep the ID and therefore preserve decryption. An activated
global marker rejects obsolete clear URL inserts and updates. A bounded
service-only compare-and-swap pass converts and rotates existing PR URLs.
Authorized PR repositories, review-run context, the project PR tool and agent
list decode after their access checks. Realtime receives ciphertext.

The old SQL PR-to-run state synchronization no longer copies a system-bound
PR cipher into a project-bound run. It keeps the state update transactional.
The application decrypts the current PR URL, binds it separately to each run
and calls a service-only CAS operation that checks the current PR version,
repository link and prior run value. That operation updates the run and its
artifact copy in one transaction. SQL regression checks source, run, artifact
and Numo projection, stale observations, old writers and client privileges.
A PostgreSQL dump/restore loads artifacts and runtime rows before runs and
shared PR rows in independent batches, recovers two system and project key
versions with cold caches, and rejects a wrong root.

This checkpoint does not convert shared PR titles, branch or repository names,
other forge sidecars, issue attachment objects or feedback identities and
objects. Those remain open in MIN-591. Representative search, latency and
key/cache-load measurements are required before production activation, not
before code review. Production flags remain disabled and no production data
migration or deployment has run.

## Shared pull-request title and branch checkpoint — 24 September 2026

`pull_requests.title`, `head_branch` and `base_branch` now use separate
system-key envelopes bound to the stable PR ID and column. The monotonic
upsert encrypts supplied fields before its timestamp-guarded transaction;
the direct title-update path does the same. An activated global marker refuses
new clear values and changed clear values from obsolete writers while leaving
unchanged historical fields readable during a bounded migration. One
service-only compare-and-swap pass converts or rotates all three columns
under a single row lock. Authorized PR lists, review runs, agent lists,
inbox/push hydration, assistant context and project tools decrypt after their
access checks. The Numo history view no longer projects a shared PR title;
its authorized reader resolves the title from the linked run and PR instead.
Realtime carries only stored ciphertext for converted fields.

The SQL regression verifies source and Numo projection, stale CAS and old
writer refusal. The shared PR PostgreSQL restore also recovers title and
branch fields over two system-key versions with cold caches, child-first
independent batches and a wrong-root rejection. Repository names, issue
attachment links and bytes, remaining forge sidecars, feedback identities
and objects are still clear. These and the rest of the remaining-implementation
table must be closed before the global boundary can be declared converted.
Representative search, latency and key/cache-load measures remain a
production-activation prerequisite; no production flag, migration or deploy
was run.

## Pull-request comment edit checkpoint — 24 September 2026

`pr_comment_edits.body` now uses a system-key envelope bound to its stable edit
ID. The forge webhook and Minddy edit paths share the same writer. That writer
decrypts the latest authorized snapshot before deduplicating an echo, assigns
the new ID before encryption and stores only ciphertext after activation. The
authorized history route decrypts after resolving PR access. A global marker
rejects old clear inserts and updates, and a bounded service-only CAS worker
converts or rotates historical bodies.

The isolated SQL regression checks source plaintext absence, CAS and old
writer rejection. The shared PR dump/restore loads edit rows in an independent
batch before their PR and agent rows, recovers two key versions with cold
caches, and rejects a wrong root. Repository names and the other forge,
attachment and feedback surfaces in the remaining-implementation table are
still open. No production flag, data migration or deploy was run.

## Forge relay delivery checkpoint — 24 September 2026

`forge_relay_deliveries.payload` and `last_error` now use separate system-key
envelopes bound to the stable instance, provider and delivery GUID. The enqueue
path encrypts before its idempotent insert. The worker checks the instance is
still active before decrypting and forwarding the payload to that authorized
endpoint. Retry diagnostics are encrypted; the admin reader decrypts them.
Instance revocation marks pending deliveries dead and clears their diagnostic.
An activated global marker rejects obsolete clear inserts and changed clear
updates. A bounded service-only row CAS converts and rotates both columns.

The isolated SQL regression checks the source, duplicate enqueue, stale CAS,
old-writer rejection and RPC privileges. The shared PR PostgreSQL dump/restore
loads deliveries before their parent instances in independent batches, recovers
two system-key versions from a cold cache, and rejects a wrong root key.
Repository names, relay audit and link copies, attachments and feedback remain
open. Representative search, latency and key/cache-load measurements are a
prerequisite to production activation. No production flag, data migration or
deployment was run.

## Forge relay audit copy removal — 24 September 2026

The audit ledger retains action, instance and timestamp, which are sufficient
for mint quotas and incident correlation. Its arbitrary `detail` JSON previously
copied private webhook URLs, instance names and unbounded upstream errors.
Application writers now submit an empty object. A database guard permits only
an empty object or the SQL mint reservation's fixed `{ "state": "reserved" }`
metadata; it rejects older arbitrary detail writers. A bounded service-only
CAS pass removes historical detail without changing quota timestamps. The SQL
regression verifies stale CAS, removal and old-writer refusal. The relay
PostgreSQL restore loads audit rows independently before parent instances.
Audit detail is classified as bounded metadata only under that SQL guard.
Other forge and issue copies remain open.

## Agent artifact reference boundary — 24 September 2026

Branch refs and their runtime copies use the project-bound branch envelope and
stable blind equality token described above. Pull-request artifact refs are
only numeric forge PR identifiers; an additional SQL trigger now rejects
arbitrary text from older writers and preserves the numeric equality key used
by the runtime trigger. Its isolated SQL regression verifies refusal and the
valid numeric path. Artifact URLs remain independently encrypted as described
in the agent PR URL checkpoint.

## Attachment object and metadata checkpoint — 24 September 2026

Private attachment and page-file writes now use opaque paths and server-side
byte encryption when `MINDDY_ATTACHMENT_OBJECT_ENCRYPTION_ENABLED=true` together
with the global content flag. Browser uploads enter through an authenticated
server route. An activated database marker rejects authenticated direct Storage
uploads and SQL references to unregistered objects. Read paths, including AI,
MCP, exports and public page files, decrypt after their existing authorization
checks; expiring application URLs carry an authenticated path and disposition.
Object bytes are stored in independently authenticated chunks. Storage quota
uses the registered object's logical byte count. Legacy named objects move to
opaque paths through a bounded worker; SQL references and a blind path alias
swap atomically, and a per-object attempt queue prevents a failed object from
starving later batches.

`attachments.file_name`, link `url`, `icon_data_url` and `preview_data_url`
(the og:image thumbnail, MIN-742), plus `page_files.file_name`, use row- and
project-bound envelopes when
`MINDDY_ATTACHMENT_METADATA_ENCRYPTION_ENABLED=true`. Direct writers,
imports and exports use the same codec. A bounded CAS worker rotates old values
(`migrate_attachment_metadata_v2`; the 7-argument function remains for the
previously deployed worker),
and SQL guards reject changed clear metadata after activation. SQL regressions
cover old-writer refusal, aliases, queue fairness and CAS. The isolated
PostgreSQL dump/restore loads attachment rows and object registry records before
parents in independent committed batches, recovers two project-key versions
with cold caches and rejects a wrong root key. Its object archive is an
in-memory ciphertext fixture; a representative Storage backup/restore and
latency measurement remain production activation checks. Private project icons
and other file surfaces in the table above remain open. Production flags remain
disabled.

## Feedback identity checkpoint — 24 September 2026

`feedback_users.email`, `name` and `external_id` now have row- and
project-bound envelopes. Purpose-separated version-one blind indexes retain
email and external-ID lookup and uniqueness across content-key rotation.
Pending `feedback_otp_codes.email` uses a separate system-bound envelope and
blind index; protected issuance and claim RPCs retain atomic cooldown, quota,
attempt and consumption behavior, including legacy rows during conversion.
Feedback sessions, team readers, comments and erasure decode only after their
existing access checks. Team search filters decrypted rows in ordered batches.
A bounded CAS worker converts and rotates both tables. The SQL regression
checks source and OTP copies, uniqueness controls, old-writer refusal and RPC
privileges. A local PostgreSQL dump/restore loads feedback children before
parent boards and projects in independent batches, recovers two key versions
from cold caches and rejects the wrong root. This does not close the feedback
or application-wide boundary: private project icons, remaining
SQL and object targets in the table above need conversion. Production flags
remain disabled.

## Recoverable share token checkpoint — 24 September 2026

When `MINDDY_SHARE_TOKEN_ENCRYPTION_ENABLED=true` together with the global
content flag, new `view_shares.token` values use a system-bound, row-authenticated
envelope. A purpose-separated version-one blind index supports public token
lookup without exposing the bearer secret in SQL. Authorized owner dialogs,
public share routes decode at the application
boundary. The guarded view-share RPC retains its row lock and password update
semantics; page publishing creates an opaque row identity before encryption.
Legacy shares remain readable during conversion. A bounded CAS worker rotates
them and records attempts in a fair queue. After activation the trigger rejects
new clear tokens from old RPC and page writers. The isolated SQL regression
verifies the source, CAS and old-writer refusal. The PostgreSQL dump/restore
loads share children in independent transactions before their parent views and
projects, then recovers two key versions with cold caches and rejects a wrong
root. Representative search, latency, key-cache and load measurements remain
checks before production activation, not blockers for code review. Production
flags remain disabled.

## Numo surface destination checkpoint — 24 September 2026

`numo_surface_events.destination` is now encrypted with the actor's user key
and authenticated to the event ID when the surface destination flag and global
content flag are enabled. Reservation creates the event ID before sealing;
idempotent replay and the live projection decode the stored destination through
the same repository. A bounded CAS worker converts and rotates older JSON
destinations. The database rejects new clear JSON once the first ciphertext is
written. The SQL regression checks old-writer refusal and stale CAS. An isolated
PostgreSQL restore loads events before threads and conversations in independent
batches, reads two key versions with cold caches and rejects a wrong root.
Other Numo operation, message and conversation content in the remaining-work
table still needs conversion. No production flag was enabled.

## App configuration value checkpoint — 25 September 2026

The common row codec now seals `app_config.value` with a system content key
bound to its configuration key when both the global content flag and
`MINDDY_APP_CONFIG_ENCRYPTION_ENABLED=true` are enabled. Reads decode through
the configuration repository, including the batched reader. An existing
encrypted row stays encrypted if the write flag is later disabled. Once the
first ciphertext is stored, a database marker rejects new or changed clear
values from obsolete writers. A bounded service-only CAS worker verifies and
rotates historical values while retaining earlier key versions. The SQL
regression checks the source, stale CAS, client privileges and obsolete writer
refusal. The isolated PostgreSQL restore loads ciphertext rows before the
key registry in independent batches, recovers two key versions from cold
caches and rejects the wrong root. This does not close the other credential,
configuration, agent, issue or Numo targets. Production flags remain disabled;
representative latency and cache-load measurements are required before
activation, not code review.

## Feedback merge undo relation checkpoint — 25 September 2026

`feedback_merge_events.payload` previously held free-form JSON even though
the merge and undo logic only needs three sets of UUIDs. New merges now store
an empty payload and record moved votes, deduplicated votes and repointed
chains as typed rows in `feedback_merge_event_links` in the same SQL
transaction. Undo reads those rows under its existing event lock and retains a
legacy JSON path until historical rows are converted. A trigger rejects new
or changed non-empty payloads from older writers. A bounded service-only CAS
worker copies the historical UUIDs to typed rows and clears the JSON; failed
attempts rotate through the queue. The child table has RLS and no client
write privilege. SQL regression verifies merge and undo semantics, source
JSON absence, stale CAS and old-writer refusal. The isolated PostgreSQL
restore loads child links before events and posts in independent committed
batches and revalidates their foreign key. The cleanup worker is gated by
`MINDDY_FEEDBACK_MERGE_PAYLOAD_CLEANUP_ENABLED=true` and the global content
flag; both remain disabled in production. Other issue, forge and feedback
copies remain open.

## Feedback SSO root-key checkpoint — 25 September 2026

`feedback_boards.sso_secret` now uses the project's content key and authenticated
board identity for new writes behind the feedback SSO and global content flags.
The owner and public SSO readers support both new ciphertext and the older
environment-key envelope until migration. The locked protected RPC preserves
only-if-absent initialization, checks the board identity and returns the
current secret on a replay. A bounded CAS worker converts plaintext and old
environment-key envelopes, verifies the replacement and rotates old project
key versions. The SQL regression checks CAS, locked initialization and refusal
of the old writer after activation. An isolated PostgreSQL restore loads board
rows before parents in independent batches, recovers two project-key versions
with cold caches and rejects a wrong root. Keep the old environment secret
available until verification shows every legacy board has migrated. Production
flags remain disabled; other configuration stores remain open.

## Forge mention throttle identity checkpoint — 25 September 2026

`forge_mention_throttle.key` now uses a purpose-separated system blind index
with its search key pinned to version one. The service derives the digest before
the atomic claim; the protected RPC first folds a historical clear counter into
its indexed row under one advisory lock, preserving the current window and
count. A bounded CAS pass converts counters not touched by live claims. Once an
indexed row activates the marker, the database rejects the old clear-key RPC
and direct clear inserts or updates. SQL regression checks count continuity,
CAS, source plaintext absence, client privilege and obsolete-writer refusal.
The PostgreSQL rehearsal restores counters and both blind-index key versions
from independent batches with cold caches and rejects the wrong root. Other
forge repository and identity sidecars remain open. Production flags remain
disabled; representative throughput and key/cache-load measurements are a
prerequisite to production activation, not code review.

## Durable Numo activity checkpoint — 25 September 2026

Non-worker `numo_turn_events.payload` now uses a user-key envelope bound to the
event ID and carries its turn and owner IDs for database validation. The durable
emitter encrypts before the idempotent append RPC; the authorized status reader
decodes after conversation access. Worker event payloads retain their existing
project-bound encryption and checkpoint synchronization. A bounded CAS worker
converts clear historical activity and rotates older user key versions. The
database rejects new clear non-worker payloads after activation. Isolated SQL
regression and PostgreSQL dump/restore check source plaintext absence, old
writer rejection, child-first independent batches, two key versions, cold
caches and a wrong-root rejection. Other Numo message, turn, tool-operation and
conversation fields remain open, including copies of some activity content.
Production flags remain disabled; representative search, latency and key/cache
measurements precede production activation.

## Provider operation resource identity checkpoint — 25 September 2026

`provider_operation_reservations.resource_key` now stores a purpose-separated
system blind index pinned to search-key version one. The protected reservation
RPC checks active legacy and indexed leases under the original actor/resource
lock order, so duplicate suppression and sliding-window quotas continue during
migration. The protected release converts an old active lease in the same
transaction. A bounded service-only CAS pass converts remaining rows without
granting direct table reads to the service role. The database refuses new clear
keys and obsolete clear writers after activation. SQL regression checks quota
and lease continuity, source plaintext absence, CAS, client privileges and old
writer rejection. The PostgreSQL rehearsal restores reservations before their
owner and key registry, checks both blind-index key versions with cold caches
and rejects a wrong root. Production flags remain disabled; other private
forge repository paths still need conversion.

## Agent chain code boundary — 25 September 2026

`agent_chains.pending_event` and `stop_reason` carry only finite routing codes.
The database now validates the exact two-key pending event shape and both code
sets on new or changed values. Arbitrary JSON or text from an obsolete writer
is rejected. A bounded service-only CAS pass clears invalid historical pending
events and replaces invalid stop reasons with the `invalid` code. Valid codes
remain available for the scheduler, report, Realtime and analytics without
project-key decryption. The SQL regression verifies source and old-writer
behavior; an isolated PostgreSQL restore loads chains before issue and project
parents in separate committed batches and validates the references. The cleanup
worker requires `MINDDY_AGENT_CHAIN_CODE_CLEANUP_ENABLED=true` and the global
content flag. Both remain disabled in production. Numo conversation and tool
content remains open.

## Numo turn admission snapshot checkpoint — 25 September 2026

`numo_assistant_turns.intent` retains the admitted automation issue title and
plan across retries. New turns now seal the complete intent under the user's
content key, authenticated to the immutable conversation and request identity.
The ordinary and budgeted admission RPCs store the same opaque JSON wrapper;
claim, checkpoint, stop, retry, routine and automation readers decode it at the
server boundary. A database trigger validates row bindings and key versions,
marks activation on the first encrypted write, and refuses changed clear intent
from older writers. A bounded CAS worker converts and rotates historical rows.
The unit and SQL regressions verify source plaintext absence, binding, stale
CAS and old-writer refusal. The isolated dump/restore loads turns before their
conversation and owner parents, reads two key versions with cold caches and
rejects a wrong root key. Conversation messages, checkpoints and tool results
still have their own plaintext paths, so
the Numo boundary is not closed. Production flags remain disabled.

## Durable Numo automation operation checkpoint — 25 September 2026

`numo_automation_operations.prompt`, `context`, `outcome_summary` and
`outcome_blockers` now have project-key format-3 envelopes bound to the chain,
step and field. The reservation, recovery, chain verdict and outcome tool paths
decode at the server boundary. Outcome idempotence compares decoded values.
The database marks activation on the first encrypted write, validates JSON
envelope identity, rejects changed clear values and lower key versions, and
keeps historical rows writable only until their bounded service-only CAS pass
converts them. The unit and SQL regressions verify the source, field binding,
stale CAS and obsolete writers. An isolated dump/restore loads operations
before chain and conversation parents in independent batches, recovers two key
versions with cold caches and rejects a wrong root key. The worker requires
`MINDDY_NUMO_AUTOMATION_ENCRYPTION_ENABLED=true` and the global content flag;
both remain disabled in production. The reservation now stores only the issue
routing identifier as its conversation title; its CAS migration removes the
historical issue-title prefix from first-step conversations. This checkpoint
does not close the Numo or agent boundary. Conversation error messages,
assistant messages, tool
operations, checkpoints and projections remain open. Representative search,
latency and key/cache-load measurements precede production activation.

## Numo agent-title editor checkpoint — 25 September 2026

The shared Numo conversation edit RPC previously wrote agent conversation
titles into the legacy clear column. The authorized API now resolves the
invoker-visible agent conversation, encrypts an edited title under its project
key, and passes only the envelope and version to the locked RPC. The RPC keeps
its project-access and ownership checks, accepts the protected agent fields,
and lets the existing agent title guard reject an obsolete clear-title edit
after activation. Its assistant branch follows the conversation title
checkpoint below. The
isolated SQL regression verifies the encrypted agent row and Numo projection,
obsolete writer refusal and client privilege. Production flags remain off.

## Assistant conversation title checkpoint — 25 September 2026

`conversations.title` now uses a user-key format-3 envelope authenticated to
the conversation ID. Direct chat, surface, intent, account import and edit
writers encrypt before persistence. Routine and automation reservations use
the stable request ID for the new conversation, so their SQL transactions can
insert a title encrypted beforehand without weakening claim or replay checks.
The invoker history views project ciphertext; authorized history/detail and
account export readers decode after access. A bounded service-only CAS pass
converts historical titles and rotates old key versions. The activation guard
refuses changed clear titles and lower versions. Unit and SQL regressions test
source, view, both SQL reservation writers, stale CAS and old-writer refusal.
The isolated dump/restore loads conversation identities and conversations in
independent child-first batches, recovers two user-key versions with cold
caches and rejects a wrong root. The worker requires
`MINDDY_NUMO_CONVERSATION_TITLE_ENCRYPTION_ENABLED=true` and the global content
flag, both off in production. Conversation error messages, assistant messages,
turn outcomes and checkpoints remain open; this is not a global Numo closure.

## Durable Numo user-message checkpoint — 25 September 2026

The ordinary and budgeted Numo admission RPCs now persist the user message
under a predetermined message ID. The user's prompt, context and metadata are
sealed together under a user-key format-3 envelope bound to that ID. The SQL
transaction still admits the turn, message and conversation status atomically;
repeated request IDs reuse the original turn and message. The `numo_messages`
view projects only the ciphertext and cleared context/metadata. Authorized
history, execution, attachment, account import and export paths decode after
access checks. Worker-parent messages keep their separate project-key boundary.

The activation marker rejects obsolete direct user-message inserts and clears
after the first protected write. A service-only 30-row compare-and-swap worker
verifies historical conversion and rotates old key versions. The ordinary and
budgeted admission regression checks source, projection, idempotence, CAS and
old-writer rejection. A real PostgreSQL dump/restore loads messages before
turns, conversations and owner rows in separate transactions, validates their
foreign keys, reads two user-key versions with cold caches and rejects a wrong
root. `MINDDY_NUMO_USER_MESSAGE_ENCRYPTION_ENABLED` and the global content flag
remain off in production. Assistant/tool messages, turn checkpoints, tool
operations, outcomes and conversation errors still contain plaintext paths;
the Numo and global boundaries remain open. Representative search, latency,
key/cache and load measurements remain checks before production activation.

## Durable Numo final-answer checkpoint — 25 September 2026

Final `assistant_messages` rows now seal answer content, reasoning metadata,
context and legacy tool identity under a user key bound to the message ID.
`numo_assistant_turns.outcome` uses a separate turn-bound envelope. The
`numo_messages` and `numo_turns` views expose only ciphertext and cleared
message metadata; authorized history, turn execution, surface projection and
account export readers restore the logical values after access checks. Account
import encrypts standalone assistant answers. A saved answer can still recover
a turn after a crash before checkpointing, and a concurrent duplicate insert
reloads the original answer ID.

The activation marker rejects old clear final-message and outcome writers.
Service-only bounded migration locks each turn and its final message, checks
their prior values and converts both in one SQL transaction; standalone
answers use the same compare-and-swap RPC without a turn. The SQL regression
checks source and Numo views, obsolete writers, stale CAS and copy clearing.
PostgreSQL recovery loads messages and turns before their owners in independent
batches, validates foreign keys, reads two user-key versions with cold caches
and rejects a wrong root. The new flag is off in production. Tool-call and
tool-result messages, checkpoints, tool operations, errors and routine copies
remain open; this is not a global Numo or agent boundary closure.

## Durable Numo error-copy checkpoint — 25 September 2026

Turn errors, conversation errors and routine occurrence failures now use
separate user-key format-3 envelopes bound to each row. The turn checkpoint
RPC writes its turn and conversation copies in one transaction; the routine
failure RPC does the same for an occurrence and its conversation. The SQL
recovery functions retain their status signals without persisting fixed clear
error text. Invoker views project ciphertext. Authorized conversation,
status, routine and turn readers decode after access checks. A service-only
bounded CAS worker migrates and rotates each source with its conversation
copy; an activation marker rejects changed clear errors and obsolete writers.

The SQL regression checks all three source tables, Numo projections, stale
CAS, old-writer refusal and RPC grants. Isolated PostgreSQL recovery restores
child rows before their parents in separate batches, decrypts two key versions
from cold caches and rejects a wrong root key. The global content flag and
`MINDDY_NUMO_ERROR_ENCRYPTION_ENABLED` remain disabled in production.
Search, latency, key-cache and load measurements remain checks before
production activation, not blockers to review of the code PR.

## Durable Numo tool content checkpoint — 25 September 2026

Assistant tool-call rounds, tool-result messages, model/tools checkpoints and
the arguments, result and model result of the replay ledger now use separate
user-key format-3 envelopes. Assistant rounds and their checkpoint are inserted
atomically. The ledger compares a stable purpose-separated argument digest so
randomized ciphertext does not break idempotent claims. The worker run ID is
retained as a typed routing reference; obsolete JSON readers and writers are
rejected by activated SQL guards. Authorized conversation, routine, export,
surface and replay readers decode after ownership checks. A bounded CAS worker
rotates message/checkpoint pairs and ledger rows. The message and operation
regression verifies source and projection storage, old-writer refusal, grants
and replay behavior. Isolated PostgreSQL recovery loads operation and message
children before turns, conversations and users in separate batches, checks two
key versions with cold caches and rejects a wrong root key.

`MINDDY_NUMO_TOOL_CONTENT_ENCRYPTION_ENABLED` remains disabled in production.
Representative search, latency, key-cache and load checks remain pre-activation
controls, not blockers to review of the code PR.

## Recoverable forge repository identity checkpoint — 25 September 2026

Private GitHub and GitLab repository names now use a stable, purpose-separated
system blind-index token in SQL equality keys. A service-only registry retains
the original spelling in a format-3 system-key envelope bound to provider and
token. Link owner/name duplicates are cleared; aliases, PR keys and sync stamps,
PR comment history, relay mirrors and relay claims use the same token within
their own database. Authorized readers recover the name after their project,
PR or verified forge-event access check. Clear names sent to GitHub, GitLab or
an authorized relay remain external transmissions, not durable Minddy copies.

The link, webhook, agent, notification, AI, relay and PR paths use the token for
database lookup. Protected repository rename moves links, PRs, comment edits
and stale sync state in one SQL transaction, preserving duplicate-PR attachment
behavior. The service-only 30-row worker compares each old row before writing,
registers aliases, and rotates registry envelopes without changing tokens.
Activation refuses a clear or unregistered name anywhere in the six source
and copy tables. Once activated, table guards reject older direct and RPC
writers. The SQL regression proves source/copy and PR-join storage, CAS,
rename and obsolete-writer rejection. Real PostgreSQL recovery restores child
copies before links and the registry in independent batches, decrypts two key
versions from cold caches and rejects a wrong root.

`MINDDY_FORGE_REPOSITORY_NAME_ENCRYPTION_ENABLED` and the global content flag
remain disabled in production. Other forge fields and the global MIN-591
boundary remain open. Representative search, latency, key-cache and load
measurements are checks before production activation, not code PR blockers.

## Forge default-branch checkpoint — 25 September 2026

`project_git_links.default_branch` now uses a format-3 project-key envelope
bound to the stable project ID. The authorized link and clone repositories
decrypt it before using a branch at the forge or copying it into an agent
launch. The agent run and runtime copies retain their separate protected
branch bindings. New binding writes encrypt under an opt-in flag; a global
activation marker rejects old clear updates and inserts after all rows have
passed verification. A 30-row compare-and-swap worker verifies and rotates
historical values without changing the repository link identity.

The SQL regression proves the source, projection, stale-CAS rejection, old
writer refusal and service-only migration grant. A real PostgreSQL restore
loads the link children before their projects and connection in independent
batches, decrypts two key versions with cold caches and rejects a wrong root.
`MINDDY_FORGE_DEFAULT_BRANCH_ENCRYPTION_ENABLED` remains off in production.
Legacy forge webhook credentials and other global MIN-591 sources remain open.

## Private project icon checkpoint — 25 September 2026

`projects.icon_url` becomes a local authorization-gated route and
`icon_storage_path` is an opaque immutable object path. Icon bytes and MIME
metadata use the project-key object codec. New writes upload and verify a
ciphertext object, register it, then compare-and-swap the project reference;
the prior object is removed after the swap. Account import re-encrypts transfer
bytes, and an owner-authorized export deliberately transmits clear bytes to
that external recipient. Current members can read the route. Enabled feedback
boards and public, unlocked shares can use their existing capability tokens;
password-protected share pages show the generated orb instead of widening their
path-scoped unlock cookie. A signed-in user with a pending, unexpired
invitation to the project can read the route too, so the inbox shows the icon
before they join (MIN-1066). Invitation emails go to people who may have no
account: the server decrypts the icon and sends it as an inline `cid:` PNG
attachment, so no public URL is created; the orb remains the fallback when the
bytes cannot be read.

The bounded worker converts historic objects or guarded external icon URLs,
rotates old key versions and removes orphaned clear objects. Activation refuses
any unverified project reference or unregistered Storage object, then makes the
bucket private in the same database transaction. Storage RLS bars
authenticated direct object reads and writes; a storage trigger rejects old
service-role object paths after activation. The bucket reconciliation script preserves
public access only until that activation marker exists. SQL and route tests
prove the source, old-writer rejection, capability checks and private bucket
switch; a PostgreSQL dump/restore test loads child references in independent
batches and verifies two key versions from cold caches and wrong-root rejection.
`MINDDY_PROJECT_ICON_ENCRYPTION_ENABLED` remains disabled in production. The
global MIN-591 boundary remains open; representative search, latency, key-cache
and load measurements are required before production activation, not for code
review of this PR.

## Project and personal board view checkpoint — 25 September 2026

`views.name`, `filters` and `display` use one row-bound format-3 envelope with
the project key for project views and the user key for global personal views.
Creation, baseline seeding, revision-guarded edits and account transfer use the
same codec. Authorized list, Numo tool, owner export, shared-view and feedback
navigation readers decode only after their existing access or capability gate.
The generic Realtime payload and SQL share join now contain ciphertext and
null protected columns. Share tokens are decoded independently after the
public-tab visibility check.

The 30-row worker verifies and rotates legacy and old-key rows with a
content-revision compare-and-swap. Activation requires every row to be checked
and rejects subsequent clear inserts, edits and owner changes. The SQL
regression verifies source and share projection clearing, a stale revision and
old-writer rejection. PostgreSQL recovery restores share children before views
and their owners in independent batches, reads two key versions from cold
caches and rejects a wrong root key. `MINDDY_VIEW_CONTENT_ENCRYPTION_ENABLED`
remains disabled in production. The global MIN-591 boundary remains open.

## Personal saved-view bookmark checkpoint — 25 September 2026

Retired since MIN-725: migration `20270109200068` dropped these bookmarks; this
checkpoint is historical evidence.

`saved_views.name` and `href` use one user-key format-3 envelope. Name equality
uses a purpose-separated user blind-index key pinned to version one, so content
rotation cannot change uniqueness or resave behavior. Authenticated RLS reads
establish ownership before decoding; account export sends clear values only to
the authorized owner, while account import re-encrypts them under the target
user. Legacy bookmarks retain their equality path until the bounded 30-row
CAS worker verifies and converts them. Activation requires a checked encrypted
row for every bookmark; table guards then refuse clear inserts, edits, owner
changes and key downgrades.

The SQL regression checks source clearing, protected uniqueness, stale CAS,
service-only activation and obsolete-writer refusal. A PostgreSQL restore loads
bookmarks before the user in independent batches, decodes two content-key
versions and the stable index from cold caches, and rejects a wrong root key.
`MINDDY_SAVED_VIEW_ENCRYPTION_ENABLED` stays off in production. Other MIN-591
targets remain open; representative search, latency, key-cache and load checks
are required before production activation, not code-review blockers.

## Agent routine instruction checkpoint — 25 September 2026

`agent_routines.title`, `prompt`, `prompt_mentions` and the optional
`base_branch` use a project-key format-3 envelope bound to the routine ID.
The `last_error` field contains only one of the documented bounded error codes;
historic free-form errors become `launchFailed` during conversion. Owner
creation and revision-guarded edits, due scans, occurrence recovery and account
transfer use the same codec. Member or owner access is checked before full
routine reads; authenticated app-tab labels, owner trash, inbox and push
notification readers decrypt only the title after their existing gates.
Realtime and SQL occurrence references retain IDs and ciphertext, not a clear
instruction copy. An encrypted routine occurrence refuses to start until the
existing Numo conversation-title, user-message, intent, event, tool, final and
error copy paths are also protected; the rollout activates these converted
paths together so the prompt cannot be copied into a legacy clear turn.

The 30-row worker verifies source content and rotates old keys under a
content-revision compare-and-swap. Activation checks every row and thereafter
rejects clear inserts, updates, scope changes, key downgrades and free-form
error text. SQL regression checks the source, stale CAS, metadata-only status
updates and old-writer refusal. PostgreSQL recovery loads routine children
before projects and users in independent batches, reads two key versions from
cold caches and rejects a wrong root key. The production flag
`MINDDY_AGENT_ROUTINE_ENCRYPTION_ENABLED` remains off; the wider MIN-591
boundary remains open.

## Project identity and configuration checkpoint — 25 September 2026

`projects.name`, `automations` and `smart_assign_rules` use a row-bound project
key envelope. The project acronym remains a routing identifier. An icon URL is
permitted as metadata only after the private object conversion has replaced it
with the local versioned route; an external icon URL blocks content activation.
Project creation, owner-only revision-guarded content edits and account import
encrypt complete rows. Account export restores only authorized plain fields.
Membership and owner checks precede decryption. Public board and share
capabilities, invitation tokens, agent and Numo context, MCP, webhook delivery,
statistics, billing and trash hydrate the name through their existing access
gate. The statistics RPCs return no source name and the application hydrates
authorized labels after receiving identifiers.

The 30-row worker verifies legacy or old-key content and advances it with a
content-revision compare-and-swap. SQL activation requires the private project
icon marker and checked encrypted rows; the guard rejects clear inserts,
updates, scope changes, key downgrades and external icon references. The SQL
regression checks source/member projections, stale CAS and old writers.
PostgreSQL recovery restores member children before projects and users in
independent batches, verifies two key versions from cold caches and rejects a
wrong root key. `MINDDY_PROJECT_CONTENT_ENCRYPTION_ENABLED` remains disabled
in production. Pages and other global MIN-591 targets remain open. Search,
latency, key-cache and load measurements are pre-activation checks, not code PR
blockers.

## Page content and database-cell checkpoint — 26 September 2026

Page titles, icons, bodies, database schemas, title-column names and entry
values now use one project-bound row envelope. Page history and file metadata
retain their earlier independent encryption. Authorized page, AI/MCP, export,
Numo and public-share readers decode after their access gate. Public branch
reads scan only page IDs and parent IDs across the project before fetching
content for the branch; unrelated pages are never decrypted for that share.
Search reads RLS-visible pages in batches and ranks the decoded content in the
application. The stored search text and generated vector clear with the source.
Realtime carries invalidation metadata without content or ciphertext.

Page edits, duplicate trees, database schema/value changes and archive imports
write ciphertext. The database batch checks parent and child revisions while
holding locks and updates deleted entries alongside a changed schema, so
restoration cannot revive stale cells. Imports keep request replay atomic. The
permanent-delete foreign keys now cascade through encrypted page trees instead
of detaching populated entries. A 30-row worker verifies legacy conversion and
rotates old envelopes under a content-revision compare-and-swap. Activation
requires checked encrypted rows and rejects obsolete plaintext writers.

The isolated SQL regression covers sources, search and Realtime projections,
atomic database edits/import, idempotence, trashed entries, purge and old-writer
rejection. A real PostgreSQL dump/restore loads encrypted children before
parents, projects and users in separate batches, verifies two key versions from
cold caches and rejects an incorrect root key. The page flag and global content
flag remain disabled in production. Representative search, latency, key-cache
and load measurements remain controls before production activation, not code
PR blockers. Other MIN-591 targets remain open.

## BYOK credential checkpoint — 26 September 2026

`user_ai_keys.key_encrypted`, `base_url` and `feature_models` now move together
into a row-bound user-key envelope. Capability assignments and per-call-type
provider routes (`user_ai_usage_routes`, MIN-826) retain only opaque
credential IDs. Account settings decode only after the owner check and return
an explicit safe projection without the credential. Agent resolution uses the
same codec; account export includes the endpoint but never the secret.

Protected save and preference RPCs preserve assignment atomicity and use the
content revision as a compare-and-swap token. A 30-row maintenance pass
verifies legacy credentials, migrates or rotates them and records conflicts.
Failed attempts advance an independent queue timestamp without marking the row
verified, so an unreadable credential cannot starve later rows or activate the
gate.
Activation requires checked sealed rows; SQL rejects clear inserts, updates,
scope changes and obsolete writers. The regression covers source and old RPC
rejection. PostgreSQL recovery loads assignments before credentials and users
in separate batches, reads two key versions with cold caches and rejects an
incorrect root key. `MINDDY_USER_AI_KEY_ENCRYPTION_ENABLED` and the global
content flag remain off in production. Other legacy credential stores and the
remaining MIN-591 boundaries are still open.

## Forge relay instance checkpoint — 26 September 2026

`forge_relay_instances.name`, `webhook_url` and
`webhook_secret_encrypted` now move together into a system-key envelope bound
to the instance ID. Admin listing returns only the decoded name and bounded
status metadata. Authenticated relay registration and webhook-secret rotation
write the complete envelope; fan-out decodes the destination and secret only
after selecting an active instance and revalidates the external HTTPS target
on every delivery. Revocation clears the destination and secret while
preserving the protected name and invalidating pending deliveries. The
instance-generated secret signs payloads sent to the registered external relay
endpoint; the secret itself is not sent with those deliveries. Registration
uses the existing authenticated relay protocol.

A 20-row CAS worker migrates legacy environment-key secrets and rotates old
system keys. Failed attempts advance a separate queue timestamp without
marking a row verified. Activation requires checked sealed rows and rejects
old clear registration or webhook writers. The isolated SQL regression covers
the source, old writers and metadata updates. A real PostgreSQL restore loads
installation children before parent instances in independent batches, reads
two system-key versions with cold caches and rejects a wrong root key. The
rehearsal also exposed a table-specific ownership trigger that referenced
`provider` on installation rows; the migration fixes its branch structure.
The relay flag and global content flag remain off in production. Other forge
credentials, sidecars and global MIN-591 targets remain open.

## GitLab relay hook mirror checkpoint — 26 September 2026

`forge_relay_link_mirror.webhook_secret_encrypted` had no reader: GitLab hook
authentication already uses a purpose-separated keyed digest before parsing
the request body. The mirror writer now persists only that digest, and the SQL
migration drops the recoverable secret column, removing existing copies and
making obsolete writers fail. The route regression proves valid hooks still
authenticate and no secret copy is retained; the isolated SQL regression
checks the absent column and old-writer refusal. The shared hook source is
covered by the next checkpoint; other forge credentials remain open.

## Project repository webhook secret checkpoint — 26 September 2026

`project_git_links.webhook_secret_encrypted` now uses a format-3 system-key
envelope authenticated to the provider and stable external repository ID.
The physical GitLab hook is shared by every linked project, so that binding
allows one encrypted value to be copied atomically to all links while rejecting
transplantation to another repository. The repository access path decrypts
legacy or new values before returning the candidate to the webhook verifier;
the verifier still treats a corrupt stored secret as invalid and never falls
back to the global migration credential after a dedicated secret exists.
Creation, retry, cross-project copy and rotation use the same repository
codec. The hook secret is intentionally transmitted to GitLab when an
authorized maintainer creates or rotates the physical hook.

A bounded 30-row worker verifies and migrates legacy environment-key values
or rotates old system-key envelopes using exact-ciphertext compare-and-swap.
Failed rows advance an independent attempt timestamp without being marked
verified. The activation marker requires checked format-3 secrets; SQL rejects
legacy initialization, key downgrade, secret clearing and repository identity
changes for a sealed row. The SQL regression covers old writers and unrelated
metadata updates. A PostgreSQL dump/restore loads links before their
connection, project and user parents in separate committed batches, recovers
two key versions from cold caches and rejects an incorrect root key. Both
encryption flags remain off in production. Other forge credentials and global
MIN-591 targets remain open.

## Self-hosted forge relay provisioning checkpoint — 26 September 2026

The singleton `forge_relay_provisioning` now stores its relay URL, private
Ed25519 signing key and webhook HMAC secret in one system-key envelope. Its
stable singleton binding prevents transplanting the ciphertext into another
table or scope. The instance ID remains a routing identifier; only the public
signing key is sent to the control plane. The webhook secret is sent to that
authorized control plane when registering the fan-out endpoint. A protected
read populates the local process cache, and an unreadable row fails closed.

Registration verifies that the current system key can be loaded before the
external control-plane call. A bounded revision-CAS maintenance pass migrates
the legacy environment-key row and rotates historical data keys. Activation
requires a checked format-3 row; SQL rejects old clear upserts and key
downgrades after activation. The isolated SQL regression covers source fields,
obsolete writers and metadata updates. A real PostgreSQL dump/restore reads
the current and historical key versions from a cold cache and rejects a wrong
root. `MINDDY_RELAY_PROVISIONING_ENCRYPTION_ENABLED` and the global content
flag remain off in production. Persistent OAuth credential stores remain open.

## Brokered forge OAuth delivery checkpoint — 26 September 2026

`forge_relay_user_deliveries` now seals each access/refresh token pair in one
system-key row envelope bound to both the delivery ID and destination relay
instance ID. GitHub and GitLab callbacks share the protected writer. The
consumer queries by the authenticated instance and delivery ID before
decrypting, then preserves its delivered status and idempotent retry contract.
Returning the token pair over the signed relay channel to that authorized
instance is an intentional external transmission. Cloud retains the sealed
transient row only until its existing housekeeping deadline.

A bounded 30-row revision-CAS worker migrates old environment-key tokens and
rotates historical data keys. Activation requires checked format-3 rows;
SQL rejects old inserts, downgrade updates and instance moves after sealing.
The isolated SQL regression checks source fields, obsolete writers and status
updates. A PostgreSQL dump/restore loads delivery children before relay
instances in separate committed batches, recovers two key versions with cold
caches and rejects the wrong root. `MINDDY_RELAY_USER_DELIVERY_ENCRYPTION_ENABLED`
and the global content flag remain off in production. Persistent user OAuth
credentials are covered by the next checkpoint.

## Persistent forge OAuth grant checkpoint — 26 September 2026

`git_connections` and `git_user_identities` now seal access and refresh tokens
together under the owning user's data key. The authenticated context binds
the connection to the user, provider and provider account, and binds an
identity to its user and provider. GitHub installation connections that carry
no OAuth token remain metadata-only. GitLab's atomic connection upsert now
accepts a complete sealed pair while preserving the existing row ID and
per-user account conflict lock. Reauthorization preserves protected rows even if a write
flag is later disabled.

The cross-instance refresh claim compares the sealed pair when present, so
two workers cannot use the same rotating provider refresh token. A losing
worker rereads the successor pair; the winner persists both tokens and
releases the claim in one guarded update. Local and managed-relay refresh
paths retain their provider-specific routing. Sending a refresh token to the
authorized GitHub, GitLab or relay provider is an intentional external
transmission. Public settings and account projections continue to omit the
tokens.

Two bounded 25-row revision-CAS workers migrate legacy environment-key pairs
and rotate historical user keys. Activation requires checked format-3 rows in
both tables. SQL refuses old clear RPCs and direct identity writers, scope
moves and key downgrades. The local SQL regression covers the source, both
writers and the protected claim; a PostgreSQL dump/restore loads both child
tables before users in independent batches, reads two key versions with cold
caches and rejects a wrong root. `MINDDY_FORGE_OAUTH_TOKEN_ENCRYPTION_ENABLED`
and the global content flag remain off in production. Other open MIN-591
targets still require conversion.

## Personal MCP connection checkpoint — 26 September 2026

`user_mcp_connections` now seals the endpoint, display name, bearer token,
custom headers and OAuth client/discovery/token state in one user-key row
envelope. Its primary key and owner form the authenticated context. Authorized
account and Numo setup paths merge complete content before a revision-checked
write; lists and tools decrypt only after filtering by the owner. OAuth leases
still serialize refreshes, and the leased writer checks the content revision
before each save. New protected writes no longer need the legacy environment
secret. Sending credentials to the configured MCP endpoint or OAuth provider
is the authorized external transmission.

`user_mcp_oauth_attempts` seals the endpoint snapshot and PKCE/discovery
payload under its user and single-use state. The callback consumes the state
atomically, decrypts after the owner check, compares the endpoint with the
current connection, and claims a revision-checked OAuth lease before exchange.
Bounded 25-row CAS workers migrate legacy environment-key values and rotate
historical user keys in both tables. Activation requires checked format-3
envelopes and SQL refuses old clear writers and scope moves. The isolated SQL
regression checks source columns, obsolete inserts/updates and metadata edits.
A PostgreSQL dump/restore loads OAuth attempts before connections and users in
independent batches, recovers two key versions from cold caches and rejects a
wrong root. `MINDDY_MCP_CONTENT_ENCRYPTION_ENABLED` and the global flag remain
off in production. Representative search, latency and key/cache load
measurements remain a check before production activation; they do not block
review of the code PR. Other MIN-591 targets remain open.

## Personal agent branch namespace checkpoint — 26 September 2026

`user_agent_preferences.branch_prefix` now uses a format-3 user-key field
envelope bound to the preference owner. Account settings, the agent-preference
API, worker launch and account transfer read through the same decoder. The
protected service RPC merges partial model, sandbox and namespace changes
under the row's conflict lock, preserving a previously saved namespace when a
different control changes only sandbox settings. A new row receives an
encrypted default namespace; no clear default is written after activation.

A bounded 25-row worker migrates old prefixes and rotates historical user
keys using exact-value compare-and-swap. Activation requires every row to
carry a checked format-3 envelope. SQL rejects old clear inserts and updates,
scope changes and key downgrades. The isolated SQL regression covers the source,
obsolete writers and partial updates. A real PostgreSQL dump/restore loads
preference children before users in independent batches, recovers two key
versions with cold caches and rejects the wrong root. The dedicated and global
encryption flags remain off in production. Other MIN-591 targets remain open.

## Personal application tab checkpoint — 26 September 2026

`app_tabs.href` and `custom_name` now use format-3 user-key field envelopes
bound to the tab ID, owner and column. Create and ensure preassign the tab ID
and send a sealed Home destination to the serialized owner RPC. Update, move,
conflict and list responses decrypt only after checking the row owner. Realtime
continues to broadcast an ID-only invalidation. There is no account transfer
copy of these session tabs.

A bounded 25-row worker migrates and rotates both fields together under an
exact-value and revision compare-and-swap. Activation checks every source row;
SQL then refuses direct plaintext writes and older create/update RPCs, scope
moves and key downgrades. The SQL regression covers the source and both RPC
directions. A PostgreSQL dump/restore loads tabs before users and keys in
independent batches, reads two key versions from cold caches and rejects a
wrong root. `MINDDY_APP_TABS_ENCRYPTION_ENABLED` and the global content flag
remain off in production. Representative search, latency and key/cache load
measurements remain a pre-activation check, not a code PR blocker. Other
MIN-591 targets remain open.

## Shadow decision evaluation checkpoint — 26 September 2026

`ai_decision_evaluations` now has a stable primary key for authenticated
envelope binding. The background writer seals the subject identity and both
answer maps together under the system content key. The weekly admin view uses
only bounded quality metrics and an explicit replay-success bit, so an
encrypted `llm_answers` null does not turn every replay into a failure.
Existing legacy rows retain their previous aggregate meaning during migration.

A bounded 25-row worker decrypts, verifies and rotates complete rows under a
content-revision compare-and-swap. Activation requires a checked format-3
envelope on every row, and SQL rejects old clear inserts and updates after
activation. The isolated SQL regression checks the source, weekly view and
old-writer refusal. A PostgreSQL dump/restore loads evaluation rows before
their historical keys in independent batches, reads two key versions with
cold caches and rejects a wrong root. The dedicated and global flags stay off
in production. Other MIN-591 targets remain open.

## Stripe webhook payload removal checkpoint — 26 September 2026

The verified Stripe event body is processed in memory; the durable
`stripe_webhook_events` reservation now stores only the event ID, type, mode,
created time and processing state needed for idempotence. No replay path reads
the old JSON payload. A bounded 100-row scrub clears historical bodies while
preserving the reservation and processed marker. Activation waits for every
payload to be null, then SQL refuses old writers that insert or restore JSON.
The existing retention pass remains safe and becomes a no-op after scrubbing.

The SQL regression tests source removal, old-writer refusal and preserved
deduplication state. Webhook replay tests check that new reservations omit the
body; an isolated PostgreSQL dump/restore confirms that a scrubbed event body
does not reappear. No key rotation is needed for a value that is removed.
`MINDDY_STRIPE_WEBHOOK_PAYLOAD_SCRUB_ENABLED` and the global content flag stay
off in production. Other MIN-591 targets remain open.

## Billing identity checkpoint — 26 September 2026

`billing_accounts.email` and `admin_override_note` now store format-3
user-key envelopes bound to the account owner and individual column. The
checkout and admin writers seal values; owner billing reads, the Stripe RPC
result and account export decode them. Realtime continues to publish only a
plan invalidation key. A service-only SQL patch RPC preserves absent columns
atomically when Stripe and admin updates race. The existing Stripe event RPC
keeps its event watermark and does not rewrite either identity field.

A bounded 25-row worker verifies and rotates both fields under one account
revision comparison. Activation requires checked envelopes for all non-null
values and the SQL trigger then rejects old clear writers. The SQL regression
tests source removal, both RPCs, access control and old-writer refusal. An
isolated PostgreSQL dump/restore loads child billing rows before users and
historical keys in separate batches, reads two key versions through cold
caches and rejects a wrong root. The dedicated and global flags remain off in
production. Representative search, latency and key-cache load measurements
remain checks before production activation, not blockers for the code PR.
Other MIN-591 targets remain open.

## Dynamic OAuth client and code checkpoint — 27 September 2026

`oauth_clients` now seals the registered name, redirect list and optional URLs
in a format-3 system-key envelope bound to the client ID. Registration stores
no clear duplicate; consent and the connected-app grant list decrypt through
the client repository. `oauth_authorization_codes` seals the redirect and
resource under a user key bound to the code hash. Exchange and proven-replay
checks decrypt before comparing the redirect, then preserve single-use
atomicity through an exact-ciphertext conditional claim.

Separate 25-row CAS workers migrate and rotate both tables. Service-only
activation requires checked sealed rows. SQL rejects legacy clear writers,
identity moves and key rollback after activation. Isolated SQL regressions,
codec and exchange tests pass. A PostgreSQL dump/restore loads code children
before grant, client and user parents in independent batches, validates the
restored foreign keys, reads two user-key versions from cold caches and rejects
the wrong root. Client recovery also reads two system-key versions. Production
flags remain disabled, and no production migration or deployment occurred.
The API-key actor label copied from the OAuth client now uses a user-key
envelope bound to its stable actor ID. Grant creation seals the name and agent
before insert; event attribution, connected-app lists and account export
decode after their existing authorization checks. A third 25-row CAS worker
rotates historical labels, and checked activation rejects old clear actor
writers and owner moves. The SQL regression, codec and actor tests pass; the
child-first code/grant restore also verifies two historical actor-key versions.
Integration metadata and push subscriptions were separate remaining families.

## Project integration checkpoint — 27 September 2026

`integrations.name` and `webhook_url` now use project-key field envelopes bound
to the integration ID. Integration creation and webhook updates seal values
before their database writes; webhook updates compare the previous stored URL
to prevent a stale actor decision. Board filters, event attribution, MCP and
assistant projections, integration authentication and outbound webhook delivery
decode within their existing access boundaries. A 25-row CAS worker rotates
both fields together. Verified service-only activation and a SQL trigger reject
old clear writers and scope moves. The isolated SQL regression, codec test and
targeted integration, event and SSRF tests pass. A child-first PostgreSQL
dump/restore in separate batches reads two historical project-key versions
with cold caches and rejects the wrong root. Production flags remain off.
Push subscriptions and final repository-wide verification remained open at
this checkpoint.

## Push subscription checkpoint — 27 September 2026

Push endpoint, Web Push keys, native installation identity, device label and
user agent now move into a user-key envelope. Stable purpose-separated blind
indexes preserve global endpoint equality and owner-scoped native installation
lookup. An authenticated route uses the service client with an explicit owner
filter; the migration revokes direct authenticated table access. A service-only
transactional registration RPC handles refresh, account transfer and endpoint
rotation. Delivery decrypts only for the selected owner, while settings and
account export project only the fields they need. A 25-row exact-revision CAS
worker rotates historical rows. Verified activation and SQL guards reject old
clear writers. The isolated SQL regression covers web/native registration,
account transfer, rotation, access and old-writer refusal. Codec and route
tests and child-first mixed-key PostgreSQL restore pass, including cold caches
and wrong-root rejection. Flags remain off; no production data was migrated.

## MIN-591 security review follow-up — 27 September 2026

The follow-up SQL migration rejects non-`READ COMMITTED` transactions in
encryption guards and activation functions. Row writers, content-key creation,
direct marker writes and activation scans now share transaction locks. The
isolated two-session regression first reproduces stale-snapshot clear commits
and the Feedback race, then checks both commit orders, paused flags, old writers
and edits after `NULL`. The trigger inventory covers every currently protected
table family; a future protected table must be added to the same review.

Project deletion collects current PR IDs and historical alias IDs before the
repository cascade. It removes legacy Storage paths when the last linked
project is deleted, retains paths belonging to surviving projects, and exposes
unowned historical paths to bounded cleanup. The route and deletion tests use
simulated Storage bytes, while SQL tests use isolated PostgreSQL metadata.
They do not prove a backup and restore of the real Storage service.

Numo conversion workers now order by a separate attempt timestamp. Exact-row
CAS updates record failed attempts without claiming successful verification;
unverified rows still block activation. Historical clear comment messages in
the effective Realtime partition are purged, and old content broadcasts are
refused. Backups, external Realtime sinks and retention exports require a
separate inventory and cleanup under the deployment plan. Agent live stream
and diff writes fail with 503 if the root key, snapshot schema or RPC is
unavailable; deployment must install the schema and a valid root key on every
live writer before enabling this path.

These are isolated code proofs. The draft PR and MIN-591 remain open. A real
Storage-service restore, retention inventory, deployment sequencing and
representative staging search, latency, key-cache and load measurements remain
checks before activation. No production migration, flag change or deployment
is part of this follow-up.

## MIN-591 six-defect correction — 27 September 2026

> Retired since MIN-721: server Agent sandboxes and the self-hosted runner were
> removed. This checkpoint is kept as historical evidence; the retirement
> procedure for leftover copies is in
> [agent-ephemeral-storage.md](agent-ephemeral-storage.md).

Server Agent sandboxes now discard their filesystem when stopped. Vercel uses a
new run-name namespace without persistent snapshots or configured warm snapshots;
each resumed session rebuilds from the pushed branch and encrypted journal.
Self-hosted Docker keeps the checkout, OpenCode SQLite/WAL, logs and tool output
on tmpfs, disables Docker logs, and removes stopped containers and legacy
volumes. The one-shot job file is unlinked after reading. Account erasure uses a
service-only SQL fence before paged run enumeration and deletes both sandbox
name generations. Project trash and purge remove sandboxes before completion.
The [Agent storage runbook](agent-ephemeral-storage.md) records the historical
snapshot, volume, endpoint and provider telemetry cleanup still required.

Forge, Numo and adjacent Agent error logs now use controlled outcomes, SQL
codes and opaque identifiers instead of provider bodies or arbitrary exception
messages. Sentinel tests exercise provider failures, malformed JSON and echoed
submitted content. Feedback erasure passes the OTP codec's distinct system-key
lookup to an atomic, project-board-scoped SQL deletion. A short-lived digest
fences concurrent OTP issuance; retries revoke sessions. A one-time board purge
recovers older erased identities whose OTP digest cannot be reconstructed,
temporarily canceling other pending codes on that project's boards.

The six API-key, push, integration, billing, OAuth-client and OAuth-code workers
now advance a durable attempt cursor on CAS conflicts and failed verification.
They record a checked marker only after successful decryption and an exact
revision/content confirmation. An additive migration clears old shape-only
markers and refuses direct marker writes. PostgreSQL cannot authenticate AES;
the service backfill is the proof writer. The read-only readiness scan separately
decrypts those six families plus PR content and Agent checkpoints/journals,
using existing registry keys without creating them. A missing key is a blocker.

These changes were tested on schema-only PostgreSQL clones. They do not assert
that any production row or retained provider copy is encrypted. Keep production
flags off, MIN-591 in progress and PR #289 in draft. Apply the corrective
migrations in a controlled staging rollout, repair all unverified rows, retire
historical Agent copies, and complete the staging controls below before any
activation decision.


## MIN-625 and MIN-626 PR association audit — 1 October 2026

The association and explicit-removal tables contain only PR/issue UUID routing
identities and, for associations, a creation timestamp. They introduce no content
or encryption targets. Association reads require access to both the PR and a
non-deleted issue through RLS; explicit removals and mutation RPCs are restricted
to the server role. Titles still pass through the issue repository, and PR content
continues to use the existing encrypted readers and writers. Realtime messages
carry only PR and issue IDs for cache invalidation.

The new tables, four new SQL functions, two replaced RPCs, and three triggers were
introspected with `scripts/encryption-schema-audit.sql` after executing the actual
migrations on isolated PostgreSQL (PGlite). Only their metadata was merged into
the prior schema/SQL inventories; the prerequisite tables were reduced fixtures,
not a full Supabase replay. TypeScript access changes were reviewed and the
consumer inventory refreshed. Migration versions follow the existing latest
version and do not reuse the forge relay migration numbers.

The reopening regression covers primary and secondary conflicts, preservation of
competing live PRs and nonconflicting links, primary promotion, an omitted inferred
issue, stale observations, and a suppressed inferred issue after conflict cleanup.
The unlink guard retains only a primary that still has a current association.
Concurrent association changes force a bounded
retry with a stable observation timestamp. The link and unlink SQL regressions
also pass after both migrations. These checks do not certify a production rollout
or a complete Supabase replay.

## MIN-637 admin data minimisation audit — 6 October 2026

The admin migration removes the profile-directory RPC and introduces two
service-only RPCs: exact account lookup and bounded onboarding signals. The
account lookup reads Auth identity fields only. The signals query reads project
and issue routing identities to test existence, without reading encrypted content,
and returns only the onboarding metadata used by the aggregate overview. Both
functions use an empty search path and deny execution to anonymous and
authenticated roles. No table, view, trigger or column-policy changes are needed.

The actual migration was applied to isolated PostgreSQL 17 using the reduced
Auth/project/member/issue fixture from
`scripts/admin-data-minimisation.integration.test.mjs`. Introspection with
`scripts/encryption-schema-audit.sql` verified the two function definitions and
their grants. Only those function records were added to the SQL inventory, and
the removed directory function was deleted from it. The TypeScript consumer
review removes the Jev and BYOK reads and records the two new RPCs and the
selected-account usage read. The migration digest was pinned after this audit.
The regression verifies payload minimisation, exact matching, pagination,
internal/deleted account handling and role restrictions. This is a focused
function audit, not a full Supabase replay or production rollout.

## MIN-601 billing usage audit — 2 October 2026

The daily analytics RPC reads only account-attributed usage timestamps, feature
identifiers, and costs. The authenticated route supplies the account ID and its
effective quota window; request parameters cannot select another account. Both
usage RPCs retain service-only execution. History continues to return no project
name from SQL; the existing authenticated project reader decodes that name.
No table, view, trigger, column policy, or encryption target changes are required.

The actual migration was applied to an isolated PGlite PostgreSQL instance with a
reduced usage-table fixture and the preceding history function's service-only
grants. Introspection with `scripts/encryption-schema-audit.sql` verified unchanged
table/view/trigger metadata and preserved history permissions. Only the two usage
RPC records were merged into the SQL inventory. The new server consumer was
reviewed and added without unrelated line-number changes; the migration hash was
pinned after this review. This is a focused function audit, not a full schema replay.


## MIN-670 feedback objective references (2026-10-10)

Feedback posts and feedback integrations gain nullable `objective_id` routing
references, classified as clear project-scoped identities. Composite foreign keys
prevent cross-project references. Content encryption targets and grants remain
unchanged. The mixed-content save RPC retains its revision lock and service-role
restriction while accepting the routing reference; merged duplicates reject an
objective edit. The merge trigger reads UUID metadata only and prevents a merge
from silently replacing an explicit choice, including no objective.

The migration ran in disposable PGlite PostgreSQL against minimal tables without
application data. `scripts/encryption-schema-audit.sql` introspected the two new
columns, composite keys, updated save function and both new triggers. Only that metadata
was reconciled into the retained full inventories; this was not a full Supabase
replay. New TypeScript access candidates were reviewed: authorized objective
feedback reads, feedback metadata updates, scoped linked-feedback reads and
owner-gated integration metadata updates. `check:encrypted-access` and
`check:encryption-schema` passed after refreshing the inventories.

The PR review added a metadata-only descendant synchronization trigger. An
explicit objective edit propagates through absorbed feedback inside the same
transaction, so the existing merge RPC can repoint the group later. Its function
and trigger were introspected after testing the actual merge RPC. A discarded
review conditionally releases its own timestamped lease; this additional server
metadata access was included in the consumer review.

## Personal Numo model preferences

`user_numo_preferences` stores bounded provider/model routing identifiers and an
update timestamp, not credentials or conversation content. The encryption policy
classifies these as clear operational configuration. Its `(user_id, provider)`
key separates account owners and model namespaces; authenticated RLS checks the
owner on reads and writes. Account deletion cascades from `auth.users`. Account
transfer copies these identifiers only and rebinds them to the importing owner.
The authenticated settings API validates models against the effective provider
catalog and managed plan; generic endpoints may use their own model namespace.
Missing storage fails explicitly. A cleared preference follows the application
model, explicit conversation choices take precedence, and admitted turns retain
their frozen configuration. Since MIN-954 a model is chosen only on a personal
key: on the instance's provider (`minddy`) Numo runs the administrator's
`assistant_model`, and rows saved under that provider are ignored at read
rather than deleted. Apply migration `20270109200040` before enabling the
updated application. This change was exercised only against the local Docker
pilot; no remote database migration or production activation is claimed.

## Hidden projects (MIN-692)

`hidden_projects` records which projects a user keeps out of their own
navigation: a `(user_id, project_id)` key and a `hidden_at` timestamp, with no
project or user content. The encryption policy classifies the identifiers as
clear routing identity and the timestamp as a timestamp. Authenticated RLS
limits reads and deletes to the row's user, and inserts additionally require
`can_access_project`. Rows cascade with the account and the project. A row
left by an ended membership grants nothing; the client only applies it to
projects RLS still returns. The account export lists the rows; account
transfer does not copy them, because project ids are rebound on import.
Migration `20270109200050` is additive and was not applied to a remote database
by this change.

## Issue embedding index and relation decisions (MIN-717)

Smart Fill relations add two service-only tables. Both have RLS enabled with no
policy, and the anon and authenticated grants are revoked.

- `issue_embeddings` stores one vector per issue and index version. Its
  primary key is `(issue_id, index_version)`, where the version is
  `provider:model:dimensions`, so vectors from different embedding spaces are
  never compared, even when their dimensions are equal.
  - The vector and the SHA-256 fingerprint of the indexed title and
    description are encrypted together under the project content key by
    `lib/server/issue-embedding-store.ts`. That module is the only reader and
    writer the access check allows.
  - The table follows the issue's encryption rule: a project with content
    encryption on, or with an issue encryption scope, gets encrypted vectors.
    Unlike `encodeIssue`, there is no shortcut when the root key is absent.
    In that case the write fails and no vector is stored.
  - Vectors stored in clear before their project started encrypting are
    re-encoded by the hourly `/api/cron/issue-index` walk, even while the
    feature is off. The update is a compare-and-swap on the content version
    and the clear state, so a concurrent rewrite wins. No AI call is made.
  - `content_version` is a random UUID that changes whenever the fingerprint
    changes. It carries no content.
  - The vector is stored inside the encrypted payload in a compact int8 format
    (`lib/server/issue-vector-format.ts`): one scale per vector plus base64
    values, about 3.4 KB per encrypted row instead of 28.6 KB for the earlier
    JSON float array. Legacy rows are still read, and the same hourly walk
    rewrites them under compare-and-swap. No column changed.
  - Similarity is computed in the server after decryption. Postgres holds no
    plaintext vector index.
- `issue_relation_inferences` caches Smart Fill's relation verdicts per issue
  pair and content-version pair. It holds identifiers, a bounded verdict, the
  engine and timestamps only, so it has no encryption target.

Both tables cascade with the issue and the project. A trashed issue keeps its
vector, but retrieval only returns issues that are not deleted. A purge
removes the vector together with the issue. A vector of former text is deleted
as soon as the issue's content changes, in every index version, even when no
new vector can be created.

Search by meaning (MIN-718) reads the same vectors and stores nothing new
per issue. `lib/server/issue-semantic-search.ts` decrypts the vectors of one
index version, for projects the searching user can read, and ranks them in
the server; the route returns issue ids and project ids only, never titles or
fingerprints. The query vector, derived from the user's own typed text, is
kept in process memory for 15 minutes, keyed by user and embedding target.
Since MIN-1366, `lib/server/issue-vector-cache.ts` also keeps the decrypted
issue vectors in process memory, as int8 values without titles, fingerprints
or keys: at most 48 MB per server process, dropped after 10 minutes without a
search of that project. Every search first reads the stored issue ids and
content versions, so a changed or removed vector is never ranked, and the
readable projects are still resolved per request before the cache is used.
Nothing is written to disk, logs or the client. Migration `20270109200053` only
widens `ai_usage_feature_check` with `issue_search`; it was applied to the
production database on 2026-10-17 after a dry run and verified there.

Migration `20270109200052` is additive. It was applied to the production
database on 2026-10-17, after a dry run, and the result was verified there:
both tables have RLS on, no policies and no anon or authenticated grants, and
the widened `ai_usage_feature_check` accepts `issue_embedding` and
`issue_relation`.

## Numo worker completion authority (2026-10-11)

Migration `20270109200041` moves the worker-generation check into the service-only
completion RPC. Parent and worker rows are locked in that order with
`FOR NO KEY UPDATE`; terminal status, parent ownership, result type and observed
start/rest timestamps must agree before a parent continuation is queued. It reads
routing/state metadata and retains the encrypted event writer. No table, column,
view, trigger, encryption target or authenticated permission changes are needed.
Apply the migration before updating the server; the defaulted fifth argument
preserves existing four-argument callers during rollout.

The actual migration and concurrent resumption were exercised in a disposable
PostgreSQL 16 container with synthetic minimal tables, no network and no
application database URL. The function definition, empty search path and
service-only ACL were introspected; only that function record and migration hash
were reconciled into the retained inventories. This was a focused RPC audit,
not a full schema replay. Application consumers were refreshed to include the
terminal state/generation read and shifted call sites. No production data or
migration was changed by this audit.


## Independent Numo Stop (2026-10-11)

Migration `20270109200042` removes worker mutations from the service-only Numo
Stop and stale-stop recovery functions. Numo retains its existing claim and
conversation state transitions; admitted workers, queued steering and pending
questions retain their independent state. The individual worker Stop RPC is
unchanged. Late results cannot queue a stopped parent through the guarded
completion RPC introduced by migration `20270109200041`.

The focused PostgreSQL 16 probe applies the actual migrations to synthetic
minimal tables in a disposable container without network access or an application
database URL. It verifies all seven stoppable parent states, repeated Stop,
owner isolation, unchanged worker/message/question rows, ignored late completion,
stale-stop recovery and individual worker Stop after the parent has stopped.
The two changed function definitions, empty search paths and service-only ACLs
were introspected. Only these function records and the new migration hash were
updated in the retained inventory; the application consumer inventory removes
parent-wide worker writes. No columns, encryption targets, views, triggers or
public grants change. Apply the migration before the updated application;
no remote migration or production activation was performed.

## Live page collaboration journal (MIN-688)

`page_collaboration_batches` journals the ProseMirror steps accepted for a
page's body and title streams (migration `20270109200054`, applied). Steps can
carry text, deleted text included, so `steps` is an encryption target sealed
with the page's project content key through `EncryptedRowCodec`; only a legacy
plaintext page journals plaintext steps. The commit RPC refuses a plaintext
batch for a sealed page, `guard_page_collaboration_batch` refuses plaintext
once page protection is active or the page is sealed, the page guard deletes a
page's plaintext rows when it becomes sealed, and the table shares the page
content marker fence. Journal access is restricted to
`lib/server/page-collaboration.ts` by `scripts/check-encrypted-column-access.mjs`.
Rows are pruned to 2,000 revisions per stream and seven days, by each commit
or materialization and by the nightly retention sweep, never below the
revision the page row reflects, and cascade with the page and project.
Design and limits: [docs/page-collaboration.md](../../page-collaboration.md).

### Journal-only commits and stream heads (MIN-688 follow-up)

Migrations `20270109200057` and `20270109200058` (applied) let a typing batch
journal its sealed steps without rewriting the page row; the envelope is
re-sealed once per burst by a materialization. Encryption consequences:

- Pending steps stay sealed in `page_collaboration_batches` until a
  materialization re-seals the page envelope from the stored page plus those
  steps. No plaintext copy of pending text is written anywhere; the batch
  guard, the plaintext refusal and the sealed-page purge are unchanged, and a
  plaintext append now holds a share lock on the page row so that the page
  cannot be sealed underneath it.
- The new `authored` column is bounded metadata (whether a batch signs the
  page). `page_collaboration_heads` (`page_id`, `field`, `project_id`,
  `revision`, `pending_since`) carries no content: routing identity, bounded
  metadata and a timestamp. RLS without policies; the service role may only
  read it, and every write goes through `SECURITY DEFINER` functions with an
  empty search path and service-only `EXECUTE`.
- Writers that re-seal an envelope outside the collaboration functions
  (database cells, schema and conversions, metadata-only page updates) start
  from the stored page, never the live view, and keep the envelope CAS.
- Decrypted stream values may stay in the memory of the instance that
  validated a batch (`lib/server/page-collaboration-cache.ts`, at most 128
  streams, one minute idle), never in a log, a client store or a token.
  Collaboration tokens carry identifiers, a write decision, a membership
  generation and an expiry, signed with a key derived from the server secret.
- `scripts/check-encrypted-column-access.mjs` restricts the append, commit,
  materialize and reset RPCs, with the journal, to
  `lib/server/page-collaboration.ts`.

Migration `20270109200060` (applied) adds `size_bytes` (bounded metadata) to
the journal, 8 MB and 16 MB byte budgets, a byte-bounded catch-up read
(`read_page_collaboration_journal`, service role only, restricted to
`lib/server/page-collaboration.ts` with the other journal RPCs), and refuses
to seal a page while plaintext steps are pending, so sealing never deletes
acknowledged typing.

Verification: rollback-only probes of the migrations on the production schema
before they were applied (heads backfill, append, materialize, commit, gap,
reset, discard, cascade, retention, privileges, grant decisions, byte bounds,
backlog, sealing with pending plaintext steps). The
inventory records of the changed and new functions and triggers were
refreshed from the live definitions with `scripts/encryption-schema-audit.sql`;
other records were left as they were.

## Shared writer fences (MIN-688)

Migration `20270109200055` (applied) changes the writer side of the
encryption fences from exclusive to shared advisory locks: the 27 content
guards that take their family's activation lock (`guard_page_content`,
`guard_project_content`, `guard_view_content`…), the three locks of
`guard_encryption_snapshot_write`, and the object branch of
`guard_attachment_object_snapshot_write`. The activation side keeps exclusive
locks: every `activate_*` function, `guard_encryption_marker_change`,
`guard_envelope_key_activation`, the key registry functions and the marker
branch of the attachment guard. A writer therefore still waits for an
activation and is still waited for by it; writers no longer wait for one
another, which serialized every page write of the application (about 35 to
185 commits per second in total, measured on production). Unchanged on
purpose: the Numo content guards, whose activation locks have no
activation-side function in this schema, and every per-entity lock.

Verification: a rollback-only replay on the production schema confirmed the
29 rewritten functions, unchanged activation, marker and Numo locks, and that
a page write plus a collaboration commit hold only shared advisory locks apart
from the per-page routine event lock. The 29 function records and the
migration hash were refreshed from the live definitions; relations and grants
are unchanged. The two-session fence test
(`scripts/encryption-snapshot-write-fences.integration.test.mjs`) checks
writer versus activation in both directions, which shared writer locks
preserve; it was not run, because it needs an isolated database.

Correction (migration `20270109200059`, applied): the claim above that writers
never wait for one another was wrong for 24 marker families. Their content
guards re-assert the family's marker on every protected write
(`INSERT INTO <scope> … ON CONFLICT DO NOTHING`, for example
`guard_issue_encryption`), and the marker table's trigger
`guard_encryption_marker_change` then took `encryption-marker:<scope>`
EXCLUSIVE while the row's fence held it SHARED: two concurrent writers
deadlocked (40P01, observed once in production). The trigger now skips a
marker that already exists, at trigger depth above one, without locking; the
fence of those 24 families is EXCLUSIVE only while the row's marker does not
exist yet (the first protected write of a family, or of a project for the
three per-project markers), and SHARED afterwards. Activation, depth-one
marker writes and the key registry keep their exclusive locks. A rollback-only
probe on production showed a sealed issue write and a push subscription write
holding `ExclusiveLock` and `ShareLock` on the same marker key before the fix,
and `ShareLock` only after it; a first write in a new project took the
exclusive fence and created its marker. True concurrency was not reproduced:
the probe channel has one session.

Correction (migration `20270109200061`, applied): `20270109200059` applied
the exclusive-until-marker rule to every fence on the three per-project
markers, but only one table's guard inserts each of them (`issues` →
`issue_encryption_scopes`, `github_issue_sync_metadata` →
`github_issue_metadata_encryption_scopes`, `github_issue_comment_syncs` →
`github_issue_comment_url_encryption_scopes`). `issues` also carries fences on
the two GitHub markers, which its parent-scope guards only read, so in a
project that never synced encrypted GitHub data every issue write took both
global keys EXCLUSIVE for good, and a multi-project issue update could hold a
key shared for one row and ask for it exclusive for the next. The fence is now
EXCLUSIVE only for an encrypted write of the inserting table whose project has
no marker yet, and SHARED otherwise. A rollback-only probe on production
showed an existing sealed issue write holding both GitHub marker keys as
`ExclusiveLock` before the fix and all three marker keys as `ShareLock` after.

## Editor documents of descriptions, plans and the notebook (MIN-728)

Issue and objective descriptions, issue plans and the task notebook are
edited with the page editor engine. Their Markdown stays in its column
(`issues.description`, `issues.plan`, `objectives.description`,
`user_scratchpad.content`) and remains the only form
external readers see: forge sync, MCP, Numo, notifications, webhooks, search
and exports. The editor's ProseMirror document is stored next to it in
`rich_documents`, a service-only table with RLS enabled, no policy, and the
anon and authenticated grants revoked.

- One row per parent and kind: `issue_id` for a description (`issue`) and a
  plan (`plan`), `objective_id`, `routine_id` for a routine's instruction
  (`routine`, MIN-832, whose Markdown is `agent_routines.prompt`), or
  `user_id` for the notebook. A description
  and the notebook use their parent's id as the row id; a plan's row id is a
  name-based UUID derived from its issue's id. Rows cascade with the parent,
  the project and the account. A trashed issue or objective keeps its document; the read route
  answers only for live parents.
- `content` is the only encryption target. `lib/server/rich-documents.ts`, the
  only reader and writer the access check allows, encrypts it under the
  project key, or the user key for the notebook, when content encryption is on
  or the parent row is encrypted.
- The `guard_rich_document` trigger derives `project_id` from the parent, so a
  document is never sealed under another project's scope, and refuses a clear
  document under an encrypted parent and any downgrade.
- Documents are not re-encoded by the maintenance walks. The hourly
  encryption maintenance cron calls `purge_clear_rich_documents`, which
  deletes clear documents whose parent has been encrypted since they were
  written. The editor rebuilds the document from the Markdown on the next
  open, losing only presentation (block identities, colors, pills).
- The server derives the Markdown from a submitted document with the
  projection bundle; it never stores a client projection. The notebook keeps
  its Markdown and revision protocol: a document is stored only for a clean
  write whose projection equals the stored Markdown.
- The browser keeps documents in its memory query cache only; they are never
  persisted to local storage.

Live descriptions (MIN-728, [contract](../../document-collaboration.md)) add
the stream state to `rich_documents` and a step journal:

- `revision`, `materialized_revision`, `pending_since` and
  `materializing_until` are clear stream metadata. `materialized_hash` is an
  HMAC-SHA256 of the Markdown last materialized, keyed by HKDF from the data
  root key (or the service role key without one), so it cannot confirm a
  guessed description; it is classified as a token digest.
- `rich_document_batches` journals accepted steps per description. `steps` is
  the only encryption target, sealed with the parent's project key whenever
  the document is sealed: `commit_rich_document` refuses clear steps for a
  sealed document. Identifiers, revisions, the client session ID and the
  author are clear routing metadata. The journal keeps the last 2,000
  revisions and seven days, and cascades with its document. Sealing a clear
  document deletes the clear steps it journaled, and
  `purge_clear_rich_documents` also deletes clear steps of sealed documents
  and of documents under encrypted parents.
- Head moves broadcast `rich_document_heads` (kind, document, revision) on the
  project topic, without content. Carets use the private
  `issue-collaboration:<id>`, `plan-collaboration:<id>` (keyed by the issue)
  and `objective-collaboration:<id>` topics, bound to the project membership
  generation.

Migrations `20270109200062`, `20270109200063` and `20270109200064` are
additive. `20270109200065` adds the `plan` kind: it replaces the unique key on
`issue_id` with one on `(issue_id, kind)`, extends the kind and owner checks,
the guard and the purge to plans, and adds the plan caret topic.
`20270109200066` purges clear steps on sealing, lets stream metadata
(`materializing_until`, the claim's `materializing_token`, materialization
marks, `pending_since`) move on a clear document under an encrypted parent
while still refusing clear content, and restricts sending carets to members
who may write the project.
`20270109200097` adds the `routine` kind: a `routine_id` column cascading with
its routine, and the guard and purge read the routine's `encryption_version`
like the other parents'. It adds no caret topic.

## Numo context summaries (MIN-954)

`conversations.context_summary` holds the summary that replaces the compacted
start of a Numo conversation. It is written by a model from the conversation's
own messages and tool results, so it is conversation content: the policy
classifies it as an encryption target. It uses a user-key format-3 envelope
(`mdys3:`) bound to the conversation ID and the `context_summary` column, and it
is encrypted exactly where conversation titles are
(`shouldProtectConversationTitle`). Only the turn executor writes and reads it,
through the service client, after the turn was admitted for its owner; it is not
part of the account export, which already carries the messages it derives from.
A summary that cannot be decrypted is ignored together with its boundary, so the
turn reloads the messages it covered. `context_summary_through_at` and
`context_summary_through_id` mark the last message the summary covers; they are
clear timestamp and routing metadata. Migration `20270109200116` is additive.

## Sign in with Apple revocation tokens (MIN-907)

`apple_sign_in_tokens` holds the Apple refresh token that account deletion
revokes at `appleid.apple.com/auth/revoke` (App Review guideline 5.1.1(v)).
Supabase keeps no provider token, so the server stores one per user and Apple
client: the iOS app's bundle identifier for a code exchanged from the native
sheet, the web Services ID for the token Supabase returns after a web round.
Rows are born sealed: the token is a user-key format-3 envelope in
`encrypted_content`, bound to the user and the client ID, and the table has no
clear-text column or legacy path. `client_id` is clear operational metadata.
Only the service role reads or writes it, through `lib/server/apple-sign-in.ts`;
the rows cascade with the account and are not part of the account export,
since a revocable credential is not personal content. Sending the token to
Apple to check, refresh or revoke it is an intentional external transmission.
Migration `20270109200119` is additive.

## APNs app and gateway of a push device (MIN-907)

`push_subscriptions.apns_platform` (`ios` or `macos`) and `apns_environment`
(`production` or `sandbox`) record which app and which APNs gateway a token
belongs to, as the device reports them at registration. They are clear
operational configuration: they select the `apns-topic` and the gateway, say
nothing about the person, and stay empty on Web Push and WNS rows (a check
constraint enforces it). An APNs row without them predates the iOS app and is
sent as the macOS app in production. The token itself stays in the sealed
content. Migration `20270109200120` is additive: `register_protected_push`
gains two optional parameters, so the previous release keeps registering
devices unchanged.

## Push device and its session (MIN-1025)

`push_subscriptions.auth_session_id` references `auth.sessions(id)` with
`ON DELETE CASCADE`. The registration route sets it, after the row is written,
to the `session_id` claim of the request, and every app load registers the
device again in its current session. When that session signs out, is ended
from another device or is revoked, GoTrue deletes it and the device's row goes
with it, so a device that changed account or server stops receiving the old
account's notifications even when it never cleaned up. The column is clear
routing identity, never returned to clients or exported. A NULL link marks a
row registered before this change, or one whose link failed: it keeps
receiving pushes until the device reloads the app. Migration `20270109200132`
is additive and leaves `register_protected_push` unchanged.

## Account status for the single sign-in screen (MIN-907)

`public.auth_account_status(text)` answers whether an address holds no
account (`new`), one that signs in with a password (`password`), or one
created through a sign-in service (`oauth`). It reads `auth.users` only,
returns one of those three words and no identifier, and only `service_role`
may execute it. `/api/auth/lookup` calls it after rate-limiting per client and
per address. The answer reveals whether an address is registered, as the
sign-in screen has to; nothing encrypted is read. Sign-up no longer stages an
avatar image before the account exists: `stageSignupAvatar` and its storage
write are gone, and images staged earlier are still claimed or expired on the
first authenticated arrival. Migration `20270109200121` is additive.

## Local AI keys and `enabled_surfaces` removed (MIN-998)

Migration `20270109200133` is the schema half of MIN-996. It deletes the
`user_ai_keys` rows of the retired local providers (`local_openai`, `ollama`);
their capability assignments and usage routes go with them by cascade. It then
drops the clear `enabled_surfaces` column (operational configuration) and its
two check constraints. Since MIN-826 a usage's credential is its row in
`user_ai_usage_routes`, and the account API derives the surfaces it reports
from those routes. Nothing encrypted changes: `key_encrypted`, `base_url` and
`feature_models` keep their codec, and both protected writers keep the
revision check and the clear-column wipe. `update_user_ai_key_preferences`
and `update_user_ai_key_preferences_protected` lose their surfaces parameter
and keep `service_role` as their only grantee; `replace_user_ai_key` and the
provider-addressed preferences overload, without callers since MIN-573, are
dropped. The inventory records of these functions were refreshed from the
preview definitions with `scripts/encryption-schema-audit.sql`; other records
were left as they were.

## Task tiers in the usage ledger (MIN-1097)

Migration `20270109200209` adds two clear columns to `ai_usage`:
`model_tier` (`light`, `standard` or `complex`, the tier whose model ran the
call) and `routed_by` (`task`, `model` or `heuristic`, how that tier was
chosen). Both are operational configuration written by the server from code
constants, never from user input, and both are null on rows that run no
language model. The feature check gains `ai_routing`, the decision-model calls
that classify Numo requests. The classifier sends the decision model an excerpt
of the request under the same provider path and retention as every other
decision call; the ledger keeps only the tier and the cost.

`get_ai_usage_stats` gains a `routing` object (calls and cost per tier, the
models each tier ran, and how tiers were chosen) and keeps every key it
returned before. `public.get_user_usage_by_tier(uuid, timestamptz, timestamptz)`
returns one member's platform spend per tier over the usage window, without
model ids. Both are `SECURITY DEFINER` with a fixed `search_path` and
`service_role` as their only grantee, and read `ai_usage` alone. Their
inventory records were refreshed from the preview definitions with the
function query of `scripts/encryption-schema-audit.sql`; other records were
left as they were. The migration is additive: the previous release neither
writes nor reads the new columns, and the server drops them from its insert
when a database does not have them yet.

Migration `20270109200210` adds four clear columns to `user_numo_preferences`:
`light_model`, `light_reasoning_level`, `complex_model` and
`complex_reasoning_level`, the model and reasoning level a member with a
personal key picked for the simple and complex tiers. The existing `model` and
`reasoning_level` columns now hold the standard tier's choice. Like those, the
new columns are operational configuration: provider model identifiers and
reasoning levels, checked by the same patterns, with no credential or content.
The migration copies each row's single choice into the two new tiers, so every
tier keeps running what it ran before, and the previous release still reads
only `model` and `reasoning_level`.

## Classifier answers in the usage ledger (MIN-1131)

Migration `20270109200231` adds one clear column to `ai_usage`:
`routing_answer`, a JSON object on the Auto router's own `ai_routing` rows
only (a check constraint refuses it on any other feature). It holds the
probability the decision model gave each tier, its confidence and the tier
that ran: numbers and tier names written by the server, never the request or
any user content. It calibrates the routing rules. Personal-key calls stay out
of the ledger as before.

`get_ai_usage_stats` keeps every key it returned and adds `requests`, the
number of runs, next to `calls` in the routing `by_tier` and `by_method`
rows. It stays `SECURITY DEFINER` with a fixed `search_path`, `service_role`
as its only grantee, and reads `ai_usage` alone. Its inventory record is the
digest of the migrated definition, computed on the preview database inside a
rolled-back transaction the same way `scripts/encryption-schema-audit.sql`
reads it; other records were left as they were. The migration is additive:
the previous release neither writes nor reads the column, and the server
drops it from its insert when a database does not have it yet.

## Favorite order of pages

Migration `20270109200232` adds one clear column to `pages`:
`favorite_position`, a fractional key in the alphabet of `position` that orders
a project's favorite pages in the sidebar apart from the page tree. Like
`favorite`, it is project-shared metadata written by members, never content,
and it is cleared when a page is unpinned. The `pages_broadcast_update`
trigger gains the column so a reordering reaches other members; its inventory
record is the trigger definition with that one condition added. The migration
is additive: the previous release neither writes nor reads the column.

## Usage plans of a self-hosted instance (MIN-864)

An administrator of a self-hosted instance defines usage plans (a name and a
monthly cap in dollars, or no access to the instance AI) and gives one to an
account. The plans and the plan given to new accounts are one `app_config` row,
`instance_usage_plans`, encrypted with the system scope like every other row
there; plan names are administrator configuration, never member content.

Migration `20270109200234` adds `instance_usage_plan_members`, which only says
which plan an account has: `user_id`, `plan_id`, `assigned_by` (routing
identities) and `assigned_at` (a timestamp), all clear. A row with a null
`plan_id` records an account made unlimited on purpose. `plan_id` names a plan
of `app_config`, so it carries no foreign key; the server clears the rows of a
plan it deletes. The table has row-level security on, no grant to `anon` or
`authenticated`, and only the server reads and writes it with the service key.

`count_instance_usage_plan_members()` counts the accounts of each plan for the
admin list. `get_ai_cost_breakdown_for_usage_plan(timestamptz, text,
timestamptz, text)` returns the rows of `get_ai_cost_breakdown`, limited to the
accounts of one plan or to the accounts without one; it reads `ai_usage` and
the new table. Both are `SECURITY DEFINER` with a fixed `search_path` and
`service_role` as their only grantee. Their inventory records and the table's
schema record come from `scripts/encryption-schema-audit.sql` run on the
preview database after the migration; other records were left as they were.
The migration is additive: the previous release neither writes nor reads the
table or calls the functions.

## Runners shared with a project (MIN-1215)

Migration `20270109200247` adds `code_device_shares`, one row per project a
runner's owner shares the runner with: `user_id`, `device_id` and
`project_id` (routing identities, cascading with the account, the machine and
the project) and `created_at`, all clear. The table has row-level security on,
no grant to `anon` or `authenticated`, and only the server reads and writes it
with the service key. It also adds two clear routing columns,
`code_sessions.device_user_id` (the owner of the machine that runs the
conversation) and `code_session_commands.sender_id` (the person who sent the
command).

`code_sessions_fill_device_user()` and `code_session_commands_fill_sender()`
are `BEFORE INSERT` triggers that copy `user_id` into the new column when an
insert leaves it out; they read no other relation. `broadcast_code_device()`
now also reads `code_device_shares` to send its message to the topic of each
project the machine is shared with, and `broadcast_code_device_share()` sends
the same message when a share is added or removed. Both are `SECURITY
DEFINER` with a fixed `search_path` and `service_role` as their only grantee,
and their message carries the machine's `id` and `user_id` only. They list
`code_devices` among their protected relations because the first compares the
old and new `name` to skip unchanged heartbeats; that compares ciphertexts and
never puts the name in a message. The SQL consumer records of these four
functions and their three triggers come from
`scripts/encryption-schema-audit.sql` run on the preview database, and the
schema records of `code_device_shares`, `code_devices`, `code_sessions` and
`code_session_commands` match that run; other records were left as they were.
The migration is additive: the previous release reads none of the new
columns, its inserts are completed by the triggers, and it never reads the new
table.

## Storage policy of an instance that sells no plan (MIN-1157)

Migration `20270109200235` adds `instance_storage_policy`, a singleton
(`singleton` is its primary key and always true) whose `account_quota_bytes`
(nullable) is the storage limit of every account of an instance that sells no
plan, and `updated_at`. All three are clear: bounded metadata and a timestamp,
instance configuration that the quota functions must read in SQL, where the
encrypted `app_config` rows cannot be read. The table has row-level security
on, no grant to `anon` or `authenticated`, and only the server writes it with
the service key, once, when a self-hosted server starts.

`account_storage_limit_bytes(uuid)` is new: the row's limit when the row
exists, else the account's plan quota as before. `storage_quota_ok_for(uuid)`
and `account_storage_quota_allows(uuid,bigint)` keep their signatures and
grants and now read it; a NULL limit admits every write. All three are
`SECURITY DEFINER` with a fixed `search_path` and `service_role` as their
only grantee. Their inventory records and the table's schema record come from
`scripts/encryption-schema-audit.sql` run on the preview database after the
migration; other records were left as they were. The migration is additive
and compatible with the previous release, which never writes the table: a
database without the row keeps the plan quotas.

## Product email deliveries (MIN-1217)

Migration `20270109200249` adds `product_email_deliveries`, one row per product
email an account received: `id` and `user_id` (routing identities, the latter
cascading with the account), `category` (`onboarding`, `alerts` or
`announcements`), `kind` and `dedupe_key` (bounded metadata the server writes,
such as `onboarding:welcome`, `usage_limit:<period start>` or
`announcement:<id>`) and `sent_at`, all clear. The text of the emails is not
stored. A unique `(user_id, dedupe_key)` lets the server claim a row before it
sends, so an email leaves once; the claim is deleted when the send fails. The
table has row-level security on, no grant to `anon` or `authenticated`, and
only the server reads and writes it with the service key. It is left out of
the account export: it means nothing on another instance.

`product_email_onboarding_candidates(timestamptz, timestamptz, integer)` and
`product_email_announcement_recipients(text, uuid, integer)` read `auth.users`
for the address, the confirmation state, the `locale` and the
`email_onboarding` or `email_announcements` choice in the account metadata;
the first also counts the account's projects and the issues it created, and
returns one project it can write to. Both are `SECURITY DEFINER` with a fixed
`search_path` and `service_role` as their only grantee, and return addresses
only to the server, which sends through the transactional email provider. The
onboarding function lists `issues` and `projects` among its protected
relations, but reads only their clear columns (ids, owner, creator, creation
and deletion times), never a title, name or description. The SQL consumer
records of the two functions come from `scripts/encryption-schema-audit.sql`
run on the preview database after the migration, and the table's schema
record, written from the migration, matches that run; other records were left
as they were. The migration is additive: the
previous release neither writes nor reads the table or calls the functions.

## Deletion of an account's own projects (MIN-1239)

Migration `20270109200250` adds a `BEFORE DELETE` trigger on `auth.users` whose
function, `delete_account_owned_projects()`, deletes the projects the account
owns before the foreign keys clear its author columns. Those projects were
already deleted by the cascade; only the order changes. The function is
`SECURITY DEFINER` with a fixed `search_path` and no grant to a client role. It
lists `projects` among its protected relations, but reads only `owner_id`. Its
inventory record was computed on the preview database inside a rolled-back
transaction, the way `scripts/encryption-schema-audit.sql` reads it; other
records were left as they were.

## Auto-fix of a pull request's CI (MIN-1252)

Migration `20270109200251` adds four clear columns to `code_sessions`:
`auto_fix_pull_request_id`, `auto_fix_head_sha` and `auto_fix_command_id`
(routing identities: the pull request, the last commit a fix was asked for and
the command that carried it) and `auto_fix_attempts` (a bounded count). The
message itself is a command payload, sealed under the project like any other.
No function, trigger or policy changes; the broadcast of `code_sessions` does
not carry the new columns. The table's schema record was written from the
migration and compared with the preview database once it was applied there;
other records were left as they were. The migration is additive:
the previous release neither reads nor writes the columns.

## Several pull requests per issue (MIN-1227)

Migration `20270109200252` replaces `link_pull_request_to_issue_atomic(uuid, uuid)`
and `upsert_pull_request_monotonic(jsonb)` with versions that no longer refuse,
or remove, a link because the issue has another open or draft pull request. It
adds no table, column, trigger or policy. Both functions keep their
`SECURITY DEFINER` mode, fixed `search_path` and `service_role` as their only
grantee, and still store the title they receive as is, already sealed by the
server. Their inventory records come from the preview database once the
migration was applied there; other records were left as they were. The previous
release works with the new functions: it only stops receiving the
`issue_already_linked` result.

## Pinned code agent conversations

Migration `20270109200253` adds one clear column to `code_sessions`:
`pinned_at`, when the owner pinned the conversation. The API returns it to that
owner only. No function, trigger or policy changes; the broadcast of
`code_sessions` does not carry the column. The table's schema record was
written from the migration and compared with the preview database once it was
applied there; other records were left as they were. The migration is additive:
the previous release neither reads nor writes the column.

## Personal code agent conversations

Migration `20270109200254` narrows the `code_sessions_select` policy. A member
reads their own conversations, those on an issue, and those on a pull request
linked to an issue they can open; before, they read every row of the project.
`code_session_events_select` follows through its read of `code_sessions`. The
API applies the same rule in `authorizeCodeSession`. No table, column, function
or trigger changes; the broadcast still carries no content. The previous
release keeps working: it reads content through `service_role`.

## Access of code agent machines

Migration `20270109200255` adds two clear columns: `machine_id` on
`oauth_grants`, the machine whose CLIs hold the grant, and `shared_at` on
`code_runner_credentials`, when the machine was first shared. The check on the
grants' share columns now accepts a grant limited to a project without a share.
`remove_project_member_guarded` and `update_project_member_role_guarded` also
delete the member's machine shares, `code_sessions_select` requires the issue
linked to a pull request to belong to the conversation's own project, and
`broadcast_code_session` sends a personal conversation to its owner's topic
only. A signed-in client selects eight columns of `code_sessions` and nothing of
`code_session_events`: the API returns the rest. The functions keep their
`SECURITY DEFINER` mode, fixed `search_path` and `service_role` as their only
grantee. Their records come from the preview database once the migration was
applied there; other records were left as they were. The previous release keeps
working: it reads content through `service_role`.

## Unread code agent conversations

Migration `20270109200256` adds one clear column to `code_sessions`:
`unread_since`, when the agent last handed the conversation back and its owner
had not opened it since. The API returns it, as a yes or no, to that owner
only. The trigger `code_sessions_mark_unread` sets and clears it when the
status changes; its function reads and writes the row alone, with the rights of
the caller. `broadcast_code_session_read`, a `SECURITY DEFINER` function with a
fixed `search_path` and `service_role` as its only grantee, tells the owner's
own topic that a conversation was read, with its id and theirs and nothing
else; `broadcast_code_session` does not carry the column. Their records come
from the preview database once the migration was applied there; other records
were left as they were. The migration is additive: the previous release neither
reads nor writes the column.

## Permission mode of a running code agent turn

Migration `20270109200257` lets `code_session_commands` hold one more `kind`,
`permission_mode`. Its payload, the id of a mode the CLI declared, is sealed
like the others. No table, column, function, trigger or policy changes, so the
inventory records stay as they were. The previous release never sends or claims
that kind.

## Stopping a background command of a code agent

Migration `20270109200263` lets `code_session_commands` hold one more `kind`,
`stop_command`. Its payload, the id of the call that started the command, is
sealed like the others. No table, column, function, trigger or policy changes,
so the inventory records stay as they were. The previous release never sends or
claims that kind.

## Code agent conversations without a project

Migration `20270109200258` lets `code_sessions.project_id` be null and adds one
clear column, `without_folder`: whether the agent works in a folder of its own
instead of the project's. A check keeps a conversation without a project free of
any issue or pull request, without a folder, and on a machine of its owner.

The content of a conversation, its events and its commands is sealed under the
project key when it has a project, and under its owner's user key otherwise.
`codeSessionScope` in `lib/server/code-sessions/code-session-content.ts` makes
that choice for every reader and writer. A conversation never changes project,
so its content never needs a new key.

`code_sessions_select` returns a conversation without a project to its owner
only, and keeps its rule for the others. No function, trigger or grant changes:
`broadcast_code_session` already sends a conversation without an issue to its
owner's topic. The previous release always writes a project, so its rows stay
readable by both releases.

## Several pull requests per code agent conversation

Migration `20270109200259` adds one sealed column to `code_sessions`,
`worked_branches`: the branches the conversation's agent committed to, as a JSON
list its machine reports at the end of a turn. An object may precede them in
the list, `{"remotes": [...]}`: the repositories the folder's git remotes name
(MIN-1337), without their addresses. A reader that expects branch names alone
skips it. The column is sealed under the same key
as the title and the branch, and only `lib/server/code-sessions/repository.ts`
reads it.

The new table `code_session_pull_requests` links a conversation to the pull
requests found from those branches. It holds two identifiers and a date, all
clear, and goes with either record. Row level security is on without a policy
and only the service role is granted it: the API returns the links to whoever
may read the conversation. `code_sessions.pull_request_id` still decides who
that is, so a linked pull request never opens a personal conversation.

No function, trigger or policy changes. The migration is additive: the previous
release neither reads nor writes the column or the table.

Migration `20270109200260` adds four clear columns to that table, for the
auto-fix of each pull request: `auto_fix_head_sha` and `auto_fix_command_id`
(routing identities), `auto_fix` (a flag) and `auto_fix_attempts` (a bounded
count). It copies the settings in force from the columns of the same meaning on
`code_sessions`, which only the previous release still reads and writes. No
function, trigger, policy or grant changes: a write to this table is announced
by one to `code_sessions`, whose broadcast carries none of these columns.

Migration `20270109200262` adds `auto_merge_head_sha`, a clear routing identity:
the commit for which the owner's account preference asks for auto-merge, while
the pull request is not ready for it yet. No function, trigger, policy or grant changes, and the previous
release neither reads nor writes it.

Migration `20270109200266` adds three clear flags: `opened`, for the
conversation whose agent opened the pull request, and `auto_fix_by_hand` and
`auto_merge_by_hand`, for what a person set. The conversation is found from a
command and its output, which `lib/server/code-sessions/repository.ts` reads
before they are sealed and keeps nowhere else. A unique index allows one
`opened` conversation per pull request. No function, trigger, policy or grant
changes, and the previous release neither reads nor writes these columns.

## Code agent runs of routines

Migration `20270109200265` lets a routine start a code agent on one of its
owner's computers. `agent_routines.code_settings` is clear operational
configuration: the CLI, the computer's id, the model and its options, like the
columns of the same meaning on `code_sessions`. The instruction stays sealed on
the routine, and reaches the computer inside a sealed `start` command.

The new table `code_routine_runs` holds one row per run: identifiers, dates, a
status and an error code from a closed list, all clear. Row level security is on
without a policy and only the service role is granted it.

`code_sessions.routine_id` is a clear routing identity. `code_sessions_select`
no longer shares a conversation that has one with the project's members, whatever
issue or pull request it is linked to, and `code_sessions_mark_unread()` never
marks it unread. The migration is additive: the previous release neither reads
nor writes the columns or the table.

## Code agent conversations taken off an issue

Migration `20270109200267` adds one clear column to `code_sessions`,
`unlinked_issue_ids`: the issues the owner took the conversation off, as routing
identities. A conversation is on an issue by its own `issue_id` or by its pull
request, and the second no longer counts for an issue in that list.
`code_sessions_select` and the API (`ownOrSharedCodeSessions` in
`lib/server/code-sessions/repository.ts`) apply the same rule, so taking a
conversation off its only issue makes it personal again, and linking one shares
it with the project's members. `broadcast_code_session` follows it too: the
change itself still reaches the project's topic, so that open lists drop the
conversation, and the next ones reach its owner only. The function keeps its
`SECURITY DEFINER` mode, fixed `search_path` and grants; its trigger also fires
on the new column. The previous release neither reads nor writes the column.

## CLI sessions of deleted code agent conversations

Migration `20270109200268` adds one clear column to `code_sessions`,
`cli_delete_after`: from when the computer that ran a deleted conversation may
take the deletion of its CLI session, null once it confirmed it. The computer
receives the CLI's session id, which stays sealed at rest and is opened by
`lib/server/code-sessions/cli-deletions.ts` for the machine's owner or its
runner alone. No function, trigger, policy or grant changes, and
`broadcast_code_session` does not carry the column. The previous release
neither reads nor writes it.

## Project workflows

Migration `20270109200269` adds three service-only tables.
`lib/server/project-workflow-content.ts` holds their codecs, and only the files
`consumers.json` records read them.

- `project_workflows` holds a method the code agent follows (name, steps,
  instructions, expected result) as one JSON document, in `content`, and the
  document before the last change in `previous_content`. Both go into one
  row-bound `encrypted_content` envelope under the project key once the
  project's content encryption is active. The icon, category and flags are part
  of the document; the version, the dates and the author stay clear.
- `project_workflow_shares` holds a workflow's public link. The token is found
  by its digest. It is stored clear until content encryption is active, then
  sealed like the tokens of `view_shares`. The public page shows the method and
  its author's name, never an email address or the project.
- `routine_workflows` holds the copy a routine follows, sealed like
  `project_workflows` and bound to the routine. A workflow that minddy provides
  is named there by its id and copies nothing.

There is no backfill worker: a workflow written before activation stays clear
until its next change, and a routine's copy until its owner accepts another
version. The previous release neither reads nor writes these tables.

## Instance alerts

Migration `20270109200270` adds `instance_alerts`, a service-only table of the
problems being watched on the instance's server, and
`notifications.instance_alert`, which names the measure of an alert. Both hold
one of a closed list of measures or `service:` and a Docker Compose service
name, enforced by check constraints on the table, and dates. Neither holds
content, a host name or a measured value, so both stay clear. The previous
release neither reads nor writes them.

## Notification devices

Migration `20270109200272` adds `notification_devices`, a service-only table
with one row per signed-in session, and `notifications.banner_device_id`, the
id of a row of it. A row holds the kind of device, when the person last used it
and which banners its desktop app shows itself: no device name, user agent,
address or content, so all of it stays clear. Each report overwrites the last
one, so no history of use exists, and the row is deleted with its session. The
previous release neither reads nor writes them.

Migration `20270109200282` adds `inbox_seen_at`, when the inbox was last opened
on that device, overwritten each time. It tells the account's other devices
which notifications to clear.

## Pull request security scans

Migration `20270109200276` adds `pull_request_security_scans`, a service-only
table with the last scan of each pull request, and
`projects.pr_security_scan_enabled`, the owner's switch.

`content` holds the flagged files (path, kinds of flaw, explanation), the
findings someone dismissed and those already sent to an agent. A finding is
recognized by its path and by a digest of the file's diff; the diff itself is
never stored. `read` lists the files whose verdict is settled, as digests of
their path and diff, so the next commit does not send them to the model again. `lib/server/agent/pr-security-content.ts` seals the document in a
row-bound `encrypted_content` envelope under the system key, on the same switch
as pull request titles, because a repository can be linked to several projects.
The commit, the state, the counts of files, the project and the account whose
AI ran the scan stay clear.

A scan sends the changed code to the AI provider of that account and writes
neither the code nor the answers to logs. There is no backfill worker:
the next scan of the pull request rewrites the row. The previous release
neither reads nor writes the table.

## Emptied board columns

Migration `20270109200277` journals `issue.column_emptied` in `routine_events`
when the last issue of a project leaves a status. The row holds the two
statuses, the assignee, the priority, the effort and routing ids, like the
other issue events: no title, description or other sealed text. It adds no
column.

## Accounts of a code agent CLI

Migration `20270109200280` adds two columns, neither granted to
`authenticated`:

- `code_devices.cli_accounts` holds the accounts ready for each CLI of a
  machine, as ids the machine made and the names its owner gave them. It is
  sealed under that owner's user key in the envelope of `repo_folders`, bound to
  its own column. A teammate a machine is shared with is told only the names of
  the added agents its owner shared (`shared` on the entry, MIN-1281).
- `code_sessions.cli_account_id` is the id of the account a conversation runs
  with, a random reference that means nothing outside its machine, so it stays
  clear. Only the conversation's owner reads it. A routine keeps the same id in
  its settings, which every member of its project can read; it gives them no name
  and no way to use the account.

The address and the credentials of an account stay on its machine, in the
folder its CLI signs in to. There is no backfill: each heartbeat rewrites the
list, and an earlier conversation has no id. The previous release neither
reads nor writes either column.

Migration `20270109200285` lets `code_sessions.cli` and `code_devices.clis` name
the agents driven through the Agent Client Protocol. It adds no column. The name
of an agent a person added is one of the names in `code_devices.cli_accounts`,
sealed like them, and its id is a `cli_account_id`. The command that starts it
stays on its machine and is never sent to minddy.

## Project secrets

Migration `20270109200281` adds four service-only tables and the functions that
write them. `lib/server/project-secret-content.ts` holds their codec, and only
`lib/server/project-secrets.ts` reads them.

- `project_secrets.details` holds a secret's name, note and file name, and
  `project_secret_values.value` its value. Each is an envelope under the project
  key, bound to its table, column and secret. The size, whether the value is
  text, the revision, the dates and the author stay clear.
- `project_secret_access` lists the people the project's owner gave access to,
  and `project_secret_events` who created, filled, replaced and read a secret,
  and when. Neither holds a name or a value, so both stay clear.

Secrets do not follow the application-wide activation switch: they have no clear
form. The check constraints refuse anything but an envelope, and an instance
without `MINDDY_DATA_ROOT_KEY` neither writes nor reads one. The service role
cannot select `project_secret_values`: a value leaves through
`read_project_secret_value` alone, which records the reading in the same
transaction.

An agent creates a secret through `minddy_create_secret`, whose answer holds a
single-use upload address. A code agent conversation attached to an issue is
read by the whole project, so `lib/server/code-sessions/secret-redaction.ts`
removes the call's arguments and that address from what anyone but the
conversation's owner reads. Every new reader of `code_session_events` must go
through `readCodeEvents` or `readCodeEventsBackward`, which apply it.

Replacing a value erases the previous one, and a deletion is final: neither
goes to the trash or to a history. Database backups keep the envelopes until they expire. The
account export and the transfer between instances leave secrets out, and nothing
is broadcast over Realtime. No backfill is needed. The previous release neither
reads nor writes these tables.
