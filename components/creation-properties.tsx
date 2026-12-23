"use client";

// The creation forms' property controls (MIN-1250): the "Add property" menu,
// which lists only what is still unset, and the Smart Fill switch. The pills
// themselves are the `pill` variant of issue-field-pickers.tsx. Which property
// goes where is decided in lib/creation-properties.ts. The menu's shell serves
// the objective form too (components/objective-creation-properties.tsx).

import { useEffect, useId, useRef, type ReactNode, type RefObject } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Add01Icon,
  Heading01Icon,
  Link02Icon,
  Tag01Icon,
  Target01Icon,
  UserCircleIcon,
} from "@hugeicons/core-free-icons";
import { toast } from "sonner";
import { CreationPillIcon } from "@/components/creation-pill";
import { DATE_ICON, SMART_FILL_ICON } from "@/components/feature-icons";
import { ActionPathLabel, IssueActionsMenu, type ContextMenuAction } from "@/components/issue-context-menu";
import {
  EFFORT_OPTION_ICON,
  categoryFieldOptions,
  effortFieldOptions,
  fieldMenuChildren,
  memberFieldOptions,
  objectiveFieldOptions,
  priorityFieldOptions,
  toggleCategory,
} from "@/components/issue-field-options";
import { KEY_FOR_FIELD, RELATION_SHORTCUT_HINT } from "@/components/issue-field-shortcuts";
import { PriorityIndicator, RelationIcon } from "@/components/issue-indicators";
import { Kbd } from "@/components/ui/kbd";
import { Switch } from "@/components/ui/switch";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { searchActionTree } from "@/lib/action-menu-search";
import type { CreationMenuEntry, CreationMenuGroups, CreationProperty } from "@/lib/creation-properties";
import type { IssueEffort, IssuePriority } from "@/lib/issue-constants";
import type { RelationMenuKind } from "@/lib/issue-hierarchy";
import { useModKey } from "@/lib/keyboard/use-mod-shortcut";
import { usePropertyMenuShortcut } from "@/lib/keyboard/use-property-menu-shortcut";
import type { Category, Member, Objective } from "@/lib/types";
import { useOrderedObjectives } from "@/lib/use-ordered-objectives";
import { useCategoryCreateOption, useObjectiveCreateOption } from "@/lib/use-picker-create";
import { cn } from "@/lib/utils";

export interface AddPropertyMenuProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** What is still unset, from `creationMenuGroups`. */
  groups: CreationMenuGroups;
  /** Opens a property's own picker once the menu has closed: the calendar,
   *  or a list this menu has nothing to show for. */
  onOpenPicker: (property: CreationProperty) => void;
  projectId: string;
  members: Member[];
  onAssigneeChange: (id: string) => void;
  onPriorityChange: (v: IssuePriority) => void;
  onEffortChange: (v: IssueEffort) => void;
  categories: Category[];
  categoryIds: string[];
  onCategoryIdsChange: (ids: string[]) => void;
  objectives: Objective[];
  onObjectiveChange: (id: string) => void;
  relationKinds: readonly RelationMenuKind[];
  /** Opens the relation picker on this type's targets. */
  onRelationRequest: (kind: RelationMenuKind) => void;
  /** Shows the title field; `onTitleFocus` runs once the menu has closed, so
   *  the caret lands in the field and not back on the button (MIN-813). */
  onTitleRequest: () => void;
  onTitleFocus: () => void;
}

export const propertyGlyph = (icon: typeof Tag01Icon) => (
  <HugeiconsIcon icon={icon} className="size-4 text-muted-foreground" />
);

/** A property's menu entry with its values, or its own picker without any. */
export function propertyEntry({ id, label, icon, shortcut, children = [], onOpenPicker }: {
  id: string;
  label: string;
  icon: ReactNode;
  shortcut: string;
  children?: ContextMenuAction[];
  onOpenPicker: () => void;
}): ContextMenuAction {
  return {
    id: `add-${id}`,
    label,
    icon,
    shortcut,
    ...(children.length > 0 ? { children } : { transfersFocus: true, onSelect: onOpenPicker }),
  };
}

/** The title Smart Fill would write (MIN-813). */
export function titleEntry(label: string, onRequest: () => void, onFocus: () => void): ContextMenuAction {
  return {
    id: "add-title",
    label,
    icon: propertyGlyph(Heading01Icon),
    transfersFocus: true,
    onSelect: () => {
      onRequest();
      requestAnimationFrame(onFocus);
    },
  };
}

/** Lists each group's entries under its name. Without Smart Fill there is a
 *  single list, which needs no name. */
export function useGroupedEntries() {
  const t = useTranslations("IssueUI");
  return <Entry extends string>(
    groups: CreationMenuGroups<Entry>,
    entry: (id: Entry) => ContextMenuAction,
  ): ContextMenuAction[] => {
    const named = groups.smartFill.length > 0;
    const group = (entries: Entry[], heading: ReactNode) =>
      entries.map((id, index) => ({
        ...entry(id),
        ...(index === 0 && named ? { heading, separatorBefore: true } : {}),
      }));
    return [
      ...group(groups.manual, t("addPropertyManualGroup")),
      ...group(groups.smartFill, (
        <span className="flex items-center gap-1.5 text-primary">
          <HugeiconsIcon icon={SMART_FILL_ICON} className="size-3.5 shrink-0" />
          {t("addPropertySmartFillGroup")}
        </span>
      )),
    ];
  };
}

/** The unset properties as menu entries. A property with a short list carries
 *  its values as a submenu, so the search finds a value directly; only real
 *  values are listed, since "not set" is where the property already is. */
function useAddPropertyActions({
  groups,
  onOpenPicker,
  projectId,
  members,
  onAssigneeChange,
  onPriorityChange,
  onEffortChange,
  categories,
  categoryIds,
  onCategoryIdsChange,
  objectives,
  onObjectiveChange,
  relationKinds,
  onRelationRequest,
  onTitleRequest,
  onTitleFocus,
}: Omit<AddPropertyMenuProps, "open" | "onOpenChange">) {
  const grouped = useGroupedEntries();
  const tField = useTranslations("Field");
  const tPriority = useTranslations("Priority");
  const tRelations = useTranslations("Relations");
  const orderedObjectives = useOrderedObjectives(objectives);
  const createCategory = useCategoryCreateOption({
    projectId,
    categories,
    onCreated: (category) => onCategoryIdsChange([...categoryIds, category.id]),
  });
  const createObjective = useObjectiveCreateOption({
    projectId,
    onCreated: (objective) => onObjectiveChange(objective.id),
  });

  const property = (
    id: CreationProperty,
    label: string,
    icon: ReactNode,
    shortcut: string,
    children?: ContextMenuAction[],
  ) => propertyEntry({ id, label, icon, shortcut, children, onOpenPicker: () => onOpenPicker(id) });

  const entry = (id: CreationMenuEntry): ContextMenuAction => {
    switch (id) {
      case "title":
        return titleEntry(tField("title"), onTitleRequest, onTitleFocus);
      case "assignee":
        return property(id, tField("assignee"), propertyGlyph(UserCircleIcon), KEY_FOR_FIELD.assignee,
          fieldMenuChildren("add-assignee", memberFieldOptions(members, { avatarClassName: "size-4" }), {
            isChecked: () => false,
            onSelect: onAssigneeChange,
          }));
      case "dueDate":
        return property(id, tField("dueDate"), propertyGlyph(DATE_ICON), KEY_FOR_FIELD.dueDate);
      case "priority":
        return property(id, tField("priority"), <PriorityIndicator priority="none" className="size-4" />, KEY_FOR_FIELD.priority,
          fieldMenuChildren("add-priority", priorityFieldOptions(tPriority).filter((p) => p.value !== "none"), {
            isChecked: () => false,
            onSelect: (value) => onPriorityChange(value as IssuePriority),
          }));
      case "effort":
        return property(id, tField("effort"), EFFORT_OPTION_ICON, KEY_FOR_FIELD.effort,
          fieldMenuChildren("add-effort", effortFieldOptions(), {
            isChecked: () => false,
            onSelect: (value) => onEffortChange(value as IssueEffort),
          }));
      case "category":
        return property(id, tField("categories"), propertyGlyph(Tag01Icon), KEY_FOR_FIELD.category,
          fieldMenuChildren("add-category", categoryFieldOptions(categories), {
            isChecked: (value) => categoryIds.includes(value),
            onSelect: (value) => onCategoryIdsChange(toggleCategory(categoryIds, value)),
            keepOpen: true,
          }));
      case "relation":
        return property(id, tRelations("relations"), propertyGlyph(Link02Icon), RELATION_SHORTCUT_HINT,
          relationKinds.map((kind) => ({
            id: `add-relation-${kind}`,
            label: tRelations(kind),
            icon: <RelationIcon relation={kind} className="size-4" />,
            // The palette opens on this type's targets once the menu has closed.
            transfersFocus: true,
            onSelect: () => onRelationRequest(kind),
          })));
      case "objective":
        return property(id, tField("objective"), propertyGlyph(Target01Icon), KEY_FOR_FIELD.objective,
          fieldMenuChildren("add-objective", objectiveFieldOptions(orderedObjectives, { presentation: "menu" }), {
            isChecked: () => false,
            onSelect: onObjectiveChange,
          }));
    }
  };

  const actions = grouped(groups, entry);

  // A name nothing matches can become a category or an objective, as it can
  // in their own pickers.
  const creatable = (["category", "objective"] as const).filter((id) =>
    groups.manual.includes(id) || groups.smartFill.includes(id));
  return (query: string): ContextMenuAction[] => {
    const name = query.trim();
    if (!name || searchActionTree(actions, name).length > 0) return actions;
    const created = creatable.flatMap((id): ContextMenuAction[] => {
      const option = id === "category" ? createCategory : createObjective;
      if (!option) return [];
      const label = option.labelFor(name);
      return [{
        id: `create-${id}`,
        label,
        labelNode: <ActionPathLabel path={[tField(id === "category" ? "categories" : "objective")]} label={label} />,
        icon: propertyGlyph(Add01Icon),
        searchFallback: true,
        // The objective's own form opens over this one.
        transfersFocus: id === "objective",
        onSelect: () => {
          void Promise.resolve(option.onCreate(name)).catch((error: Error) => toast.error(error.message));
        },
      }];
    });
    return [...actions, ...created];
  };
}

/** The list as it was when the menu opened: categories are ticked several in a
 *  row, and the first one must not take the entry away under the pointer. */
export function useListedGroups<Entry extends string>(open: boolean, groups: CreationMenuGroups<Entry>) {
  const listed = useRef(groups);
  if (!open) listed.current = groups;
  return listed.current;
}

/** "Add property" (⌘⇧F): what the issue does not have yet. */
export function AddPropertyMenu({ open, onOpenChange, groups, ...fields }: AddPropertyMenuProps) {
  const actions = useAddPropertyActions({ ...fields, groups: useListedGroups(open, groups) });
  return <PropertyMenu open={open} onOpenChange={onOpenChange} groups={groups} actions={actions} />;
}

/** The menu's button and shell, whatever it lists. */
export function PropertyMenu({ open, onOpenChange, groups, actions }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  groups: CreationMenuGroups<string>;
  actions: ContextMenuAction[] | ((query: string) => ContextMenuAction[]);
}) {
  const t = useTranslations("IssueUI");
  const mod = useModKey();
  const trigger = useRef<HTMLButtonElement>(null);
  const menuHandlers = usePropertyMenuShortcut({ open, onOpenChange, trigger });
  // Everything is set: there is nothing left to add.
  if (!open && groups.manual.length + groups.smartFill.length === 0) return null;
  return (
    <IssueActionsMenu
      trigger={
        <button
          ref={trigger}
          type="button"
          data-add-property
          className="flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-dashed border-input pr-2 pl-[5px] text-sm whitespace-nowrap text-foreground outline-none transition-colors hover:bg-control-hover focus-visible:bg-control-hover aria-expanded:bg-control-hover"
        >
          <CreationPillIcon>
            <HugeiconsIcon icon={Add01Icon} className="size-4 shrink-0 text-muted-foreground" />
          </CreationPillIcon>
          <span>{t("addProperty")}</span>
          <span aria-hidden className="inline-flex shrink-0 items-center gap-0.5 opacity-60">
            <Kbd size="sm">{mod}</Kbd>
            <Kbd size="sm">⇧</Kbd>
            <Kbd size="sm">F</Kbd>
          </span>
        </button>
      }
      actions={actions}
      align="start"
      searchable
      searchPlaceholder={t("addPropertySearch")}
      contentClassName="min-w-68"
      open={open}
      {...menuHandlers}
    />
  );
}

/**
 * A property's pill leaves when its picker closes on nothing, and the focus
 * with it: "Add property" takes it, where the author can choose again.
 */
export function useAddPropertyFocus(openPicker: string | null, form: RefObject<HTMLElement | null>) {
  const last = useRef(openPicker);
  useEffect(() => {
    const closed = last.current;
    last.current = openPicker;
    if (openPicker !== null || closed === null) return;
    const id = requestAnimationFrame(() => {
      const active = document.activeElement;
      if (active !== document.body && active !== form.current) return;
      form.current?.querySelector<HTMLElement>("[data-add-property]")?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(id);
  }, [openPicker, form]);
}

/** Turns Smart Fill on or off for this form, and says what that does. */
export function SmartFillSwitch({
  value,
  onChange,
  hint,
  className,
}: {
  value: boolean;
  onChange: (value: boolean) => void;
  hint: string;
  className?: string;
}) {
  const t = useTranslations("IssueUI");
  const id = useId();
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div data-smart-fill={value ? "on" : "off"}
          className={cn("flex h-8 shrink-0 items-center gap-2 text-sm", value ? "text-primary" : "text-muted-foreground", className)}>
          <label htmlFor={id} className="flex min-w-0 flex-1 cursor-pointer items-center gap-2">
            <HugeiconsIcon icon={SMART_FILL_ICON} className="size-4 shrink-0" />
            <span className="truncate">{value ? t("smartFillRest") : t("smartFillChip")}</span>
          </label>
          <Switch id={id} checked={value} onCheckedChange={onChange} />
        </div>
      </TooltipTrigger>
      <TooltipContent>{hint}</TooltipContent>
    </Tooltip>
  );
}
