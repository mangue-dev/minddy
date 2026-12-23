// A table written in a page becomes a database (MIN-1260) through the CSV
// import: its cells are written as a file, each column with the type that
// keeps every value as it was typed. Loaded with the first conversion.

import { createUuid } from "@/lib/create-uuid";
import { isDatabaseValue, parseDatabaseNumber } from "@/lib/page-databases";
import { importCell, mappedColumns } from "./mapping";
import type { ImportColumn, ImportColumnType } from "./types";

/** The text of a table's cells, the header apart. */
export interface TableText {
  headers: string[];
  rows: string[][];
}

const FILE_NAME = "table.csv";
const NAME_MAX = 80;
const TITLE_MAX = 500;
const CHECKED = new Set(["true", "☑", "✅"]);
const UNCHECKED = new Set(["false", "☐"]);
/** Columns whose few short values are labels rather than sentences. */
const LABEL_COLUMN =
  /^(status|state|stage|category|priority|type|statut|état|étape|catégorie|priorité|zustand|kategorie|priorität|typ|estado|etapa|categoría|categoria|prioridad|prioridade|tipo|stato|fase|priorità)$/i;

/** A figure a number column shows again as it was typed: no unit, no leading
    or trailing zero, no digit beyond what a number holds. */
function isPlainFigure(value: string): boolean {
  const figure = value.replace(/[\s\u00a0\u202f]/g, "");
  if (!/^-?\d{1,15}(?:[.,]\d+)?$/.test(figure)) return false;
  const number = parseDatabaseNumber(value);
  return number !== undefined && String(number) === figure.replace(",", ".");
}

function columnType(name: string, values: string[]): ImportColumnType {
  if (values.length === 0) return "text";
  if (values.every(isPlainFigure)) return "number";
  if (values.every((value) => isDatabaseValue("date", value))) return "date";
  if (values.every((value) => CHECKED.has(value.toLowerCase()) || UNCHECKED.has(value.toLowerCase())))
    return "checkbox";
  const labels = new Set(values);
  if (
    LABEL_COLUMN.test(name) &&
    labels.size <= 100 &&
    // Two spellings would become one option.
    new Set([...labels].map((label) => label.toLowerCase())).size === labels.size &&
    values.every((value) => value.length <= NAME_MAX && !/[\n[\]]/.test(value))
  )
    return "select";
  return "text";
}

/** Every column has a name, and no two have the same. */
function columnNames(headers: string[], unnamed: (number: number) => string): string[] {
  const used = new Set<string>();
  return headers.map((header, index) => {
    const base = (header.replace(/\s+/g, " ").trim() || unnamed(index + 1)).slice(0, NAME_MAX).trim();
    let name = base;
    for (let copy = 2; used.has(name.toLowerCase()); copy += 1) {
      const suffix = ` ${copy}`;
      name = `${base.slice(0, NAME_MAX - suffix.length)}${suffix}`;
    }
    used.add(name.toLowerCase());
    return name;
  });
}

const csvLine = (cells: string[]) => cells.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(",");

/**
 * What the import receives for a table. The first column names the entries.
 * Throws the import's own error codes, before anything is created, when a
 * value cannot go in a database whole.
 */
export function planTableImport(
  table: TableText,
  unnamed: (number: number) => string
): { csv: string; columns: ImportColumn[] } {
  const rows = table.rows
    .map((row) => row.map((cell) => cell.trim()))
    .filter((row) => row.some(Boolean));
  const columns = columnNames(table.headers, unnamed).map((name, index): ImportColumn => ({
    name,
    type: index === 0 ? "title" : columnType(name, rows.map((row) => row[index]).filter(Boolean)),
  }));
  const schema = mappedColumns(columns, rows);
  for (const row of rows) {
    if (row[0].length > TITLE_MAX) throw new Error("importLongText");
    row.slice(1).forEach((cell, index) => importCell(cell, schema[index], new Map()));
  }
  return { csv: [columns.map(({ name }) => name), ...rows].map(csvLine).join("\r\n"), columns };
}

/** Fills an empty database with a planned table. */
export async function importTable(
  { projectId, databaseId, revision }: { projectId: string; databaseId: string; revision: number },
  { csv, columns }: ReturnType<typeof planTableImport>
): Promise<void> {
  const form = new FormData();
  form.set("file", new File([csv], FILE_NAME, { type: "text/csv" }));
  form.set("options", JSON.stringify({ requestId: createUuid(), sourceId: FILE_NAME, columns, people: {}, revision }));
  const response = await fetch(`/api/projects/${projectId}/pages/${databaseId}/import`, { method: "POST", body: form });
  if (response.ok) return;
  const result = (await response.json().catch(() => null)) as { error?: string } | null;
  throw new Error(result?.error || "importFailed");
}
