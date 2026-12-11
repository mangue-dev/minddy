import "server-only";

import type { AccountTransferDocument, AccountTransferSectionKey, TransferRow } from "@/lib/account-transfer";
import type { DatabaseProperty } from "@/lib/page-databases";
import type { getServiceClient } from "@/lib/supabase-service";

export type Service = ReturnType<typeof getServiceClient>;

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export interface AccountImportResult {
  projects: number;
  issues: number;
  pages: number;
  objectives: number;
  comments: number;
  attachments: number;
  personalData: number;
  membershipsRestored: number;
  remappedIds: number;
  skippedMemberships: number;
  warnings: string[];
}

export class AccountImportScopeError extends Error {
  constructor() {
    super("Transfer data is not owned by the importing account");
    this.name = "AccountImportScopeError";
  }
}

/** The transfer would not fit the account's storage quota. */
export class AccountImportQuotaError extends Error {
  constructor() {
    super("The transfer does not fit the storage quota");
    this.name = "AccountImportQuotaError";
  }
}

export interface AccountImportScope {
  existingProjectIds: Set<string>;
  memberProjectIds: Set<string>;
  /** Existing projects the importer owns, plus the ones the import creates. */
  ownedProjectIds: Set<string>;
  /** Existing project id → owner id. */
  projectOwners: Map<string, string>;
}

export function stringValue(row: TransferRow, key: string): string | null {
  const value = row[key];
  return typeof value === "string" && value ? value : null;
}

export function uuidValue(row: TransferRow, key: string): string | null {
  const value = stringValue(row, key);
  return value && UUID_RE.test(value) ? value : null;
}

export function mapId(value: unknown, ids: Map<string, string>): string | null {
  return typeof value === "string" ? ids.get(value) ?? null : null;
}

export function remapUser(value: unknown, sourceUserId: string, targetUserId: string): string | null {
  if (typeof value !== "string") return null;
  return value === sourceUserId ? targetUserId : null;
}

export function scopeError(): never {
  throw new AccountImportScopeError();
}

export function requiredUuid(row: TransferRow, key: string): string {
  return uuidValue(row, key) ?? scopeError();
}

export function optionalUuid(row: TransferRow, key: string): string | null {
  if (row[key] === undefined || row[key] === null) return null;
  return uuidValue(row, key) ?? scopeError();
}

export function uniqueIds(rows: TransferRow[], key = "id"): Set<string> {
  const ids = new Set<string>();
  for (const row of rows) {
    const id = requiredUuid(row, key);
    if (ids.has(id)) scopeError();
    ids.add(id);
  }
  return ids;
}

export function requireReference(row: TransferRow, key: string, ids: Set<string>): void {
  const id = optionalUuid(row, key);
  if (id && !ids.has(id)) scopeError();
}

export async function existingById(
  service: Service,
  table: string,
  ids: string[],
  columns = "id",
): Promise<Map<string, TransferRow>> {
  if (ids.length === 0) return new Map();
  const { data, error } = await service.from(table).select(columns).in("id", ids);
  if (error) throw new Error(`${table}: ${error.message}`);
  return new Map(
    ((data ?? []) as unknown as TransferRow[]).flatMap((row) => {
      const id = stringValue(row, "id");
      return id ? [[id, row] as const] : [];
    }),
  );
}

export async function validateExistingIds(
  service: Service,
  table: string,
  rows: TransferRow[],
  columns: string,
  validate: (existing: TransferRow, source: TransferRow) => boolean,
): Promise<void> {
  const byId = new Map(rows.map((row) => [requiredUuid(row, "id"), row]));
  const existing = await existingById(service, table, [...byId.keys()], columns);
  for (const [id, existingRow] of existing) {
    const source = byId.get(id);
    if (!source || !validate(existingRow, source)) scopeError();
  }
}

export async function upsertRows(
  service: Service,
  table: string,
  rows: TransferRow[],
  onConflict = "id",
): Promise<void> {
  for (let i = 0; i < rows.length; i += 200) {
    const { error } = await service
      .from(table)
      .upsert(rows.slice(i, i + 200), { onConflict });
    if (error) throw new Error(`${table}: ${error.message}`);
  }
}


/** Move a project's issue counter past its highest number. */
export async function advanceIssueSequence(service: Service, projectId: string): Promise<void> {
  const [{ data: top, error: topError }, { data: project, error: projectError }] = await Promise.all([
    service.from("issues").select("number").eq("project_id", projectId)
      .order("number", { ascending: false }).limit(1).maybeSingle(),
    service.from("projects").select("issue_seq").eq("id", projectId).maybeSingle(),
  ]);
  if (topError || projectError) throw new Error("Unable to read the issue counter");
  const gap = Number(top?.number ?? 0) - Number(project?.issue_seq ?? 0);
  if (gap <= 0) return;
  const { error } = await service.rpc("next_issue_numbers", { p_project_id: projectId, p_count: gap });
  if (error) throw new Error("Unable to advance the issue counter");
}

export function pick(row: TransferRow, keys: string[]): TransferRow {
  return Object.fromEntries(
    keys.filter((key) => row[key] !== undefined).map((key) => [key, row[key]]),
  );
}

/**
 * Everything one section handler needs. Handlers run in a fixed order and
 * read the id maps of the sections before them.
 */
export interface ImportContext {
  service: Service;
  document: AccountTransferDocument;
  userId: string;
  /** The account id inside the file, which the import maps to `userId`. */
  sourceUserId: string;
  scope: AccountImportScope;
  result: AccountImportResult;
  warnings: string[];
  /** Source id to destination id, per kind of record. */
  ids: {
    projects: Map<string, string>;
    objectives: Map<string, string>;
    categories: Map<string, string>;
    cycles: Map<string, string>;
    issues: Map<string, string>;
    pages: Map<string, string>;
    comments: Map<string, string>;
  };
  /** Destination projects the importer owns; filled by the projects handler. */
  ownedTargets: Set<string>;
  /** Destination issue id to its destination project; filled by the issues handler. */
  issueProjects: Map<string, string>;
  /** Database schema of each imported page; filled by the pages handler. */
  pageSchemas: Map<string, DatabaseProperty[] | null>;
  /** Whether attachment metadata is sealed; read once, after the first upload. */
  protectAttachmentMetadata?: boolean;
}

/** One section of the file and the code that restores it. */
export interface SectionImport {
  section: AccountTransferSectionKey;
  run(context: ImportContext): Promise<void>;
}
