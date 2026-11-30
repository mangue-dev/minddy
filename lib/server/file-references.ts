import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { generatedFileFromResult } from "@/lib/generated-files";
import { decodeComment } from "@/lib/server/comment-store";
import { decodeFeedbackPost } from "@/lib/server/feedback-post-store";
import { decodeIssue } from "@/lib/server/issue-store";
import { decodeObjective } from "@/lib/server/objective-store";
import { decodeRoutine } from "@/lib/server/routine-content";
import { decodeScratchpadRow } from "@/lib/server/encryption/scratchpad-content";
import { decodeNumoUserMessage } from "@/lib/server/numo/user-message-content";
import { decodeNumoToolMessage } from "@/lib/server/numo/tool-content";

/**
 * The index of uploads that have no row (MIN-1044).
 *
 * A ticket resource has an `attachments` row and a page file a `page_files`
 * row. Three kinds of files have neither: an image written into a text (its
 * Markdown cites `/api/attachments/file?path=…`, MIN-728), a notebook image,
 * and a file sent to or written by Numo, described only by a message. The
 * library has to list them and say where each one is, and all of those texts
 * are encrypted, so SQL cannot find them.
 *
 * This module keeps `file_references` current by READING, not by hooking
 * writers: each pass reads the rows of every source changed since the last
 * pass, through the source's own decoder, and replaces their references. One
 * reader covers every writer (the app, MCP, Numo, imports), where a hook per
 * write path would miss the next one added. The library runs a pass before it
 * lists, limited to the caller's projects and account, so a person sees what
 * they just pasted.
 *
 * The index holds opaque paths and ids only. A stale line is harmless: the
 * reader drops an object that is gone and a location that is deleted.
 */

export type FileSourceKind =
  | "issue" | "objective" | "comment" | "page_comment" | "feedback_post"
  | "routine" | "scratchpad" | "numo_message";

export type FileOrigin = "inline" | "numo_upload" | "numo_generated";

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
/** An opaque object of the two families a text can cite. Page files
    (`projects/<p>/pages/…`) have their own rows and never match. */
const OBJECT_PATH = new RegExp(`^(projects|chat)/(${UUID})/${UUID}$`, "i");
/** The `path` parameter of the attachment route, raw or percent-encoded. */
const CITED_PATH = new RegExp(
  `/api/attachments/file\\?(?:[^\\s"'<>)\\\\]*?&(?:amp;)?)?path=` +
  `((?:projects|chat)(?:/|%2F)${UUID}(?:/|%2F)${UUID})(?![0-9a-z%/_.-])`, "gi");

/** Rows read per request. */
const PAGE_SIZE = 200;
const DECODE_CONCURRENCY = 25;
/** Rows a pass reads from one source before it stops for this request. */
export const INDEX_ROW_BUDGET = 400;
/**
 * A row's `updated_at` is its transaction's start, so a write committed after
 * a pass can carry an earlier time. Each pass therefore reads again from this
 * far before the previous one.
 */
const OVERLAP_MS = 60_000;

type Row = Record<string, unknown>;

/** The object paths cited by the attachment addresses in any string of `value`. */
export function uploadPathsInText(value: unknown): string[] {
  const found = new Set<string>();
  const visit = (node: unknown, depth: number) => {
    if (node === null || node === undefined || depth > 64) return;
    if (typeof node === "string") {
      for (const match of node.matchAll(CITED_PATH)) {
        found.add(match[1].replace(/%2F/gi, "/").toLowerCase());
      }
    } else if (Array.isArray(node)) {
      for (const item of node) visit(item, depth + 1);
    } else if (typeof node === "object") {
      for (const item of Object.values(node)) visit(item, depth + 1);
    }
  };
  visit(value, 0);
  return [...found];
}

interface Reference {
  storage_path: string;
  origin: FileOrigin;
  mime_type: string | null;
}

interface SourceReferences {
  kind: FileSourceKind;
  id: string;
  projectId: string | null;
  references: Reference[];
}

/** Who may open the object, from its path; null for a path of neither family. */
function objectScope(path: string) {
  const match = OBJECT_PATH.exec(path);
  if (!match) return null;
  const id = match[2].toLowerCase();
  return match[1].toLowerCase() === "projects"
    ? { object_project_id: id, object_owner_id: null }
    : { object_project_id: null, object_owner_id: id };
}

/** Replace the indexed references of each source by the ones just read. */
async function replaceReferences(service: SupabaseClient, sources: SourceReferences[]) {
  const byKind = new Map<FileSourceKind, SourceReferences[]>();
  for (const source of sources) {
    byKind.set(source.kind, [...(byKind.get(source.kind) ?? []), source]);
  }
  for (const [kind, group] of byKind) {
    for (let i = 0; i < group.length; i += 100) {
      const chunk = group.slice(i, i + 100);
      const { data, error } = await service.from("file_references")
        .select("source_id, storage_path")
        .eq("source_kind", kind).in("source_id", chunk.map((source) => source.id));
      if (error) throw new Error(`file reference read failed: ${error.message}`);
      const existing = new Map<string, Set<string>>();
      for (const row of (data ?? []) as Array<{ source_id: string; storage_path: string }>) {
        existing.set(row.source_id, (existing.get(row.source_id) ?? new Set()).add(row.storage_path));
      }
      const added: Row[] = [];
      for (const source of chunk) {
        const before = existing.get(source.id) ?? new Set<string>();
        const after = new Set(source.references.map((reference) => reference.storage_path));
        const removed = [...before].filter((path) => !after.has(path));
        if (removed.length > 0) {
          const { error: removeError } = await service.from("file_references").delete()
            .eq("source_kind", kind).eq("source_id", source.id).in("storage_path", removed);
          if (removeError) throw new Error(`file reference removal failed: ${removeError.message}`);
        }
        for (const reference of source.references) {
          const scope = objectScope(reference.storage_path);
          if (!scope || before.has(reference.storage_path)) continue;
          added.push({ ...reference, ...scope, source_kind: kind, source_id: source.id,
            source_project_id: source.projectId });
        }
      }
      if (added.length === 0) continue;
      const options = { onConflict: "source_kind,source_id,storage_path", ignoreDuplicates: true };
      const { error: addError } = await service.from("file_references").upsert(added, options);
      if (!addError) continue;
      // A text can cite an object of a deleted project or account. That one
      // line breaks its foreign key; the others still have to land.
      for (const row of added) await service.from("file_references").upsert(row, options);
    }
  }
}

const time = (value: unknown) => typeof value === "string" ? Date.parse(value) : NaN;

type ChangedQuery = PromiseLike<{ data: unknown; error: { message: string } | null }> & {
  gt(column: string, value: string): ChangedQuery;
  eq(column: string, value: unknown): ChangedQuery;
  order(column: string, options: { ascending: boolean }): ChangedQuery;
  range(from: number, to: number): ChangedQuery;
};

/**
 * The rows of a query changed after `since`, oldest first, up to `budget`.
 * A truncated read is completed with every row sharing the last timestamp (a
 * bulk write stamps thousands of rows alike), so the caller can resume from
 * that timestamp without losing any.
 */
async function readChanged(build: () => ChangedQuery, column: string, key: string,
  since: string | null, budget: number): Promise<{ rows: Row[]; truncated: boolean }> {
  // A fresh query per page: a builder keeps every `order` and `range` it was given.
  const page = async (make: () => ChangedQuery, limit: number) => {
    const rows: Row[] = [];
    for (let offset = 0; rows.length < limit; offset += PAGE_SIZE) {
      const size = Math.min(PAGE_SIZE, limit - offset);
      const { data, error } = await make().order(column, { ascending: true })
        .order(key, { ascending: true }).range(offset, offset + size - 1);
      if (error) throw new Error(`file reference scan failed: ${error.message}`);
      const batch = (data ?? []) as Row[];
      rows.push(...batch);
      if (batch.length < size) break;
    }
    return rows;
  };
  const rows = await page(() => since ? build().gt(column, since) : build(), budget);
  if (rows.length < budget) return { rows, truncated: false };
  const last = rows.at(-1)![column] as string;
  const seen = new Set(rows.map((row) => row[key]));
  const ties = await page(() => build().eq(column, last), Number.MAX_SAFE_INTEGER);
  return { rows: [...rows, ...ties.filter((row) => !seen.has(row[key]))], truncated: true };
}

async function decodeAll<T>(rows: Row[], decode: (row: Row) => Promise<T>): Promise<T[]> {
  const decoded: T[] = [];
  for (let i = 0; i < rows.length; i += DECODE_CONCURRENCY) {
    decoded.push(...await Promise.all(rows.slice(i, i + DECODE_CONCURRENCY).map(decode)));
  }
  return decoded;
}

const inline = (value: unknown): Reference[] =>
  uploadPathsInText(value).map((storage_path) => ({ storage_path, origin: "inline", mime_type: null }));

/** A project table whose text can cite an upload, and the decoder that opens it. */
interface ProjectSource {
  kind: FileSourceKind;
  table: string;
  decode: (row: Row) => Promise<unknown>;
}

/**
 * Pages are absent on purpose: their files are `page_files` rows. So are page
 * versions and activity, which are history, not a place a file is in.
 */
const PROJECT_SOURCES: ProjectSource[] = [
  { kind: "issue", table: "issues", decode: (row) => decodeIssue(row) },
  { kind: "objective", table: "objectives", decode: (row) => decodeObjective(row) },
  { kind: "comment", table: "comments", decode: (row) => decodeComment("comments", row) },
  { kind: "page_comment", table: "page_comments", decode: (row) => decodeComment("page_comments", row) },
  { kind: "feedback_post", table: "feedback_posts", decode: (row) => decodeFeedbackPost(row) },
  { kind: "routine", table: "agent_routines", decode: (row) => decodeRoutine(row) },
];

type Cursors = Map<string, string>;
const cursorKey = (kind: string, scope: string) => `${kind} ${scope}`;

async function loadCursors(service: SupabaseClient, scopes: string[]): Promise<Cursors> {
  const cursors: Cursors = new Map();
  for (let i = 0; i < scopes.length; i += 100) {
    const { data, error } = await service.from("file_reference_cursors")
      .select("source_kind, scope_id, scanned_until").in("scope_id", scopes.slice(i, i + 100));
    if (error) throw new Error(`file reference cursor read failed: ${error.message}`);
    for (const row of (data ?? []) as Array<{ source_kind: string; scope_id: string; scanned_until: string }>) {
      cursors.set(cursorKey(row.source_kind, row.scope_id), row.scanned_until);
    }
  }
  return cursors;
}

async function saveCursors(service: SupabaseClient, kind: string, scopes: string[], until: string) {
  if (scopes.length === 0) return;
  const { error } = await service.from("file_reference_cursors").upsert(
    scopes.map((scope_id) => ({ source_kind: kind, scope_id, scanned_until: until })),
    { onConflict: "source_kind,scope_id" });
  if (error) throw new Error(`file reference cursor write failed: ${error.message}`);
}

/** Where the next pass resumes: the last row read, never closer than the overlap. */
function nextCursor(read: { rows: Row[]; truncated: boolean }, column: string, now: Date): string {
  const safe = new Date(now.getTime() - OVERLAP_MS).toISOString();
  if (!read.truncated) return safe;
  const last = read.rows.at(-1)![column] as string;
  return time(last) < time(safe) ? last : safe;
}

/**
 * One source over a set of projects. Projects never read before go in their
 * own query: started from the beginning with the others, they would make
 * every pass reread the whole table.
 */
async function indexProjectSource(service: SupabaseClient, source: ProjectSource,
  projectIds: string[], cursors: Cursors, now: Date): Promise<boolean> {
  const tracked = projectIds.filter((id) => cursors.has(cursorKey(source.kind, id)));
  const fresh = projectIds.filter((id) => !cursors.has(cursorKey(source.kind, id)));
  let complete = true;
  for (const group of [tracked, fresh]) {
    if (group.length === 0) continue;
    const own = (id: string) => cursors.get(cursorKey(source.kind, id)) ?? null;
    const since = group === fresh ? null : group.map((id) => own(id)!)
      .reduce((min, value) => time(value) < time(min) ? value : min);
    const read = await readChanged(
      () => service.from(source.table).select("*").in("project_id", group) as unknown as ChangedQuery,
      "updated_at", "id", since, INDEX_ROW_BUDGET);
    const rows = read.rows.filter((row) => {
      const cursor = own(row.project_id as string);
      return !cursor || time(row.updated_at) >= time(cursor);
    });
    const decoded = await decodeAll(rows, source.decode);
    await replaceReferences(service, rows.map((row, index) => ({
      kind: source.kind, id: row.id as string, projectId: row.project_id as string,
      references: inline(decoded[index]),
    })));
    const until = nextCursor(read, "updated_at", now);
    // A project already read further than this batch keeps its own position.
    await saveCursors(service, source.kind,
      group.filter((id) => !own(id) || time(own(id)!) < time(until)), until);
    complete &&= !read.truncated;
  }
  return complete;
}

async function indexScratchpad(service: SupabaseClient, userId: string, cursors: Cursors, now: Date) {
  const since = cursors.get(cursorKey("scratchpad", userId)) ?? null;
  const read = await readChanged(
    () => service.from("user_scratchpad").select("*").eq("user_id", userId) as unknown as ChangedQuery,
    "updated_at", "user_id", since, INDEX_ROW_BUDGET);
  const decoded = await decodeAll(read.rows, (row) => decodeScratchpadRow(row, userId));
  await replaceReferences(service, decoded.map((row) => ({
    kind: "scratchpad", id: userId, projectId: null, references: inline(row),
  })));
  await saveCursors(service, "scratchpad", [userId], nextCursor(read, "updated_at", now));
}

/** The files a user message carries: what they attached, minus pasted text. */
function sentFiles(message: Row, userId: string): Reference[] {
  const raw = (message.metadata as { attachments?: unknown } | null)?.attachments;
  if (!Array.isArray(raw)) return [];
  const prefix = `chat/${userId}/`;
  const files: Reference[] = [];
  for (const item of raw as Row[]) {
    const path = typeof item?.storage_path === "string" ? item.storage_path.toLowerCase() : "";
    // Text too long to send inline is stored as a file (MIN-916); it is a
    // message, not a document the person keeps.
    if (item?.pasted === true || !path.startsWith(prefix) || !OBJECT_PATH.test(path)) continue;
    files.push({ storage_path: path, origin: "numo_upload",
      mime_type: typeof item.mime_type === "string" ? item.mime_type : null });
  }
  return files;
}

/** The file a `create_file` tool message describes (MIN-793). */
function writtenFile(message: Row, userId: string): Reference[] {
  let result: unknown = null;
  try {
    result = typeof message.content === "string" ? JSON.parse(message.content) : null;
  } catch {
    return [];
  }
  const file = generatedFileFromResult(result);
  const path = file?.storage_path.toLowerCase() ?? "";
  if (!file || !path.startsWith(`chat/${userId}/`)) return [];
  return [{ storage_path: path, origin: "numo_generated", mime_type: file.mime_type }];
}

/**
 * The Numo messages of one account. A chat upload can only be attached by its
 * owner and Numo writes only into the prefix of the person it answers, so no
 * other account's conversation is read. Messages are never edited: the
 * cursor follows `created_at`.
 *
 * Read whole, without a row budget: the cursor belongs to the account while
 * the reads go by batches of conversations, so stopping inside one batch
 * would leave no single time to resume from.
 */
async function indexNumoMessages(service: SupabaseClient, userId: string, cursors: Cursors, now: Date) {
  const conversations: string[] = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { data, error } = await service.from("conversations").select("id")
      .eq("user_id", userId).order("id").range(offset, offset + PAGE_SIZE - 1);
    if (error) throw new Error(`file reference scan failed: ${error.message}`);
    conversations.push(...(data ?? []).map((row) => row.id as string));
    if ((data?.length ?? 0) < PAGE_SIZE) break;
  }
  const since = cursors.get(cursorKey("numo_message", userId)) ?? null;
  const sources: SourceReferences[] = [];
  for (let i = 0; i < conversations.length; i += 100) {
    const ids = conversations.slice(i, i + 100);
    const sent = await readChanged(() => service.from("assistant_messages")
      .select("id,created_at,content,context,metadata,tool_calls,tool_call_id,tool_name,user_payload_version")
      .in("conversation_id", ids).eq("role", "user") as unknown as ChangedQuery,
      "created_at", "id", since, Number.MAX_SAFE_INTEGER);
    const written = await readChanged(() => service.from("assistant_messages")
      .select("id,created_at,role,content,tool_calls,context,metadata,tool_call_id,tool_name,tool_payload_version")
      .in("conversation_id", ids).eq("role", "tool").eq("tool_name", "create_file") as unknown as ChangedQuery,
      "created_at", "id", since, Number.MAX_SAFE_INTEGER);
    const users = await decodeAll(sent.rows, (row) => decodeNumoUserMessage(userId,
      row as Parameters<typeof decodeNumoUserMessage>[1], userId));
    const tools = await decodeAll(written.rows, (row) => decodeNumoToolMessage(userId,
      row as Parameters<typeof decodeNumoToolMessage>[1], userId));
    for (const message of users) {
      sources.push({ kind: "numo_message", id: message.id, projectId: null,
        references: sentFiles(message as Row, userId) });
    }
    for (const message of tools) {
      sources.push({ kind: "numo_message", id: message.id as string, projectId: null,
        references: writtenFile(message as Row, userId) });
    }
  }
  await replaceReferences(service, sources);
  await saveCursors(service, "numo_message", [userId],
    new Date(now.getTime() - OVERLAP_MS).toISOString());
}

export interface IndexScope {
  /** Projects whose texts are read; the caller has checked access to each. */
  projectIds: readonly string[];
  /** The account whose notebook and Numo conversations are read. */
  userId?: string | null;
}

/**
 * Bring the index up to date for `scope`. Returns `false` when a source held
 * more changed rows than one pass reads: the index is then partial and the
 * next pass continues. Throws when a source cannot be read or decoded; the
 * cursors of that source are left where they were.
 */
export async function indexFileReferences(service: SupabaseClient, scope: IndexScope,
  { now = new Date() }: { now?: Date } = {}): Promise<boolean> {
  const projectIds = [...new Set(scope.projectIds)];
  const cursors = await loadCursors(service, [...projectIds, ...(scope.userId ? [scope.userId] : [])]);
  let complete = true;
  if (projectIds.length > 0) {
    for (const source of PROJECT_SOURCES) {
      complete = await indexProjectSource(service, source, projectIds, cursors, now) && complete;
    }
  }
  if (scope.userId) {
    await indexScratchpad(service, scope.userId, cursors, now);
    await indexNumoMessages(service, scope.userId, cursors, now);
  }
  return complete;
}
