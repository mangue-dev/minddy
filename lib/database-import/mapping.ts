import { createUuid } from "@/lib/create-uuid";
import {
  isDatabaseSchema,
  parseDatabaseNumber,
  type DatabaseProperty,
  type DatabaseValue,
} from "@/lib/page-databases";
import { CATEGORY_COLORS } from "@/lib/category-colors";
import { importDate, isImportDate, slashedDateOrder } from "./dates";
import type { DateOrder, ImportColumn, ImportColumnType, ImportSource } from "./types";

const token = (value: string) => value.trim().toLocaleLowerCase();
const TRUE = new Set(["true", "yes", "checked", "1", "☑", "✅"]);
const FALSE = new Set(["false", "no", "unchecked", "0", "☐"]);
export function checkboxValue(value: string): boolean | undefined {
  return TRUE.has(token(value))
    ? true
    : FALSE.has(token(value))
      ? false
      : undefined;
}
/**
 * The identity of a select option: the rule `isDatabaseSchema` enforces, so
 * "Done" and "done" are one option (MIN-703). Option generation and cell
 * conversion both go through it; the first spelling met names the option.
 */
const optionKey = (name: string) => name.trim().toLowerCase();
function distinctOptions(labels: string[]): string[] {
  const byKey = new Map<string, string>();
  for (const label of labels) {
    if (!byKey.has(optionKey(label))) byKey.set(optionKey(label), label);
  }
  return [...byKey.values()];
}
function optionId(property: DatabaseProperty, label: string): string {
  return property.options!.find((option) => optionKey(option.name) === optionKey(label))!.id;
}

export function selectionLabels(value: string): string[] {
  return [
    ...new Set(
      value
        .split(/[,;]/)
        .map((part) => part.trim())
        .filter(Boolean),
    ),
  ];
}
/** Whether a column of this type can hold the cell. Types that take any text,
    and people, matched later, always can; so can an empty cell. */
export function fitsColumn(
  { type, dateOrder }: Pick<ImportColumn, "type" | "dateOrder">,
  value: string,
): boolean {
  const cell = value.trim();
  if (!cell) return true;
  switch (type) {
    case "number":
      return parseDatabaseNumber(cell) !== undefined;
    case "checkbox":
      return checkboxValue(cell) !== undefined;
    case "date":
      return isImportDate(cell, dateOrder);
    default:
      return true;
  }
}

/**
 * Whether every value fits the type. Dates whose order is open fit: the person
 * is asked. Dates in both orders do not: no single order reads them all.
 */
function wholeColumnFits(type: ImportColumnType, values: string[]): boolean {
  const order = type === "date" ? slashedDateOrder(values) : null;
  // An open order has no number above 12: either one reads the same cells.
  const dateOrder = order === "ambiguous" ? "dmy" : order === "mixed" || !order ? undefined : order;
  return values.every((value) => fitsColumn({ type, dateOrder }, value));
}

/** Whether the person has to say in which order the column's dates are written. */
export function asksDateOrder(column: ImportColumn, values: string[]): boolean {
  if (column.type !== "date") return false;
  const order = slashedDateOrder(values);
  return order === "ambiguous" || order === "mixed";
}

/** The column with the order its own values settle, unless one was chosen. */
export function withDateOrder(column: ImportColumn, values: string[]): ImportColumn {
  if (column.type !== "date" || column.dateOrder) return column;
  const order = slashedDateOrder(values);
  return order === "dmy" || order === "mdy" ? { ...column, dateOrder: order } : column;
}

/**
 * The columns with the types a model suggests from a few samples. A type that
 * some value of the whole column does not fit is not applied: it would leave
 * cells empty without the person having chosen it.
 */
export function applySuggestedTypes(
  source: Pick<ImportSource, "columns" | "rows">,
  types: ImportColumnType[],
): ImportColumn[] {
  return source.columns.map((column, index) => {
    const type = types[index];
    if (wholeColumnFits(type, source.rows.map((row) => row[index]))) return { ...column, type };
    // The suggestion may have moved the title to another column.
    return { ...column, type: column.type === "title" ? "text" : column.type };
  });
}

export function inferColumns(
  headers: string[],
  rows: string[][],
): ImportColumn[] {
  let title = headers.findIndex((header) =>
    /^(name|title|nom|titre|task name|page)$/i.test(header.trim()),
  );
  if (title < 0) title = 0;
  return headers.map((name, index) => {
    const values = rows.map((row) => row[index]?.trim() ?? "").filter(Boolean);
    let type: ImportColumnType = "text";
    if (index === title) type = "title";
    else if (
      values.length &&
      values.every((value) => checkboxValue(value) !== undefined) &&
      values.some((value) => !/^[01]$/.test(value))
    )
      type = "checkbox";
    else if (
      values.length &&
      wholeColumnFits("number", values)
    )
      type = "number";
    else if (
      values.length &&
      wholeColumnFits("date", values)
    )
      type = "date";
    else if (
      values.length &&
      values.every((value) => value.length <= 80) &&
      distinctOptions(values).length <= 100 &&
      /status|state|category|priority|type|statut|tag|label/i.test(name)
    )
      type = values.some((value) => /[,;]/.test(value))
        ? "multi_select"
        : "select";
    return { name, type };
  });
}

export function mappedColumns(
  columns: ImportColumn[],
  rows: string[][],
): DatabaseProperty[] {
  if (
    columns.filter((column) => column.type === "title").length !== 1 ||
    columns.length > 31 ||
    columns.some((column) => !column.name.trim() || column.name.length > 80)
  )
    throw new Error("importInvalidMapping");
  const schema = columns.flatMap((column, index) => {
    if (column.type === "title") return [];
    const property: DatabaseProperty = {
      id: createUuid(),
      name: column.name.trim(),
      type: column.type,
    };
    if (column.type === "select" || column.type === "multi_select") {
      const labels = distinctOptions(
        rows.flatMap((row) =>
          column.type === "multi_select"
            ? selectionLabels(row[index])
            : row[index].trim()
              ? [row[index].trim()]
              : [],
        ),
      );
      if (labels.length > 100 || labels.some((label) => label.length > 80))
        throw new Error("importInvalidMapping");
      property.options = labels.map((name, i) => ({
        id: createUuid(),
        name,
        color: CATEGORY_COLORS[i % CATEGORY_COLORS.length],
      }));
    }
    return [property];
  });
  if (!isDatabaseSchema(schema)) throw new Error("importInvalidMapping");
  return schema;
}

/** Refuses a value its column cannot hold. `timeZone` is the zone of the times
    written without one, `dateOrder` the order of the slashed dates. */
export function importCell(
  value: string,
  property: DatabaseProperty,
  people: ReadonlyMap<string, string>,
  { timeZone = "UTC", dateOrder }: { timeZone?: string; dateOrder?: DateOrder } = {},
): DatabaseValue {
  if (!value.trim()) return null;
  switch (property.type) {
    case "number": {
      const number = parseDatabaseNumber(value.trim());
      if (number === undefined) throw new Error("importInvalidMapping");
      return number;
    }
    case "checkbox": {
      const checked = checkboxValue(value);
      if (checked === undefined) throw new Error("importInvalidMapping");
      return checked;
    }
    case "date": {
      const date = importDate(value, timeZone, dateOrder);
      if (date === null) throw new Error("importInvalidMapping");
      return date;
    }
    case "select":
      return optionId(property, value);
    case "multi_select":
      return [...new Set(selectionLabels(value).map((label) => optionId(property, label)))];
    case "people": {
      const ids = selectionLabels(value).map((label) =>
        people.get(token(label)),
      );
      if (ids.some((id) => !id)) throw new Error("importUnmatchedPeople");
      return [...new Set(ids as string[])];
    }
    default:
      if (value.length > 2000) throw new Error("importLongText");
      return value;
  }
}
