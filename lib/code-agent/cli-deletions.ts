import type { DesktopCodeBridge } from "@/lib/desktop/bridge";
import type { CodeSessionDeletion } from "./desktop";
import { clearCodeQueue } from "./message-queue";

/**
 * Deletes, on the computer that ran them, the CLI sessions of deleted
 * conversations (MIN-1361), and returns the conversations whose session is
 * gone. The others are handed over again later. One at a time: each may start
 * a CLI.
 */
export async function deleteCodeCliSessions(bridge: Pick<DesktopCodeBridge, "deleteSession">,
  deletions: readonly CodeSessionDeletion[]): Promise<string[]> {
  const gone: string[] = [];
  for (const deletion of deletions) {
    clearCodeQueue(deletion.sessionId);
    if (await bridge.deleteSession?.(deletion).catch(() => false)) gone.push(deletion.sessionId);
  }
  return gone;
}
