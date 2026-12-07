"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Lock } from "lucide-react";
import { AppTooltip } from "@/components/ui/app-tooltip";
import { DRAG_ACTIVATION_DISTANCE } from "@/lib/drag-feel";
import { useDragAnnouncements } from "@/lib/use-drag-announcements";
import { APP_TAB_CONTENT_GAP, APP_TAB_SHAPE, appTabTone } from "@/lib/app-tab-style";
import { cn } from "@/lib/utils";
import { BoardTabIcon } from "@/components/board-tab-icon";
import type { PublicSiteTab } from "@/lib/feedback/types";

export interface BoardTabChip {
  /** Its key in the board's `tab_order`: "feedback" or a share id. */
  key: string;
  kind: PublicSiteTab["kind"];
  icon?: string | null;
  label: string;
  protected?: boolean;
}

/**
 * The tabs of the collaboration board as its visitors see them, in a row the
 * owner drags to reorder (MIN-1060). Space picks a tab up from the keyboard,
 * the arrows move it and Space drops it.
 */
export function BoardTabOrder({
  tabs,
  disabled,
  onReorder,
}: {
  tabs: BoardTabChip[];
  disabled: boolean;
  onReorder: (keys: string[]) => void;
}) {
  const t = useTranslations("Settings");
  const tDrag = useTranslations("DragAnnouncements");
  // Shown from the drop until the saved order comes back.
  const [dropOrder, setDropOrder] = useState<string[] | null>(null);
  const keys = tabs.map((tab) => tab.key);
  const pending = dropOrder && dropOrder.length === keys.length && dropOrder.every((key) => keys.includes(key))
    ? dropOrder : null;
  const ordered = pending ? pending.map((key) => tabs.find((tab) => tab.key === key)!) : tabs;
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: DRAG_ACTIVATION_DISTANCE } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const announcements = useDragAnnouncements((id) => tabs.find((tab) => tab.key === id)?.label);

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      accessibility={{ announcements, screenReaderInstructions: { draggable: tDrag("boardTabInstructions") } }}
      onDragEnd={({ active, over }) => {
        if (!over || active.id === over.id) return;
        const current = ordered.map((tab) => tab.key);
        const from = current.indexOf(String(active.id));
        const to = current.indexOf(String(over.id));
        if (from < 0 || to < 0) return;
        const next = arrayMove(current, from, to);
        setDropOrder(next);
        onReorder(next);
      }}
    >
      <SortableContext items={ordered.map((tab) => tab.key)} strategy={rectSortingStrategy}>
        <ul aria-label={t("boardTabOrder")} className="flex flex-wrap gap-1">
          {ordered.map((tab) => (
            <TabChip key={tab.key} tab={tab} disabled={disabled} />
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}

function TabChip({ tab, disabled }: { tab: BoardTabChip; disabled: boolean }) {
  const tShare = useTranslations("PublicShare");
  const { setNodeRef, attributes, listeners, transform, transition, isDragging } =
    useSortable({ id: tab.key, disabled });
  // The chip is a list item that can be moved: dnd-kit's English role
  // description would be read in every locale.
  const { "aria-roledescription": _roleDescription, role: _role, ...itemAttributes } = attributes;
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      {...itemAttributes}
      {...listeners}
      className={cn(
        // The tabs of the board, as its visitors see them.
        APP_TAB_SHAPE, APP_TAB_CONTENT_GAP, appTabTone(false),
        "max-w-[200px] touch-none select-none px-2.5 outline-none focus-visible:ring-2 focus-visible:ring-ring",
        !disabled && "cursor-grab active:cursor-grabbing",
        isDragging && "relative z-10 bg-sidebar-accent text-sidebar-foreground shadow-md",
      )}
    >
      <BoardTabIcon kind={tab.kind} icon={tab.icon} />
      {tab.protected && (
        <AppTooltip label={tShare("protectedTab")}>
          <span role="img" aria-label={tShare("protectedTab")} className="inline-flex shrink-0">
            <Lock aria-hidden className="size-3 shrink-0 text-muted-foreground" />
          </span>
        </AppTooltip>
      )}
      <span className="truncate">{tab.label}</span>
    </li>
  );
}
