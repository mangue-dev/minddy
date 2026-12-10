import { readAiInstructions } from "@/lib/server/ai-instructions";
import { issueStore } from "@/lib/server/issue-store";
import { listNumoMemories } from "@/lib/server/numo/memory-content";
import { listAllJournalEntries } from "@/lib/server/numo/journal-content";
import { listAllHomeBriefs } from "@/lib/server/numo/home-brief-content";
import { listAllNumoWatches } from "@/lib/server/numo/watches";
import { materializePendingProjectPages } from "@/lib/server/pages";
import { categoryStore } from "@/lib/server/category-store";
import { objectiveStore } from "@/lib/server/objective-store";
import { commentStore } from "@/lib/server/comment-store";
import "server-only";

import { getServiceClient } from "@/lib/supabase-service";
import { decodeApiKeyContent, type StoredApiKey } from
  "@/lib/server/api-key-content";
import { decodeBillingAccount } from "@/lib/server/billing-content";
import { openPush, type StoredPush } from "@/lib/server/push/content";
import { CONTACT_EMAIL } from "@/lib/site";
import {
  ACCOUNT_TRANSFER_FORMAT,
  ACCOUNT_TRANSFER_VERSION,
  CURRENT_ACCOUNT_EXPORT_VERSION,
} from "@/lib/account-transfer";
import { downloadProjectIcon } from "@/lib/server/project-icon";
import { decodeView } from "@/lib/server/view-content";
import { decodeRoutine } from "@/lib/server/routine-content";
import { decodeProject } from "@/lib/server/project-content";
import { decodePageProjection } from "@/lib/server/page-content";
import { decodeUserAiKeyRow, type UserAiKeyRow } from
  "@/lib/server/user-ai-key-content";
import { downloadAttachment } from "@/lib/server/attachments";
import { decodeAttachmentRow, type AttachmentTable } from
  "@/lib/server/attachment-content";
import { getScratchpadRow } from "@/lib/server/scratchpad";
import { readStatEvents } from "@/lib/server/stat-events";
import { hydrateNumoUserMessages } from "@/lib/server/numo/user-message-content";
import { hydrateNumoFinalMessages } from "@/lib/server/numo/final-content";
import { hydrateNumoToolMessages } from "@/lib/server/numo/tool-content";
import { decodeConversationTitle } from
  "@/lib/server/numo/conversation-title-content";

/**
 * Export of account data (MIN-119, GDPR art. 15 and 20).
 *
 * The export covers exactly what deleting the account destroys
 * (`lib/server/account-deletion.ts`), plus what the person wrote elsewhere.
 * The symmetry is deliberate: the export is what people take before leaving,
 * so it must not be narrower than the deletion.
 *
 * It contains:
 * - the entire content of the projects the person owns, which are the ones
 *   deleting the account takes away, members included;
 * - issues they created or were assigned in projects they can still access,
 *   plus the comments they wrote;
 * - everything strictly personal: cycles, notepad, assistant conversations,
 *   notifications, statistics, preferences.
 *
 * It does not contain:
 * - content of other people's projects that they did not write: it is not
 *   their data in the sense of article 20, and the application already shows
 *   it to them;
 * - secrets such as API keys, OAuth tokens, repository credentials and
 *   billing identifiers. File bytes are included for transfer, but an export
 *   sits in a downloads folder, so no key, token or fingerprint leaves here:
 *   API keys appear only as the prefix already shown on screen, Git
 *   connections only as the name of the linked account.
 */

type Row = Record<string, unknown>;

/**
 * Minimal shape of a PostgREST response. Rows arrive as `unknown` and leave
 * as JSON, so the export does not declare an interface per table.
 */
interface QueryResult {
  data: unknown;
  error: { message: string } | null;
}

/** Throws instead of returning an empty batch: a silently truncated export is worse than none. */
function unwrap(table: string, result: QueryResult): unknown {
  if (result.error) throw new Error(`${table}: ${result.error.message}`);
  return result.data;
}

function list(table: string, result: QueryResult): Row[] {
  return (unwrap(table, result) as Row[] | null) ?? [];
}

function one(table: string, result: QueryResult): Row | null {
  return (unwrap(table, result) as Row | null) ?? null;
}

/** Include file bytes so a transfer can recreate attachments on another instance. */
async function includeStorageBytes(
  service: ReturnType<typeof getServiceClient>,
  rows: Row[],
  table: AttachmentTable,
  actorId: string,
): Promise<Row[]> {
  return Promise.all(
    rows.map(async (stored) => {
      const row = await decodeAttachmentRow(table, stored, actorId);
      const storagePath = row.storage_path;
      if (typeof storagePath !== "string" || !storagePath) return row;
      const data = await downloadAttachment(service, storagePath);
      if (!data) throw new Error(`attachments/${storagePath}: download failed`);
      return {
        ...row,
        storage_base64: data.toString("base64"),
      };
    }),
  );
}

async function includeProjectIcons(
  _service: ReturnType<typeof getServiceClient>,
  projects: Row[],
): Promise<Row[]> {
  return Promise.all(
    projects.map(async (project) => {
      const id = project.id as string;
      const data = await downloadProjectIcon(id);
      if (!data) return project;
      return {
        ...project,
        project_icon_base64: data.bytes.toString("base64"),
        project_icon_mime_type: data.mimeType,
      };
    }),
  );
}

// The export holds everything the account holds, trash included (MIN-133): a
// GDPR export must not hide data that still exists. `deleted_at` says which
// rows were awaiting purge. The page body (`content`) is included, since a
// page is its document.
const PAGE_COLUMNS =
  "id, project_id, parent_id, title, icon, content, position, favorite, version, " +
  "created_by, updated_by, created_at, updated_at, deleted_at, deleted_by, " +
  "database_schema, database_revision, database_title_name, property_values, " +
  "encrypted_content, encryption_version";

const ISSUE_COLUMNS =
  "id, project_id, number, title, description, plan, status, priority, effort, " +
  "assignee_id, due_date, position, created_by, created_at, updated_at, completed_at, " +
  "deleted_at, deleted_by, objective_id, parent_id, cycle_id, recurrence, recurrence_interval, " +
  "recurrence_series_id, remote_provider, remote_repo_id, remote_number, remote_url, " +
  "automation_override";

/**
 * What the reader of the file needs to know, one entry per section of the file
 * (`lib/account-data-manifest.ts` lists them; `account-export.test.ts` fails
 * when one is missing). The file is part of the export, so the text is
 * written for the person who opens it.
 */
export const ACCOUNT_EXPORT_README: Record<string, string> = {
  about:
    "Export of the personal data tied to this minddy account, provided under articles 15 and 20 " +
    "of the GDPR. Sections marked \"restored by import\" come back when you import this file into " +
    "a minddy account; the others are there to read and keep, and an import ignores them.",
  secrets:
    "No key, token or password is in this file. Where a section lists a credential, it only " +
    "carries what the settings screens already display, such as a name or a prefix.",
  contact: CONTACT_EMAIL,
  account:
    "Your login identity (id, email, providers, dates) and the settings saved on the account. " +
    "Restored by import: your preferences (language, appearance, notifications, Smart Fill, cycles, " +
    "Numo and keyboard settings, onboarding progress, dictation vocabulary). The id, email and sign-in " +
    "details stay with the destination account.",
  numo_preferences:
    "Your Numo defaults: model, reasoning level and the choice per task tier. Restored by import.",
  decision_preferences:
    "How Numo handles decisions on your behalf, with its provider and model. Restored by import.",
  numo_memories:
    "What Numo remembers about you and your projects. Restored by import.",
  numo_journal_entries:
    "Numo's working journal: notes it kept about what it did and noticed, with their source and " +
    "dates. Export only: it describes a moment, so an import does not bring it back.",
  numo_watches:
    "Reminders and watches Numo set for you on records. Export only: a watch belongs to the " +
    "moment and the records it followed, so an import does not bring it back.",
  numo_home_briefs:
    "The briefs Numo wrote for your home screen, with their suggestions. Export only: they " +
    "summarize the journal, so an import does not bring them back.",
  owned_projects:
    "Full content of the projects you own, including their AI instructions and icon. Deleting your " +
    "account deletes these projects, their issues and their members. Restored by import.",
  memberships:
    "Your role in each project you belong to. An import checks it to decide what you may write, but " +
    "does not create it: the project owner grants access at the destination.",
  hidden_projects:
    "Projects you hid from your sidebar and lists. Restored by import for the projects that exist at " +
    "the destination and that you can access; the other ids are dropped.",
  issues:
    "Issues you created or that are assigned to you, plus all the issues of the projects you own. " +
    "Restored by import.",
  comments:
    "Comments on those issues. Restored by import.",
  attachments:
    "Resources you added: files with their content so they can be transferred, links with their " +
    "URL, and project pages referenced by id. Restored by import.",
  page_files:
    "Files and images you placed inside the body of a page, content included so they can be " +
    "transferred. They are listed apart from attachments: they are part of the document, not " +
    "attached to an issue. Restored by import.",
  pages:
    "The wiki pages of the projects you own, body included. The document is stored as JSON, the " +
    "same as the editor holds. A page can also be exported as Markdown from its menu in the " +
    "app. Restored by import.",
  objectives:
    "The objectives of your projects. Restored by import.",
  categories:
    "The categories of your projects. Restored by import.",
  issue_categories:
    "Which categories each issue carries. Restored by import.",
  views:
    "Your saved views, with their filters. Restored by import.",
  agent_routines:
    "The routines of your projects: their trigger, instructions and schedule. Restored by import.",
  cycles:
    "Your cycles and what they contain. Restored by import.",
  scratchpad:
    "Your personal scratchpad. Restored by import.",
  assistant_conversations:
    "Your Numo conversations with all their messages. Restored by import.",
  notifications:
    "Your inbox notifications. Restored by import.",
  push_devices:
    "The devices registered for push notifications: transport, label, state and dates. The " +
    "endpoints and keys are secrets and are not included. Export only.",
  statistics:
    "The activity events that feed your statistics. Restored by import.",
  billing:
    "Your subscription state, without payment or Stripe identifiers. Export only: billing is not " +
    "transferred between accounts.",
  ai_usage:
    "The ledger of AI calls made for the account. Export only: it is minddy's usage record, so an " +
    "import never writes it.",
  api_keys:
    "Your API keys: name, displayed prefix and dates. The key itself is never exported. Export only.",
  connected_apps:
    "The apps you authorized to access your account. Export only: authorize them again at the " +
    "destination.",
  git_connections:
    "The Git accounts linked to your projects, by account name. Tokens never leave. Export only.",
  git_user_identities:
    "Your linked Git identities, by account name. Tokens never leave. Export only.",
  model_keys:
    "The AI provider keys you added: provider, displayed prefix, base URL and dates. The key itself " +
    "is never exported. Export only.",
};

export interface AccountExport {
  transfer_format: typeof ACCOUNT_TRANSFER_FORMAT;
  transfer_version: number;
  format_version: number;
  exported_at: string;
  /** What the reader needs to know to understand the file. */
  readme: Record<string, string>;
  account: Row;
  numo_preferences?: Row[];
  /** The account's decision engine, provider and model (MIN-980). */
  decision_preferences?: Row[];
  /** Numo's memory (MIN-915), decrypted for its owner. */
  numo_memories?: Row[];
  /**
   * Numo's journal (MIN-927), decrypted for its owner. Export only: it is
   * Numo's working state about the moment it was written, so an import into
   * another account does not bring it back.
   */
  numo_journal_entries?: Row[];
  /**
   * Numo's reminders (MIN-923), decrypted for their owner. Export only, like
   * the journal: a reminder belongs to the moment and the records it watched.
   */
  numo_watches?: Row[];
  /**
   * Numo's word on the home page (MIN-930), every kept version, decrypted for
   * its owner. Export only, like the journal it sums up.
   */
  numo_home_briefs?: Row[];
  owned_projects: Row[];
  memberships: Row[];
  /** Projects hidden from my own navigation (MIN-692). Optional in older exports. */
  hidden_projects?: Row[];
  issues: Row[];
  comments: Row[];
  attachments: Row[];
  page_files: Row[];
  pages: Row[];
  objectives: Row[];
  categories: Row[];
  issue_categories: Row[];
  views: Row[];
  agent_routines: Row[];
  cycles: Row[];
  scratchpad: Row | null;
  assistant_conversations: Row[];
  notifications: Row[];
  push_devices: Row[];
  statistics: Row[];
  billing: Row | null;
  ai_usage: Row[];
  api_keys: Row[];
  connected_apps: Row[];
  git_connections: Row[];
  git_user_identities: Row[];
  model_keys: Row[];
}

/**
 * Collects an account's export. It reads with the service key: the person may
 * see everything about their own data, and going through RLS would only mean
 * carrying their session down to here.
 */
export async function buildAccountExport(userId: string): Promise<AccountExport> {
  const service = getServiceClient();

  const { data: authUser, error: authError } = await service.auth.admin.getUserById(userId);
  if (authError || !authUser?.user) {
    throw new Error(authError?.message ?? "Account not found");
  }
  const user = authUser.user;

  // Owned projects: the export gives their entire content, since deleting the
  // account deletes them too.
  const ownedProjectRows = list(
    "projects",
    await service
      .from("projects")
      .select("*")
      .eq("owner_id", userId)
      .order("created_at")
  );
  const projectFields = ["id", "name", "key", "color", "created_at",
    "updated_at", "deleted_at", "smart_assign_enabled", "smart_assign_from_status",
    "smart_assign_rules", "auto_assign_enabled", "feedback_review_enabled",
    "feedback_review_skip_over_budget", "automations_enabled", "automations",
    "feedback_translate_enabled", "feedback_team_language",
    "feedback_no_translate_languages", "orb_seed", "ai_language"];
  const ownedProjects = await Promise.all(ownedProjectRows.map(async (row) => {
    const plain = await decodeProject(row, userId);
    return {
      ...Object.fromEntries(projectFields.map((field) => [field, plain[field]])),
      // What the owner told Smart Fill and Smart Assign (MIN-988), kept in
      // its own sealed row.
      ai_instructions: await readAiInstructions(service, row.id as string, userId),
    };
  }));
  const exportedProjects = await includeProjectIcons(service, ownedProjects);
  const ownedIds = exportedProjects.map((p) => p.id as string);
  const membershipsResult = await service.from("project_members")
    .select("project_id, role, created_at").eq("user_id", userId);
  const memberIds = list("project_members", membershipsResult)
    .map((membership) => membership.project_id as string);
  const readableIssueProjectIds = [...new Set([...ownedIds, ...memberIds])];
  // Personal navigation preference (MIN-692): which projects I hid.
  const hiddenProjects = list("hidden_projects", await service
    .from("hidden_projects")
    .select("project_id, hidden_at")
    .eq("user_id", userId)
    .order("hidden_at"));

  // Page typing still pending in the collaboration journal is written into
  // the rows first, so the export holds the latest text (MIN-688).
  await materializePendingProjectPages(service, ownedIds);
  const [
    numoPreferences,
    decisionPreferences,
    memberships,
    ownedIssues,
    myIssues,
    comments,
    attachments,
    pageFiles,
    pages,
    objectives,
    categories,
    views,
    routines,
    cycles,
    scratchpad,
    conversations,
    notifications,
    pushDevices,
    statistics,
    billing,
    aiUsage,
    apiKeys,
    grants,
    gitConnections,
    gitIdentities,
    modelKeys,
  ] = await Promise.all([
    service.from("user_numo_preferences").select("provider,model,reasoning_level,light_model,light_reasoning_level,complex_model,complex_reasoning_level,updated_at").eq("user_id", userId),
    service.from("user_ai_decision_preferences")
      .select("engine,provider,model,model_engine,updated_at").eq("user_id", userId),
    Promise.resolve(membershipsResult),
    ownedIds.length
      ? issueStore(service).select(ISSUE_COLUMNS).in("project_id", ownedIds)
      : Promise.resolve({ data: [] as Row[], error: null }),
    readableIssueProjectIds.length
      ? issueStore(service).select(ISSUE_COLUMNS)
          .in("project_id", readableIssueProjectIds)
          .or(`created_by.eq.${userId},assignee_id.eq.${userId}`)
      : Promise.resolve({ data: [] as Row[], error: null }),
    commentStore(service, "comments", userId)
      .select(
        "id, issue_id, parent_id, body, via_assistant, via_mcp, created_at, updated_at"
      )
      .eq("author_id", userId)
      .order("created_at"),
    service
      .from("attachments")
      .select(
        "id, project_id, issue_id, comment_id, objective_id, kind, url, page_id, " +
          "storage_path, icon_data_url, preview_data_url, file_name, mime_type, size_bytes, created_at"
      )
      .eq("created_by", userId)
      .order("created_at"),
    // Files placed inside a page (MIN-280). They live in a table apart from
    // resources, so they need their own read here.
    service
      .from("page_files")
      .select(
        "id, project_id, page_id, storage_path, file_name, mime_type, size_bytes, created_at"
      )
      .eq("created_by", userId)
      .order("created_at"),
    // The wiki of owned projects (MIN-283), body included. Trashed pages are
    // exported like issues; `deleted_at` says which were awaiting purge.
    ownedIds.length
      ? service
          .from("pages")
          .select(PAGE_COLUMNS)
          .in("project_id", ownedIds)
          .order("created_at")
      : Promise.resolve({ data: [] as Row[], error: null }),
    ownedIds.length
      ? objectiveStore(service).select("*").in("project_id", ownedIds)
      : Promise.resolve({ data: [] as Row[], error: null }),
    ownedIds.length
      ? categoryStore(service)
          .select("id, project_id, name, color, position, created_at")
          .in("project_id", ownedIds)
          .order("created_at")
      : Promise.resolve({ data: [] as Row[], error: null }),
    service.from("views").select("*").eq("user_id", userId),
    ownedIds.length
      ? service.from("agent_routines").select("*").in("project_id", ownedIds)
      : Promise.resolve({ data: [] as Row[], error: null }),
    service.from("cycles").select("*").eq("user_id", userId).order("start_date"),
    getScratchpadRow(service, userId),
    service
      .from("conversations")
      .select("id, project_id, title, created_at, updated_at")
      .eq("user_id", userId)
      .order("created_at"),
    service
      .from("notifications")
      .select(
        "id, project_id, type, issue_id, comment_id, read_at, created_at",
      )
      .eq("user_id", userId)
      .order("created_at"),
    // Devices subscribed to push notifications (MIN-183). Never `endpoint`,
    // `p256dh` or `auth`: together they are the ability to push to this person,
    // so they would be one more secret in a downloadable file. The label
    // already says which device it is.
    service
      .from("push_subscriptions")
      .select("*")
      .eq("user_id", userId)
      .order("created_at"),
    readStatEvents(service, userId),
    service
      .from("billing_accounts")
      .select(
        "user_id, email, stripe_plan_id, stripe_subscription_status, stripe_current_period_start, " +
          "stripe_current_period_end, stripe_cancel_at_period_end, created_at"
      )
      .eq("user_id", userId)
      .maybeSingle(),
    // AI consumption: what was used, not what it cost. The dollar amount of
    // the ledger stays internal (usage is shown as a percentage of the budget
    // in the product); it is Minddy's billing data, not the person's.
    service
      .from("ai_usage")
      .select("feature, model, total_tokens, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(5000),
    // API keys: the prefix is what the settings already show. `key_hash`
    // never leaves: it is the secret, even as a fingerprint.
    service
      .from("api_keys")
      .select("*")
      .eq("user_id", userId)
      .order("created_at"),
    service
      .from("oauth_grants")
      .select("client_id, scope, created_at, last_used_at, revoked_at")
      .eq("user_id", userId)
      .order("created_at"),
    service
      .from("git_connections")
      .select("provider, account_login, account_type, repository_selection, created_at")
      .eq("user_id", userId)
      .order("created_at"),
    // Personal git account (MIN-144): the login and the provider, never the
    // tokens (same rule as above).
    service
      .from("git_user_identities")
      .select("provider, account_login, provider_account_id, created_at")
      .eq("user_id", userId)
      .order("created_at"),
    service
      .from("user_ai_keys")
      .select("id, user_id, provider, key_encrypted, key_prefix, base_url, feature_models, encrypted_content, encryption_version, created_at, last_used_at")
      .eq("user_id", userId)
      .order("created_at"),
  ]);

  const conversationRows = list("conversations", conversations);
  const conversationIds = conversationRows.map((c) => c.id as string);
  const messages = conversationIds.length
    ? (await hydrateNumoToolMessages(service,
      await hydrateNumoFinalMessages(service,
        await hydrateNumoUserMessages(service, list(
        "assistant_messages",
        await service
          .from("assistant_messages")
          .select("id, conversation_id, role, content, context, metadata, tool_calls, tool_call_id, tool_name, created_at")
          .in("conversation_id", conversationIds)
          .order("created_at")
      ), userId), userId), userId)).map(({ conversation_id, role, content,
        context, metadata, tool_calls, tool_call_id, tool_name, created_at }) =>
        ({ conversation_id, role, content, context, metadata, tool_calls,
          tool_call_id, tool_name, created_at }))
    : [];

  const messagesByConversation = new Map<string, Row[]>();
  for (const message of messages) {
    const key = message.conversation_id as string;
    const bucket = messagesByConversation.get(key);
    if (bucket) bucket.push(message);
    else messagesByConversation.set(key, [message]);
  }

  // An issue of an owned project can also be one the person created:
  // deduplicate so it is not written twice.
  const issuesById = new Map<string, Row>();
  for (const issue of [...list("issues", ownedIssues), ...list("issues", myIssues)]) {
    issuesById.set(issue.id as string, issue);
  }

  const ownedIssueIds = list("issues", ownedIssues).map((issue) => issue.id as string);
  const issueCategories = ownedIssueIds.length
    ? list(
        "issue_categories",
        await service
          .from("issue_categories")
          .select("issue_id, category_id")
          .in("issue_id", ownedIssueIds),
      )
    : [];
  const exportedAttachments = await includeStorageBytes(
    service,
    list("attachments", attachments),
    "attachments", userId,
  );
  const exportedPageFiles = await includeStorageBytes(service,
    list("page_files", pageFiles), "page_files", userId);

  const billingRow = one("billing_accounts", billing);
  const exportedBilling = billingRow
    ? await decodeBillingAccount(userId, billingRow as Row & {
      user_id: string; email: string | null }) : null;
  return {
    transfer_format: ACCOUNT_TRANSFER_FORMAT,
    transfer_version: ACCOUNT_TRANSFER_VERSION,
    format_version: CURRENT_ACCOUNT_EXPORT_VERSION,
    exported_at: new Date().toISOString(),
    readme: ACCOUNT_EXPORT_README,
    account: {
      id: user.id,
      email: user.email ?? null,
      display_name:
        (user.user_metadata?.display_name as string | undefined) ??
        (user.user_metadata?.full_name as string | undefined) ??
        null,
      providers: user.app_metadata?.providers ?? [],
      created_at: user.created_at,
      last_sign_in_at: user.last_sign_in_at ?? null,
      email_confirmed_at: user.email_confirmed_at ?? null,
      user_metadata: user.user_metadata ?? {},
    },
    numo_preferences: list("user_numo_preferences", numoPreferences),
    decision_preferences: list("user_ai_decision_preferences", decisionPreferences),
    numo_memories: (await listNumoMemories(service, userId)).map((memory) => ({
      id: memory.id, project_id: memory.project_id, content: memory.content,
      created_at: memory.created_at, updated_at: memory.updated_at,
    })),
    numo_journal_entries: (await listAllJournalEntries(service, userId)).map((entry) => ({
      id: entry.id, project_id: entry.project_id, content: entry.content,
      source: entry.source, created_at: entry.created_at, seen_at: entry.seen_at,
      closed_at: entry.closed_at, closed_reason: entry.closed_reason,
    })),
    numo_watches: (await listAllNumoWatches(service, userId)).map(({ user_id: _owner, ...watch }) => watch),
    numo_home_briefs: (await listAllHomeBriefs(service, userId)).map((brief) => ({
      id: brief.id, content: brief.content, suggestions: brief.suggestions,
      generated_at: brief.generated_at,
    })),
    owned_projects: exportedProjects,
    memberships: list("project_members", memberships),
    hidden_projects: hiddenProjects,
    issues: [...issuesById.values()],
    comments: list("comments", comments),
    attachments: exportedAttachments,
    page_files: exportedPageFiles,
    pages: await Promise.all(list("pages", pages).map((row) =>
      decodePageProjection(row, userId))),
    objectives: list("objectives", objectives),
    categories: list("categories", categories),
    issue_categories: issueCategories,
    views: await Promise.all(list("views", views).map((row) =>
      decodeView(row, userId))),
    agent_routines: await Promise.all(list("agent_routines", routines).map((row) =>
      decodeRoutine(row, userId))),
    cycles: list("cycles", cycles),
    scratchpad: scratchpad ? { content: scratchpad.content, updated_at: scratchpad.updated_at } : null,
    assistant_conversations: await Promise.all(conversationRows.map(async (c) => ({
      ...c,
      title: await decodeConversationTitle(userId, c.id as string,
        c.title as string | null, userId),
      messages: messagesByConversation.get(c.id as string) ?? [],
    }))),
    notifications: list("notifications", notifications),
    push_devices: await Promise.all(list("push_subscriptions", pushDevices)
      .map(async (row) => {
        const device = await openPush(row as StoredPush & Record<string, unknown>);
        return { transport: device.transport, device_label: device.device_label,
          enabled: device.enabled, created_at: device.created_at,
          last_push_at: device.last_push_at };
      })),
    statistics,
    billing: exportedBilling,
    ai_usage: list("ai_usage", aiUsage),
    api_keys: await Promise.all(list("api_keys", apiKeys).map(async (row) => {
      const content = await decodeApiKeyContent(row as StoredApiKey);
      return { name: content.name, key_prefix: row.key_prefix,
        created_at: row.created_at, last_used_at: row.last_used_at,
        revoked_at: row.revoked_at };
    })),
    connected_apps: list("oauth_grants", grants),
    git_connections: list("git_connections", gitConnections),
    git_user_identities: list("git_user_identities", gitIdentities),
    model_keys: await Promise.all(list("user_ai_keys", modelKeys).map(
      async (row) => {
        const plain = await decodeUserAiKeyRow(row as UserAiKeyRow, userId);
        return { provider: plain.provider, key_prefix: plain.key_prefix,
          base_url: plain.base_url, created_at: plain.created_at,
          last_used_at: plain.last_used_at };
      })),
  };
}
