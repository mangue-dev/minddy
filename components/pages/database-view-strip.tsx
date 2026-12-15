"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon, ArrowDown01Icon, Delete02Icon, Edit04Icon, LayoutGridIcon } from "@hugeicons/core-free-icons";
import { DndContext, DragOverlay, MouseSensor, closestCenter, useSensor, useSensors } from "@dnd-kit/core";
import { DragCursor } from "@/components/drag-cursor";
import { DRAG_ACTIVATION_DISTANCE, DRAGGED_PILL_BG, HORIZONTAL_DRAG, SETTLE_DROP_ANIMATION } from "@/lib/drag-feel";
import { SortableContext, arrayMove, horizontalListSortingStrategy, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AppTooltip } from "@/components/ui/app-tooltip";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import {
  IssueContextMenu,
  type ContextMenuAction,
} from "@/components/issue-context-menu";
import { FormDialog } from "@/components/form-dialog";
import { SearchSelect } from "@/components/search-select";
import { useMobileLayout } from "@/lib/use-mobile-layout";
import { allowInputAutoFocus } from "@/lib/mobile-sheet-focus";
import { cn } from "@/lib/utils";
import { useDragAnnouncements, useStripInstructions, dragAnnouncementHost } from "@/lib/use-drag-announcements";
import {
  MAX_DATABASE_VIEWS,
  MAX_DATABASE_VIEW_NAME,
  type SavedDatabaseView,
} from "@/lib/page-databases";

// The issue board's tab pills, so both kinds of views read the same.
const PILL_CLASS =
  "flex max-w-48 shrink-0 items-center rounded-full px-3 py-1 text-sm transition-colors";
const pillTone = (active: boolean) =>
  active ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted";

function ViewPill({ view, active, sortable, onSelect, onContextMenu }: {
  view: SavedDatabaseView; active: boolean; sortable: boolean; onSelect: () => void;
  onContextMenu?: (event: React.MouseEvent) => void;
}) {
  const { setNodeRef, attributes, listeners, transform, transition, isDragging } =
    useSortable({ id: view.id, disabled: !sortable });
  // A pill is a button: dnd-kit's English "draggable" role description would
  // replace that role's name for screen readers (3.1.2, 4.1.2).
  const { "aria-roledescription": _roleDescription, ...buttonAttributes } = attributes;
  return (
    <button type="button" ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      {...buttonAttributes} {...listeners} onClick={onSelect} onContextMenu={onContextMenu}
      aria-pressed={active}
      // The moving copy is the drag overlay; this pill marks the slot.
      className={cn(PILL_CLASS, pillTone(active), isDragging && "opacity-50")}>
      <span className="truncate">{view.name}</span>
    </button>
  );
}

/**
 * Whether a strip no longer fits the width its row leaves it. The caller then
 * renders something narrower in its place, so the strip is gone and cannot be
 * measured again: the width it needed is kept, and it comes back once the row
 * offers that much. `signature` names the strip's content; a change of it
 * (a view added, renamed) measures afresh.
 */
function useStripOverflow(signature: string) {
  const rowRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const [overflow, setOverflow] = useState<{ signature: string; width: number } | null>(null);
  const overflowing = overflow?.signature === signature;
  useLayoutEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const measure = () => {
      const strip = stripRef.current;
      if (strip) {
        const width = strip.offsetWidth;
        if (width > row.clientWidth) setOverflow({ signature, width });
      } else {
        setOverflow((current) => (current && row.clientWidth >= current.width ? null : current));
      }
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    if (stripRef.current) observer.observe(stripRef.current);
    return () => observer.disconnect();
  }, [signature, overflowing]);
  return { rowRef, stripRef, overflowing };
}

function ViewNameDialog({ open, onOpenChange, title, initialName, onSubmit }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  initialName: string;
  onSubmit: (name: string) => Promise<void>;
}) {
  const [name, setName] = useState(initialName);
  const [busy, setBusy] = useState(false);
  const t = useTranslations("Board");
  const tc = useTranslations("Common");
  // `open` is controlled by the parent, so the field is seeded on each opening.
  useEffect(() => {
    if (open) setName(initialName);
  }, [open, initialName]);
  return (
    <FormDialog icon={LayoutGridIcon} open={open} onOpenChange={onOpenChange} title={title}
      className="sm:max-w-sm" submitLabel={tc("save")} cancelLabel={tc("cancel")}
      submitDisabled={!name.trim()} submitting={busy}
      onSubmit={async () => {
        const trimmed = name.trim();
        if (!trimmed) return;
        setBusy(true);
        try {
          await onSubmit(trimmed);
          onOpenChange(false);
        } catch (error) {
          toast.error((error as Error).message);
        } finally {
          setBusy(false);
        }
      }}>
      <Input autoFocus={allowInputAutoFocus()} value={name} maxLength={MAX_DATABASE_VIEW_NAME}
        onChange={(event) => setName(event.target.value)}
        placeholder={t("viewNamePlaceholder")} aria-label={t("viewNamePlaceholder")} />
    </FormDialog>
  );
}

/**
 * The views of a page database (MIN-764), shared by the project: members with
 * write access add, rename, delete and drag-reorder them; everyone switches.
 * Without a saved view, the default one stands alone.
 */
export function DatabaseViewStrip({ views, activeId, canWrite, compact = false, onSelect, onCreate,
  onRename, onDelete, onMove, renameRequest = 0 }: {
  views: SavedDatabaseView[];
  activeId: string | null;
  canWrite: boolean;
  /** A database shown in a side panel: the phone's picker, at desktop size. */
  compact?: boolean;
  onSelect: (id: string) => void;
  onCreate: (name: string) => Promise<void>;
  onRename: (id: string, name: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onMove: (id: string, overId: string) => void;
  /** Bumped by the phone's view settings sheet: rename the active view. */
  renameRequest?: number;
}) {
  const t = useTranslations("PageDatabase");
  const tBoard = useTranslations("Board");
  const tc = useTranslations("Common");
  const [createOpen, setCreateOpen] = useState(false);
  const [renameTarget, setRenameTarget] = useState<SavedDatabaseView | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SavedDatabaseView | null>(null);
  // A plain click selects; only a drag of more than 6px reorders.
  const sensors = useSensors(useSensor(MouseSensor, { activationConstraint: { distance: DRAG_ACTIVATION_DISTANCE } }));
  const announcements = useDragAnnouncements((id) => views.find((view) => view.id === id)?.name);
  const viewInstructions = useStripInstructions("view");
  const active = views.find((view) => view.id === activeId) ?? null;
  const name = active?.name ?? t("defaultView");
  // Rename and delete live on the pill's right-click menu, like the board's.
  // `view: null` is the default view of a database that has no saved one yet.
  const [menu, setMenu] = useState<{ view: SavedDatabaseView | null; x: number; y: number } | null>(null);
  const [renameDefault, setRenameDefault] = useState(false);
  const lastRenameRequest = useRef(renameRequest);
  useEffect(() => {
    if (renameRequest === lastRenameRequest.current) return;
    lastRenameRequest.current = renameRequest;
    if (active) setRenameTarget(active);
    else setRenameDefault(true);
  }, [renameRequest, active]);
  // The order of the last drop, shown until the saved views come back in it
  // (or after a short while, should the save never land).
  const [dropOrder, setDropOrder] = useState<string[] | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const draggedView = draggedId ? views.find((view) => view.id === draggedId) ?? null : null;
  const savedOrder = views.map((view) => view.id).join(",");
  useEffect(() => {
    if (!dropOrder) return;
    if (dropOrder.length !== views.length || dropOrder.join(",") === savedOrder) {
      setDropOrder(null);
      return;
    }
    const timer = window.setTimeout(() => setDropOrder(null), 2000);
    return () => window.clearTimeout(timer);
  }, [dropOrder, savedOrder, views.length]);
  const orderedViews = dropOrder && dropOrder.length === views.length
    ? dropOrder.flatMap((id) => views.filter((view) => view.id === id))
    : views;
  const menuActions: ContextMenuAction[] = menu ? [
    {
      id: "rename",
      label: tBoard("renameView"),
      icon: <HugeiconsIcon icon={Edit04Icon} className="size-4" />,
      onSelect: () => (menu.view ? setRenameTarget(menu.view) : setRenameDefault(true)),
    },
    {
      id: "delete",
      label: tBoard("deleteView"),
      icon: <HugeiconsIcon icon={Delete02Icon} className="size-4" />,
      variant: "destructive",
      separatorBefore: true,
      // A database keeps at least one view, like the issue board.
      disabled: views.length <= 1 || !menu.view,
      onSelect: () => setDeleteTarget(menu.view),
    },
  ] : [];

  const mobile = useMobileLayout() === true;
  // Too many views for the row: the strip gives way to the picker instead of
  // scrolling sideways, and returns when the row is wide enough again.
  const { rowRef, stripRef, overflowing } = useStripOverflow(
    `${canWrite}|${orderedViews.map((view) => `${view.id}:${view.name}`).join("|")}`,
  );
  const dialogs = (
    <>
      <IssueContextMenu position={menu ? { x: menu.x, y: menu.y } : null}
        onClose={() => setMenu(null)} actions={menuActions} searchable={false} />
      <ViewNameDialog open={createOpen} onOpenChange={setCreateOpen}
        title={tBoard("newView")} initialName="" onSubmit={onCreate} />
      <ViewNameDialog open={renameDefault} onOpenChange={setRenameDefault}
        title={tBoard("renameViewTitle")} initialName={name} onSubmit={onCreate} />
      <ViewNameDialog open={renameTarget !== null}
        onOpenChange={(open) => { if (!open) setRenameTarget(null); }}
        title={tBoard("renameViewTitle")} initialName={renameTarget?.name ?? ""}
        onSubmit={(next) => renameTarget ? onRename(renameTarget.id, next) : Promise.resolve()} />
      <ConfirmDeleteDialog open={deleteTarget !== null}
        onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}
        title={tBoard("deleteViewTitle", { name: deleteTarget?.name ?? "" })}
        description={t("deleteViewDescription")}
        confirmLabel={tc("delete")} cancelLabel={tc("cancel")} closeOnConfirm={false}
        onConfirm={async () => {
          if (!deleteTarget) return;
          try {
            await onDelete(deleteTarget.id);
            setDeleteTarget(null);
          } catch (error) {
            toast.error((error as Error).message);
          }
        }} />
    </>
  );

  // A phone has no room for a strip of pills and no right-click: one picker,
  // like the issue board's, whose menu creates, renames and deletes. A side
  // panel is just as narrow, so it uses the same picker, and so does a row
  // the strip overflows.
  if (mobile || compact || overflowing) {
    const actions = canWrite ? [
      ...(views.length < MAX_DATABASE_VIEWS ? [{
        id: "create-view", label: tBoard("newView"), inSearchRow: true,
        icon: <HugeiconsIcon icon={Add01Icon} className="size-4" />, onSelect: () => setCreateOpen(true),
      }] : []),
      // A phone renames from the view's settings sheet, beside its sort and
      // filters; the narrow side panel keeps it here.
      ...(mobile ? [] : [{ id: "rename-view", label: tBoard("renameView"),
        icon: <HugeiconsIcon icon={Edit04Icon} className="size-4" />,
        onSelect: () => (active ? setRenameTarget(active) : setRenameDefault(true)) }]),
      ...(active && views.length > 1 ? [{ id: "delete-view", label: tBoard("deleteView"),
        icon: <HugeiconsIcon icon={Delete02Icon} className="size-4" />, onSelect: () => setDeleteTarget(active) }] : []),
    ] : undefined;
    // The picker takes the row's free width, so a long view name only
    // truncates once the toolbar buttons leave it no more room.
    return (
      <div ref={rowRef} className="flex min-w-0 flex-1 items-center">
        <SearchSelect
          value={active?.id ?? "__default__"}
          onChange={(id) => { if (id && id !== "__default__") onSelect(id); }}
          options={views.length
            ? views.map((view) => ({ value: view.id, label: view.name }))
            : [{ value: "__default__", label: name }]}
          menuActions={actions}
          trigger={
            <Button variant={mobile ? "outline" : "ghost"} aria-label={t("views")}
              className={mobile
                ? "h-11 min-w-0 max-w-full justify-start gap-2 px-4 text-base"
                : "-ml-2 h-8 min-w-0 max-w-full justify-start gap-1.5 px-2 text-sm"}>
              <span className="truncate">{name}</span>
              <HugeiconsIcon icon={ArrowDown01Icon} className="size-4 shrink-0" />
            </Button>
          }
        />
        {dialogs}
      </div>
    );
  }

  // The row takes the width the toolbar leaves; the strip inside keeps its
  // natural width, which is what gets compared with the row's.
  return (
    <div ref={rowRef} className="flex min-w-0 flex-1 items-center overflow-hidden">
    <div ref={stripRef} role="group" aria-label={t("views")} className="flex shrink-0 items-center gap-0.5">
      {views.length ? (
        <DndContext sensors={sensors} collisionDetection={closestCenter} accessibility={{ announcements, screenReaderInstructions: viewInstructions, container: dragAnnouncementHost() }} modifiers={HORIZONTAL_DRAG}
          onDragStart={({ active: dragged }) => setDraggedId(String(dragged.id))}
          onDragCancel={() => setDraggedId(null)}
          onDragEnd={({ active: dragged, over }) => {
            setDraggedId(null);
            if (!over || dragged.id === over.id) return;
            const ids = orderedViews.map((view) => view.id);
            const from = ids.indexOf(String(dragged.id));
            const to = ids.indexOf(String(over.id));
            // In the same frame as the drop: the saved order reaches the
            // strip a tick later, and the pill showed its old place meanwhile.
            if (from >= 0 && to >= 0) setDropOrder(arrayMove(ids, from, to));
            onMove(String(dragged.id), String(over.id));
          }}>
          <DragCursor />
          <SortableContext items={orderedViews.map((view) => view.id)} strategy={horizontalListSortingStrategy}>
            {orderedViews.map((view) => (
              <ViewPill key={view.id} view={view} active={view.id === activeId}
                sortable={canWrite && views.length > 1} onSelect={() => onSelect(view.id)}
                onContextMenu={canWrite ? (event) => {
                  event.preventDefault();
                  setMenu({ view, x: event.clientX, y: event.clientY });
                } : undefined} />
            ))}
          </SortableContext>
          {/* The dragged pill's copy, opaque and lifted. Released, it settles
              on the pill in its new place, or glides back after a cancel. */}
          <DragOverlay dropAnimation={SETTLE_DROP_ANIMATION}>
            {draggedView ? (
              <span className={cn(PILL_CLASS, pillTone(draggedView.id === activeId), draggedView.id !== activeId && DRAGGED_PILL_BG, "shadow-md")}>
                <span className="truncate">{draggedView.name}</span>
              </span>
            ) : null}
          </DragOverlay>
        </DndContext>
      ) : (
        // The default view: renaming it saves it under that name, with the
        // settings on screen; it cannot be deleted.
        <span className={cn(PILL_CLASS, pillTone(true))}
          onContextMenu={canWrite ? (event) => {
            event.preventDefault();
            setMenu({ view: null, x: event.clientX, y: event.clientY });
          } : undefined}>{name}</span>
      )}
      {canWrite && (
        <>
          <AppTooltip label={tBoard("newView")}>
            <Button variant="ghost" size="icon-sm" aria-label={tBoard("newView")}
              disabled={views.length >= MAX_DATABASE_VIEWS}
              onClick={() => setCreateOpen(true)}>
              <HugeiconsIcon icon={Add01Icon} className="size-4" />
            </Button>
          </AppTooltip>
        </>
      )}
    </div>
      {dialogs}
    </div>
  );
}
