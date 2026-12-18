import type { CodeEvent } from "./events";

/**
 * The agent's task list (MIN-1205): the plan a CLI keeps while it works,
 * which the chat pins above the composer. Each CLI reports it its own way,
 * and its adapter turns that into `todos` events:
 *
 * - Claude Code's task tools (`TaskCreate`, `TaskUpdate`) change one task at
 *   a time, by id: an `update`. Its former `TodoWrite` sends the whole list.
 * - Codex sends the whole plan on `turn/plan/updated`.
 * - OpenCode 1 sends the whole list on `todo.updated`, OpenCode 2 in its
 *   `todowrite` tool's input.
 *
 * Client-safe: the parsers and the chat share it.
 */

export const CODE_TODO_STATUSES = ["pending", "in_progress", "completed", "cancelled"] as const;
export type CodeTodoStatus = (typeof CODE_TODO_STATUSES)[number];
/** Tasks a `todos` event carries, and the list keeps. */
export const CODE_TODOS_MAX = 100;
/** Characters of a task kept. */
export const CODE_TODO_TEXT_MAX = 2_000;

export type CodeTodo = { id: string | null; text: string; status: CodeTodoStatus };

/** A CLI's status word, or null for one minddy does not know. */
export function codeTodoStatus(value: unknown): CodeTodoStatus | null {
  switch (value) {
    case "pending":
      return "pending";
    case "in_progress":
    case "inProgress":
      return "in_progress";
    case "completed":
      return "completed";
    case "cancelled":
      return "cancelled";
    default:
      return null;
  }
}

/**
 * A whole list as a CLI sends it, items as `{ text|content|step, status }`,
 * cut to what an event keeps. Items without text are left out.
 */
export function codeTodoList(items: unknown, textKey: string): { text: string; status: CodeTodoStatus }[] {
  if (!Array.isArray(items)) return [];
  const todos: { text: string; status: CodeTodoStatus }[] = [];
  for (const item of items) {
    if (!item || typeof item !== "object") continue;
    const fields = item as Record<string, unknown>;
    const text = typeof fields[textKey] === "string" ? (fields[textKey] as string).trim() : "";
    if (!text) continue;
    todos.push({ text: text.slice(0, CODE_TODO_TEXT_MAX), status: codeTodoStatus(fields.status) ?? "pending" });
    if (todos.length === CODE_TODOS_MAX) break;
  }
  return todos;
}

/**
 * The agent's list as the conversation's events leave it, or null when it
 * never kept one. Only the conversation's own agent counts: a sub-agent's
 * list is its own business.
 */
export function currentCodeTodos(events: readonly CodeEvent[]): CodeTodo[] | null {
  let todos: CodeTodo[] | null = null;
  for (const event of events) {
    if (event.type !== "todos" || event.parent) continue;
    if (event.mode === "replace") {
      todos = event.todos.filter((todo) => todo.text && !todo.removed).map((todo) => ({
        id: todo.id ?? null, text: todo.text ?? "", status: todo.status ?? "pending",
      }));
      continue;
    }
    const next: CodeTodo[] = [...(todos ?? [])];
    for (const change of event.todos) {
      const at = change.id ? next.findIndex((todo) => todo.id === change.id) : -1;
      if (change.removed) {
        if (at >= 0) next.splice(at, 1);
      } else if (at >= 0) {
        next[at] = { ...next[at], ...(change.text ? { text: change.text } : {}),
          ...(change.status ? { status: change.status } : {}) };
      } else if (change.text && next.length < CODE_TODOS_MAX) {
        next.push({ id: change.id ?? null, text: change.text, status: change.status ?? "pending" });
      }
    }
    todos = next;
  }
  return todos;
}
