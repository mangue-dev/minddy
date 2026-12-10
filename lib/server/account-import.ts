import "server-only";

import type { AccountTransferDocument } from "@/lib/account-transfer";
import { getServiceClient } from "@/lib/supabase-service";
import { withRoutineEventsSuppressed } from "@/lib/server/supabase-fetch";
import { importAssistantConversations } from "./account-import/conversations";
import { importAttachments } from "./account-import/attachments";
import {
  importComments,
  importIssueCategories,
  importIssues,
  importNotifications,
  importStatistics,
} from "./account-import/issues";
import { importPageFiles, importPages } from "./account-import/pages";
import {
  importAccountMetadata,
  importCycles,
  importDecisionPreferences,
  importNumoMemories,
  importNumoPreferences,
  importScratchpad,
  importViews,
} from "./account-import/personal";
import {
  importCategories,
  importHiddenProjects,
  importMemberships,
  importObjectives,
  importOwnedProjects,
} from "./account-import/projects";
import { importAgentRoutines } from "./account-import/routines";
import { enforceAccountImportLimits, validateAccountImportScope } from "./account-import/scope";
import {
  stringValue,
  type AccountImportResult,
  type ImportContext,
  type SectionImport,
} from "./account-import/shared";

export {
  AccountImportQuotaError,
  AccountImportScopeError,
  type AccountImportResult,
} from "./account-import/shared";

/**
 * The sections the import restores, in the order it writes them. A later
 * section reads the id maps of the earlier ones (issues need objectives and
 * cycles, comments need issues, routines need pages). `memberships` writes
 * nothing: it only reports whether the importer already belongs to the
 * project. A section of the file that is absent here is export only; see
 * `lib/account-data-manifest.ts`.
 */
export const ACCOUNT_IMPORT_SECTIONS: readonly SectionImport[] = [
  { section: "owned_projects", run: importOwnedProjects },
  { section: "objectives", run: importObjectives },
  { section: "categories", run: importCategories },
  { section: "cycles", run: importCycles },
  { section: "issues", run: importIssues },
  { section: "issue_categories", run: importIssueCategories },
  { section: "pages", run: importPages },
  { section: "page_files", run: importPageFiles },
  { section: "comments", run: importComments },
  { section: "attachments", run: importAttachments },
  { section: "numo_preferences", run: importNumoPreferences },
  { section: "decision_preferences", run: importDecisionPreferences },
  { section: "numo_memories", run: importNumoMemories },
  { section: "scratchpad", run: importScratchpad },
  { section: "views", run: importViews },
  { section: "agent_routines", run: importAgentRoutines },
  { section: "assistant_conversations", run: importAssistantConversations },
  { section: "notifications", run: importNotifications },
  { section: "statistics", run: importStatistics },
  { section: "memberships", run: importMemberships },
  { section: "hidden_projects", run: importHiddenProjects },
  { section: "account", run: importAccountMetadata },
];

async function importAccountTransferCore(
  document: AccountTransferDocument,
  userId: string,
): Promise<AccountImportResult> {
  const service = getServiceClient();
  const scope = await validateAccountImportScope(service, document, userId);
  await enforceAccountImportLimits(service, document, userId, scope);
  const warnings: string[] = [];
  const context: ImportContext = {
    service,
    document,
    userId,
    sourceUserId: stringValue(document.account, "id") ?? "",
    scope,
    warnings,
    result: {
      projects: 0,
      issues: 0,
      pages: 0,
      objectives: 0,
      comments: 0,
      attachments: 0,
      personalData: 0,
      membershipsRestored: 0,
      remappedIds: 0,
      skippedMemberships: 0,
      warnings,
    },
    ids: {
      projects: new Map(),
      objectives: new Map(),
      categories: new Map(),
      cycles: new Map(),
      issues: new Map(),
      pages: new Map(),
      comments: new Map(),
    },
    ownedTargets: new Set(),
    issueProjects: new Map(),
    pageSchemas: new Map(),
  };
  for (const { run } of ACCOUNT_IMPORT_SECTIONS) await run(context);
  return context.result;
}

/** Import snapshots without replaying product-event triggers. */
export async function importAccountTransfer(document: AccountTransferDocument, userId: string): Promise<AccountImportResult> {
  return withRoutineEventsSuppressed(() => importAccountTransferCore(document, userId));
}
