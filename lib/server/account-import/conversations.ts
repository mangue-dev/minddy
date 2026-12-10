import "server-only";

import { randomUUID } from "node:crypto";
import type { TransferRow } from "@/lib/account-transfer";
import { mapId, pick, upsertRows, uuidValue, type ImportContext } from "./shared";

export async function importAssistantConversations(context: ImportContext): Promise<void> {
  const { service, document, userId, result } = context;
  const projectIds = context.ids.projects;
  const { encodeConversationTitle, shouldProtectConversationTitle } = await import(
    "@/lib/server/numo/conversation-title-content"
  );
  const { encodeNumoUserMessage, shouldProtectNumoUserMessages } = await import(
    "@/lib/server/numo/user-message-content"
  );
  const { encodeNumoFinalMessage, shouldProtectNumoFinalContent } = await import(
    "@/lib/server/numo/final-content"
  );
  const { encodeNumoToolMessage, shouldProtectNumoToolContent } = await import(
    "@/lib/server/numo/tool-content"
  );
  const protectConversationTitles = await shouldProtectConversationTitle(service);
  const protectUserMessages = await shouldProtectNumoUserMessages(service);
  const protectFinalMessages = await shouldProtectNumoFinalContent(service);
  const protectToolMessages = await shouldProtectNumoToolContent(service);
  const conversations = (await Promise.all(document.assistant_conversations.map(async (source) => {
    const id = uuidValue(source, "id");
    if (!id) return null;
    const title = typeof source.title === "string" ? source.title : null;
    return {
      id,
      project_id: mapId(source.project_id, projectIds),
      user_id: userId,
      title: protectConversationTitles
        ? await encodeConversationTitle(userId, id, title) : title,
      created_at: source.created_at,
      updated_at: source.updated_at,
    };
  }))).filter((row): row is NonNullable<typeof row> => row !== null);
  await upsertRows(service, "conversations", conversations);
  for (const conversation of document.assistant_conversations) {
    const conversationId = uuidValue(conversation, "id");
    const messages = Array.isArray(conversation.messages)
      ? await Promise.all((conversation.messages as unknown[]).flatMap((message) => {
          if (!message || typeof message !== "object") return [];
          const row = message as TransferRow;
          return conversationId
            ? [{ ...pick(row, ["role", "content", "context", "metadata",
              "tool_calls", "tool_call_id", "tool_name", "created_at"]),
              conversation_id: conversationId }]
            : [];
        }).map(async (row: TransferRow & { conversation_id: string }) => {
          if (row.role === "assistant" &&
              Array.isArray(row.tool_calls) && row.tool_calls.length &&
              protectToolMessages) {
            const id = randomUUID();
            const stored = await encodeNumoToolMessage(userId, id, {
              role: "assistant", content: typeof row.content === "string"
                ? row.content : null,
              tool_calls: row.tool_calls,
              context: row.context ?? null, metadata: row.metadata ?? {},
            });
            return { ...row, ...stored };
          }
          if (row.role === "assistant" && protectFinalMessages) {
            const id = randomUUID();
            const stored = await encodeNumoFinalMessage(userId, id, {
              content: typeof row.content === "string" ? row.content : null,
              context: row.context ?? null, metadata: row.metadata ?? {},
              tool_call_id: typeof row.tool_call_id === "string"
                ? row.tool_call_id : null,
              tool_name: typeof row.tool_name === "string" ? row.tool_name : null,
            });
            return { ...row, ...stored };
          }
          if (row.role === "tool" && protectToolMessages) {
            const id = randomUUID();
            const stored = await encodeNumoToolMessage(userId, id, {
              role: "tool", content: typeof row.content === "string"
                ? row.content : null,
              tool_calls: null, context: row.context ?? null,
              metadata: row.metadata ?? {},
            });
            return { ...row, ...stored };
          }
          if (row.role !== "user" || !protectUserMessages) return row;
          const id = randomUUID();
          const stored = await encodeNumoUserMessage(userId, id, {
            content: typeof row.content === "string" ? row.content : null,
            context: row.context ?? null, metadata: row.metadata ?? {},
            tool_calls: row.tool_calls ?? null,
            tool_call_id: typeof row.tool_call_id === "string"
              ? row.tool_call_id : null,
            tool_name: typeof row.tool_name === "string" ? row.tool_name : null,
          });
          return { ...row, ...stored };
        }))
      : [];
    await upsertRows(service, "assistant_messages", messages);
  }
  result.personalData += conversations.length;
}
