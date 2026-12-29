"use client";

import { databaseTextSearchable } from "@/lib/database-text-mentions";
import { useNumoAvailable } from "@/lib/use-ai-availability";
import { HugeiconsIcon } from "@hugeicons/react";
import { AppIcon } from "@/components/icon";
import { Add01Icon, ArrowRight01Icon, ArrowUpDownIcon, Cancel01Icon, Copy01Icon, Delete02Icon, DragDropVerticalIcon, Edit04Icon, File02Icon, FilterIcon, Search01Icon, Settings02Icon, TypeIcon, ViewIcon, ViewOffIcon } from "@hugeicons/core-free-icons";
import { memo, startTransition, useEffect, useImperativeHandle, useMemo, useRef, useState, type DragEvent, type MouseEvent, type ReactNode, type RefObject } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DatabaseChoice } from "./database-choice";
import { IssueActionsMenu, type ContextMenuAction } from "@/components/issue-context-menu";
import { usePageDocumentMenu } from "./page-document-actions";
import { useMenuScrollFade } from "@/components/ui/menu-scroll-fade";
import { useUndoHistory } from "@/lib/undo/undo-context";
import { replayGestures, type ReplayLabel } from "@/lib/undo/undo-core";
import { createUuid } from "@/lib/create-uuid";
import { Input } from "@/components/ui/input";
import { Sheet, SheetTitle } from "@/components/ui/sheet";
import { MobileSheetContent } from "@/components/ui/mobile-sheet";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { DndContext, PointerSensor, KeyboardSensor, closestCenter, useSensor, useSensors, type KeyboardSensorOptions, type Modifier } from "@dnd-kit/core";
import { DragCursor } from "@/components/drag-cursor";
import { DRAG_SENSOR_OPTIONS } from "@/lib/drag-feel";
import { SortableContext, arrayMove, useSortable, horizontalListSortingStrategy, verticalListSortingStrategy, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { CSS } from "@dnd-kit/utilities";
import { DatabaseColumnName } from "./database-column-name";
import { useDatabaseWritable } from "@/lib/use-database-writable";
import { reorderDatabaseColumns } from "@/lib/page-database-columns";
import { DatabaseTableScroll } from "./database-table-scroll";
import {
  databaseRowPositions,
  selectDatabaseRows,
} from "@/lib/page-database-rows";
import { AppTooltip } from "@/components/ui/app-tooltip";
import { Skeleton } from "@/components/ui/skeleton";
import { LoadingRegion } from "@/components/loading-skeletons";
import { usePagesQuery } from "@/lib/use-pages-query";
import { useShare } from "@/lib/share-context";
import { DatabaseCellPresence } from "./database-cell-presence";
import { databaseCellProps } from "@/lib/database-cell-presence";
import { usePromotePages } from "./page-promotion-context";
import { useAssistantPanelActions } from "@/lib/assistant-panel-context";
import { BulkIssueActionsPresence } from "@/components/bulk-issue-actions";
import { BulkEntityActions } from "@/components/bulk-entity-actions";
import type { EntityBulkAction } from "@/lib/bulk-actions-context";
import { selectedItemsPageContext } from "@/lib/assistant-selected-items";
import { NumoIcon } from "@/components/numo-icon";
import { useMembersQuery } from "@/lib/use-members-query";
import { usePageDatabase } from "@/lib/use-page-database";
import { usePageDatabaseViews } from "@/lib/use-page-database-views";
import { databaseViewStamp, useGeneratingViews } from "@/lib/use-generating-views";
import { useMobileLayout } from "@/lib/use-mobile-layout";
import { useDragAnnouncements, dragAnnouncementHost } from "@/lib/use-drag-announcements";
import { DatabaseViewStrip } from "./database-view-strip";
import { trackRowDrag, type RowDropTarget } from "./database-row-drag";
import { cn } from "@/lib/utils";
import { DatabaseFilterEditor, activeFilterCount } from "./database-filter-editor";
import { matchesDatabaseFilter, type DatabaseViewFilter } from "@/lib/page-database-filters";
import { useWeekStart } from "@/lib/use-week-start";
import { displayName } from "@/lib/display-name";
import {
  DATABASE_CALCULATIONS,
  MAX_DATABASE_COLUMN_WIDTH,
  MAX_DATABASE_PROPERTIES,
  MIN_DATABASE_COLUMN_WIDTH,
  compareDatabaseValues,
  databaseCalculation,
  databaseValueText,
  databasePropertyValue,
  isDatabaseDateType,
  type DatabaseCalculation,
  type DatabaseProperty,
  type DatabasePropertyType,
} from "@/lib/page-databases";
import { formatDatabaseNumber } from "@/lib/page-database-number";
import type { MessageKey } from "@/lib/i18n-keys";
import type { PageSummary } from "@/lib/pages-api";
import {
  DatabaseOptionsDialog,
  DatabaseCreatePropertyDialog,
  DatabaseEditPropertyDialog,
} from "./database-property-dialogs";
import {
  DatabasePropertyCell,
  PROPERTY_ICONS,
} from "./page-database-properties";
import { PageIconGlyph } from "@/components/page-icon";

/** Module-level, like DRAG_SENSOR_OPTIONS: the sensors keep their identity. */
const COLUMN_KEYBOARD_SENSOR_OPTIONS: KeyboardSensorOptions = {
  coordinateGetter: sortableKeyboardCoordinates,
  keyboardCodes: { start: ["F8"], cancel: ["Escape"], end: ["F8", "Enter", "Space"] },
};
const horizontalColumnDrag: Modifier = ({ transform }) => ({ ...transform, y: 0 });

/** A row's `+` and handle look like a page block's gutter (block-gutter.tsx):
    the same faint ink, hover surface and plain cursor until a drag starts. */
const ROW_GUTTER_BUTTON =
  "flex size-6 shrink-0 items-center justify-center rounded-md p-0.5 text-muted-foreground/60 transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

// Where dragged entries will land: a line over the whole row, drawn by each
// cell's `::after` above its content. An inset shadow sat UNDER the content,
// so the hovered name cell's background and the sticky selection cell cut it.
const ROW_DROP_LINE =
  "[&>td:not(.sticky)]:relative [&>td]:after:pointer-events-none [&>td]:after:absolute [&>td]:after:inset-x-0 [&>td]:after:z-30 [&>td]:after:h-0.5 [&>td]:after:bg-primary [&>td]:after:content-['']";
const ROW_DROP_LINE_ABOVE = `${ROW_DROP_LINE} [&>td]:after:top-0`;
const ROW_DROP_LINE_BELOW = `${ROW_DROP_LINE} [&>td]:after:bottom-0`;

const CALCULATION_LABELS = {
  sum: "calculationSum",
  average: "calculationAverage",
  min: "calculationMin",
  max: "calculationMax",
  count: "calculationCount",
} as const satisfies Record<DatabaseCalculation, MessageKey<"PageDatabase">>;

type ColumnResize = {
  /** The width while the edge is dragged; committed to the view on release. */
  preview: (id: string, width: number | null) => void;
  commit: (id: string, width: number | null) => void;
};

const TRAILING_COLUMN_WIDTH = 56;

/**
 * The table and its column widths. It holds the width of the column being
 * resized: a move of the edge then renders the columns, not the whole view
 * with its toolbar, headers and entries, which do not change.
 */
function DatabaseTable({ columns, gutterWidth, selectWidth, preview, busy, children }: {
  /** The title first, then the visible properties. */
  columns: readonly { id: string; width: number }[];
  /** The chrome columns before the data; 0 leaves them out. */
  gutterWidth: number;
  selectWidth: number;
  /** Filled by the table: shows a column at a width, or back at its own. */
  preview: RefObject<ColumnResize["preview"] | null>;
  busy: boolean;
  children: ReactNode;
}) {
  const [resizing, setResizing] = useState<{ id: string; width: number } | null>(null);
  useImperativeHandle(preview, () => (id, width) => setResizing(width === null ? null : { id, width }), []);
  const widths = columns.map(({ id, width }) => resizing?.id === id ? resizing.width : width);
  const contentWidth = widths.reduce((total, width) => total + width, 0);
  const chromeWidth = gutterWidth + selectWidth + TRAILING_COLUMN_WIDTH;
  return (
    <table
      aria-busy={busy || undefined}
      className="w-full table-fixed border-separate border-spacing-0 text-sm"
      style={{ minWidth: contentWidth + chromeWidth }}
    >
      <colgroup>
        {gutterWidth > 0 && <col style={{ width: gutterWidth }} />}
        {selectWidth > 0 && <col style={{ width: selectWidth }} />}
        {widths.map((width, index) => (
          <col
            key={index}
            style={{
              width: `max(${width}px, calc(${(100 * width) / contentWidth}cqw - ${(chromeWidth * width) / contentWidth}px))`,
            }}
          />
        ))}
        <col style={{ width: TRAILING_COLUMN_WIDTH }} />
      </colgroup>
      {children}
    </table>
  );
}

/**
 * The right edge of a header: drag it to set the column's width, double-click
 * to give the column its default width back. From the keyboard, Left and
 * Right move the edge.
 */
function ColumnResizer({ id, name, resize }: { id: string; name: string; resize: ColumnResize }) {
  const t = useTranslations("PageDatabase");
  const clamp = (width: number) =>
    Math.round(Math.min(MAX_DATABASE_COLUMN_WIDTH, Math.max(MIN_DATABASE_COLUMN_WIDTH, width)));
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={t("resizeColumn", { name })}
      tabIndex={0}
      data-database-column-resizer={id}
      className="absolute inset-y-0 right-0 z-10 w-1.5 cursor-col-resize touch-none outline-none hover:bg-primary/40 focus-visible:bg-primary/60 active:bg-primary/60"
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        event.stopPropagation();
        const cell = event.currentTarget.parentElement;
        if (!cell) return;
        const start = event.clientX;
        const initial = cell.getBoundingClientRect().width;
        let width = initial;
        const move = (next: PointerEvent) => {
          width = clamp(initial + next.clientX - start);
          resize.preview(id, width);
        };
        const stop = () => {
          window.removeEventListener("pointermove", move);
          window.removeEventListener("pointerup", stop);
          window.removeEventListener("pointercancel", stop);
          resize.preview(id, null);
          if (width !== initial) resize.commit(id, width);
        };
        window.addEventListener("pointermove", move);
        window.addEventListener("pointerup", stop);
        window.addEventListener("pointercancel", stop);
      }}
      onDoubleClick={() => resize.commit(id, null)}
      onKeyDown={(event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        const current = event.currentTarget.parentElement?.getBoundingClientRect().width ?? 0;
        resize.commit(id, clamp(current + (event.key === "ArrowRight" ? 16 : -16)));
      }}
    />
  );
}

function SortableDatabaseColumn({ projectId, database, property, disabled, readOnly, onEdit, resize }: {
  projectId: string; database: PageSummary; property: DatabaseProperty; disabled: boolean;
  /** The viewer does not change the database: a name, not a control. */
  readOnly: boolean;
  onEdit: (property: DatabaseProperty) => void; resize: ColumnResize;
}) {
  const { setNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({ id: property.id, disabled: disabled || readOnly });
  return <th ref={setNodeRef} scope="col" data-database-column={property.id}
    className={`relative overflow-hidden whitespace-nowrap border-b border-border bg-background p-0 font-normal ${isDragging ? "shadow-md" : ""}`}
    // A translation only: dnd-kit's transform also scales the dragged header
    // to the width of the column under it, which stretched its text.
    style={{ transform: CSS.Translate.toString(transform), transition, zIndex: isDragging ? 1 : undefined }}>
    <DatabaseColumnName projectId={projectId} database={database} property={property} disabled={disabled}
      readOnly={readOnly} dragging={isDragging} onEdit={onEdit} dragHandleProps={{ ...attributes, ...listeners }} />
    <ColumnResizer id={property.id} name={property.name} resize={resize} />
  </th>;
}

const verticalPropertyDrag: Modifier = ({ transform }) => ({ ...transform, x: 0 });

/** One column of the properties popover, reordered by its handle like the
    project's categories. */
function SortablePropertyRow({ property, sortable, children }: {
  property: DatabaseProperty; sortable: boolean; children: ReactNode;
}) {
  const t = useTranslations("PageDatabase");
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, transform, transition, isDragging } =
    useSortable({ id: property.id, disabled: !sortable });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      data-mobile-sheet-row
      className={`relative flex min-h-9 items-center gap-1 rounded-sm px-1 hover:bg-muted/50 ${isDragging ? "z-10 bg-popover shadow-md" : ""}`}
    >
      <AppTooltip label={t("reorderColumnHint")}>
        <button
          ref={setActivatorNodeRef}
          type="button"
          aria-label={t("reorderColumn", { name: property.name })}
          disabled={!sortable}
          {...attributes}
          {...listeners}
          // A touch on the handle drags; the rest of the list still scrolls.
          style={{ touchAction: "none" }}
          className={cn("flex size-6 shrink-0 items-center justify-center rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40", isDragging && "cursor-grabbing")}
        >
          <HugeiconsIcon icon={DragDropVerticalIcon} className="size-4" />
        </button>
      </AppTooltip>
      {children}
    </div>
  );
}

/** Places a trigger-less popover against another control: the side panel's
    settings button, which opens it from its menu. */
function AnchorTo({ anchor }: { anchor: RefObject<HTMLElement | null> }) {
  return <PopoverAnchor virtualRef={anchor as RefObject<HTMLElement>} />;
}

/** A popover opened from the settings menu has no trigger to give focus back
    to: it returns to the settings button instead of the document's body. */
function returnFocus(event: Event, anchor: RefObject<HTMLElement | null>) {
  event.preventDefault();
  anchor.current?.focus();
}

function PropertySettings({
  projectId,
  database,
  hidden,
  onToggleVisibility,
  onCreate,
  sheet,
  anchored,
}: {
  projectId: string;
  database: PageSummary;
  hidden: string[];
  onToggleVisibility: (id: string) => void;
  onCreate: () => void;
  /** On a phone: a bottom sheet the toolbar's settings open, without a
      trigger of its own. */
  sheet?: { open: boolean; onOpenChange: (open: boolean) => void };
  /** In a side panel: a popover the toolbar's settings menu opens, anchored
      to that menu's button instead of a trigger of its own. */
  anchored?: { open: boolean; onOpenChange: (open: boolean) => void; anchor: RefObject<HTMLElement | null> };
}) {
  const t = useTranslations("PageDatabase");
  const tCommon = useTranslations("Common");
  const { saveSchema, pending } = usePageDatabase(projectId);
  const tUndo = useTranslations("Undo");
  const undo = useUndoHistory();
  const schema = database.database_schema ?? [];
  const [popoverOpen, setPopoverOpen] = useState(false);
  const controlled = sheet ?? anchored;
  const open = controlled ? controlled.open : popoverOpen;
  const setOpen = controlled ? controlled.onOpenChange : setPopoverOpen;
  const [manage, setManage] = useState<DatabaseProperty | null>(null);
  const [remove, setRemove] = useState<DatabaseProperty | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [rename, setRename] = useState("");
  const [editBase, setEditBase] = useState(database);
  const [removeBase, setRemoveBase] = useState(database);
  const sensors = useSensors(
    useSensor(PointerSensor, DRAG_SENSOR_OPTIONS),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const announcements = useDragAnnouncements((id) =>
    schema.find((property) => property.id === id)?.name);
  const fade = useMenuScrollFade<HTMLDivElement>();
  const columnsBody = (
    <>
          {!sheet && <div className="px-2 py-1 text-sm font-medium">{t("properties")}</div>}
          <DndContext
            accessibility={{ announcements, screenReaderInstructions: { draggable: t("reorderColumnHint") }, container: dragAnnouncementHost() }}
            sensors={sensors}
            collisionDetection={closestCenter}
            modifiers={[verticalPropertyDrag]}
            onDragEnd={({ active, over }) => {
              if (!over || active.id === over.id) return;
              const ids = schema.map((property) => property.id);
              const from = ids.indexOf(String(active.id));
              const to = ids.indexOf(String(over.id));
              if (from === -1 || to === -1) return;
              void saveSchema(database, arrayMove(schema, from, to));
            }}
          >
          <DragCursor />
          <SortableContext items={schema.map((property) => property.id)} strategy={verticalListSortingStrategy}>
          <div
            ref={fade.ref}
            onScroll={fade.onScroll}
            // Rows hidden past an edge fade out there, under a chevron, as in
            // the editor's menus. The gap sits between rows only: the fade's
            // own anchors take no height.
            className={`${sheet ? "max-h-[50dvh]" : "max-h-72"} overflow-y-auto [&>[data-mobile-sheet-row]+[data-mobile-sheet-row]]:mt-1`}
          >
            {!sheet && fade.start}
            {schema.map((property) => {
              const Icon = PROPERTY_ICONS[property.type];
              return (
                <SortablePropertyRow
                  key={property.id}
                  property={property}
                  sortable={!pending && schema.length > 1 && editing !== property.id}
                >
                  <AppIcon icon={Icon} className="mr-1 size-4 shrink-0 text-muted-foreground app-mobile:mr-0" />
                  {editing === property.id ? (
                    <form
                      className="flex min-w-0 flex-1 gap-1"
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (rename.trim())
                          void saveSchema(
                            editBase,
                            (editBase.database_schema ?? []).map((p) =>
                              p.id === property.id
                                ? { ...p, name: rename.trim() }
                                : p,
                            ),
                          );
                        setEditing(null);
                      }}
                    >
                      <Input
                        aria-label={t("propertyName")}
                        maxLength={80}
                        value={rename}
                        onChange={(e) => setRename(e.target.value)}
                        autoFocus
                      />
                      <Button
                        type="submit"
                        size="sm"
                        disabled={pending || !rename.trim()}
                      >
                        {tCommon("save")}
                      </Button>
                    </form>
                  ) : (
                    <button
                      type="button"
                      className="min-w-0 flex-1 truncate text-left text-sm"
                      onClick={() => {
                        setEditBase(database);
                        setEditing(property.id);
                        setRename(property.name);
                      }}
                    >
                      {property.name}
                    </button>
                  )}
                  {(property.type === "select" ||
                    property.type === "multi_select") && (
                    <AppTooltip label={t("editOptions")}>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={t("editOptions")}
                        onClick={() => {
                          setOpen(false);
                          setManage(property);
                        }}
                      >
                        <HugeiconsIcon icon={Settings02Icon} className="size-3.5" />
                      </Button>
                    </AppTooltip>
                  )}
                  <AppTooltip
                    label={t(
                      hidden.includes(property.id)
                        ? "showProperty"
                        : "hideProperty",
                      { name: property.name },
                    )}
                  >
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t(
                        hidden.includes(property.id)
                          ? "showProperty"
                          : "hideProperty",
                        { name: property.name },
                      )}
                      aria-pressed={!hidden.includes(property.id)}
                      onClick={() => onToggleVisibility(property.id)}
                    >
                      {hidden.includes(property.id) ? (
                        <HugeiconsIcon icon={ViewOffIcon} className="size-3.5 text-muted-foreground" />
                      ) : (
                        <HugeiconsIcon icon={ViewIcon} className="size-3.5" />
                      )}
                    </Button>
                  </AppTooltip>
                  <AppTooltip label={t("deleteProperty")}>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t("deleteProperty")}
                      disabled={pending}
                      onClick={() => {
                        setRemoveBase(database);
                        setRemove(property);
                      }}
                    >
                      <HugeiconsIcon icon={Delete02Icon} className="size-3.5" />
                    </Button>
                  </AppTooltip>
                </SortablePropertyRow>
              );
            })}
            {!sheet && fade.end}
          </div>
          </SortableContext>
          </DndContext>
          <div className="border-t pt-2">
            <Button
              variant="ghost"
              className="w-full justify-start rounded-sm"
              disabled={schema.length >= MAX_DATABASE_PROPERTIES}
              onClick={() => {
                setOpen(false);
                onCreate();
              }}
            >
              <HugeiconsIcon icon={Add01Icon} className="size-4" />
              {t("addProperty")}
            </Button>
            {schema.length >= MAX_DATABASE_PROPERTIES && (
              <p className="text-sm text-muted-foreground">
                {t("propertyLimit", { count: MAX_DATABASE_PROPERTIES })}
              </p>
            )}
          </div>
    </>
  );
  return (
    <>
      {sheet ? (
        <Sheet open={open} onOpenChange={setOpen}>
          <MobileSheetContent side="bottom" aria-describedby={undefined}
            className="gap-2 p-2 px-[var(--mobile-sheet-inset)] pt-12 [&_button]:rounded-md [&_input]:rounded-md">
            <SheetTitle className="mobile-picker-title truncate">{t("properties")}</SheetTitle>
            {columnsBody}
          </MobileSheetContent>
        </Sheet>
      ) : (
      <Popover open={open} onOpenChange={setOpen}>
        {anchored ? (
          <AnchorTo anchor={anchored.anchor} />
        ) : (
          <AppTooltip label={t("properties")}>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label={t("properties")}>
                <HugeiconsIcon icon={Settings02Icon} className="size-4" />
              </Button>
            </PopoverTrigger>
          </AppTooltip>
        )}
        <PopoverContent
          align="end"
          onCloseAutoFocus={anchored ? (event) => returnFocus(event, anchored.anchor) : undefined}
          className="w-[min(380px,calc(100vw-2rem))] gap-2 rounded-xl p-2 [&_input]:rounded-sm [&_button]:rounded-sm"
        >
          {columnsBody}
        </PopoverContent>
      </Popover>
      )}
      {manage && (
        <DatabaseOptionsDialog
          projectId={projectId}
          database={database}
          property={manage}
          onClose={() => setManage(null)}
        />
      )}
      <ConfirmDeleteDialog
        repeatable="databaseProperty"
        open={!!remove}
        onOpenChange={(open) => {
          if (!open) setRemove(null);
        }}
        title={t("deleteProperty")}
        description={t("deletePropertyBody", { name: remove?.name ?? "" })}
        confirmLabel={tCommon("delete")}
        cancelLabel={tCommon("cancel")}
        isLoading={pending}
        onConfirm={() => {
          const name = remove?.name ?? "";
          void saveSchema(
            removeBase,
            (removeBase.database_schema ?? []).filter(
              (p) => p.id !== remove?.id,
            ),
          ).then((saved) => {
            if (saved) toast(t("propertyDeleted", { name }), {
              action: { label: tUndo("undo"), onClick: () => undo.undo() },
            });
          });
        }}
      />
    </>
  );
}

type SortDirectionKeys = readonly [MessageKey<"PageDatabase">, MessageKey<"PageDatabase">];
const TEXT_DIRECTIONS: SortDirectionKeys = ["sortTextAscending", "sortTextDescending"];

/** How the two sort directions read for what a column holds. */
function sortDirectionKeys(type: DatabasePropertyType | "position" | "title"): SortDirectionKeys {
  if (type === "position") return ["sortManualAscending", "sortManualDescending"];
  if (type === "number") return ["sortNumberAscending", "sortNumberDescending"];
  if (type === "checkbox") return ["sortCheckboxAscending", "sortCheckboxDescending"];
  if (type === "select" || type === "multi_select") return ["sortOptionAscending", "sortOptionDescending"];
  if (type !== "title" && isDatabaseDateType(type)) return ["sortDateAscending", "sortDateDescending"];
  return TEXT_DIRECTIONS;
}

const NO_MENU_ACTIONS: ContextMenuAction[] = [];

/** Rows in the first paint of a database (more than a screen holds), then per step. */
const FIRST_PAINT_ROWS = 40;

/** Name widths of the placeholder rows: they vary so the table does not read as a block. */
const LOADING_ROW_WIDTHS = ["w-2/3", "w-1/2", "w-3/4", "w-2/5", "w-3/5"];

/** The rows of a database while its entries load, on the grid of the real ones. */
function LoadingRows({ mobile, columns }: { mobile: boolean; columns: number }) {
  return LOADING_ROW_WIDTHS.map((width) => (
    <tr key={width} aria-hidden data-loading-row className="h-10 pointer-coarse:h-12">
      {!mobile && <td />}
      {!mobile && <td />}
      <td className="border-b border-border px-2 py-0">
        <div className="flex items-center gap-2">
          <Skeleton className="size-4 shrink-0 rounded-sm" />
          <Skeleton className={cn("h-3.5", width)} />
        </div>
      </td>
      {Array.from({ length: columns }, (_, index) => (
        <td key={index} className="border-b border-l border-border px-2 py-0">
          <Skeleton className="h-3.5 w-1/2" />
        </td>
      ))}
      <td className="border-b border-l border-border p-0" />
    </tr>
  ));
}

// Memoized: the page and the retained pages view around it re-render for
// route and query changes that leave the database as it is (MIN-875).
export const PageDatabaseView = memo(function PageDatabaseView({
  projectId,
  database,
  onOpen,
  compact = false,
}: {
  projectId: string;
  database: PageSummary;
  onOpen: (pageId: string) => void;
  /** Shown in a side panel: the phone's toolbar (view picker, search and
      settings) at desktop size, with menus and popovers instead of sheets. */
  compact?: boolean;
}) {
  const [createProperty, setCreateProperty] = useState(false);
  const [editProperty, setEditProperty] = useState<DatabaseProperty | null>(
    null,
  );
  const { saveSchema, pending: schemaPending } = usePageDatabase(projectId);
  const columnBase = useRef<PageSummary | null>(null);
  const columnSensors = useSensors(
    useSensor(PointerSensor, DRAG_SENSOR_OPTIONS),
    useSensor(KeyboardSensor, COLUMN_KEYBOARD_SENSOR_OPTIONS),
  );
  const t = useTranslations("PageDatabase");
  const tCommon = useTranslations("Common");
  const mobile = useMobileLayout() === true;
  const columnAnnouncements = useDragAnnouncements((id) =>
    database.database_schema?.find((property) => property.id === id)?.name);
  // A share guest (MIN-1065) writes a database when their link grants
  // editing; the actions on a selection of entries stay the project's.
  const share = useShare();
  const canWrite = useDatabaseWritable(projectId);
  const {
    pages,
    loading: pagesLoading,
    createPage,
    duplicatePage,
    trashPage,
    restorePage,
    updatePage,
    prefetchPage,
  } = usePagesQuery(projectId);
  const undo = useUndoHistory();
  /**
   * Make a gesture on entries undoable (MIN-990): one history entry per page,
   * linked so a selection comes back in one ⌘Z. `settled` is the gesture's own
   * write; when it fails the entries leave the history.
   */
  const recordEntries = (
    label: ReplayLabel,
    ids: string[],
    settled: Promise<unknown>,
    revert: (id: string) => Promise<unknown>,
    replay: (id: string) => Promise<unknown>,
  ) => {
    const link = ids.length > 1 ? `entries-${createUuid()}` : undefined;
    const done = settled.then(() => true, () => false);
    const records = ids.map((id) => undo.record(
      { kind: "replay", projectId, label,
        ...replayGestures(done, () => revert(id), () => replay(id)) },
      done,
      link,
    ));
    void done.then((saved) => { if (!saved) for (const record of records) record?.retract(); });
  };
  const recordCreated = (ids: string[], settled: Promise<unknown>) =>
    recordEntries("entryCreate", ids, settled, (id) => trashPage(id), (id) => restorePage(id));
  const { members } = useMembersQuery(projectId, true);
  const [query, setQuery] = useState("");
  const databaseViews = usePageDatabaseViews(projectId, database.id, canWrite,
    database.database_schema ?? undefined);
  const { generatingViewIds, beginGenerating } = useGeneratingViews(
    useMemo(() => databaseViews.views.map(databaseViewStamp), [databaseViews.views]));
  const { sort, descending, filters, hidden } = databaseViews.config;
  const calculations = databaseViews.config.calculations ?? {};
  const widths = databaseViews.config.widths ?? {};
  const locale = useLocale();
  // The edge being dragged: the table follows it, the view is saved on release.
  const previewColumnWidth = useRef<ColumnResize["preview"]>(null);
  const updateView = databaseViews.update;
  const setSort = (next: string) => updateView({ sort: next });
  const setDescending = (next: boolean) => updateView({ descending: next });
  const setFilters = (next: DatabaseViewFilter) => updateView({ filters: next });
  const filterCount = activeFilterCount(filters);
  // The phone's toolbar: search unfolds in place, the settings sheet leads to
  // the sort, filter and column sheets.
  const [mobileSearch, setMobileSearch] = useState(false);
  const [mobileSheet, setMobileSheet] = useState<"settings" | "sort" | "filter" | "columns" | null>(null);
  // Renaming the view is one of its settings on a phone; the strip keeps the
  // dialog and opens it on each request.
  const [renameRequest, setRenameRequest] = useState(0);
  const tBoard = useTranslations("Board");
  // The side panel's toolbar: its settings menu sorts in place and opens the
  // filter or column popover against its button once the menu has closed.
  const panelToolbar = compact && !mobile;
  const settingsButton = useRef<HTMLButtonElement>(null);
  const [panelPopover, setPanelPopover] = useState<"filter" | "columns" | null>(null);
  const pendingPopover = useRef<"filter" | "columns" | null>(null);
  const [remove, setRemove] = useState<PageSummary[]>([]);
  const [menuEntry, setMenuEntry] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const selectionAnchor = useRef<string | null>(null);
  const dragging = useRef<string[]>([]);
  const [dropTarget, setDropTarget] = useState<RowDropTarget | null>(null);
  const schema = useMemo(() => database.database_schema ?? [], [database.database_schema]);
  const names = useMemo(
    () =>
      new Map(
        members.map((m) => [m.user_id, displayName(m, t("unknownPerson"))]),
      ),
    [members, t],
  );
  // Filtering joins every cell's text: memoized on what it reads, so a menu,
  // a selection or a drag step does not recompute 150 rows (MIN-875).
  const entries = useMemo(() => pages
    .filter((p) => p.parent_id === database.id)
    .sort((a, b) =>
      a.position < b.position ? -1 : a.position > b.position ? 1 : 0,
    ), [pages, database.id]);
  // No rows before the saved views arrive: the default view would show every
  // entry for a moment, then the view's filters would hide some (MIN-1035).
  const viewsReady = databaseViews.ready;
  // A database that waits for its entries must not look like an empty one.
  const entriesLoading = pagesLoading || !viewsReady;
  // "This week" in a filter starts on the viewer's own first day of the week.
  const weekStart = useWeekStart();
  const rows = useMemo(() => !viewsReady ? [] : entries
    .filter((entry) => {
      const text = [
        entry.title,
        ...schema.map((p) =>
          databaseTextSearchable(databaseValueText(databasePropertyValue(entry, p), names, p)),
        ),
      ]
        .join(" ")
        .toLocaleLowerCase();
      if (!text.includes(query.toLocaleLowerCase())) return false;
      return matchesDatabaseFilter(entry, schema, filters, { weekStart });
    })
    .sort((a, b) => {
      const effectiveSort =
        sort === "position" ||
        sort === "title" ||
        schema.some((p) => p.id === sort)
          ? sort
          : "position";
      const result =
        effectiveSort === "position"
          ? a.position < b.position
            ? -1
            : a.position > b.position
              ? 1
              : 0
          : effectiveSort === "title"
            ? a.title.localeCompare(b.title)
            : compareDatabaseValues(
                databasePropertyValue(
                  a,
                  schema.find((p) => p.id === effectiveSort)!,
                ),
                databasePropertyValue(
                  b,
                  schema.find((p) => p.id === effectiveSort)!,
                ),
                names,
                schema.find((p) => p.id === effectiveSort),
              );
      return (descending ? -result : result) || a.id.localeCompare(b.id);
    }), [viewsReady, entries, schema, names, query, filters, weekStart, sort, descending]);
  // Each row mounts its gutter menu, tooltips and cell editors: 150 of them
  // took ~230 ms of script in one blocking task (MIN-875). The first paint
  // renders more rows than a screen holds; the rest follow one step at a time,
  // each in a transition, so no single commit blocks input for long. Every row
  // still ends up in the page, so selection, drag and find-in-page see them all.
  const [rowLimit, setRowLimit] = useState(FIRST_PAINT_ROWS);
  useEffect(() => {
    if (rows.length > rowLimit) startTransition(() => setRowLimit((limit) => limit + FIRST_PAINT_ROWS));
  }, [rows.length, rowLimit]);
  const shownRows = rows.length > rowLimit ? rows.slice(0, rowLimit) : rows;
  const run = async (action: () => Promise<unknown>) => {
    try {
      await action();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("saveFailed"));
    }
  };
  const add = () =>
    void run(async () => {
      const entry = await createPage({ parent_id: database.id });
      recordCreated([entry.id], entry.settled);
      onOpen(entry.id);
      await entry.settled;
    });
  const selectedRows = rows.filter((entry) => selected.includes(entry.id));
  const manual = sort === "position" && !descending;
  const targetsFor = (entry: PageSummary) =>
    selected.includes(entry.id) ? selectedRows : [entry];
  const insert = (entry: PageSummary, above: boolean) =>
    void run(async () => {
      const [position] = databaseRowPositions(entries, entry.id, above);
      if (!position) return;
      const created = await createPage({ parent_id: database.id, position });
      // Manual order is already on screen; the new entry must not be filtered out.
      if (filters.conditions.length) setFilters({ ...filters, conditions: [] });
      setQuery("");
      recordCreated([created.id], created.settled);
      onOpen(created.id);
      await created.settled;
    });
  const [duplicateTargets, setDuplicateTargets] = useState<PageSummary[]>([]);
  // The checked entries act through the same selection bar and ⌘K actions as
  // the page tree (MIN-873); duplicating and trashing keep their dialogs.
  const tBulk = useTranslations("BulkActions");
  const { openIntent: openNumo } = useAssistantPanelActions();
  const promotePages = usePromotePages(projectId);
  const numoAvailable = useNumoAvailable();
  const askNumoAboutEntries = () =>
    openNumo({
      source: "page",
      action: "discuss",
      projectId,
      pageContext: { projectId, ...selectedItemsPageContext("page", selectedRows) },
    });
  // A described view is built by Numo (MIN-1255), as on the issue board: it is
  // created empty, then Numo sets the filters, sort and columns of that view.
  // The page it is told about is this database, wherever it is shown.
  const createView = async (name: string, description?: string) => {
    const view = await databaseViews.create(name, { blank: !!description });
    if (!view || !description) return;
    beginGenerating(databaseViewStamp(view));
    openNumo({
      source: "page",
      action: "custom",
      projectId,
      prompt: tBoard("aiBuildViewPrompt", { name, description }),
      pageContext: { projectId, pageId: database.id, pageTitle: database.title, pageIcon: database.icon, pageDatabase: true },
    });
  };
  const entryActions: EntityBulkAction[] = canWrite
    ? [
          // Promoting hands the entries to Numo: not offered without AI (MIN-851).
          ...(numoAvailable ? [{
            id: "entries-promote",
            title: tBulk("promoteEntries", { count: selectedRows.length }),
            icon: <NumoIcon animated={false} className="size-4" />,
            keywords: ["promote", "issue", "ticket", "promouvoir"],
            run: () => void promotePages(selectedRows),
          }] : []),
          {
            id: "entries-duplicate",
            title: t("duplicate"),
            icon: Copy01Icon,
            keywords: ["duplicate", "copy", "dupliquer"],
            run: () => setDuplicateTargets(selectedRows),
          },
          {
            id: "entries-trash",
            title: tCommon("moveToTrash"),
            icon: Delete02Icon,
            keywords: ["trash", "delete", "corbeille", "supprimer"],
            // Opens the entries' own confirmation below.
            run: () => setRemove(selectedRows),
          },
        ]
    : [];
  const duplicate = (targets: PageSummary[]) =>
    void run(async () => {
      const copies = await Promise.all(
        targets.map((entry) => duplicatePage(entry.id)),
      );
      if (copies.length === 1) onOpen(copies[0].id);
      else setSelected(copies.map((copy) => copy.id));
      const settled = Promise.all(copies.map((copy) => copy.settled));
      recordCreated(copies.map((copy) => copy.id), settled);
      await settled;
    });
  const drop = (targetId: string, above: boolean) => {
    const ids = dragging.current;
    dragging.current = [];
    setDropTarget(null);
    if (!manual || ids.includes(targetId)) return;
    const moving = entries.filter((entry) => ids.includes(entry.id));
    const positions = databaseRowPositions(
      entries,
      targetId,
      above,
      ids,
      moving.length,
    );
    if (!positions.length) return;
    void run(async () => {
      const before = new Map(moving.map((entry) => [entry.id, entry.position]));
      const after = new Map(moving.map((entry, index) => [entry.id, positions[index]]));
      const settled = Promise.all(
        moving.map((entry, index) =>
          updatePage(entry.id, { position: positions[index] }),
        ),
      );
      recordEntries("entryMove", moving.map((entry) => entry.id), settled,
        (id) => updatePage(id, { position: before.get(id) }),
        (id) => updatePage(id, { position: after.get(id) }));
      await settled;
    });
  };
  /** Move entries to the trash; ⌘Z brings them back. */
  const trashEntries = (targets: PageSummary[]) =>
    run(async () => {
      const ids = targets.map((entry) => entry.id);
      const settled = Promise.all(ids.map((id) => trashPage(id)));
      setSelected((selection) => selection.filter((id) => !ids.includes(id)));
      recordEntries("entryTrash", ids, settled, (id) => restorePage(id), (id) => trashPage(id));
      await settled;
    });
  // The sidebar's page menu, for an entry: the same actions and dialogs.
  const documentMenu = usePageDocumentMenu({
    projectId,
    pages,
    onCreateChild: (parentId) =>
      void run(async () => {
        const created = await createPage({ parent_id: parentId });
        onOpen(created.id);
        await created.settled;
      }),
    onToggleFavorite: (page) =>
      void run(() => updatePage(page.id, { favorite: !page.favorite })),
    onTrash: (page) => {
      const entry = entries.find((candidate) => candidate.id === page.id);
      if (entry) void trashEntries([entry]);
    },
  });
  const openAction = (entry: PageSummary): ContextMenuAction => ({
    id: "open-page",
    label: t("openEntry"),
    icon: <HugeiconsIcon icon={File02Icon} className="size-4" />,
    onSelect: () => onOpen(entry.id),
  });
  const duplicateAction = (targets: PageSummary[]): ContextMenuAction => ({
    id: "duplicate",
    label: t("duplicate"),
    icon: <HugeiconsIcon icon={Copy01Icon} className="size-4" />,
    onSelect: () => setDuplicateTargets(targets),
  });
  /**
   * What an entry's handle offers: opening it, then everything the sidebar
   * offers for a page. On a wider selection the menu acts on all of it, and
   * keeps to what applies to several entries at once.
   */
  const entryMenu = (entry: PageSummary): ContextMenuAction[] => {
    const targets = targetsFor(entry);
    if (targets.length > 1) {
      return canWrite
        ? [
            duplicateAction(targets),
            {
              id: "trash",
              label: tCommon("moveToTrash"),
              icon: <HugeiconsIcon icon={Delete02Icon} className="size-4" />,
              variant: "destructive",
              separatorBefore: true,
              onSelect: () => setRemove(targets),
            },
          ]
        : [];
    }
    const shared = documentMenu.actionsFor({
      id: entry.id,
      title: entry.title,
      favorite: entry.favorite,
    });
    // Duplicating a page is a member's gesture: a share guest who edits keeps
    // the rest of the menu.
    if (!canWrite || share) return [openAction(entry), ...shared];
    // Duplicating sits with the other ways to make a page, above the trash.
    const trash = shared.findIndex((action) => action.id === "trash");
    const end = trash === -1 ? shared.length : trash;
    return [openAction(entry), ...shared.slice(0, end), duplicateAction(targets), ...shared.slice(end)];
  };
  // Row handlers keep one identity and read the latest state when called, so
  // a memoized row re-renders only when what it shows changes (MIN-875).
  const rowActions = useRowActions({
    open: (id) => onOpen(id),
    prefetch: (id) => prefetchPage(id),
    insert: (entry, altKey) => insert(entry, altKey),
    menuOpenChange: (id, open) => setMenuEntry(open ? id : null),
    dragOver: (event, id) => {
      if (!manual || !dragging.current.length || dragging.current.includes(id)) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
      const box = event.currentTarget.getBoundingClientRect();
      setDropTarget({ id, above: event.clientY < box.top + box.height / 2 });
    },
    drop: (event, id) => {
      if (!dragging.current.length) return;
      event.preventDefault();
      const box = event.currentTarget.getBoundingClientRect();
      drop(id, event.clientY < box.top + box.height / 2);
    },
    handleMouseDown: (event, entry) => {
      const table = event.currentTarget.closest("table");
      if (!manual || event.button !== 0 || !table) return;
      event.preventDefault();
      const ids = targetsFor(entry).map((target) => target.id);
      trackRowDrag({
        start: event.nativeEvent,
        table,
        dragged: ids,
        onBegin: () => { dragging.current = ids; },
        onTarget: setDropTarget,
        onDrop: ({ id, above }) => drop(id, above),
        // `drop` reads the dragged ids after this.
        onEnd: () => queueMicrotask(() => { dragging.current = []; }),
      });
    },
    checkboxClick: (event, id, checked) => {
      if (event.shiftKey && selectionAnchor.current) {
        event.preventDefault();
        setSelected((ids) =>
          selectDatabaseRows(
            rows.map((row) => row.id),
            ids,
            id,
            !checked,
            selectionAnchor.current,
          ),
        );
      }
    },
    checkedChange: (id, next) => {
      setSelected((ids) =>
        selectDatabaseRows(
          rows.map((row) => row.id),
          ids,
          id,
          next,
        ),
      );
      selectionAnchor.current = id;
    },
  });
  // Keyed by its content: every change to a view, and every change of view,
  // brings a new list, and each entry would render again for the same columns.
  const hiddenKey = hidden.join();
  const visible = useMemo(() => {
    const ids = new Set(hiddenKey.split(","));
    return schema.filter((property) => !ids.has(property.id));
  }, [schema, hiddenKey]);
  const column = (id: string, fallback: number) => ({ id, width: widths[id] ?? fallback });
  const resize: ColumnResize = {
    preview: (id, width) => previewColumnWidth.current?.(id, width),
    commit: (id, width) => {
      const next = { ...widths };
      if (width === null) delete next[id];
      else next[id] = width;
      updateView({ widths: next });
    },
  };
  const columns = [
    column("title", 240),
    ...visible.map(
      (property) => column(property.id,
        ({
          text: 240,
          number: 160,
          select: 192,
          multi_select: 240,
          created_at: 200,
          updated_at: 200,
          created_by: 192,
          updated_by: 192,
          date: 176,
          people: 192,
          pages: 240,
          checkbox: 128,
        })[property.type]),
    ),
  ];
  // The chrome columns around the data: the row gutter (+ and handle) and the
  // selection checkbox, which a phone does without so the table starts under
  // the title, and the trailing cell. A row tapped on a phone opens.
  const gutterWidth = mobile ? 0 : 64;
  const selectWidth = mobile ? 0 : 32;
  const filterEditor = (
    <DatabaseFilterEditor projectId={projectId} schema={schema} filter={filters} members={members} onChange={setFilters} />
  );
  const sortIcon = (icon: Parameters<typeof AppIcon>[0]["icon"]) =>
    <AppIcon icon={icon} className="size-4 shrink-0 text-muted-foreground" />;
  const sortOptions = [
    { value: "position", label: t("manualOrder"), icon: sortIcon(DragDropVerticalIcon) },
    { value: "title", label: database.database_title_name ?? t("name"), icon: sortIcon(TypeIcon) },
    // Linked pages have no order to sort by: each reader names them apart.
    ...schema.filter((p) => p.type !== "pages")
      .map((p) => ({ value: p.id, label: p.name, icon: sortIcon(PROPERTY_ICONS[p.type]) })),
  ];
  // The two directions read as what they do to this column's values.
  const [ascendingKey, descendingKey] = sortDirectionKeys(
    sort === "position" || sort === "title"
      ? sort
      : schema.find((p) => p.id === sort)?.type ?? "position");
  const directionOptions = [
    { value: "ascending", label: t(ascendingKey) },
    { value: "descending", label: t(descendingKey) },
  ];
  const sortLabel = sortOptions.find((option) => option.value === sort)?.label ?? t("manualOrder");
  const sorted = sort !== "position" || descending;
  const sortControls = (
    <>
      <DatabaseChoice
        label={t("sort")}
        value={sort}
        onChange={setSort}
        options={sortOptions}
      />
      <DatabaseChoice
        label={t("sortDirection")}
        value={descending ? "descending" : "ascending"}
        onChange={(next) => setDescending(next === "descending")}
        options={directionOptions}
      />
    </>
  );
  const propertySettings = (
    sheet?: { open: boolean; onOpenChange: (open: boolean) => void },
    anchored?: { open: boolean; onOpenChange: (open: boolean) => void; anchor: RefObject<HTMLElement | null> },
  ) => canWrite && (
    <PropertySettings
      projectId={projectId}
      database={database}
      hidden={hidden}
      sheet={sheet}
      anchored={anchored}
      onCreate={() => setCreateProperty(true)}
      onToggleVisibility={(id) =>
        updateView({
          hidden: hidden.includes(id)
            ? hidden.filter((value) => value !== id)
            : [...hidden, id],
        })
      }
    />
  );
  const searchPopover = (
    <Popover>
      <AppTooltip label={t("searchEntries")}>
        <PopoverTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t("searchEntries")}
            className={query ? "text-primary" : "text-muted-foreground"}
          >
            <HugeiconsIcon icon={Search01Icon} className="size-4" />
          </Button>
        </PopoverTrigger>
      </AppTooltip>
      <PopoverContent
        align="end"
        className="w-72 max-w-[calc(100vw-2rem)] gap-2 rounded-xl p-2 [&_input]:rounded-sm [&_button]:rounded-sm"
      >
        <Input
          autoFocus
          aria-label={t("searchEntries")}
          placeholder={t("searchEntries")}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </PopoverContent>
    </Popover>
  );
  const settingsDetail = "ml-auto max-w-32 truncate pl-4 text-xs text-muted-foreground";
  const panelSettings = (
    <>
      <DropdownMenu>
        <AppTooltip label={t("viewSettings")}>
          <DropdownMenuTrigger asChild>
            <Button
              ref={settingsButton}
              variant="ghost"
              size="icon-sm"
              aria-label={t("viewSettings")}
              className={filterCount || sorted ? "text-primary" : "text-muted-foreground"}
            >
              <HugeiconsIcon icon={Settings02Icon} className="size-4" />
            </Button>
          </DropdownMenuTrigger>
        </AppTooltip>
        <DropdownMenuContent
          align="end"
          className="w-64"
          onCloseAutoFocus={(event) => {
            const next = pendingPopover.current;
            pendingPopover.current = null;
            if (!next) return;
            // Opened only now, so the menu's own focus return does not count
            // as a move outside the popover and close it at once.
            event.preventDefault();
            setPanelPopover(next);
          }}
        >
          <DropdownMenuLabel>{t("viewSettings")}</DropdownMenuLabel>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <HugeiconsIcon icon={ArrowUpDownIcon} className="size-4 text-muted-foreground" />
              <span className="shrink-0">{t("sort")}</span>
              <span className={settingsDetail}>{sortLabel}</span>
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="w-56">
              <DropdownMenuRadioGroup value={sort} onValueChange={setSort}>
                {sortOptions.map((option) => (
                  <DropdownMenuRadioItem key={option.value} value={option.value}>
                    {option.icon}
                    <span className="truncate">{option.label}</span>
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
              <DropdownMenuSeparator />
              <DropdownMenuRadioGroup
                value={descending ? "descending" : "ascending"}
                onValueChange={(next) => setDescending(next === "descending")}
              >
                {directionOptions.map((option) => (
                  <DropdownMenuRadioItem key={option.value} value={option.value}>{option.label}</DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuItem onSelect={() => { pendingPopover.current = "filter"; }}>
            <HugeiconsIcon icon={FilterIcon} className="size-4 text-muted-foreground" />
            <span className="shrink-0">{t("filter")}</span>
            <span className={settingsDetail}>{t("filterCount", { count: filterCount })}</span>
          </DropdownMenuItem>
          {canWrite && <DropdownMenuItem onSelect={() => { pendingPopover.current = "columns"; }}>
            <HugeiconsIcon icon={Settings02Icon} className="size-4 text-muted-foreground" />
            <span className="shrink-0">{t("properties")}</span>
            <span className={settingsDetail}>{t("visibleColumns", { count: visible.length + 1 })}</span>
          </DropdownMenuItem>}
        </DropdownMenuContent>
      </DropdownMenu>
      <Popover
        open={panelPopover === "filter"}
        onOpenChange={(open) => setPanelPopover(open ? "filter" : null)}
      >
        <AnchorTo anchor={settingsButton} />
        <PopoverContent
          align="end"
          onCloseAutoFocus={(event) => returnFocus(event, settingsButton)}
          className="max-h-[min(70vh,36rem)] w-[min(380px,calc(100vw-2rem))] gap-2 overflow-y-auto rounded-xl p-2 [&_input]:rounded-sm [&_button]:rounded-sm"
        >
          <div className="px-2 py-1 text-sm font-medium">{t("filter")}</div>
          {filterEditor}
        </PopoverContent>
      </Popover>
      {propertySettings(undefined, {
        open: panelPopover === "columns",
        onOpenChange: (open) => setPanelPopover(open ? "columns" : null),
        anchor: settingsButton,
      })}
    </>
  );
  return (
    <div className="mt-5 space-y-1">
      <div className="flex items-center gap-0.5">
        <div className="flex min-w-0 flex-1 items-center gap-1">
          <DatabaseViewStrip
            views={databaseViews.views}
            activeId={databaseViews.active?.id ?? null}
            canWrite={canWrite}
            compact={panelToolbar}
            onSelect={databaseViews.select}
            // Numo is the project members' own: a share guest names views only.
            withNumo={numoAvailable && !share}
            generatingViewIds={generatingViewIds}
            onCreate={createView}
            onRename={databaseViews.rename}
            onDelete={databaseViews.remove}
            onMove={databaseViews.move}
            renameRequest={renameRequest}
          />
        </div>
        {mobile ? (
          <>
            <Button variant="ghost" size="icon" aria-label={t("searchEntries")}
              className={`size-11 ${query ? "text-primary" : "text-muted-foreground"}`}
              onClick={() => setMobileSearch(true)}>
              <HugeiconsIcon icon={Search01Icon} className="size-5" />
            </Button>
            <Button variant="ghost" size="icon" aria-label={t("viewSettings")}
              className={`size-11 ${filterCount || sorted ? "text-primary" : "text-muted-foreground"}`}
              onClick={() => setMobileSheet("settings")}>
              <HugeiconsIcon icon={Settings02Icon} className="size-5" />
            </Button>
            {canWrite && (
              <Button className="ml-1 h-11" onClick={add}>
                {t("new")}
              </Button>
            )}
          </>
        ) : panelToolbar ? (
          <>
            {searchPopover}
            {panelSettings}
            {canWrite && (
              <Button size="sm" className="ml-2" onClick={add}>
                {t("new")}
              </Button>
            )}
          </>
        ) : (
          <>
        <Popover>
          <AppTooltip label={t("filter")}>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t("filter")}
                className={filterCount ? "text-primary" : "text-muted-foreground"}
              >
                <HugeiconsIcon icon={FilterIcon} className="size-4" />
              </Button>
            </PopoverTrigger>
          </AppTooltip>
          <PopoverContent
            align="end"
            className="max-h-[min(70vh,36rem)] w-[min(380px,calc(100vw-2rem))] gap-2 overflow-y-auto rounded-xl p-2 [&_input]:rounded-sm [&_button]:rounded-sm"
          >
            <div className="px-2 py-1 text-sm font-medium">{t("filter")}</div>
            {filterEditor}
          </PopoverContent>
        </Popover>
        <Popover>
          <AppTooltip label={t("sort")}>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t("sort")}
                className={
                  sort !== "position" || descending
                    ? "text-primary"
                    : "text-muted-foreground"
                }
              >
                <HugeiconsIcon icon={ArrowUpDownIcon} className="size-4" />
              </Button>
            </PopoverTrigger>
          </AppTooltip>
          <PopoverContent
            align="end"
            className="w-72 max-w-[calc(100vw-2rem)] gap-2 rounded-xl p-2 [&_input]:rounded-sm [&_button]:rounded-sm"
          >
            <div className="px-2 py-1 text-sm font-medium">{t("sort")}</div>
            {sortControls}
          </PopoverContent>
        </Popover>
        {searchPopover}
        {propertySettings()}
        {canWrite && (
          <Button size="sm" className="ml-2" onClick={add}>
            {t("new")}
          </Button>
        )}
          </>
        )}
      </div>
      {mobile && mobileSearch && (
        <div className="flex items-center gap-1">
          <Input
            autoFocus
            aria-label={t("searchEntries")}
            placeholder={t("searchEntries")}
            className="h-11 flex-1"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <Button variant="ghost" size="icon" aria-label={t("closeSearch")}
            onClick={() => { setQuery(""); setMobileSearch(false); }}>
            <HugeiconsIcon icon={Cancel01Icon} className="size-5" />
          </Button>
        </div>
      )}
      {mobile && (
        <>
          <Sheet open={mobileSheet === "settings"} onOpenChange={(open) => setMobileSheet(open ? "settings" : null)}>
            <MobileSheetContent side="bottom" aria-describedby={undefined} className="gap-1 p-2 px-[var(--mobile-sheet-inset)] pt-12">
              <SheetTitle className="mobile-picker-title truncate">{t("viewSettings")}</SheetTitle>
              {([
                { key: "sort", icon: ArrowUpDownIcon, label: t("sort"),
                  detail: sortLabel },
                { key: "filter", icon: FilterIcon, label: t("filter"), detail: t("filterCount", { count: filterCount }) },
                { key: "columns", icon: Settings02Icon, label: t("properties"),
                  detail: t("visibleColumns", { count: visible.length + 1 }) },
              ] as const).filter((row) => canWrite || row.key !== "columns").map((row) => (
                <button key={row.key} type="button" onClick={() => setMobileSheet(row.key)} data-mobile-sheet-row
                  className="flex min-h-12 w-full items-center gap-3 rounded-lg px-3 text-left text-sm active:bg-control">
                  <HugeiconsIcon icon={row.icon} className="size-5 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1 truncate">{row.label}</span>
                  <span className="max-w-[45%] truncate text-muted-foreground">{row.detail}</span>
                  <HugeiconsIcon icon={ArrowRight01Icon} className="size-4 shrink-0 text-muted-foreground" />
                </button>
              ))}
              {canWrite && (
                <button type="button" data-mobile-sheet-row
                  onClick={() => { setMobileSheet(null); setRenameRequest((count) => count + 1); }}
                  className="flex min-h-12 w-full items-center gap-3 rounded-lg px-3 text-left text-sm active:bg-control">
                  <HugeiconsIcon icon={Edit04Icon} className="size-5 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1 truncate">{tBoard("renameView")}</span>
                </button>
              )}
            </MobileSheetContent>
          </Sheet>
          <Sheet open={mobileSheet === "sort"} onOpenChange={(open) => setMobileSheet(open ? "sort" : null)}>
            <MobileSheetContent side="bottom" aria-describedby={undefined} className="gap-2 p-4 px-[var(--mobile-sheet-inline)] pt-12">
              <SheetTitle className="mobile-picker-title truncate">{t("sort")}</SheetTitle>
              {sortControls}
            </MobileSheetContent>
          </Sheet>
          <Sheet open={mobileSheet === "filter"} onOpenChange={(open) => setMobileSheet(open ? "filter" : null)}>
            <MobileSheetContent side="bottom" aria-describedby={undefined} className="gap-2 p-4 px-[var(--mobile-sheet-inline)] pt-12">
              <SheetTitle className="mobile-picker-title truncate">{t("filter")}</SheetTitle>
              <div className="max-h-[60dvh] overflow-y-auto">{filterEditor}</div>
            </MobileSheetContent>
          </Sheet>
          {propertySettings({ open: mobileSheet === "columns", onOpenChange: (open) => setMobileSheet(open ? "columns" : null) })}
        </>
      )}
      <DndContext accessibility={{ announcements: columnAnnouncements, screenReaderInstructions: { draggable: t("dragColumnHint") }, container: dragAnnouncementHost() }} sensors={columnSensors} collisionDetection={closestCenter} modifiers={[horizontalColumnDrag]}
        onDragStart={() => { columnBase.current = database; }}
        onDragCancel={() => { columnBase.current = null; }}
        onDragEnd={({ active, over }) => {
          const base = columnBase.current;
          columnBase.current = null;
          if (!base || !over || active.id === over.id) return;
          const schema = base.database_schema ?? [];
          const before = schema.findIndex((p) => p.id === active.id) > schema.findIndex((p) => p.id === over.id);
          void saveSchema(base, reorderDatabaseColumns(schema, String(active.id), String(over.id), before));
        }}>
      <DragCursor />
      <SortableContext items={visible.map((property) => property.id)} strategy={horizontalListSortingStrategy}>
      <DatabaseTableScroll panel={compact}>
        <DatabaseTable columns={columns} gutterWidth={gutterWidth} selectWidth={selectWidth}
          preview={previewColumnWidth} busy={entriesLoading}>
          <thead>
            <tr className="text-left text-muted-foreground">
              {!mobile && <th scope="col" className="w-16 bg-background" />}
              {!mobile && (
              <th scope="col" className="w-8 bg-background">
                {/* The tooltip sits on the wrapper: as the checkbox's own trigger,
                    its `data-state` would replace the checked state. */}
                {!share && <AppTooltip label={t(rows.length > 0 && selectedRows.length === rows.length ? "deselectAllEntries" : "selectAllEntries")}>
                <div
                  className={`flex justify-end pr-2 ${selectedRows.length ? "" : "opacity-0 hover:opacity-100 focus-within:opacity-100 touch:opacity-100"}`}
                >
                  <Checkbox
                    className="after:inset-x-0"
                    aria-label={t("selectAllEntries")}
                    disabled={!rows.length}
                    checked={
                      rows.length > 0 && selectedRows.length === rows.length
                        ? true
                        : selectedRows.length
                          ? "indeterminate"
                          : false
                    }
                    onCheckedChange={() =>
                      setSelected(
                        selectedRows.length === rows.length
                          ? []
                          : rows.map((entry) => entry.id),
                      )
                    }
                  />
                </div>
                </AppTooltip>}
              </th>
              )}
              <th
                scope="col"
                className="relative overflow-hidden border-b border-border p-0 font-normal"
              >
                <DatabaseColumnName projectId={projectId} database={database} readOnly={!canWrite} />
                <ColumnResizer id="title" name={database.database_title_name ?? t("name")} resize={resize} />
              </th>
              {visible.map((property) => <SortableDatabaseColumn key={property.id}
                projectId={projectId} database={database} property={property} disabled={schemaPending} readOnly={!canWrite} onEdit={setEditProperty} resize={resize} />)}
              <th
                scope="col"
                data-create-property-column
                className="w-14 border-b border-border p-0 font-normal"
              >
                {canWrite && <AppTooltip label={t("addProperty")}>
                  <button
                    type="button"
                    aria-label={t("addProperty")}
                    disabled={schema.length >= MAX_DATABASE_PROPERTIES}
                    className="flex h-10 w-full items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:opacity-40"
                    onClick={() => setCreateProperty(true)}
                  >
                    <HugeiconsIcon icon={Add01Icon} className="size-4" />
                  </button>
                </AppTooltip>}
              </th>
            </tr>
          </thead>
          <tbody>
            {entriesLoading && <LoadingRows mobile={mobile} columns={visible.length} />}
            {shownRows.map((entry) => {
              const checked = selected.includes(entry.id);
              return (
                <DatabaseRow
                  key={entry.id}
                  entry={entry}
                  projectId={projectId}
                  database={database}
                  visible={visible}
                  checked={checked}
                  menuOpen={menuEntry === entry.id}
                  // Built for the open menu only: the other rows keep one
                  // identity and do not re-render.
                  menuActions={menuEntry === entry.id ? entryMenu(entry) : NO_MENU_ACTIONS}
                  dropLine={dropTarget?.id === entry.id ? (dropTarget.above ? "above" : "below") : null}
                  mobile={mobile}
                  readOnly={!canWrite}
                  selectable={!share}
                  actions={rowActions}
                />
              );
            })}
          </tbody>
          <tfoot>
              {/* The row that adds an entry also carries one figure per number
                  column, on the entries the view keeps: chosen per column and
                  saved with the view. */}
              <tr className="group/totals text-muted-foreground">
                {!mobile && <td className="bg-background" />}
                {!mobile && <td className="bg-background" />}
                <td className="h-9 overflow-hidden p-0">
                  {canWrite && <button
                    type="button"
                    // The entries' own inset and gap: the plus sits under
                    // their icons and the label under their names.
                    className="flex h-9 w-full min-w-0 items-center gap-2 overflow-hidden px-2 text-left text-sm whitespace-nowrap outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                    onClick={add}
                  >
                    <HugeiconsIcon icon={Add01Icon} className="size-4 shrink-0" />
                    <span className="min-w-0 truncate">{t("newEntry")}</span>
                  </button>}
                </td>
                {visible.map((property) => {
                  if (property.type !== "number" || !rows.length) return <td key={property.id} />;
                  const kind = calculations[property.id];
                  const result = kind ? databaseCalculation(kind,
                    rows.map((entry) => databasePropertyValue(entry, property))) : null;
                  // Read-only: the figure the view shows, without its menu.
                  if (!canWrite) return (
                    <td key={property.id} className="h-9 p-0">
                      {kind && (
                        <div className="flex h-9 w-full min-w-0 items-center justify-end gap-1.5 overflow-hidden px-2 text-xs whitespace-nowrap">
                          <span className="shrink-0">{t(CALCULATION_LABELS[kind])}</span>
                          <span className="min-w-0 truncate text-sm tabular-nums text-foreground">
                            {result === null ? "—" : kind === "count"
                              ? result : formatDatabaseNumber(result, property, locale)}
                          </span>
                        </div>
                      )}
                    </td>
                  );
                  return (
                    <td key={property.id} className="h-9 p-0">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            type="button"
                            aria-label={t("calculationFor", { name: property.name })}
                            className={cn(
                              "flex h-9 w-full min-w-0 items-center justify-end gap-1.5 overflow-hidden px-2 text-xs whitespace-nowrap outline-none transition-opacity hover:bg-muted focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                              !kind && "opacity-0 group-hover/totals:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100 touch:opacity-100",
                            )}
                          >
                            {kind ? (
                              <>
                                <span className="shrink-0">{t(CALCULATION_LABELS[kind])}</span>
                                <span className="min-w-0 truncate text-sm tabular-nums text-foreground">
                                  {result === null ? "—" : kind === "count"
                                    ? result : formatDatabaseNumber(result, property, locale)}
                                </span>
                              </>
                            ) : t("calculate")}
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          <DropdownMenuRadioGroup
                            value={kind ?? "none"}
                            onValueChange={(next) => {
                              const updated = { ...calculations };
                              if (next === "none") delete updated[property.id];
                              else updated[property.id] = next as DatabaseCalculation;
                              updateView({ calculations: updated });
                            }}
                          >
                            <DropdownMenuRadioItem value="none">{t("calculationNone")}</DropdownMenuRadioItem>
                            {DATABASE_CALCULATIONS.map((option) => (
                              <DropdownMenuRadioItem key={option} value={option}>
                                {t(CALCULATION_LABELS[option])}
                              </DropdownMenuRadioItem>
                            ))}
                          </DropdownMenuRadioGroup>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  );
                })}
                <td />
              </tr>
          </tfoot>
        </DatabaseTable>
        {entriesLoading && <LoadingRegion className="sr-only">{null}</LoadingRegion>}
        {!entriesLoading && !rows.length && entries.length > 0 && (
          <div className="px-6 py-10 text-center">
            <p className="text-sm text-muted-foreground">{t("noResults")}</p>
          </div>
        )}
      </DatabaseTableScroll>
      </SortableContext></DndContext>
      {editProperty && (
        <DatabaseEditPropertyDialog
          projectId={projectId}
          database={database}
          property={editProperty}
          onClose={() => setEditProperty(null)}
        />
      )}
      {createProperty && (
        <DatabaseCreatePropertyDialog
          projectId={projectId}
          database={database}
          onClose={() => setCreateProperty(false)}
        />
      )}
      <BulkIssueActionsPresence>
        {selectedRows.length > 0 && !share && (
          <BulkEntityActions
            key="bulk-entry-actions"
            surface="database"
            label={tBulk("selectedEntries", { count: selectedRows.length })}
            placeholder={tBulk("entriesPlaceholder", { count: selectedRows.length })}
            count={selectedRows.length}
            actions={entryActions}
            onAskNumo={askNumoAboutEntries}
            onClear={() => setSelected([])}
          />
        )}
      </BulkIssueActionsPresence>
      {documentMenu.dialogs}
      <AlertDialog open={duplicateTargets.length > 0} onOpenChange={(open) => { if (!open) setDuplicateTargets([]); }}>
        <AlertDialogContent><AlertDialogHeader icon={Copy01Icon}>
          <AlertDialogTitle>{t("duplicateEntries", { count: duplicateTargets.length })}</AlertDialogTitle>
          <AlertDialogDescription>{t("duplicateEntriesBody", { count: duplicateTargets.length })}</AlertDialogDescription>
        </AlertDialogHeader><AlertDialogFooter>
          <AlertDialogCancel>{tCommon("cancel")}</AlertDialogCancel>
          <AlertDialogAction onClick={() => { duplicate(duplicateTargets); setDuplicateTargets([]); }}>{t("duplicate")}</AlertDialogAction>
        </AlertDialogFooter></AlertDialogContent>
      </AlertDialog>
      <ConfirmDeleteDialog
        // A selection, or an entry with subpages, always asks.
        repeatable={remove.length > 1 || remove.some((entry) => pages.some((page) => page.parent_id === entry.id))
          ? undefined : "page"}
        open={remove.length > 0}
        onOpenChange={(open) => {
          if (!open) setRemove([]);
        }}
        title={remove.length > 1 ? t("deleteEntries", { count: remove.length }) : t("deleteEntry")}
        description={t("deleteEntryBody")}
        confirmLabel={tCommon("moveToTrash")}
        cancelLabel={tCommon("cancel")}
        // The entries leave the table at once; the dialog does not wait.
        onConfirm={() => { void trashEntries(remove); }}
      />
    </div>
  );
});

type RowActions = {
  open: (id: string) => void;
  prefetch: (id: string) => void;
  insert: (entry: PageSummary, altKey: boolean) => void;
  menuOpenChange: (id: string, open: boolean) => void;
  dragOver: (event: DragEvent<HTMLTableRowElement>, id: string) => void;
  drop: (event: DragEvent<HTMLTableRowElement>, id: string) => void;
  handleMouseDown: (event: MouseEvent<HTMLButtonElement>, entry: PageSummary) => void;
  checkboxClick: (event: MouseEvent<HTMLButtonElement>, id: string, checked: boolean) => void;
  checkedChange: (id: string, next: boolean) => void;
};

/**
 * One identity for every row handler, each calling its latest version — the
 * same contract as `useStableCallback`, for a whole set: handlers only, never
 * read during rendering.
 */
function useRowActions(actions: RowActions): RowActions {
  const latest = useRef(actions);
  latest.current = actions;
  return useMemo(() => {
    const stable = {} as Record<keyof RowActions, (...args: never[]) => void>;
    for (const key of Object.keys(actions) as (keyof RowActions)[]) {
      stable[key] = (...args: never[]) => (latest.current[key] as (...a: never[]) => void)(...args);
    }
    return stable as RowActions;
    // The keys never change; the bodies are read through `latest`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/**
 * One entry of the table, memoized on what it shows: a row mounts a gutter
 * menu, three tooltips and its cell editors, so re-rendering all of them for
 * each 40-row step, menu, selection or drag-over cost tens of thousands of
 * component renders on a 150-row database (MIN-875).
 */
const DatabaseRow = memo(function DatabaseRow({
  entry, projectId, database, visible, checked, menuOpen, menuActions, dropLine, mobile, readOnly, selectable, actions,
}: {
  /** The viewer does not change the database: no insertion, no row drag. */
  readOnly: boolean;
  /** Whether rows can be selected: a share guest has no action to run on a selection. */
  selectable: boolean;
  entry: PageSummary;
  projectId: string;
  database: PageSummary;
  visible: DatabaseProperty[];
  checked: boolean;
  menuOpen: boolean;
  /** The handle's menu; empty while it is closed. */
  menuActions: ContextMenuAction[];
  dropLine: "above" | "below" | null;
  mobile: boolean;
  actions: RowActions;
}) {
  const t = useTranslations("PageDatabase");
  const tPages = useTranslations("Pages");
  return (
    <tr
      data-entry-id={entry.id}
      aria-selected={checked}
      className={`group h-10 pointer-coarse:h-12 ${checked ? "bg-primary/5" : "hover:bg-muted/20"} ${dropLine ? (dropLine === "above" ? ROW_DROP_LINE_ABOVE : ROW_DROP_LINE_BELOW) : ""}`}
      onDragOver={(event) => actions.dragOver(event, entry.id)}
      onDrop={(event) => actions.drop(event, entry.id)}
    >
      {!mobile && (
      <td className="h-10 w-16 bg-background p-0">
          <div
            // Fades in and out with the hover, like a page block's gutter.
            className="flex h-10 items-center justify-end gap-0 pr-1 opacity-0 transition-opacity duration-[120ms] ease-out group-hover:opacity-100 focus-within:opacity-100 has-[[data-state=open]]:opacity-100 motion-reduce:transition-none touch:hidden"
          >
            {!readOnly && <AppTooltip label={t("insertEntryHint")}>
              <button
                type="button"
                // As tall as the handle beside it; the icon keeps its size.
                className={cn(ROW_GUTTER_BUTTON, "size-7")}
                aria-label={t("insertEntryHint")}
                onClick={(event) => actions.insert(entry, event.altKey)}
              >
                <HugeiconsIcon icon={Add01Icon} className="size-5" />
              </button>
            </AppTooltip>}
            <IssueActionsMenu
              open={menuOpen}
              onOpenChange={(open) => actions.menuOpenChange(entry.id, open)}
              align="start"
              tooltip={t("entryActions")}
              actions={menuActions}
              trigger={
                <button
                  type="button"
                  aria-label={t("entryActions")}
                  // Like a page block's handle: the plain cursor on hover. A
                  // drag under way puts its own on the whole page.
                  className={cn(ROW_GUTTER_BUTTON, "size-7")}
                  onPointerDownCapture={(event) => {
                    if (event.button === 0) event.stopPropagation();
                  }}
                  onClick={() => actions.menuOpenChange(entry.id, true)}
                  // The page's gesture (database-row-drag.ts): the rows
                  // themselves follow the pointer, and below the threshold
                  // the press stays a click.
                  onMouseDown={readOnly ? undefined : (event) => actions.handleMouseDown(event, entry)}
                >
                  {/* Filled dots, as on a page's handle. */}
                  <HugeiconsIcon icon={DragDropVerticalIcon} className="size-6 [&_path]:fill-current" />
                </button>
              }
            />
          </div>
        </td>
      )}
      {!mobile && (
      <td
        className="pointer-events-none sticky left-0 z-20 h-10 w-8 p-0 pointer-coarse:h-12"
        data-selection-cell
      >
        <div
          className={`absolute inset-0 flex items-center justify-center bg-background ${checked ? "" : "opacity-0 group-hover:opacity-100 focus-within:opacity-100 touch:opacity-100"}`}
        >
          {selectable && <AppTooltip label={t(checked ? "deselectEntryTooltip" : "selectEntryTooltip")}>
          <div className="pointer-events-auto flex size-6 items-center justify-center">
            {/* Anchor the checkbox hit area to the full selection container. */}
            <Checkbox
              className="static after:inset-x-0 after:inset-y-0"
              aria-label={t("selectEntry", {
                name: entry.title || tPages("untitled"),
              })}
              checked={checked}
              onClick={(event) => actions.checkboxClick(event, entry.id, checked)}
              onCheckedChange={(next) => actions.checkedChange(entry.id, next === true)}
            />
          </div>
          </AppTooltip>}
        </div>
      </td>
      )}
      <td className="h-10 overflow-hidden border-b border-border p-0 pointer-coarse:h-12">
        <button
          type="button"
          className="flex h-10 w-full min-w-0 items-center gap-2 overflow-hidden px-2 text-left transition-colors pointer-coarse:h-12 hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
          onClick={() => actions.open(entry.id)}
          onMouseEnter={() => actions.prefetch(entry.id)}
          onFocus={() => actions.prefetch(entry.id)}
        >
          <PageIconGlyph icon={entry.icon} className="size-4" fallback={
            <HugeiconsIcon icon={File02Icon} className="size-4 shrink-0 text-muted-foreground" />
          } />
          <span className="min-w-0 overflow-hidden whitespace-nowrap text-clip">
            {entry.title.slice(0, 160) || tPages("untitled")}
          </span>
        </button>
      </td>
      {visible.map((property) => (
        <td
          key={property.id}
          className="relative h-10 overflow-hidden border-b border-l border-border p-0 pointer-coarse:h-12"
          {...databaseCellProps(database.id, entry.id, property.id, !readOnly)}
        >
          <DatabasePropertyCell
            table
            projectId={projectId}
            page={entry}
            database={database}
            property={property}
          />
          <DatabaseCellPresence databaseId={database.id} entryId={entry.id} propertyId={property.id} />
        </td>
      ))}
      <td
        aria-hidden="true"
        className="h-10 border-b border-l border-border p-0 pointer-coarse:h-12"
      />
    </tr>
  );
});
