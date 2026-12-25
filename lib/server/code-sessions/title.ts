import "server-only";

import type { CodeAgentCli } from "@/lib/code-agent/capabilities";
import { surfaceForModelKey } from "@/lib/ai-surfaces";
import { generateShortTitle, SHORT_TITLE_MODEL_KEY } from "@/lib/server/short-title";
import { hasUsageBudget } from "@/lib/server/usage";

import { updateCodeSession, type CodeSessionRow } from "./repository";

/**
 * The CLIs that name their own conversations, and publish the name: the
 * session takes theirs (a `title` event) rather than one written here.
 * OpenCode does; Claude Code's stream and Codex's app server publish none.
 */
const CLIS_THAT_TITLE: ReadonlySet<CodeAgentCli> = new Set(["opencode"]);

export function writesOwnCodeTitle(cli: CodeAgentCli): boolean {
  return CLIS_THAT_TITLE.has(cli);
}

/**
 * Titles a new code conversation from its first message (MIN-1197), with the
 * small model and the rules that title Numo's conversations, in the language
 * of the app. Billed to the person who wrote the message, under `code_title`;
 * without budget left, the conversation keeps the first line of its message.
 * Never throws: a failure leaves that first line too.
 */
export async function titleCodeSession(input: {
  row: Pick<CodeSessionRow, "id" | "user_id" | "project_id" | "heartbeat_at" | "pull_request_id" | "without_folder">;
  userId: string;
  message: string;
  locale: string;
}): Promise<void> {
  const { row, userId, message, locale } = input;
  try {
    if (!(await hasUsageBudget(userId, surfaceForModelKey(SHORT_TITLE_MODEL_KEY), SHORT_TITLE_MODEL_KEY))) return;
    const title = await generateShortTitle({
      text: message,
      kind: "code",
      locale,
      usage: { feature: "code_title", userId, projectId: row.project_id },
    });
    if (!title) return;
    await updateCodeSession(row, { title });
  } catch (error) {
    console.error("[code-title] failed:", (error as Error).message);
  }
}
