import {
  Bug02Icon, BubbleChatIcon, Comment01Icon, DashboardSpeed01Icon, DatabaseIcon, HierarchySquare01Icon, Idea01Icon,
  MessageMultiple02Icon, NoteEditIcon, PaintBoardIcon, Rocket01Icon, Search01Icon, Shield01Icon, StickyNote02Icon,
  Tag01Icon, TaskDone01Icon, TextFontIcon, Wrench01Icon,
} from "@hugeicons/core-free-icons";

import { BOARD_ICON, PULL_REQUEST_ICON } from "@/components/feature-icons";
import { AppIcon } from "@/components/icon";
import { cn } from "@/lib/utils";
import type { WorkflowCategory, WorkflowIcon } from "@/lib/workflows/schema";

/** The figure and the color of each name a workflow may take (lib/workflows/schema.ts). */
const GLYPHS: Record<WorkflowIcon, { icon: AppIcon; tone: string }> = {
  chat: { icon: BubbleChatIcon, tone: "text-primary" },
  shield: { icon: Shield01Icon, tone: "text-status-done" },
  palette: { icon: PaintBoardIcon, tone: "text-status-triage" },
  bug: { icon: Bug02Icon, tone: "text-destructive" },
  compare: { icon: HierarchySquare01Icon, tone: "text-status-in-review" },
  guide: { icon: NoteEditIcon, tone: "text-status-in-progress" },
  tag: { icon: Tag01Icon, tone: "text-status-in-review" },
  speed: { icon: DashboardSpeed01Icon, tone: "text-status-in-progress" },
  test: { icon: TaskDone01Icon, tone: "text-status-done" },
  text: { icon: TextFontIcon, tone: "text-primary" },
  database: { icon: DatabaseIcon, tone: "text-status-triage" },
  feedback: { icon: MessageMultiple02Icon, tone: "text-status-triage" },
  rocket: { icon: Rocket01Icon, tone: "text-destructive" },
  search: { icon: Search01Icon, tone: "text-primary" },
  idea: { icon: Idea01Icon, tone: "text-status-in-progress" },
  tools: { icon: Wrench01Icon, tone: "text-status-in-review" },
};

export function workflowGlyph(icon: WorkflowIcon): AppIcon {
  return GLYPHS[icon].icon;
}

/** A workflow's figure, in its color unless `plain`. */
export function WorkflowGlyph({ icon, plain = false, className }: { icon: WorkflowIcon; plain?: boolean; className?: string }) {
  const { icon: glyph, tone } = GLYPHS[icon];
  return <AppIcon icon={glyph} aria-hidden className={cn("size-5 shrink-0", !plain && tone, className)} />;
}

const RESULT_ICONS: Record<WorkflowCategory, AppIcon> = {
  think: Comment01Icon, check: BOARD_ICON, improve: StickyNote02Icon, understand: StickyNote02Icon,
};

/** What a workflow ends with, before the words that say it on its card. */
export function workflowResultIcon(workflow: { changesCode: boolean; category: WorkflowCategory }): AppIcon {
  return workflow.changesCode ? PULL_REQUEST_ICON : RESULT_ICONS[workflow.category];
}
