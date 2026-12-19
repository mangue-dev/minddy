"use client";

// THE view of a task — that of the notebook, and that of a page.
//
// A task is the same object on both sides: same schema, same four states,
// same round-trip markdown (task-nodes.ts), same checkbox
// (task-checkbox.tsx). This file is the last piece to have been as well:
// the ⋯ menu, hover shortcuts and right click. A project page is
// exactly the place where you write a report that ends in a list
// of actions; entrusting them from there should stop asking to copy them
// in the notebook.
//
// What differed was never the task, only what had to be done
// AROUND when we entrust it: leaving the surface, what prompt packing, what
// tell Numo. These three gestures come from `useTaskSurface()` (task-surface.tsx),
// that the notebook and the page each fill in their own way.
//
// ⚠️ This file imports client UI (the actions menu, Button, toast), so
// it is NOT importable outside the browser. The page block register, for its part,
// must be (markdown projection, MCP tools, tests — cf. lib/cx.ts): it is
// why no block file names it, and why it's the editor
// page which INJECTS this view during assembly (`pageExtensions({ nodeViews })`),
// as it already does for the mention pill.

import { useNumoAvailable } from "@/lib/use-ai-availability";
import { HugeiconsIcon } from "@hugeicons/react";
import { CancelCircleIcon as CircleSlash, CircleIcon, CodeSimpleIcon, MoreHorizontalIcon, PlayIcon, CheckIcon } from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/icon";
import { useEditorEditable } from "@/components/editor/use-editor-editable";
import { useEffect, useRef, useState, type MouseEvent, type RefObject } from "react";
import {
  NodeViewContent,
  NodeViewWrapper,
  ReactNodeViewRenderer,
  type NodeViewProps,
} from "@tiptap/react";
import type { NodeViewRenderer } from "@tiptap/core";
import { useBuildActions } from "@/components/agent/build-actions";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  IssueActionsMenu,
  IssueContextMenu,
  type ContextMenuAction,
} from "@/components/issue-context-menu";
import { NumoIcon } from "@/components/numo-icon";
import { taskSectionHeadings } from "@/lib/task-sections";
import { isPlanTaskState, type PlanTaskState } from "@/lib/plan";
import {
  TASK_LINE,
  TaskCheckbox,
  taskStruck,
} from "@/components/scratchpad/task-checkbox";
import { taskLinesMarkdown } from "@/lib/scratchpad";
import { resolvePromptCopyAutoStart } from "@/lib/prompt-copy-auto-start";
import {
  startPendingTasks,
  taskItemLines,
  taskOwnText,
} from "@/components/scratchpad/start-tasks";
import { useAuthOptional } from "@/lib/auth-context";
import { useTaskSurface, type TaskSurface } from "@/components/scratchpad/task-surface";
import { useShare } from "@/lib/share-context";
import { eventKey } from "@/lib/keyboard/event-key";
import { pointerIsStale, useHoverKeys } from "@/lib/keyboard/hover-keys";
import { isTypingTarget } from "@/lib/keyboard/keyboard-context";
import { selectionKeysActive } from "@/lib/keyboard/selection-keys";

/** The four states of a task, in lifecycle order. */
const STATE_CHOICES = [
  {
    value: "pending",
    icon: CircleIcon,
    label: "markPending",
    keywords: ["pending", "todo", "à faire", "a faire"],
  },
  {
    value: "in_progress",
    icon: PlayIcon,
    label: "markInProgress",
    keywords: ["in progress", "en cours", "wip"],
  },
  {
    value: "completed",
    icon: CheckIcon,
    label: "markCompleted",
    keywords: ["completed", "done", "terminé", "termine", "fait"],
  },
  {
    value: "cancelled",
    icon: CircleSlash,
    label: "cancelTask",
    keywords: ["cancelled", "annulé", "annule", "drop"],
  },
] as const satisfies readonly {
  value: PlanTaskState;
  icon: AppIcon;
  label: string;
  keywords: readonly string[];
}[];

/**
 * Tasks with the plan's FOUR states inside a WYSIWYG editor. The checkbox and
 * the per-line ⋯ menu (change state, promote the note to an issue, hand the
 * line to an agent) come from a React NodeView; the state persists as the node
 * attribute `state` and round-trips to markdown markers ([ ]/[~]/[x]/[-]) via
 * task-markdown.ts.
 */
export function TaskItemView({
  node,
  updateAttributes,
  editor,
  getPos,
}: NodeViewProps) {
  const t = useTranslations("Plan");
  // Outside provider (an overview, an editor mounted without surface): the box remains,
  // the rest disappears. See task-surface.tsx.
  // A reader (or a preview while a live plan loads) sees the states, and
  // changes none of them (MIN-728).
  const editable = useEditorEditable(editor);
  const surface = useTaskSurface();
  const itemRef = useRef<HTMLElement | null>(null);
  const [contextPosition, setContextPosition] = useState<{ x: number; y: number } | null>(null);

  const raw = node.attrs.state;
  const state: PlanTaskState = isPlanTaskState(raw) ? raw : "pending";
  const struck = taskStruck(state);
  const toggled: PlanTaskState = struck ? "pending" : "completed";

  const set = (next: PlanTaskState) => {
    if (editable) updateAttributes({ state: next });
  };

  return (
    <NodeViewWrapper
      ref={itemRef}
      as="li"
      data-type="taskItem"
      data-state={state}
      className="group/task flex items-start gap-2.5 rounded-[3px] px-1 hover:bg-muted/50"
      onContextMenu={(e: MouseEvent) => {
        if (!surface || !editable) return;
        e.preventDefault();
        e.stopPropagation();
        setContextPosition({ x: e.clientX, y: e.clientY });
      }}
    >
      {/* Wrappers a full text-line tall (text-sm × leading-relaxed) so the box
          and the ⋯ center on the first line, whatever the text wraps to. */}
      <span contentEditable={false} className={TASK_LINE}>
        <TaskCheckbox
          state={state}
          label={t("taskCheckboxAria", { text: taskOwnText(node) })}
          onToggle={() => set(toggled)}
          disabled={!editable}
          // Centered on the line, the box centers on the capitals and read
          // as set too high: the eye follows the lowercase letters, whose
          // middle sits about 0.09em lower (Inter's cap and x heights). A
          // list bullet sits there too.
          className="translate-y-[0.09em]"
        />
      </span>

      <NodeViewContent
        as="div"
        className={cn(
          "min-w-0 flex-1 leading-relaxed",
          // A struck task grays its text — but the checkboxes of nested
          // subtasks must stay untouched: the blanket `*` descendant variant
          // reaches THROUGH the nested task items into their checkbox, down to
          // the check glyph's own `<path>` (whose stroke is `currentColor`) —
          // no color set on the button or the svg can beat a rule that targets
          // the path itself, and the check came out gray under a checked
          // parent. The checkbox subtree is excluded from the cascade instead
          // (marked on its wrapper below).
          struck &&
            "text-muted-foreground line-through [&_*:not(:is([data-task-checkbox],[data-task-checkbox] *))]:text-muted-foreground"
        )}
      />

      {surface && (
        <TaskActions
          node={node}
          editor={editor}
          getPos={getPos}
          state={state}
          set={set}
          editable={editable}
          surface={surface}
          itemRef={itemRef}
          contextPosition={contextPosition}
          setContextPosition={setContextPosition}
        />
      )}
    </NodeViewWrapper>
  );
}


/**
 * The task's actions: the ⋯ menu, the right-click menu and the hover keys.
 * Mounted only on a surface that says what handing the task over means
 * (task-surface.tsx), so a bare editor mounts neither the menus nor the
 * agent's machine query. A reader keeps the hover keys and sees no menu.
 */
function TaskActions({
  node,
  editor,
  getPos,
  state,
  set,
  editable,
  surface,
  itemRef,
  contextPosition,
  setContextPosition,
}: Pick<NodeViewProps, "node" | "editor" | "getPos"> & {
  state: PlanTaskState;
  set: (next: PlanTaskState) => void;
  editable: boolean;
  surface: TaskSurface;
  itemRef: RefObject<HTMLElement | null>;
  contextPosition: { x: number; y: number } | null;
  setContextPosition: (position: { x: number; y: number } | null) => void;
}) {
  const t = useTranslations("Plan");
  // `useAuthOptional` and not `useAuth`: this editor is also mounted OUTSIDE
  // the application, on a published page (MIN-283), where there is no session —
  // and `useAuth` lifted there, taking the page for an account preference of which
  // only menu actions are used.
  const user = useAuthOptional()?.user ?? null;
  const share = useShare();
  // Promoting hands the task to Numo: not offered without AI (MIN-851).
  const numoAvailable = useNumoAvailable();

  // Entrusting the task to an agent means starting it: the handover does it
  // pass “in progress”, exactly like on a ticket, and with the same two
  // rules — “copy prompt” starts under the count option (MIN-20,
  // Account → Preferences), “launch an agent” always starts (MIN-46). A
  // task already started, checked or canceled does not move in either case.
  //
  // Since the resumption of the subtasks, the gesture concerns the SUB-TREE: a
  // parent that we entrust, it is his children that we entrust with him, and these are
  // them, in turn, that the handover begins. A parent already “in progress” who
  // still has tasks to do so starts them, while he doesn't move.
  const copyStarts = resolvePromptCopyAutoStart(user?.user_metadata);
  const started = (s: PlanTaskState): PlanTaskState =>
    s === "pending" ? "in_progress" : s;

  /** Starts the task and its descendants; returns the number of tasks moved. */
  const startSubtree = (): number => {
    const pos = getPos();
    if (pos == null) return 0;
    return startPendingTasks(editor, pos, pos + node.nodeSize);
  };

  // The markdown that the task carries when it leaves its surface (copy or
  // agent): the task AND ITS SUB-TASKS, markers and levels included,
  // PRECEDED by the titles of the sections which contain it — the only way to tell
  // the agent from which it comes (the prompt reformulates them clearly, cf.
  // lib/scratchpad-prompt.ts). Null if the line is empty.
  //
  // The markers are those of the state AFTER the gesture (like the XML of a ticket
  // copied, cf. issue-card.tsx): a task that the handover starts leaves in
  // `[~]`, not in its previous state — otherwise the prompt would describe as “to
  //do” work that the document says is already in progress.
  const taskMarkdown = (start: boolean): string | null => {
    const lines = taskItemLines(node, start ? started : undefined);
    if (!lines[0]?.text) return null;
    const block = taskLinesMarkdown(lines.filter((line) => line.text));
    const headings = taskSectionHeadings(editor, getPos());
    return headings.length > 0 ? `${headings.join("\n\n")}\n\n${block}` : block;
  };

  // The Agent submenu: the task at minddy's code agent, in a connected app
  // or copied (components/agent/build-actions.tsx). The prompt is built once
  // a destination is picked, and starts the subtree under the account option.
  const moved = useRef(0);
  const build = useBuildActions({
    prompt: () => {
      const md = taskMarkdown(copyStarts);
      if (!md) return null;
      moved.current = copyStarts ? startSubtree() : 0;
      return surface.copyPrompt(md);
    },
    agent: surface.agent,
    // The toast only signals the move if it has taken place.
    copiedMessage: () => t(moved.current > 0 ? "copiedLineMovedToast" : "copiedLineToast"),
    movedCount: () => moved.current,
  });
  // ⇧A on the first agent destination, ⇧P on the first other one: what the
  // hover shortcuts below run.
  const firstAgent = build.entries.findIndex((entry) => entry.destination.kind === "agent");
  const firstOther = build.entries.findIndex((entry) => entry.destination.kind !== "agent");
  const agentActions = build.menuActions.map((action, index) =>
    index === firstAgent ? { ...action, shortcut: "⇧A" }
      : index === firstOther ? { ...action, shortcut: "⇧P" }
        : action);

  // “Promote to ticket”: the note goes as is to Numo, who converts it
  // in real ticket — ask questions rather than inventing if it is too
  // blurred, then removes the note from its surface once the ticket has been created: it lives
  // now in the tracker. Leave the surface before opening the panel
  // (closing the notebook, saving the page) is the work of the provider.
  //
  // The note sent is the SUB-TREE: the sub-tasks are the details of the
  // work, and a ticket written without them is a ticket that loses half of
  // what the note said. A task without children is sent as simple text, like
  // before — no checkbox for a single line.
  const promoteToIssue = () => {
    const lines = taskItemLines(node).filter((line) => line.text);
    if (lines.length === 0) return;
    const note = lines.length === 1 ? lines[0].text : taskLinesMarkdown(lines);
    surface.promote(note);
  };

  // The ⋯ menu is the searchable actions menu of a ticket card
  // (IssueActionsMenu), and a right click opens the same actions at the
  // pointer. “Change state” is a submenu whose four states stay reachable
  // from the search field (typing “done” lists Change state › Done).
  const [menuOpen, setMenuOpen] = useState(false);
  const CurrentStateIcon =
    STATE_CHOICES.find((c) => c.value === state)?.icon ?? CircleIcon;
  const actions: ContextMenuAction[] = [
    {
      id: "state",
      label: t("changeState"),
      icon: <AppIcon icon={CurrentStateIcon} />,
      children: STATE_CHOICES.map(({ value, icon: Icon, label, keywords }) => ({
        id: `state-${value}`,
        label: t(label),
        keywords: [...keywords],
        icon: <AppIcon icon={Icon} />,
        checked: value === state,
        onSelect: () => set(value),
      })),
    },
    // Issues and Numo are the project's: not offered on a share link (MIN-1065).
    ...(share || !numoAvailable ? [] : [{
      id: "promote",
      label: t("promoteToIssue"),
      keywords: ["ticket", "issue", "promote", "promouvoir", "convertir", "convert", "numo"],
      icon: <NumoIcon animated={false} className="size-4" />,
      separatorBefore: true,
      transfersFocus: true,
      onSelect: promoteToIssue,
    }]),
    {
      id: "agent",
      label: build.label,
      keywords: ["agent", "code", "prompt", "copy", "copier", "send", "envoyer", "launch", "lancer"],
      icon: <HugeiconsIcon icon={CodeSimpleIcon} className="size-4" />,
      children: agentActions,
    },
  ];

  // Shortcuts on hover, like on a ticket card: ⇧P hands the line to the first
  // connected app or the clipboard, ⇧A to minddy's code agent. They are placed
  // on the TASK alone — the sections keep their hover buttons, the entire
  // notebook its header button, and neither has a shortcut.
  //
  // The notebook like a page are editable surfaces, where ⇧P is also
  // “write a P”. The rule: **typing wins as long as you write**, wherever
  // be the pointer. Writing “Plan” on its own line therefore copies nothing
  // — and write on ANOTHER line either, even though the mouse is
  // remained on this one (`pointerIsStale`, cf. hover-keys.ts). The shortcut does not
  // restarts only once the task is targeted again, with a movement of the pointer.
  // A surface that mounts this view must therefore call `noteTyping()` on its
  // keystrokes and `trackPointerFreshness()` the time she lives.
  //
  // Everything that moves from one rendering to another (the actions reread the contents of the
  // node, `getPos` its position) passes through a ref: the listener then remains
  // subscribed from one end of the hover to the other instead of resubscribing on each keystroke.
  const liveRef = useRef({ build, getPos });
  liveRef.current = { build, getPos };

  // The target task is read in the DOM at the time of typing: go from one
  // line to the other then type immediately can no longer copy the previous one
  // (MIN-158). `useHoverKeys` also designates the most important task
  // INTERIOR, which resolves nested tasks — entering the child does not
  // does not move out of the parent, both are hovered over, the child wins.
  //
  // Menu open = you type in your search field: the letter comes back to you.
  const hoverRef = useHoverKeys(
    (e) => {
      if (!e.shiftKey || e.metaKey || e.ctrlKey || e.altKey) return;
      const key = eventKey(e);
      if (key !== "p" && key !== "a") return;
      // A ticket selection owns ⇧P while the pill is up (MIN-539): stand
      // down like the card handlers do — “@” already prefers the selection.
      if (selectionKeysActive()) return;
      // We type in a field outside the surface (the search for ⋯, a dialog
      // on top): the key is his, the task hovered over has nothing to do with it.
      const target = e.target as HTMLElement | null;
      if (isTypingTarget(target) && !editor.view.dom.contains(target)) return;
      // We write IN the surface, elsewhere than on the targeted task: the pointer
      // is nothing more than a vestige of the last movement, the letter wins.
      if (pointerIsStale()) return;
      // We write IN this task: the letter prevails over the shortcut.
      const pos = liveRef.current.getPos();
      if (pos != null && editor.isFocused) {
        const self = editor.state.doc.nodeAt(pos);
        const { from, to } = editor.state.selection;
        if (self && to >= pos && from <= pos + self.nodeSize) return;
      }
      // Hover has the combination: neither the editor nor the dialog sees it.
      e.preventDefault();
      e.stopImmediatePropagation();
      if (key === "a") liveRef.current.build.launchAgent();
      else liveRef.current.build.handOff();
    },
    !menuOpen && contextPosition === null
  );
  // The keys go to the whole task line, which the parent view renders.
  useEffect(() => {
    hoverRef(itemRef.current);
    return () => hoverRef(null);
  }, [hoverRef, itemRef]);

  if (!editable) return null;
  return (
    <span contentEditable={false} className={TASK_LINE} data-task-checkbox>
      <IssueActionsMenu
        searchable
        align="end"
        actions={actions}
        onOpenChange={setMenuOpen}
        trigger={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t("taskActionsAria")}
            onMouseDown={(e) => e.preventDefault()}
            className="size-6 rounded-full text-muted-foreground opacity-0 transition-opacity group-hover/task:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100 touch:opacity-100"
          >
            <HugeiconsIcon icon={MoreHorizontalIcon} className="size-4" />
          </Button>
        }
      />
      <IssueContextMenu
        position={contextPosition}
        onClose={() => setContextPosition(null)}
        actions={actions}
      />
    </span>
  );
}

/**
 * The view, ready to be grafted onto the task node (task-nodes.ts) — by the
 * notebook (scratchpad-task.tsx) as well as by the page editor, which injects it into
 * `pageExtensions({ nodeViews })`.
 */
export function taskItemNodeView(): NodeViewRenderer {
  // pnpm dual @tiptap/core (same 3.27.4 version) — the react renderer's type
  // reads as a different identity than extension-list expects. Runtime is fine.
  return ReactNodeViewRenderer(TaskItemView) as unknown as NodeViewRenderer;
}
