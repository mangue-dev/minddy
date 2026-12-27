import {
  Bug02Icon, BubbleChatIcon, DashboardSpeed01Icon, DatabaseIcon, HierarchySquare01Icon, Idea01Icon,
  MessageMultiple02Icon, NoteEditIcon, PaintBoardIcon, Rocket01Icon, Search01Icon, Shield01Icon,
  Tag01Icon, TaskDone01Icon, TextFontIcon, Wrench01Icon,
} from "@hugeicons/core-free-icons";

import { AppIcon } from "@/components/icon";
import { cn } from "@/lib/utils";
import type { WorkflowIcon } from "@/lib/workflows/schema";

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
