import type {
  DatabaseMetadataType,
  DatabaseProperty,
  DatabasePropertyType,
  DatabaseValues,
} from "@/lib/page-databases";

export const DATABASE_ARCHIVE_FORMAT = "minddy-database";
export const DATABASE_ARCHIVE_VERSION = 1;
export const MAX_IMPORT_BYTES = 20 * 1024 * 1024;
export const MAX_IMPORT_EXPANDED_BYTES = 50 * 1024 * 1024;
export const MAX_IMPORT_PAGES = 1000;
export const MAX_IMPORT_SOURCES = 1000;
export const MAX_IMPORT_FILES = 100;
export const MAX_IMPORT_PEOPLE = 5000;
export const MAX_IMPORT_PAGE_CONTENT_BYTES = 1_000_000;
/** An import maps a column to any stored type but linked pages, which
    name pages of this workspace that a file from elsewhere cannot (MIN-1186). */
export type ImportColumnType =
  | Exclude<DatabasePropertyType, DatabaseMetadataType | "pages">
  | "title";
/** Day/month/year or month/day/year. */
export type DateOrder = "dmy" | "mdy";
export interface ImportColumn {
  name: string;
  type: ImportColumnType;
  /** The order of its slashed dates, when its values leave it open. */
  dateOrder?: DateOrder;
}
export interface ImportPage {
  id: string;
  parent_id: string | null;
  title: string;
  icon: string | null;
  content?: unknown;
  markdown?: string;
  path?: string;
  database_schema: DatabaseProperty[] | null;
  database_title_name: string | null;
  property_values: DatabaseValues;
  created_at?: string;
  position: string;
}
export interface ImportFile {
  id: string;
  page_id: string;
  path: string;
  file_name: string;
  mime_type: string;
}
export interface DatabaseArchive {
  format: typeof DATABASE_ARCHIVE_FORMAT;
  version: typeof DATABASE_ARCHIVE_VERSION;
  pages: ImportPage[];
  files: ImportFile[];
  people: { id: string; name: string }[];
}
export interface ImportSource {
  id: string;
  title: string;
  headers: string[];
  rows: string[][];
  /** The row of the file each entry comes from, as a spreadsheet numbers it. */
  rowNumbers: number[];
  columns: ImportColumn[];
  native?: DatabaseArchive;
}
/** A cell whose value the type of its column cannot hold. */
export interface UnreadableCell {
  row: number;
  column: string;
  value: string;
}
export interface PreparedDatabaseImport {
  sources: ImportSource[];
  files: Record<string, Uint8Array>;
}
