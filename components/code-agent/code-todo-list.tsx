"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/icon";
import { TaskCheckbox } from "@/components/scratchpad/task-checkbox";
import { taskStruck } from "@/lib/plan";
import { Unfold } from "@/components/ui/unfold";
import type { CodeTodo } from "@/lib/code-agent/todos";
import { cn } from "@/lib/utils";
import { oncePerPress } from "@/lib/overlay-dismiss";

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
 * The agent's task list (MIN-1205), over the composer and on its surface:
 * folded, the task under way and how many are done; open, every task with the
 * plan's checkboxes.
 */
export function CodeTodoList({ todos }: { todos: CodeTodo[] }) {
  const t = useTranslations("CodeAgent");
  const [open, setOpen] = useState(false);
  const done = todos.filter((todo) => todo.status === "completed").length;
  const current = todos.find((todo) => todo.status === "in_progress")
    ?? todos.find((todo) => todo.status === "pending") ?? todos.at(-1);
  return (
    <section aria-label={t("todosLabel")} className="rounded-[26px] bg-control text-sm">
      <button
        type="button"
        aria-expanded={open}
        onClick={oncePerPress(() => setOpen((value) => !value))}
        className="flex w-full min-w-0 items-center gap-3 rounded-[inherit] px-4 py-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="min-w-0 flex-1 truncate">{current?.text}</span>
        <span className="flex shrink-0 items-center gap-1.5 text-muted-foreground">
          <span className="text-xs tabular-nums">{done}/{todos.length}</span>
          <AppIcon icon={ArrowDown01Icon} className={cn("size-4 transition-transform", open && "rotate-180")} aria-hidden />
        </span>
      </button>
      <Unfold open={open}>
        <ul className="flex max-h-56 flex-col gap-1.5 overflow-y-auto px-4 pb-4">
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
      </Unfold>
    </section>
  );
}
