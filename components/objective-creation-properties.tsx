"use client";

// The objective creation form's properties, in the issue form's design
// (MIN-1250): a pill for each one that is set, and an "Add property" menu for
// the others. The shared parts are in components/creation-properties.tsx.

import { useTranslations } from "next-intl";
import { Link02Icon, PaintBoardIcon, UserCircleIcon } from "@hugeicons/core-free-icons";
import { ColorSelect, colorOfOption, useColorName, useColorOptions } from "@/components/color-select";
import {
  PropertyMenu,
  propertyEntry,
  propertyGlyph,
  titleEntry,
  useGroupedEntries,
  useListedGroups,
} from "@/components/creation-properties";
import { CreationPillIcon } from "@/components/creation-pill";
import { DATE_ICON } from "@/components/feature-icons";
import type { ContextMenuAction } from "@/components/issue-context-menu";
import { fieldMenuChildren, memberFieldOptions } from "@/components/issue-field-options";
import { FIELD_TRIGGER, PillText, type FieldPickerControl } from "@/components/issue-field-pickers";
import { ObjectiveStatusIndicator, RelationIcon } from "@/components/issue-indicators";
import { OBJECTIVE_KEY_FOR_FIELD } from "@/components/objective-field-shortcuts";
import { SearchSelect, type PickerOption } from "@/components/search-select";
import type {
  CreationMenuGroups,
  ObjectiveCreationMenuEntry,
  ObjectiveCreationProperty,
} from "@/lib/creation-properties";
import type { RelationMenuKind } from "@/lib/issue-hierarchy";
import { OBJECTIVE_STATUSES, type ObjectiveStatus } from "@/lib/objective-constants";
import type { Member } from "@/lib/types";
import { cn } from "@/lib/utils";

export function ObjectiveStatusPill({ value, onChange, ...control }: {
  value: ObjectiveStatus;
  onChange: (v: ObjectiveStatus) => void;
} & FieldPickerControl) {
  const t = useTranslations("Objectives");
  const tIssue = useTranslations("IssueUI");
  const tStatus = useTranslations("ObjectiveStatus");
  const options: PickerOption[] = OBJECTIVE_STATUSES.map((s) => ({
    value: s.value,
    label: tStatus(s.value),
    icon: <ObjectiveStatusIndicator status={s.value} className="size-4" />,
  }));
  return (
    <SearchSelect
      value={value}
      onChange={(v) => onChange(v as ObjectiveStatus)}
      options={options}
      tooltip={t("statusFieldLabel")}
      {...control}
      trigger={
        <button
          type="button"
          aria-label={tIssue("fieldValueAria", { field: t("statusFieldLabel"), value: tStatus(value) })}
          className={FIELD_TRIGGER.pill}
        >
          <CreationPillIcon>
            <ObjectiveStatusIndicator status={value} className="size-[18px]" />
          </CreationPillIcon>
          <PillText value={tStatus(value)} field={t("statusFieldLabel")} />
        </button>
      }
    />
  );
}

export function ObjectiveColorPill({ value, onChange, ...control }: {
  value: string | null;
  onChange: (v: string | null) => void;
} & FieldPickerControl) {
  const t = useTranslations("Objectives");
  const tIssue = useTranslations("IssueUI");
  const name = useColorName(value);
  return (
    <ColorSelect
      value={value}
      onChange={onChange}
      noneLabel={t("noColor")}
      tooltip={t("colorFieldLabel")}
      {...control}
      trigger={
        <button
          type="button"
          aria-label={tIssue("fieldValueAria", { field: t("colorFieldLabel"), value: name ?? t("noColor") })}
          className={FIELD_TRIGGER.pill}
        >
          <CreationPillIcon>
            <span
              aria-hidden
              className={cn("size-4 shrink-0 rounded-full", value === null && "border border-dashed border-muted-foreground/60")}
              style={value ? { backgroundColor: value } : undefined}
            />
          </CreationPillIcon>
          <PillText value={name} field={t("colorFieldLabel")} />
        </button>
      }
    />
  );
}

/** "Add property" (⌘⇧F): what the objective does not have yet. */
export function AddObjectivePropertyMenu({
  open,
  onOpenChange,
  groups,
  onOpenPicker,
  members,
  onLeadChange,
  onColorChange,
  relationKinds,
  onRelationRequest,
  onNameRequest,
  onNameFocus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** What is still unset, from `objectiveMenuGroups`. */
  groups: CreationMenuGroups<ObjectiveCreationMenuEntry>;
  /** Opens a property's own picker once the menu has closed. */
  onOpenPicker: (property: ObjectiveCreationProperty) => void;
  members: Member[];
  onLeadChange: (id: string) => void;
  onColorChange: (color: string | null) => void;
  relationKinds: readonly RelationMenuKind[];
  /** Opens the relation picker on this type's targets. */
  onRelationRequest: (kind: RelationMenuKind) => void;
  /** Shows the name field; `onNameFocus` runs once the menu has closed. */
  onNameRequest: () => void;
  onNameFocus: () => void;
}) {
  const t = useTranslations("Objectives");
  const tField = useTranslations("Field");
  const tRelations = useTranslations("Relations");
  const colors = useColorOptions();
  const grouped = useGroupedEntries();
  const listed = useListedGroups(open, groups);

  const entry = (id: ObjectiveCreationMenuEntry): ContextMenuAction => {
    if (id === "title") return titleEntry(tField("title"), onNameRequest, onNameFocus);
    const shared = { id, shortcut: OBJECTIVE_KEY_FOR_FIELD[id], onOpenPicker: () => onOpenPicker(id) };
    switch (id) {
      case "lead":
        return propertyEntry({
          ...shared,
          label: t("leadFieldLabel"),
          icon: propertyGlyph(UserCircleIcon),
          children: fieldMenuChildren("add-lead", memberFieldOptions(members, { avatarClassName: "size-4" }), {
            isChecked: () => false,
            onSelect: onLeadChange,
          }),
        });
      case "relation":
        return propertyEntry({
          ...shared,
          label: tRelations("relations"),
          icon: propertyGlyph(Link02Icon),
          children: relationKinds.map((kind) => ({
            id: `add-relation-${kind}`,
            label: tRelations(kind),
            icon: <RelationIcon relation={kind} className="size-4" />,
            transfersFocus: true,
            onSelect: () => onRelationRequest(kind),
          })),
        });
      case "targetDate":
        return propertyEntry({ ...shared, label: t("targetDatePlaceholder"), icon: propertyGlyph(DATE_ICON) });
      case "color":
        return propertyEntry({
          ...shared,
          label: t("colorFieldLabel"),
          icon: propertyGlyph(PaintBoardIcon),
          children: fieldMenuChildren("add-color", colors, {
            isChecked: () => false,
            onSelect: (name) => onColorChange(colorOfOption(name)),
          }),
        });
    }
  };

  return <PropertyMenu open={open} onOpenChange={onOpenChange} groups={groups} actions={grouped(listed, entry)} />;
}
