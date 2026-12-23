"use client";

// One picker per issue field, for the three surfaces that edit it in place:
//
//   card     the board card's indicators: deferred trigger (a closed picker
//            mounts no menu, MIN-316), clicks kept from the card (which would
//            open the side panel or start a drag), shortcut badge in the tooltip
//   row      the side panel's key/value rows: borderless value, right-aligned
//   pill     a creation form's row (MIN-1250): the indicator with its value
//            written, in a filled pill; the form drives the open state from its
//            own shortcuts and "Add property" menu
//
// The options come from components/issue-field-options.tsx, shared with the
// shortcut menu, the property menus and the palette.

import { memo, useMemo } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { Tag01Icon, Target01Icon, TriangleIcon, UserCircleIcon } from "@hugeicons/core-free-icons";
import { cn } from "@/lib/utils";
import { Dot } from "@/components/ui/color-dot";
import { DateTimePicker } from "@/components/date-time-picker";
import { SearchMultiSelect, SearchSelect } from "@/components/search-select";
import { EffortIndicator, PriorityIndicator, StatusIndicator } from "@/components/issue-indicators";
import { IssueCardAssigneeAvatar, IssueCardCategories, IssueCardEffort } from "@/components/issue-card-face";
import { KEY_FOR_FIELD, type ShortcutField } from "@/components/issue-field-shortcuts";
import { MentionHover } from "@/components/mention-hover";
import { CREATION_PILL_CLASS, CreationPillIcon } from "@/components/creation-pill";
import { OBJECTIVE_PILL_TRIGGER, ObjectivePill } from "@/components/objective-label";
import { SMART_FILL_ICON } from "@/components/feature-icons";
import { UserAvatar } from "@/components/user-avatar";
import {
  categoryFieldOptions,
  effortFieldOptions,
  memberFieldOptions,
  objectiveFieldOptions,
  priorityFieldOptions,
  statusFieldOptions,
} from "@/components/issue-field-options";
import { displayName } from "@/lib/display-name";
import { EFFORT_MAP, type IssueEffort, type IssuePriority, type IssueStatus } from "@/lib/issue-constants";
import { useCategoryCreateOption, useObjectiveCreateOption } from "@/lib/use-picker-create";
import { useOrderedObjectives } from "@/lib/use-ordered-objectives";
import type { RecurrenceCadence, RecurrenceChange } from "@/lib/recurrence";
import type { Category, Member, Objective } from "@/lib/types";

export type FieldPickerVariant = "card" | "row" | "pill";

/** The trigger chrome of each surface. On a card the hover is a translucent
 *  step over the card's fill, darker in light mode and lighter in dark. */
export const FIELD_TRIGGER = {
  card: "-m-0.5 flex items-center rounded-md p-0.5 outline-none transition-colors hover:bg-foreground/5 focus-visible:bg-foreground/5",
  /** A roomier hit area for the card's smaller indicators (priority, effort, categories). */
  cardWide:
    "-m-1.5 flex min-w-0 items-center rounded-md p-1.5 outline-none transition-colors hover:bg-foreground/5 focus-visible:bg-foreground/5",
  row: "-mr-1.5 flex max-w-full items-center gap-1.5 rounded-md px-1.5 py-1 text-sm whitespace-nowrap text-foreground outline-none transition-colors hover:bg-muted focus-visible:bg-muted disabled:cursor-default disabled:hover:bg-transparent",
  pill: CREATION_PILL_CLASS,
} as const;

/** Open state and shortcut badge, driven by a surface with its own shortcuts. */
export interface FieldPickerControl {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  shortcutHint?: string;
}

const stop = (e: React.SyntheticEvent) => e.stopPropagation();

/** Card and row pickers name their hover shortcut; a creation form passes its own. */
function defaultHint(variant: FieldPickerVariant, field: ShortcutField) {
  return variant === "card" || variant === "row" ? KEY_FOR_FIELD[field] : undefined;
}

/** A pill's text: the value, or the field's own name while its picker is open
 *  on nothing yet (a shortcut opened it). */
export function PillText({ value, field }: { value: string | null; field: string }) {
  return <span className={cn("truncate", value === null && "text-muted-foreground")}>{value ?? field}</span>;
}

/** An indicator the surfaces share: centered on the pill's round end there,
 *  bare elsewhere. */
function PickerIcon({ variant, children }: { variant: FieldPickerVariant; children: React.ReactNode }) {
  return variant === "pill" ? <CreationPillIcon>{children}</CreationPillIcon> : children;
}

/** The menu props that differ per surface. `cardAlign` follows the
 *  indicator's side of the card. */
function surfaceProps(variant: FieldPickerVariant, cardAlign: "start" | "end") {
  if (variant === "card") return { deferTrigger: true, stopPropagation: true, align: cardAlign } as const;
  if (variant === "row") return { align: "end" } as const;
  return {};
}

/** A card trigger keeps its click and pointer-down from the card. */
function triggerHandlers(variant: FieldPickerVariant) {
  return variant === "card" ? { onClick: stop, onPointerDown: stop } : {};
}

export const StatusPicker = memo(function StatusPicker({
  variant,
  value,
  onChange,
  open,
  onOpenChange,
  shortcutHint = defaultHint(variant, "status"),
}: {
  variant: FieldPickerVariant;
  value: IssueStatus;
  onChange: (v: IssueStatus) => void;
} & FieldPickerControl) {
  const t = useTranslations("IssueUI");
  const tField = useTranslations("Field");
  const tStatus = useTranslations("Status");
  const options = useMemo(() => statusFieldOptions(tStatus), [tStatus]);
  return (
    <SearchSelect
      {...surfaceProps(variant, "start")}
      value={value}
      onChange={(v) => onChange(v as IssueStatus)}
      options={options}
      tooltip={tField("status")}
      open={open}
      onOpenChange={onOpenChange}
      shortcutHint={shortcutHint}
      trigger={
        <button
          type="button"
          aria-label={t("fieldValueAria", { field: tField("status"), value: tStatus(value) })}
          className={FIELD_TRIGGER[variant]}
          {...triggerHandlers(variant)}
        >
          <PickerIcon variant={variant}><StatusIndicator status={value} /></PickerIcon>
          {variant === "pill" && <PillText value={tStatus(value)} field={tField("status")} />}
        </button>
      }
    />
  );
});

export const PriorityPicker = memo(function PriorityPicker({
  variant,
  value,
  onChange,
  open,
  onOpenChange,
  shortcutHint = defaultHint(variant, "priority"),
}: {
  variant: FieldPickerVariant;
  value: IssuePriority;
  onChange: (v: IssuePriority) => void;
} & FieldPickerControl) {
  const t = useTranslations("IssueUI");
  const tField = useTranslations("Field");
  const tPriority = useTranslations("Priority");
  const options = useMemo(() => priorityFieldOptions(tPriority), [tPriority]);
  return (
    <SearchSelect
      {...surfaceProps(variant, "start")}
      value={value}
      onChange={(v) => onChange(v as IssuePriority)}
      options={options}
      tooltip={tField("priority")}
      open={open}
      onOpenChange={onOpenChange}
      shortcutHint={shortcutHint}
      trigger={
        <button
          type="button"
          aria-label={t("fieldValueAria", { field: tField("priority"), value: tPriority(value) })}
          className={variant === "card" ? FIELD_TRIGGER.cardWide : FIELD_TRIGGER[variant]}
          {...triggerHandlers(variant)}
        >
          <PickerIcon variant={variant}><PriorityIndicator priority={value} /></PickerIcon>
          {variant === "pill" && (
            <PillText value={value === "none" ? null : tPriority(value)} field={tField("priority")} />
          )}
        </button>
      }
    />
  );
});

/** Built once: the effort scale does not depend on the locale. */
const EFFORT_OPTIONS = effortFieldOptions();

export const EffortPicker = memo(function EffortPicker({
  variant,
  value,
  onChange,
  open,
  onOpenChange,
  shortcutHint = defaultHint(variant, "effort"),
}: {
  variant: FieldPickerVariant;
  value: IssueEffort | null;
  onChange: (v: IssueEffort | null) => void;
} & FieldPickerControl) {
  const t = useTranslations("IssueUI");
  const tField = useTranslations("Field");
  const noneLabel = tField("effortNone");
  let content: React.ReactNode;
  if (variant === "card") {
    content = <IssueCardEffort value={value} />;
  } else if (variant === "pill") {
    content = (
      <>
        <CreationPillIcon>
          <HugeiconsIcon icon={TriangleIcon} className="size-[18px] shrink-0 text-muted-foreground" />
        </CreationPillIcon>
        <PillText value={value && EFFORT_MAP[value].label} field={tField("effort")} />
      </>
    );
  } else if (value) {
    content = <EffortIndicator effort={value} className="text-foreground" />;
  } else {
    content = <span className="text-muted-foreground">{noneLabel}</span>;
  }
  return (
    <SearchSelect
      {...surfaceProps(variant, "start")}
      value={value}
      onChange={(v) => onChange(v as IssueEffort | null)}
      options={EFFORT_OPTIONS}
      noneOption={{ label: noneLabel }}
      tooltip={tField("effort")}
      open={open}
      onOpenChange={onOpenChange}
      shortcutHint={shortcutHint}
      trigger={
        <button
          type="button"
          aria-label={t("fieldValueAria", { field: tField("effort"), value: value ? EFFORT_MAP[value].label : noneLabel })}
          className={variant === "card" ? FIELD_TRIGGER.cardWide : FIELD_TRIGGER[variant]}
          {...triggerHandlers(variant)}
        >
          {content}
        </button>
      }
    />
  );
});

const SMART_FILL_GLYPH = (
  <HugeiconsIcon icon={SMART_FILL_ICON} strokeWidth={1.75} className="size-[18px] shrink-0 text-muted-foreground" />
);

export const AssigneePicker = memo(function AssigneePicker({
  variant,
  value,
  members,
  onChange,
  smartAssign = false,
  noneLabel,
  fieldLabel,
  open,
  onOpenChange,
  shortcutHint = defaultHint(variant, "assignee"),
}: {
  variant: FieldPickerVariant;
  value: string | null;
  members: Member[];
  onChange: (v: string | null) => void;
  /** The project lets Smart Fill pick the assignee (MIN-811): the empty
      state and the "clear" option read "Smart Fill". */
  smartAssign?: boolean;
  /** Overrides the "clear" option's label (e.g. "No lead" for objectives). */
  noneLabel?: string;
  /** Names the field where it is not an issue's (an objective's "Lead"). */
  fieldLabel?: string;
} & FieldPickerControl) {
  const t = useTranslations("IssueUI");
  const tField = useTranslations("Field");
  const field = fieldLabel ?? tField("assignee");
  const current = members.find((m) => m.user_id === value) ?? null;
  const emptyLabel = smartAssign ? tField("smartAssign") : noneLabel ?? tField("unassigned");
  const options = useMemo(() => memberFieldOptions(members), [members]);
  let content: React.ReactNode;
  if (variant === "card") {
    // The picker's own tooltip already names the field: a second, native one
    // with the person's name would stack on top of it.
    content = <IssueCardAssigneeAvatar assignee={current} smartAssign={smartAssign} emptyLabel={emptyLabel} named={false} />;
  } else if (variant === "row") {
    content = current ? (
      <>
        <UserAvatar seed={current.avatar_seed} className="size-5" />
        <span className="truncate">{displayName(current)}</span>
      </>
    ) : smartAssign ? (
      <>
        {SMART_FILL_GLYPH}
        <span className="truncate text-muted-foreground">{emptyLabel}</span>
      </>
    ) : (
      <span className="text-muted-foreground">{emptyLabel}</span>
    );
  } else {
    content = (
      <>
        <CreationPillIcon>
          {current ? (
            <UserAvatar seed={current.avatar_seed} className="size-5" />
          ) : smartAssign ? (
            SMART_FILL_GLYPH
          ) : (
            <HugeiconsIcon icon={UserCircleIcon} strokeWidth={1.75} className="size-[18px] shrink-0 text-muted-foreground" />
          )}
        </CreationPillIcon>
        <PillText value={current && displayName(current)} field={field} />
      </>
    );
  }
  return (
    <SearchSelect
      {...surfaceProps(variant, "end")}
      value={value}
      onChange={onChange}
      options={options}
      noneOption={{ label: emptyLabel, icon: smartAssign ? SMART_FILL_GLYPH : undefined }}
      tooltip={field}
      open={open}
      onOpenChange={onOpenChange}
      shortcutHint={shortcutHint}
      trigger={
        <button
          type="button"
          aria-label={t("fieldValueAria", { field, value: current ? displayName(current) : emptyLabel })}
          className={
            variant === "card"
              ? "rounded-full outline-none transition-opacity hover:opacity-80 focus-visible:opacity-80"
              : FIELD_TRIGGER[variant]
          }
          {...triggerHandlers(variant)}
        >
          {content}
        </button>
      }
    />
  );
});

export const CategoriesPicker = memo(function CategoriesPicker({
  variant,
  categories,
  value,
  onChange,
  projectId,
  open,
  onOpenChange,
  shortcutHint = defaultHint(variant, "category"),
}: {
  variant: FieldPickerVariant;
  categories: Pick<Category, "id" | "name" | "color">[];
  value: string[];
  onChange: (ids: string[]) => void;
  /** Project where quick add creates the label (absent: no "Add" line). */
  projectId?: string | null;
} & FieldPickerControl) {
  const t = useTranslations("IssueUI");
  const tField = useTranslations("Field");
  const selected = categories.filter((c) => value.includes(c.id));
  const first = selected[0];
  const extra = selected.length - 1;
  const options = useMemo(() => categoryFieldOptions(categories), [categories]);
  const createOption = useCategoryCreateOption({
    projectId,
    categories,
    onCreated: (category) => onChange([...value, category.id]),
  });
  let content: React.ReactNode;
  if (variant === "card") {
    content = <IssueCardCategories categories={categories} selectedIds={value} />;
  } else if (first) {
    content = (
      <>
        {variant === "pill" ? (
          // The dot leaves room around it: its text comes closer.
          <CreationPillIcon className="-mr-1"><Dot color={first.color} /></CreationPillIcon>
        ) : (
          <Dot color={first.color} />
        )}
        <span className={cn("truncate", variant === "pill" && "max-w-36")}>{first.name}</span>
        {extra > 0 && <span className="shrink-0 text-muted-foreground">+{extra}</span>}
      </>
    );
  } else if (variant === "row") {
    content = <span className="text-muted-foreground">{t("noneFem")}</span>;
  } else {
    content = (
      <>
        <CreationPillIcon>
          <HugeiconsIcon icon={Tag01Icon} className="size-[17px] shrink-0 text-muted-foreground" />
        </CreationPillIcon>
        <PillText value={null} field={tField("categories")} />
      </>
    );
  }
  return (
    <SearchMultiSelect
      {...surfaceProps(variant, "end")}
      values={value}
      onChange={onChange}
      options={options}
      createOption={createOption}
      tooltip={tField("categories")}
      open={open}
      onOpenChange={onOpenChange}
      shortcutHint={shortcutHint}
      emptyText={categories.length === 0 ? t("noCategoriesHint") : undefined}
      trigger={
        <button
          type="button"
          aria-label={t("fieldValueAria", {
            field: tField("categories"),
            value: selected.length ? selected.map((c) => c.name).join(", ") : tField("noCategories"),
          })}
          className={variant === "card" ? FIELD_TRIGGER.cardWide : FIELD_TRIGGER[variant]}
          {...triggerHandlers(variant)}
        >
          {content}
        </button>
      }
    />
  );
});

/** The card has no objective picker of its own: its pill opens the shared
 *  shortcut menu at the pill (see `ObjectiveIndicator` in issue-card.tsx). */
export const ObjectivePicker = memo(function ObjectivePicker({
  variant,
  value,
  objectives,
  onChange,
  projectId,
  open,
  onOpenChange,
  shortcutHint = defaultHint(variant, "objective"),
}: {
  variant: Exclude<FieldPickerVariant, "card">;
  value: string | null;
  objectives: Objective[];
  onChange: (v: string | null) => void;
  /** Project where quick add creates the objective (absent: no "Add" line). */
  projectId?: string | null;
} & FieldPickerControl) {
  const t = useTranslations("IssueUI");
  const tField = useTranslations("Field");
  const tCommon = useTranslations("Common");
  const current = objectives.find((o) => o.id === value) ?? null;
  const ordered = useOrderedObjectives(objectives);
  const options = useMemo(() => objectiveFieldOptions(ordered), [ordered]);
  const createOption = useObjectiveCreateOption({
    projectId,
    onCreated: (objective) => onChange(objective.id),
  });
  const triggerClass = variant === "pill"
    // The objective's own pill starts with its 16px glyph: 8px centers it on
    // the round end.
    ? cn(FIELD_TRIGGER.pill, "max-w-60", current && "pl-2")
    : current ? OBJECTIVE_PILL_TRIGGER : FIELD_TRIGGER[variant];
  return (
    <SearchSelect
      {...surfaceProps(variant, "end")}
      value={value}
      onChange={onChange}
      options={options}
      noneOption={{ label: tCommon("none") }}
      createOption={createOption}
      tooltip={tField("objective")}
      open={open}
      onOpenChange={onOpenChange}
      shortcutHint={shortcutHint}
      trigger={
        <button
          type="button"
          aria-label={t("fieldValueAria", { field: tField("objective"), value: current ? current.name : tCommon("none") })}
          className={triggerClass}
        >
          {current ? (
            // Its card on hover, like a mention of it (MIN-879).
            <MentionHover type="objective" id={current.id} project={current.project_id} disabled={open}>
              <span className="flex min-w-0">
                <ObjectivePill objective={current} />
              </span>
            </MentionHover>
          ) : variant === "row" ? (
            <span className="text-muted-foreground">{tCommon("none")}</span>
          ) : (
            <>
              <CreationPillIcon>
                <HugeiconsIcon icon={Target01Icon} className="size-4 shrink-0 text-muted-foreground" />
              </CreationPillIcon>
              <PillText value={null} field={tField("objective")} />
            </>
          )}
        </button>
      }
    />
  );
});

const DUE_DATE_TRIGGER = { card: "chip", row: "value", pill: "pill" } as const;

export const DueDatePicker = memo(function DueDatePicker({
  variant,
  value,
  onChange,
  recurrence,
  recurrenceInterval,
  onRecurrenceChange,
  open,
  onOpenChange,
  shortcutHint = defaultHint(variant, "dueDate"),
}: {
  variant: FieldPickerVariant;
  value: string | null;
  onChange: (v: string | null) => void;
  /** Given with `onRecurrenceChange`, the picker offers recurring mode
      (MIN-136): tickets have it, an objective's target date does not. */
  recurrence?: RecurrenceCadence | null;
  /** Cadences between two occurrences (MIN-1088). */
  recurrenceInterval?: number;
  onRecurrenceChange?: (next: RecurrenceChange) => void;
} & FieldPickerControl) {
  const t = useTranslations("IssueUI");
  const tField = useTranslations("Field");
  return (
    <DateTimePicker
      variant={DUE_DATE_TRIGGER[variant]}
      value={value}
      onChange={onChange}
      recurrence={recurrence}
      recurrenceInterval={recurrenceInterval}
      onRecurrenceChange={onRecurrenceChange}
      placeholder={variant === "row" ? t("noneFem") : variant === "pill" ? tField("dueDate") : undefined}
      ariaLabel={t("changeDueDateAria")}
      tooltip={tField("dueDate")}
      open={open}
      onOpenChange={onOpenChange}
      shortcutHint={shortcutHint}
      stopPropagation={variant === "card" ? true : undefined}
    />
  );
});
