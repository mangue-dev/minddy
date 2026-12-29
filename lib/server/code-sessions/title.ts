import "server-only";

import type { CodeAgentCli } from "@/lib/code-agent/capabilities";
import { surfaceForModelKey } from "@/lib/ai-surfaces";
import { readMinddyPrompt } from "@/lib/minddy-prompt";
import { issueStore, loadIssueTitles } from "@/lib/server/issue-store";
import { generateShortTitle, SHORT_TITLE_MODEL_KEY } from "@/lib/server/short-title";
import { hasUsageBudget } from "@/lib/server/usage";
import { getServiceClient } from "@/lib/supabase-service";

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

type TitledSession = Pick<CodeSessionRow,
  "id" | "user_id" | "project_id" | "issue_id" | "heartbeat_at" | "pull_request_id" | "without_folder">;

/** Issues whose titles are given to the titler: a longer selection is named by its first ones. */
const MAX_TITLED_ISSUES = 10;

/**
 * The titles of the issues a conversation is about: the session's own issue,
 * else those of its project the message names, as a launch on several issues
 * does. The caller could write in that project when the session was created.
 */
async function issueTitles(row: TitledSession, userId: string, message: string): Promise<string[]> {
  if (!row.project_id) return [];
  const client = getServiceClient();
  if (row.issue_id) {
    return [...(await loadIssueTitles(client, [row.issue_id], [row.project_id], userId)).values()];
  }
  const named = [...message.matchAll(/\b([A-Z][A-Z0-9]*)-(\d{1,9})\b/g)];
  if (named.length === 0) return [];
  const { data: project } = await client.from("projects").select("key").eq("id", row.project_id).maybeSingle();
  const key = (project as { key: string } | null)?.key;
  const numbers = [...new Set(named.flatMap(([, prefix, number]) => (prefix === key ? [Number(number)] : [])))]
    .slice(0, MAX_TITLED_ISSUES);
  if (!key || numbers.length === 0) return [];
  const { data, error } = await issueStore(client, userId).select("number, title")
    .eq("project_id", row.project_id).in("number", numbers).is("deleted_at", null);
  if (error) throw new Error("Unable to read the issues a message names");
  const titles = new Map(((data ?? []) as Array<{ number: number; title: string }>)
    .map((issue) => [issue.number, issue.title]));
  return numbers.flatMap((number) => titles.get(number) ?? []);
}

/**
 * What the titler reads (MIN-1409): the issues' titles, then the message. A
 * prompt minddy wrote names its issue by identifier alone, among instructions
 * for the agent: only what it asks for is kept.
 */
async function titleSource(row: TitledSession, userId: string, message: string): Promise<string> {
  const titles = await issueTitles(row, userId, message).catch((error: unknown) => {
    console.error("[code-title] issue titles unavailable:", (error as Error).message);
    return [];
  });
  const prompt = readMinddyPrompt(message);
  const asked = prompt?.kind === "issue_request" ? prompt.request
    : prompt?.kind === "issue" ? message.split("\n", 1)[0] : message;
  if (titles.length === 0) return asked;
  return `${titles.map((title) => `Issue: ${title.replace(/\s+/g, " ").trim()}`).join("\n")}\n\nMessage: ${asked}`;
}

/**
 * Titles a new code conversation from its first message (MIN-1197) and the
 * titles of the issues it is about, with the small model and the rules that
 * title Numo's conversations, in the language of the app. Billed to the person
 * who wrote the message, under `code_title`; without budget left, the
 * conversation keeps its provisional title. Never throws: a failure leaves
 * that title too.
 */
export async function titleCodeSession(input: {
  row: TitledSession;
  userId: string;
  message: string;
  locale: string;
}): Promise<void> {
  const { row, userId, message, locale } = input;
  try {
    if (!(await hasUsageBudget(userId, surfaceForModelKey(SHORT_TITLE_MODEL_KEY), SHORT_TITLE_MODEL_KEY))) return;
    const title = await generateShortTitle({
      text: await titleSource(row, userId, message),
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
