import { execFileSync } from "node:child_process";
import { readFileSync, realpathSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = fileURLToPath(new URL("..", import.meta.url));
const ENCRYPTION_DIRECTORY = "lib/server/encryption/";
const SEED_DIRECTORY = "captures/world/seed/";

/**
 * Reviewed access rules. Every rule names the `resources` it governs (tables
 * and RPCs) so that three things can be derived instead of repeated:
 *
 * - the encryption backfill and readiness files that touch the same resources
 *   come from `docs/security/encryption/consumers.json` (`infrastructure`);
 * - the demo seeds under `captures/world/seed/` are checked by column, not by
 *   file name (`seedColumns`): a seed may read a table as long as it selects
 *   no sealed column, and the seeds that do are listed in `SEED_SEALED_READERS`;
 * - a sealed table of `lib/server/encryption/data-policy.json` that no rule
 *   names fails the check, so a new sealed table needs an explicit decision.
 */
const allowedInvitationAccess = [
  "app/api/projects/[id]/members/route.ts",
  "app/api/projects/invitations/route.ts",
  "lib/server/invitation-access.ts",
  "lib/server/invitation-response.ts",
  "lib/server/invitation-token.ts",
  "lib/server/members.ts",
  "lib/server/project-working-set-readers.ts",
  "lib/server/retention.ts",
];

const RULES = [
  {
    resources: [],
    access: /process\s*\.\s*env\s*(?:\.\s*MINDDY_(?!CONTENT_ENCRYPTION_ENABLED\b)[A-Z_]*(?:ENCRYPTION|CLEANUP|SCRUB)_ENABLED|\[\s*["']MINDDY_(?!CONTENT_ENCRYPTION_ENABLED["'])[A-Z_]*(?:ENCRYPTION|CLEANUP|SCRUB)_ENABLED["']\s*\])/,
    allowed: [],
  },
  {
    resources: [],
    access: /process\s*\.\s*env\s*(?:\.\s*MINDDY_[A-Z_]*(?:ENCRYPTION|CLEANUP|SCRUB)_ENABLED|\[\s*["']MINDDY_[A-Z_]*(?:ENCRYPTION|CLEANUP|SCRUB)_ENABLED["']\s*\])/,
    allowed: ["lib/server/encryption/content-config.ts"],
  },
  {
    resources: ["push_subscriptions"],
    access: /\.\s*from\s*\(\s*["'`]push_subscriptions["'`]\s*\)/,
    allowed: [
      "app/api/account/push-subscriptions/route.ts",
      "app/api/account/push-subscriptions/[id]/route.ts",
      "app/api/account/push-subscriptions/test/route.ts",
      "lib/server/push/send.ts", "lib/server/account-export.ts",
    ],
  },
  {
    resources: ["integrations"],
    access: /\.\s*from\s*\(\s*["'`]integrations["'`]\s*\)/,
    allowed: ["lib/server/integrations.ts",
      "lib/server/integration-auth.ts", "lib/server/webhooks.ts",
      "lib/server/assistant/tools/integrations.ts",
      "lib/server/assistant/tools/saved-views.ts", "lib/server/mcp/tools.ts",
      "lib/server/smart-fill.ts", "app/api/me/board/route.ts"],
  },
  {
    // An embedded select of the integration row. The backfill is not allowed
    // here, so `resources` stays empty and nothing is derived.
    resources: [],
    access: /\bintegration:integrations\([^\r\n)]*\)/,
    allowed: ["lib/server/issue-event-store.ts"],
  },
  {
    resources: [],
    access: /\bapi_keys(?:![\w]+)?\([^\r\n)]*\b(?:name|agent)\b/,
    allowed: ["lib/server/oauth/grants.ts"],
  },
  {
    resources: ["api_keys"],
    access: /\.\s*from\s*\(\s*["'`]api_keys["'`]\s*\)/,
    allowed: ["lib/server/oauth/grants.ts",
      "lib/server/api-key-actors.ts", "lib/server/api-key-usage.ts", "lib/server/account-export.ts",
      "lib/server/inbox.ts", "lib/server/notifications.ts",
      "lib/server/smart-fill.ts", "app/api/oauth/token/route.ts"],
  },
  {
    resources: ["managed_ai_keys"],
    access: /\.\s*from\s*\(\s*["'`]managed_ai_keys["'`]\s*\)/,
    allowed: ["lib/server/managed-ai-key.ts"],
  },
  {
    resources: ["page_database_views"],
    access: /\.\s*from\s*\(\s*["'`]page_database_views["'`]\s*\)/,
    allowed: ["lib/server/page-database-views.ts"],
  },
  {
    resources: ["oauth_authorization_codes"],
    access: /\.\s*from\s*\(\s*["'`]oauth_authorization_codes["'`]\s*\)/,
    allowed: ["lib/server/oauth/codes.ts", "lib/server/retention.ts"],
  },
  {
    resources: ["oauth_clients"],
    access: /\.\s*from\s*\(\s*["'`]oauth_clients["'`]\s*\)/,
    allowed: ["lib/server/oauth/clients.ts", "lib/server/oauth/grants.ts"],
  },
  {
    resources: [],
    access: /\boauth_clients\([^\r\n)]*\)/,
    allowed: ["lib/server/oauth/grants.ts"],
  },
  {
    resources: [],
    access: /\bissues(?:![\w]+)?\([^\r\n)]*\b(?:title|description|plan|remote_url|automation_override)\b/,
    allowed: [],
  },
  {
    resources: ["issues"],
    seedColumns: true,
    access: /\.\s*from\s*\(\s*["'`]issues["'`]\s*\)/,
    allowed: [
      "lib/server/issue-store.ts",
      "lib/server/create-issue.ts", "lib/server/update-issue.ts",
      "lib/server/import-issues.ts", "lib/server/issue-reads.ts",
      "lib/server/git/issue-sync.ts",
      "lib/server/comment-store.ts", "app/api/issues/[id]/comments/route.ts",
      "app/api/issues/[id]/route.ts", "lib/server/assistant/comment-agent.ts",
      // Parent checks of editor documents (MIN-728): id, project and
      // encryption version only, never content.
      "lib/server/rich-documents.ts", "app/api/documents/[kind]/[id]/route.ts",
      "lib/server/cycles.ts", "lib/server/recurrence.ts", "lib/server/smart-assign.ts",
      // Plan limits and the imported issue counter (MIN-1106): the project id
      // of a trashed issue and the highest number, never content.
      "lib/server/trash.ts", "lib/server/account-import/shared.ts",
    ],
  },
  {
    resources: ["github_issue_sync_metadata"],
    access: /\.\s*from\s*\(\s*["'`]github_issue_sync_metadata["'`]\s*\)/,
    allowed: ["lib/server/git/issue-sync.ts",
      "lib/server/issue-reads.ts", "app/api/issues/[id]/route.ts"],
  },
  {
    resources: ["github_issue_comment_syncs"],
    seedColumns: true,
    access: /\.\s*from\s*\(\s*["'`]github_issue_comment_syncs["'`]\s*\)/,
    allowed: ["lib/server/comment-store.ts", "lib/server/git/issue-sync.ts",
      "lib/server/issue-reads.ts", "app/api/issues/[id]/comments/route.ts",
      // Routine triggers (MIN-1106): whether a comment is a forge mirror, by
      // comment id only, never the URL.
      "lib/server/routine-event-processing.ts"],
  },
  {
    resources: ["github_issue_comment_url_encryption_scopes", "migrate_github_comment_url",
      "sync_github_issue_comment_encrypted_url"],
    access: /\.\s*(?:from\s*\(\s*["'`]github_issue_comment_url_encryption_scopes["'`]|rpc\s*\(\s*["'`](?:migrate_github_comment_url|sync_github_issue_comment_encrypted_url)["'`])/,
    allowed: ["lib/server/git/comment-sync-url-content.ts",
      "lib/server/comment-store.ts"],
  },
  {
    resources: ["github_issue_metadata_encryption_scopes", "migrate_github_issue_metadata",
      "sync_github_issue_metadata_encrypted"],
    access: /\.\s*(?:from\s*\(\s*["'`]github_issue_metadata_encryption_scopes["'`]|rpc\s*\(\s*["'`](?:migrate_github_issue_metadata|sync_github_issue_metadata_encrypted)["'`])/,
    allowed: ["lib/server/git/issue-sync-content.ts",
      "lib/server/git/issue-sync.ts"],
  },
  {
    resources: ["issue_encryption_scopes", "migrate_issue_ciphertext"],
    access: /\.\s*(?:from\s*\(\s*["'`]issue_encryption_scopes["'`]|rpc\s*\(\s*["'`]migrate_issue_ciphertext["'`])/,
    allowed: ["lib/server/issue-store.ts",
      "lib/server/issue-embedding-store.ts",
      // The demo world reads only the scope's project id to choose how to
      // seal its issues: not a sealed column, but the scope table itself.
      "captures/world/seed/_issues.mjs"],
  },
  {
    // Editor documents of descriptions and the notebook (MIN-728) are
    // encrypted content: only their repository reads or writes the table.
    resources: ["rich_documents", "purge_clear_rich_documents"],
    access: /\.\s*(?:from\s*\(\s*["'`]rich_documents["'`]\s*\)|rpc\s*\(\s*["'`]purge_clear_rich_documents["'`])/,
    allowed: ["lib/server/rich-documents.ts"],
  },
  {
    // Issue vectors and their content fingerprints (MIN-717) are encrypted
    // derived content: only their repository reads or writes the table.
    resources: ["issue_embeddings"],
    access: /\.\s*from\s*\(\s*["'`]issue_embeddings["'`]\s*\)/,
    allowed: ["lib/server/issue-embedding-store.ts"],
  },
  {
    resources: ["feedback_posts"],
    seedColumns: true,
    access: /\.\s*from\s*\(\s*["'`]feedback_posts["'`]\s*\)/,
    allowed: [
      "lib/server/feedback-post-store.ts",
      "lib/server/feedback/posts.ts", "lib/server/feedback/review.ts",
      "lib/server/feedback/queries.ts", "lib/server/feedback/promote.ts",
      "lib/server/feedback/merge.ts", "lib/server/feedback/status-sync.ts",
      "lib/server/feedback/comments.ts", "lib/server/feedback/votes.ts",
      "lib/server/add-comment.ts", "lib/server/assistant/comment-agent.ts",
      "app/api/cron/feedback-analysis/route.ts", "app/api/me/triage-counts/route.ts",
      "app/api/v1/feedback/[id]/vote/route.ts",
    ],
  },
  {
    resources: ["project_drafts"],
    access: /\.\s*from\s*\(\s*["'`]project_drafts["'`]\s*\)/,
    allowed: ["lib/server/project-draft-store.ts", "app/api/project-drafts/[id]/route.ts"],
  },
  {
    resources: ["save_project_draft_guarded", "migrate_project_draft_ciphertext"],
    access: /\.\s*rpc\s*\(\s*["'`](?:save_project_draft_guarded|migrate_project_draft_ciphertext)["'`]/,
    allowed: ["lib/server/project-draft-store.ts"],
  },
  {
    resources: ["categories"],
    seedColumns: true,
    access: /\.\s*from\s*\(\s*["'`]categories["'`]\s*\)/,
    allowed: ["lib/server/category-store.ts", "lib/server/categories.ts",
      "lib/server/account-import/projects.ts",
      "lib/server/create-issue.ts", "lib/server/set-issue-categories.ts",
      "lib/server/feedback/set-post-categories.ts", "app/api/categories/[id]/route.ts",
      "app/api/v1/issues/route.ts"],
  },
  {
    resources: ["delete_category_guarded"],
    access: /\.\s*rpc\s*\(\s*["'`]delete_category_guarded["'`]/,
    allowed: ["app/api/categories/[id]/route.ts"],
  },
  {
    resources: ["objectives"],
    access: /\.\s*from\s*\(\s*["'`]objectives["'`]\s*\)/,
    allowed: ["lib/server/objective-store.ts", "lib/server/objectives.ts",
      "lib/server/account-import/projects.ts",
      // Parent checks of editor documents (MIN-728): metadata only.
      "lib/server/rich-documents.ts", "app/api/documents/[kind]/[id]/route.ts"],
  },
  {
    resources: ["comments", "page_comments"],
    seedColumns: true,
    access: /\.\s*from\s*\(\s*["'`](?:comments|page_comments)["'`]\s*\)/,
    allowed: ["lib/server/comment-store.ts"],
  },
  {
    resources: ["sync_github_issue_comment_atomic"],
    access: /\.\s*rpc\s*\(\s*["'`]sync_github_issue_comment_atomic["'`]/,
    allowed: ["lib/server/comment-store.ts"],
  },
  {
    resources: ["issue_events"],
    access: /\.\s*from\s*\(\s*["'`]issue_events["'`]\s*\)/,
    allowed: ["lib/server/issue-event-store.ts"],
  },
  {
    resources: ["page_versions"],
    access: /\.\s*from\s*\(\s*["'`]page_versions["'`]\s*\)/,
    allowed: ["lib/server/page-version-store.ts", "lib/server/retention.ts"],
  },
  {
    // The live collaboration journal (MIN-688) holds page text, deleted text
    // included: only its store reads or writes it, or runs the RPCs that
    // journal it and write its projection, after access checks.
    resources: ["page_collaboration_batches", "append_page_collaboration",
      "commit_page_collaboration", "materialize_page_collaboration",
      "reset_page_collaboration", "read_page_collaboration_journal"],
    access: /\.\s*from\s*\(\s*["'`]page_collaboration_batches["'`]\s*\)|\.\s*rpc\s*\(\s*["'`](?:(?:append|commit|materialize|reset)_page_collaboration|read_page_collaboration_journal)["'`]/,
    allowed: ["lib/server/page-collaboration.ts"],
  },
  {
    resources: ["stat_events"],
    seedColumns: true,
    access: /\.\s*from\s*\(\s*["'`]stat_events["'`]\s*\)/,
    allowed: ["lib/server/stat-events.ts"],
  },
  {
    resources: ["user_scratchpad"],
    seedColumns: true,
    access: /\.\s*from\s*\(\s*["'`]user_scratchpad["'`]\s*\)/,
    allowed: ["lib/server/scratchpad.ts",
      // The notebook document's parent check (MIN-728): encryption version only.
      "lib/server/rich-documents.ts",
      // The library index (MIN-1044) reads the owner's notebook through
      // decodeScratchpadRow and keeps only the object paths it cites.
      "lib/server/file-references.ts"],
  },
  {
    // Numo's memory (MIN-915) is the user's sealed free text: only its
    // repository reads or writes the table.
    resources: ["numo_memories"],
    access: /\.\s*from\s*\(\s*["'`]numo_memories["'`]\s*\)/,
    allowed: ["lib/server/numo/memory-content.ts"],
  },
  {
    // Project AI instructions (MIN-988) are the owner's sealed free text:
    // only their repository reads or writes the table.
    resources: ["project_ai_instructions"],
    access: /\.\s*from\s*\(\s*["'`]project_ai_instructions["'`]\s*\)/,
    allowed: ["lib/server/ai-instructions.ts"],
  },
  {
    // Instructions proposed from corrections (MIN-988) hold a sealed draft:
    // only their repository reads or writes the table.
    resources: ["ai_instruction_proposals"],
    access: /\.\s*from\s*\(\s*["'`]ai_instruction_proposals["'`]\s*\)/,
    allowed: ["lib/server/ai-instruction-proposals.ts"],
  },
  {
    // Numo's journal (MIN-927) is the user's sealed free text too: only its
    // repository reads or writes the table, the retention sweep included.
    resources: ["numo_journal_entries"],
    access: /\.\s*from\s*\(\s*["'`]numo_journal_entries["'`]\s*\)/,
    allowed: ["lib/server/numo/journal-content.ts"],
  },
  {
    // Numo's word on the home page (MIN-930) is retired: no code may read or
    // write its sealed text until the table goes (MIN-1354).
    resources: ["numo_home_briefs"],
    access: /\.\s*from\s*\(\s*["'`]numo_home_briefs["'`]\s*\)/,
    allowed: [],
  },
  {
    // Numo's reminders (MIN-923) hold the user's sealed instruction: only
    // their repository reads or writes the table, the retention sweep included.
    resources: ["numo_watches"],
    access: /\.\s*from\s*\(\s*["'`]numo_watches["'`]\s*\)/,
    allowed: ["lib/server/numo/watches.ts"],
  },
  {
    resources: ["project_invitations"],
    access: /\.\s*from\s*\(\s*["'`]project_invitations["'`]\s*\)/,
    allowed: allowedInvitationAccess,
  },
  {
    resources: ["create_project_invitation_guarded", "create_project_invitation_encrypted_guarded"],
    access: /\.\s*rpc\s*\(\s*["'`]create_project_invitation_(?:encrypted_)?guarded["'`]/,
    allowed: ["lib/server/members.ts"],
  },
  {
    resources: ["envelope_data_keys"],
    access: /\.\s*from\s*\(\s*["'`]envelope_data_keys["'`]\s*\)/,
    allowed: [],
  },
  {
    resources: ["create_envelope_data_key_if_absent", "rotate_envelope_data_key"],
    access: /\.\s*rpc\s*\(\s*["'`](?:create_envelope_data_key_if_absent|rotate_envelope_data_key)["'`]/,
    allowed: ["lib/server/encryption/registry.ts"],
  },
];

/**
 * Sealed tables whose access is limited to the files the reviewed inventory
 * (`docs/security/encryption/consumers.json`) records for them. Adding a new
 * reader means refreshing the inventory (`check-encryption-schema.mjs
 * --write-consumers`), which a reviewer sees in the diff. A sealed table that
 * needs a narrower, hand-written list gets an entry in `RULES` instead.
 */
const INVENTORY_GOVERNED_TABLES = [
  "agent_routines", "ai_decision_evaluations", "app_config", "app_tabs", "assistant_messages",
  "attachments", "billing_accounts", "code_devices", "code_machine_requests", "code_runner_pairings", "code_session_commands",
  "code_session_events", "code_sessions", "conversations",
  "feedback_boards", "feedback_otp_codes",
  "feedback_users", "forge_relay_deliveries", "forge_relay_instances",
  "forge_relay_provisioning", "forge_relay_user_deliveries", "forge_repository_names",
  "git_connections", "git_user_identities", "issue_branches", "issue_commits",
  "numo_assistant_turns", "numo_notes", "numo_routine_occurrences", "numo_surface_events",
  "numo_tool_operations", "numo_turn_events", "page_files", "pages", "pr_comment_edits",
  "project_git_links", "project_invite_links", "project_workflow_shares", "project_workflows",
  "projects", "pull_request_security_scans", "pull_requests", "rich_document_batches", "routine_workflows", "share_guests", "user_ai_keys", "user_mcp_connections",
  "user_mcp_oauth_attempts", "view_shares", "views",
];

/**
 * Demo seeds (`captures/world/seed/`) that read a sealed column of a table,
 * and which tables. They run with the service key against the preview
 * database and select the title or name of demo rows to stay idempotent. A
 * seed that selects no sealed column needs no entry.
 */
const SEED_SEALED_READERS = {
  "captures/world/seed/002-projet-aurora.mjs": ["issues"],
  "captures/world/seed/003-projet-beacon.mjs": ["issues"],
  "captures/world/seed/004-cycle.mjs": ["issues"],
  "captures/world/seed/007-feedback.mjs": ["feedback_posts"],
  "captures/world/seed/008-agent.mjs": ["issues"],
  "captures/world/seed/009-densite-aurora.mjs": ["issues"],
  "captures/world/seed/013-categories-en.mjs": ["categories"],
  "captures/world/seed/014-pages-aurora.mjs": ["issues"],
  "captures/world/seed/017-cycle-recal.mjs": ["issues"],
  "captures/world/seed/019-manuel-captures.mjs": ["issues"],
  // Mirrored PR comments (MIN-802): reads its own demo comments and decodes
  // them with the application codec (captures/lib/encrypted-content.mjs).
  "captures/world/seed/021-commentaires-pr.mjs": ["comments"],
  // Lumen statistics seed (MIN-878): reads demo ids, titles and numbers to
  // stay idempotent, on a project it asserts is unencrypted.
  "captures/world/seed/022-projet-lumen.mjs": ["issues"],
  "captures/world/seed/_categories.mjs": ["categories"],
  "captures/world/seed/_issues.mjs": ["issues"],
};

// The files whose database access is reviewed beyond the rules above.
const protectedReaderContracts = new Map([
  ["lib/server/trash.ts", ["decodeIssue", "decodeObjective", "decodePageProjection"]],
  ["lib/server/app-tab-metadata.ts", ["decodeIssue", "decodeObjective",
    "decodePageProjection", "decodePullRequestContentRow"]],
  ["lib/server/page-backlinks.ts", ["decodeIssue", "decodeObjective",
    "decodePageProjection"]],
  // Mention targets (MIN-734): page titles and project names, decoded for an
  // access-checked reader.
  ["lib/server/mention-access.ts", ["decodePageProjection", "decodeProjectName"]],
]);

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Tables with at least one sealed column in the data policy. */
export function sealedTables(policy) {
  return Object.entries(policy)
    .filter(([, rule]) => rule.encrypted.length > 0)
    .map(([table]) => table);
}

/** Database consumers of the reviewed inventory, without storage buckets. */
function inventoryConsumers(consumers) {
  return consumers.filter((call) => call.resource !== null && !call.storage);
}

const withoutSeeds = (file) => !file.startsWith(SEED_DIRECTORY);

/**
 * The rules with their effective allowed-file sets: the reviewed files of the
 * rule, the encryption infrastructure files the inventory records for its
 * resources, and the seeds that read a sealed column of its tables.
 */
export function effectiveRules(consumers) {
  const records = inventoryConsumers(consumers);
  const infrastructure = (resources) => records
    .filter((call) => resources.includes(call.resource) && call.file.startsWith(ENCRYPTION_DIRECTORY))
    .map((call) => call.file);
  const rules = RULES.map((rule) => ({
    ...rule,
    allowed: new Set([
      ...rule.allowed,
      ...infrastructure(rule.resources),
      ...(rule.seedColumns
        ? Object.entries(SEED_SEALED_READERS)
          .filter(([, tables]) => tables.some((table) => rule.resources.includes(table)))
          .map(([file]) => file)
        : []),
    ]),
  }));
  for (const table of INVENTORY_GOVERNED_TABLES) {
    const files = records
      .filter((call) => call.operation === "from" && call.resource === table && withoutSeeds(call.file))
      .map((call) => call.file);
    rules.push({
      resources: [table],
      // Demo seeds never had a rule for these tables, and a storage bucket
      // can share a table's name (`storage.from("attachments")`).
      skipSeeds: true,
      access: new RegExp(String.raw`(?<!\bstorage\s*)\.\s*from\s*\(\s*["'\`]${escapeRegex(table)}["'\`]\s*\)`),
      allowed: new Set([...files, ...infrastructure([table])]),
    });
  }
  return rules;
}

/** Sealed tables no rule names, and rules that name a table the policy lacks. */
export function ruleCoverageErrors(policy) {
  const errors = [];
  const named = new Map();
  for (const rule of RULES) for (const resource of rule.resources) named.set(resource, true);
  for (const table of INVENTORY_GOVERNED_TABLES) {
    if (named.has(table)) errors.push(`${table}: listed as inventory governed and ruled by hand`);
    named.set(table, true);
    if (!Object.hasOwn(policy, table)) errors.push(`${table}: inventory governed table is not in the data policy`);
  }
  for (const table of sealedTables(policy)) {
    if (!named.has(table)) errors.push(`${table}: sealed table has no access rule`);
  }
  return errors;
}

/**
 * Whether a demo seed reads or filters on a sealed column of `table`: it
 * selects everything, or names a sealed column in the query chain.
 */
export function seedReadsSealedColumn(source, table, policy) {
  const sealed = policy[table]?.encrypted ?? [];
  const from = new RegExp(String.raw`\.\s*from\s*\(\s*["'\`]${escapeRegex(table)}["'\`]\s*\)`, "g");
  for (const match of source.matchAll(from)) {
    const chain = source.slice(match.index, match.index + 800).split(";")[0];
    if (/\.\s*select\s*\(\s*(?:["'`]\s*\*\s*["'`]\s*)?\)/.test(chain)) return true;
    if (sealed.some((column) => new RegExp(String.raw`\b${escapeRegex(column)}\b`).test(chain))) return true;
  }
  return false;
}

/**
 * Check the source files against the rules. `files` maps a path to its source
 * (test files already left out). Returns the files that break a rule and the
 * sealed tables without a rule.
 */
export function checkEncryptedAccess({ files, policy, consumers }) {
  const rules = effectiveRules(consumers);
  const reviewedDynamicReaders = new Set(consumers
    .filter((call) => call.operation === "from" && call.resource === null && !call.storage)
    .map((call) => call.file));
  const violations = [];
  for (const [normalized, source] of Object.entries(files)) {
    const isSeed = normalized.startsWith(SEED_DIRECTORY);
    if (rules.some((rule) => !rule.allowed.has(normalized) && rule.access.test(source) &&
        !(isSeed && (rule.skipSeeds || rule.seedColumns &&
          !rule.resources.some((table) => seedReadsSealedColumn(source, table, policy)))))) {
      violations.push(normalized);
    }
    if (normalized.startsWith("lib/server/") &&
        /\b(?:client|service|supabase|userSupabase)\s*\.\s*from\s*\(\s*[A-Za-z_$][\w$]*(?:\[[^\]]+\])?\s*\)/.test(source) &&
        !reviewedDynamicReaders.has(normalized)) {
      violations.push(normalized);
    }
    const requiredDecoders = protectedReaderContracts.get(normalized);
    if (normalized === "lib/server/project-working-set-readers.ts" &&
        (!/await\s+decryptInvitationEmail\s*\(/.test(source) ||
          !/invited_email_ciphertext/.test(source))) {
      violations.push(normalized);
    }
    if (requiredDecoders && (requiredDecoders.some((name) =>
        !new RegExp(`\\b${name}\\s*\\(`).test(source)) ||
        !/encrypted_content\s*,\s*encryption_version/.test(source))) {
      violations.push(normalized);
    }
    if (normalized === "lib/server/encryption/forge-attachment-readiness.ts" &&
        (!/from\s*\(\s*["']envelope_data_keys["']\s*\)\s*\.select\s*\(\s*["']version["']\s*\)/.test(source) ||
          !/await\s+decodeAttachmentObject\s*\(/.test(source) ||
          !/createHash\s*\(\s*["']sha256["']\s*\)/.test(source) ||
          /(?:\.from\s*\([^;]*?\)\s*\.|\bquery\.)(?:insert|update|upsert|delete)\s*\(/.test(source))) {
      violations.push(normalized);
    }
    if (normalized === "app/api/project-drafts/[id]/route.ts" &&
        /\.\s*from\s*\(\s*["'`]project_drafts["'`]\s*\)(?!\s*\.\s*delete\s*\(\s*\))/.test(source)) {
      violations.push(normalized);
    }
    // The demo seed only checks existence. Its constant demo fixture is not a user-content reader.
    if (normalized === "captures/world/seed/005-carnet.mjs" &&
        /\.\s*from\s*\(\s*["'`]user_scratchpad["'`]\s*\)(?!\s*\.\s*select\s*\(\s*["'`]user_id["'`]\s*\))/.test(source)) {
      violations.push(normalized);
    }
  }
  return { violations: [...new Set(violations)], coverageErrors: ruleCoverageErrors(policy) };
}

async function main() {
  // Include components, tools, scripts and deployment code, plus untracked local changes.
  const paths = [...new Set(execFileSync("git", ["ls-files", "-co", "--exclude-standard", "-z"])
    .toString().split("\0"))].filter((file) => /\.[cm]?[jt]sx?$/.test(file) &&
      !/\.(test|spec)\.[cm]?[jt]sx?$/.test(file));
  const files = {};
  for (const file of paths) {
    files[file.split(path.sep).join("/")] = await readFile(file, "utf8").catch((error) => {
      if (error.code === "ENOENT") return ""; // A tracked file can be deleted locally.
      throw error;
    });
  }
  const readJson = (relative) => JSON.parse(readFileSync(path.join(repoRoot, relative), "utf8"));
  const { violations, coverageErrors } = checkEncryptedAccess({
    files,
    policy: readJson("lib/server/encryption/data-policy.json"),
    consumers: readJson("docs/security/encryption/consumers.json"),
  });
  if (violations.length > 0 || coverageErrors.length > 0) {
    if (violations.length > 0) {
      console.error("Encrypted table and RPC access is limited to the reviewed server paths:");
      for (const file of violations) console.error(`  ${file}`);
    }
    if (coverageErrors.length > 0) {
      console.error("Every sealed table of the data policy needs an access rule:");
      for (const error of coverageErrors) console.error(`  ${error}`);
    }
    process.exitCode = 1;
  } else {
    console.log("Encrypted column access check passed.");
  }
}

// Resolve symlinks on both sides: a checkout reached through a symlinked path
// (macOS /tmp, a linked CI workspace) must still run the check.
const invokedDirectly = process.argv[1] !== undefined
  && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
if (invokedDirectly) await main();
