/**
 * Which account data leaves in the export file, and what happens to every
 * user-scoped table of the encryption data policy.
 *
 * `lib/account-data-manifest.test.ts` fails when a user-scoped table of
 * `lib/server/encryption/data-policy.json` has no entry here, when an entry
 * names a table the policy no longer has, or when the sections below differ
 * from the ones `buildAccountExport` writes. Adding a user-owned table
 * therefore forces a decision about the export, recorded in one place.
 */

/** Top-level fields of the file that describe it rather than hold data. */
export const ACCOUNT_EXPORT_ENVELOPE_FIELDS = [
  "transfer_format", "transfer_version", "format_version", "exported_at", "readme",
] as const;

/**
 * Data sections of the export file and the tables each one is read from.
 * The account section comes from the Auth user, not from a table.
 */
export const ACCOUNT_EXPORT_SECTIONS: Readonly<Record<string, readonly string[]>> = {
  account: [],
  numo_preferences: ["user_numo_preferences"],
  decision_preferences: ["user_ai_decision_preferences"],
  numo_memories: ["numo_memories"],
  numo_journal_entries: ["numo_journal_entries"],
  numo_watches: ["numo_watches"],
  owned_projects: ["projects", "project_ai_instructions"],
  memberships: ["project_members"],
  hidden_projects: ["hidden_projects"],
  issues: ["issues"],
  comments: ["comments"],
  attachments: ["attachments"],
  page_files: ["page_files"],
  pages: ["pages"],
  objectives: ["objectives"],
  categories: ["categories"],
  issue_categories: ["issue_categories"],
  views: ["views"],
  agent_routines: ["agent_routines"],
  project_workflows: ["project_workflows"],
  cycles: ["cycles"],
  scratchpad: ["user_scratchpad"],
  assistant_conversations: ["conversations", "assistant_messages"],
  code_sessions: ["code_sessions", "code_session_events", "code_session_pull_requests"],
  notifications: ["notifications"],
  push_devices: ["push_subscriptions"],
  statistics: ["stat_events"],
  billing: ["billing_accounts"],
  ai_usage: ["ai_usage"],
  api_keys: ["api_keys"],
  connected_apps: ["oauth_grants"],
  git_connections: ["git_connections"],
  git_user_identities: ["git_user_identities"],
  model_keys: ["user_ai_keys"],
};

export type AccountTableDisposition =
  /** Written to the file and read back by the account import. */
  | { kind: "exported"; section: string }
  /** Written to the file; the account import does not restore it. */
  | { kind: "export-only"; section: string; note: string }
  /** Not written to the file. */
  | { kind: "excluded"; reason: string };

export const UNRECORDED_EXCLUSION_REASON = "not exported; reason not recorded";
const UNRECORDED = UNRECORDED_EXCLUSION_REASON;
const CREDENTIAL = "credential or secret: the export never carries those (see lib/server/account-export.ts)";

const exported = (section: string): AccountTableDisposition => ({ kind: "exported", section });
const exportOnly = (section: string, note: string): AccountTableDisposition =>
  ({ kind: "export-only", section, note });
const excluded = (reason: string): AccountTableDisposition => ({ kind: "excluded", reason });

/** Every table the data policy scopes to a user (alone or beside a project). */
export const ACCOUNT_TABLE_DISPOSITIONS: Readonly<Record<string, AccountTableDisposition>> = {
  user_numo_preferences: exported("numo_preferences"),
  user_ai_decision_preferences: exported("decision_preferences"),
  numo_memories: exported("numo_memories"),
  user_scratchpad: exported("scratchpad"),
  cycles: exported("cycles"),
  conversations: exported("assistant_conversations"),
  stat_events: exported("statistics"),
  views: exported("views"),
  hidden_projects: exported("hidden_projects"),

  numo_journal_entries: exportOnly("numo_journal_entries", "Numo's working state at the time it was written; import does not bring it back"),
  numo_watches: exportOnly("numo_watches", "a reminder belongs to the moment and the records it watched; import does not bring it back"),
  code_sessions: exportOnly("code_sessions", "a conversation runs on the computer that started it; import does not bring it back"),
  push_subscriptions: exportOnly("push_devices", "only the transport, label and dates; the endpoint and keys are secrets"),
  api_keys: exportOnly("api_keys", "only the name and displayed prefix; the key hash never leaves"),
  oauth_grants: exportOnly("connected_apps", "the account import has no code for it"),
  git_connections: exportOnly("git_connections", "only the linked account name; tokens never leave"),
  git_user_identities: exportOnly("git_user_identities", "only the linked account name; tokens never leave"),
  user_ai_keys: exportOnly("model_keys", "only provider, prefix and dates; the key itself never leaves"),
  billing_accounts: exportOnly("billing", "subscription state without Stripe identifiers; billing is not transferred"),

  apple_sign_in_tokens: excluded(`holds the authorization Apple issued at sign-in, sealed: ${CREDENTIAL}`),
  mfa_recovery_codes: excluded(`second-factor recovery codes: ${CREDENTIAL}`),
  oauth_authorization_codes: excluded(`short-lived single-use OAuth codes: ${CREDENTIAL}`),
  user_mcp_connections: excluded(`personal MCP clients with sealed headers and tokens: ${CREDENTIAL}`),
  user_mcp_oauth_attempts: excluded("short-lived single-use OAuth transactions of the account; not exported; reason not recorded"),
  numo_home_briefs: excluded("summaries of the journal that no code writes or reads any more; the table goes in the next release"),
  numo_assistant_turns: excluded("durable Numo turn orchestration state; not exported; reason not recorded"),
  user_ai_usage_routes: excluded("routes each AI call type to an account credential; not exported; reason not recorded"),
  account_data_usage: excluded("last measured weight of the rows charged to the account; not exported; reason not recorded"),
  instance_usage_plan_members: excluded("the usage plan an administrator of this instance gave the account; it means nothing on another instance"),
  product_email_deliveries: excluded("which product emails were sent to the account and when, kept to send each one once and to cap usage alerts; it means nothing on another instance"),
  notification_devices: excluded("when each signed-in device was last used, overwritten at every report and deleted with its session; operational state, not the account's content"),
  code_devices: excluded("the account's computers that run code agents, whether they are online now and what their CLIs declare; operational state, not the account's content"),
  code_runner_credentials: excluded("hashes of the machine tokens of the account's runners; an export would only carry secrets' fingerprints"),
  code_runner_pairings: excluded("hashes of single-use pairing codes that expire after 15 minutes"),
  code_device_shares: excluded("the projects each of the account's runners is shared with; operational settings of a machine, not the account's content"),
  code_machine_requests: excluded("folder listings of the account's runners, read once by their sender and deleted within a day"),
  agent_quota_resets: excluded(UNRECORDED),
  app_tabs: excluded(UNRECORDED),
  assistant_active_conversation: excluded(UNRECORDED),
  demo_forge_repositories: excluded(UNRECORDED),
  feedback_sessions: excluded(UNRECORDED),
  feedback_votes: excluded(UNRECORDED),
  numo_conversation_state: excluded(UNRECORDED),
  numo_surface_events: excluded(UNRECORDED),
  numo_event_batches: excluded(UNRECORDED),
  numo_wakes: excluded(UNRECORDED),
  numo_urgent_note_claims: excluded(UNRECORDED),
  numo_notes: excluded(UNRECORDED),
  page_viewers: excluded(UNRECORDED),
  project_drafts: excluded(UNRECORDED),
  rich_documents: excluded(UNRECORDED),
  user_ai_capability_assignments: excluded(UNRECORDED),
  user_avatars: excluded(UNRECORDED),
  user_realtime_generations: excluded(UNRECORDED),
};
