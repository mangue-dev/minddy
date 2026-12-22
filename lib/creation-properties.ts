/**
 * The properties of the issue and objective creation forms (MIN-1250): which
 * ones show as a pill, and which ones the "Add property" menu still offers, in
 * which group.
 *
 * A form shows what is set and nothing else; the status alone is always
 * there. Smart Fill only fills what is still empty
 * (`lib/server/create-issue.ts`), so a property set by hand keeps its value
 * and its pill whatever the switch says (MIN-746).
 */

/** An issue's optional properties, in the order the menu lists them. */
export const CREATION_PROPERTIES = [
  "assignee",
  "dueDate",
  "priority",
  "effort",
  "category",
  "relation",
  "objective",
] as const;

export type CreationProperty = (typeof CREATION_PROPERTIES)[number];

/** The menu also gives back the title that Smart Fill would write (MIN-813). */
export type CreationMenuEntry = CreationProperty | "title";

export interface CreationPropertyValues {
  assigneeId: string | null;
  dueDate: string | null;
  priority: string;
  effort: string | null;
  categoryIds: readonly string[];
  relationCount: number;
  objectiveId: string | null;
}

/** Whether the property holds a value. `none` is the form's default priority,
 * not a choice: the server treats it the same way. */
export function creationPropertyIsSet(
  property: CreationProperty,
  values: CreationPropertyValues,
): boolean {
  switch (property) {
    case "assignee":
      return values.assigneeId !== null;
    case "dueDate":
      return values.dueDate !== null;
    case "priority":
      return values.priority !== "none";
    case "effort":
      return values.effort !== null;
    case "category":
      return values.categoryIds.length > 0;
    case "relation":
      return values.relationCount > 0;
    case "objective":
      return values.objectiveId !== null;
  }
}

export interface CreationMenuOptions {
  /** Smart Fill is on for this issue. */
  smartFill: boolean;
  /** Smart Fill links related issues (account setting). */
  linksRelations: boolean;
  /** The project assigns an issue left without an assignee (MIN-811). */
  assigns: boolean;
  /** Smart Fill writes the title and the form does not show its field. */
  hidesTitle: boolean;
}

export interface CreationMenuGroups<Entry extends string = CreationMenuEntry> {
  /** What nobody fills unless the author does. */
  manual: Entry[];
  /** What Smart Fill fills unless the author does; empty while it is off. */
  smartFill: Entry[];
}

/** The properties still unset, split by who fills them. With Smart Fill off
 * everything is up to the author, in one list. */
export function creationMenuGroups(
  values: CreationPropertyValues,
  { smartFill, linksRelations, assigns, hidesTitle }: CreationMenuOptions,
): CreationMenuGroups {
  const unset = CREATION_PROPERTIES.filter((property) => !creationPropertyIsSet(property, values));
  if (!smartFill) return { manual: unset, smartFill: [] };
  const upToAuthor = (property: CreationProperty) =>
    property === "dueDate" ||
    (property === "assignee" && !assigns) ||
    (property === "relation" && !linksRelations);
  return {
    manual: unset.filter(upToAuthor),
    smartFill: [
      ...(hidesTitle ? (["title"] as const) : []),
      ...unset.filter((property) => !upToAuthor(property)),
    ],
  };
}

/** An objective's optional properties, in the order the menu lists them. */
export const OBJECTIVE_CREATION_PROPERTIES = ["lead", "relation", "targetDate", "color"] as const;

export type ObjectiveCreationProperty = (typeof OBJECTIVE_CREATION_PROPERTIES)[number];
export type ObjectiveCreationMenuEntry = ObjectiveCreationProperty | "title";

export interface ObjectiveCreationValues {
  leadId: string | null;
  relationCount: number;
  targetDate: string | null;
  color: string | null;
}

export function objectivePropertyIsSet(
  property: ObjectiveCreationProperty,
  values: ObjectiveCreationValues,
): boolean {
  switch (property) {
    case "lead":
      return values.leadId !== null;
    case "relation":
      return values.relationCount > 0;
    case "targetDate":
      return values.targetDate !== null;
    case "color":
      return values.color !== null;
  }
}

/** The same split for an objective. Smart Fill never links one, and picks its
 * lead only where the project assigns automatically (MIN-919). */
export function objectiveMenuGroups(
  values: ObjectiveCreationValues,
  { smartFill, assigns, hidesName, relations }: {
    smartFill: boolean;
    /** The project picks an objective's lead when none is set. */
    assigns: boolean;
    /** Smart Fill writes the name and the form does not show its field. */
    hidesName: boolean;
    /** The form links relations: a new objective's does, an existing one's not. */
    relations: boolean;
  },
): CreationMenuGroups<ObjectiveCreationMenuEntry> {
  const unset = OBJECTIVE_CREATION_PROPERTIES.filter((property) =>
    (property !== "relation" || relations) && !objectivePropertyIsSet(property, values));
  if (!smartFill) return { manual: unset, smartFill: [] };
  const upToAuthor = (property: ObjectiveCreationProperty) =>
    property === "relation" || (property === "lead" && !assigns);
  return {
    manual: unset.filter(upToAuthor),
    smartFill: [
      ...(hidesName ? (["title"] as const) : []),
      ...unset.filter((property) => !upToAuthor(property)),
    ],
  };
}
