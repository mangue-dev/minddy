import "server-only";

import { keepsCodeConversations } from "@/lib/code-agent/acp-profiles";
import { CODE_AGENT_CLIS, isCodeAgentCli } from "@/lib/code-agent/capabilities";
import type { CodeSessionDeletion } from "@/lib/code-agent/desktop";
import { getServiceClient } from "@/lib/supabase-service";
import { decodeCodeSessionRow } from "./code-session-content";
import type { CodeSessionRow } from "./repository";

/**
 * The CLI sessions of deleted conversations (MIN-1361). `archiveCodeSession`
 * sets `cli_delete_after`; the computer that ran the conversation takes the
 * deletion with its commands, now or when it is back online, and confirms it.
 * One it does not confirm (the CLI is missing, the app quit meanwhile) is
 * handed over again later, until retention purges the conversation.
 */

/** How long a computer has to confirm a deletion before it is handed over again: each try may start a CLI. */
const RETRY_MS = 6 * 60 * 60_000;

type DeletedRow = Pick<CodeSessionRow, "id" | "project_id" | "user_id" | "cli" | "native_session_id">;

/** Takes the deletions waiting for one of the caller's machines. */
export async function claimCodeSessionDeletions(userId: string, deviceId: string): Promise<CodeSessionDeletion[]> {
  const now = Date.now();
  const claim = async (keeping: boolean): Promise<DeletedRow[]> => {
    const { data, error } = await getServiceClient().from("code_sessions")
      // An agent that keeps its conversations never confirms: told once, for its process to stop.
      .update({ cli_delete_after: keeping ? null : new Date(now + RETRY_MS).toISOString() })
      .eq("device_user_id", userId).eq("device_id", deviceId)
      .not("archived_at", "is", null).lte("cli_delete_after", new Date(now).toISOString())
      .in("cli", CODE_AGENT_CLIS.filter((cli) => keepsCodeConversations(cli) === keeping))
      .select("id, project_id, user_id, cli, native_session_id");
    if (error) throw new Error("Unable to claim the CLI sessions to delete");
    return (data ?? []) as DeletedRow[];
  };
  const rows = (await Promise.all([claim(false), claim(true)])).flat();
  return (await Promise.all(rows.map(async (stored): Promise<CodeSessionDeletion[]> => {
    // One that does not open must not lose the others; it is tried again with them.
    const row = await decodeCodeSessionRow(stored, userId).catch(() => null);
    return row && isCodeAgentCli(row.cli)
      ? [{ sessionId: row.id, cli: row.cli, nativeSessionId: row.native_session_id }] : [];
  }))).flat();
}

/** Records the deletions one of the caller's machines made. */
export async function confirmCodeSessionDeletions(userId: string, deviceId: string, sessionIds: readonly string[]): Promise<void> {
  const { error } = await getServiceClient().from("code_sessions").update({ cli_delete_after: null })
    .eq("device_user_id", userId).eq("device_id", deviceId)
    .not("archived_at", "is", null).in("id", [...sessionIds]);
  if (error) throw new Error("Unable to confirm the deleted CLI sessions");
}
