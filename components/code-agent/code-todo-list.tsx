"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowDown01Icon, ArrowUp01Icon } from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/icon";
import { TaskCheckbox, taskStruck } from "@/components/scratchpad/task-checkbox";
import type { CodeTodo } from "@/lib/code-agent/todos";
import { cn } from "@/lib/utils";

/**
 * Whether the agent's list belongs over the composer: while it still has
 * work in it, or while a turn runs (a list it just finished stays until the
 * turn ends).
 */
export function showsCodeTodos(todos: CodeTodo[] | null, working: boolean): todos is CodeTodo[] {
  if (!todos?.length) return false;
  return working || todos.some((todo) => todo.status === "pending" || todo.status === "in_progress");
}

/**
 * The agent's task list (MIN-1205), over the composer: folded, how many are
 * done and the task under way; open, every task with the plan's checkboxes.
 */
export function CodeTodoList({ todos }: { todos: CodeTodo[] }) {
  const t = useTranslations("CodeAgent");
  const [open, setOpen] = useState(false);
  const done = todos.filter((todo) => todo.status === "completed").length;
  const current = todos.find((todo) => todo.status === "in_progress")
    ?? todos.find((todo) => todo.status === "pending") ?? todos.at(-1);
  return (
    <section aria-label={t("todosLabel")} className="rounded-lg bg-surface-sunken text-sm">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex w-full min-w-0 items-center gap-2 rounded-lg py-1.5 pr-2 pl-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
          {t("todosProgress", { done, total: todos.length })}
        </span>
        <span className="min-w-0 flex-1 truncate">{current?.text}</span>
        <AppIcon icon={open ? ArrowUp01Icon : ArrowDown01Icon} className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </button>
      {open ? (
        <ul className="flex max-h-56 flex-col gap-1 overflow-y-auto px-3 pb-2">
          {todos.map((todo, index) => (
            <li key={todo.id ?? index} className="flex items-start gap-2">
              {/* The plan's checkbox, read only: its state is said in words below. */}
              <span aria-hidden className="flex h-[1lh] shrink-0 items-center">
                <TaskCheckbox state={todo.status} label={todo.text} onToggle={() => {}} disabled />
              </span>
              <span className={cn("min-w-0 break-words", taskStruck(todo.status) && "text-muted-foreground line-through")}>
                <span className="sr-only">{t("todoState", { state: todo.status })} </span>
                {todo.text}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
