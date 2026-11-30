import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { generatedFileFromResult } from "@/lib/generated-files";
import {
  LIBRARY_MAX_PAGE_SIZE, LIBRARY_PAGE_SIZE, libraryFileType,
  type LibraryFilters, type LibraryItem, type LibraryLocation,
  type LibraryLocationKind, type LibraryPage, type LibrarySource,
} from "@/lib/library";
import { SCRATCHPAD_MENTION_ID } from "@/lib/mention-link";
import { pageFileUrl } from "@/lib/page-files";
import { attachmentFileUrl } from "@/lib/resource-links";
import { decodeAttachmentRow } from "@/lib/server/attachment-content";
import { commentStore } from "@/lib/server/comment-store";
import { feedbackPostStore } from "@/lib/server/feedback-post-store";
import { indexFileReferences, type FileSourceKind } from "@/lib/server/file-references";
import {
  MAX_MENTION_REFS, mentionKey, resolvedMentionsForReader,
  type MentionRef, type ResolvedMention,
} from "@/lib/server/mention-access";
import { decodeNumoToolMessage } from "@/lib/server/numo/tool-content";
import { decodeNumoUserMessage } from "@/lib/server/numo/user-message-content";
import { getServiceClient } from "@/lib/supabase-service";

/**
 * The attachment library (MIN-1044): every file the reader may see, newest
 * first, each with the elements it is in.
 *
 * Three stores are merged: `attachments` rows (ticket, objective, comment and
 * feedback resources), `page_files` rows, and the objects without a row that
 * `file_references` indexes (images written into a text, the notebook, Numo
 * files). Access is decided here, not by the tables:
 * - a project file is read only from the reader's live projects;
 * - a personal file (`chat/<uid>/…`) only for its owner;
 * - a location is kept only when the reader may open its target, so a file
 *   whose every location is gone, trashed or out of reach is not listed at
 *   all. That is also what hides the files of trashed tickets and pages.
 *
 * Names are encrypted, so type and search filters apply after decoding: a
 * page can come back short and still have a next cursor.
 */

type Row = Record<string, unknown>;

/** Rows read from each store per round, and rounds per request. */
const BATCH = 150;
const MAX_ROUNDS = 4;

type StoreKey = "resource" | "page" | "index";

interface Cursor {
  /** Read what is at or before this time… */
  before: string;
  /** …past the rows of each store already returned at exactly that time.
      Many rows can share a timestamp (an import writes them in one
      transaction), so a time alone cannot say where a page ended. */
  taken: Partial<Record<StoreKey, number>>;
}

/** A timestamp in microseconds: PostgREST keeps six fraction digits and
    `Date.parse` only three, which would merge rows the database tells apart. */
function micros(value: string): number {
  const fraction = /\.(\d+)/.exec(value)?.[1] ?? "";
  return Date.parse(value) * 1000 + Number(fraction.padEnd(6, "0").slice(3, 6));
}

function parseCursor(raw: string | null | undefined): Cursor | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(Buffer.from(raw, "base64url").toString("utf8")) as Partial<Cursor>;
    const taken = value.taken as Record<string, unknown> | undefined;
    if (typeof value.before !== "string" || Number.isNaN(Date.parse(value.before)) ||
        !taken || typeof taken !== "object" || Array.isArray(taken) ||
        Object.entries(taken).some(([key, count]) =>
          !["resource", "page", "index"].includes(key) ||
          !Number.isSafeInteger(count) || (count as number) < 0)) return null;
    return { before: value.before, taken: taken as Cursor["taken"] };
  } catch {
    return null;
  }
}

const formatCursor = (cursor: Cursor) =>
  Buffer.from(JSON.stringify(cursor), "utf8").toString("base64url");

/** A file before its name and locations are known. */
interface Candidate {
  id: string;
  store: StoreKey;
  source: LibrarySource;
  createdAt: string;
  row: Row;
}

/** The reader's live projects: owned or joined, and not in the trash. */
async function liveProjectIds(service: SupabaseClient, userId: string): Promise<string[]> {
  const { data: memberships, error: memberError } = await service
    .from("project_members").select("project_id").eq("user_id", userId);
  if (memberError) throw new Error("Unable to list library projects");
  const memberIds = (memberships ?? []).map((row) => row.project_id as string);
  let query = service.from("projects").select("id").is("deleted_at", null);
  query = memberIds.length
    ? query.or(`owner_id.eq.${userId},id.in.(${memberIds.join(",")})`)
    : query.eq("owner_id", userId);
  const { data, error } = await query;
  if (error) throw new Error("Unable to list library projects");
  return (data ?? []).map((row) => row.id as string);
}

interface Store {
  key: StoreKey;
  /** Newest first, then by key, both descending; `offset` skips rows from the top. */
  read(before: string | null, offset: number): Promise<Candidate[]>;
}

function stores(service: SupabaseClient, userId: string, projectIds: string[],
  personal: boolean, wanted: ReadonlySet<LibrarySource>): Store[] {
  const all: Store[] = [];
  if (wanted.has("resource") && projectIds.length > 0) {
    all.push({ key: "resource", read: async (before, offset) => {
      let query = service.from("attachments")
        .select("id, project_id, issue_id, objective_id, feedback_post_id, comment_id, storage_path, file_name, mime_type, size_bytes, created_by, created_at")
        .eq("kind", "file").in("project_id", projectIds);
      if (before) query = query.lte("created_at", before);
      const { data, error } = await query.order("created_at", { ascending: false })
        .order("id", { ascending: false }).range(offset, offset + BATCH - 1);
      if (error) throw new Error("Unable to read library resources");
      return ((data ?? []) as Row[]).filter((row) => typeof row.storage_path === "string")
        .map((row) => ({ id: row.id as string, store: "resource" as const, source: "resource" as const,
          createdAt: row.created_at as string, row }));
    } });
  }
  if (wanted.has("page") && projectIds.length > 0) {
    all.push({ key: "page", read: async (before, offset) => {
      let query = service.from("page_files")
        .select("id, page_id, project_id, storage_path, file_name, mime_type, size_bytes, created_by, created_at")
        .in("project_id", projectIds);
      if (before) query = query.lte("created_at", before);
      const { data, error } = await query.order("created_at", { ascending: false })
        .order("id", { ascending: false }).range(offset, offset + BATCH - 1);
      if (error) throw new Error("Unable to read library page files");
      return ((data ?? []) as Row[]).map((row) => ({ id: row.id as string, store: "page" as const, source: "page" as const,
        createdAt: row.created_at as string, row }));
    } });
  }
  const origins = [
    ...(wanted.has("inline") ? ["inline"] : []),
    ...(wanted.has("numo") && personal ? ["numo_upload", "numo_generated"] : []),
  ];
  if (origins.length > 0 && (projectIds.length > 0 || personal)) {
    all.push({ key: "index", read: async (before, offset) => {
      const { data, error } = await service.rpc("library_indexed_objects", {
        p_projects: projectIds, p_owner: personal ? userId : null, p_origins: origins,
        p_before: before, p_limit: BATCH, p_offset: offset,
      });
      if (error) throw new Error("Unable to read library index");
      // The source is settled once the references are read.
      return ((data ?? []) as Row[]).map((row) => ({ id: row.storage_path as string,
        store: "index" as const, source: "inline" as const, createdAt: row.created_at as string, row }));
    } });
  }
  return all;
}

interface Reference {
  storage_path: string;
  object_project_id: string | null;
  object_owner_id: string | null;
  source_kind: FileSourceKind;
  source_id: string;
  origin: "inline" | "numo_upload" | "numo_generated";
  mime_type: string | null;
}

async function referencesOf(service: SupabaseClient, paths: string[]): Promise<Map<string, Reference[]>> {
  const byPath = new Map<string, Reference[]>();
  for (let i = 0; i < paths.length; i += 100) {
    const { data, error } = await service.from("file_references")
      .select("storage_path, object_project_id, object_owner_id, source_kind, source_id, origin, mime_type")
      .in("storage_path", paths.slice(i, i + 100));
    if (error) throw new Error("Unable to read library references");
    for (const reference of (data ?? []) as Reference[]) {
      byPath.set(reference.storage_path, [...(byPath.get(reference.storage_path) ?? []), reference]);
    }
  }
  return byPath;
}

/** A location before the reader's right to see it is known. */
interface Pending {
  kind: LibraryLocationKind;
  id: string;
  inComment: boolean;
}

const MENTION_KINDS: ReadonlySet<LibraryLocationKind> = new Set(["issue", "objective", "page", "routine"]);

/** What the parents of comments, the conversations of messages and the
    names of Numo files are, read once for a batch of references. */
interface Lookups {
  comments: Map<string, Pending>;
  pageComments: Map<string, Pending>;
  messages: Map<string, { conversation: string; names: Map<string, string> }>;
}

function parentOf(row: Row): Pending | null {
  if (typeof row.issue_id === "string") return { kind: "issue", id: row.issue_id, inComment: true };
  if (typeof row.objective_id === "string") return { kind: "objective", id: row.objective_id, inComment: true };
  if (typeof row.feedback_post_id === "string") return { kind: "feedback", id: row.feedback_post_id, inComment: true };
  return null;
}

async function lookups(service: SupabaseClient, userId: string, references: Reference[]): Promise<Lookups> {
  const ids = (kind: FileSourceKind) =>
    [...new Set(references.filter((reference) => reference.source_kind === kind).map((reference) => reference.source_id))];
  const result: Lookups = { comments: new Map(), pageComments: new Map(), messages: new Map() };

  for (let i = 0, list = ids("comment"); i < list.length; i += 100) {
    const { data, error } = await commentStore(service, "comments", userId)
      .select("id, issue_id, objective_id, feedback_post_id").in("id", list.slice(i, i + 100));
    if (error) throw new Error("Unable to read library comments");
    for (const row of (data ?? []) as Row[]) {
      const parent = parentOf(row);
      if (parent) result.comments.set(row.id as string, parent);
    }
  }
  for (let i = 0, list = ids("page_comment"); i < list.length; i += 100) {
    const { data, error } = await commentStore(service, "page_comments", userId)
      .select("id, page_id").in("id", list.slice(i, i + 100));
    if (error) throw new Error("Unable to read library page comments");
    for (const row of (data ?? []) as Row[]) {
      if (typeof row.page_id === "string") {
        result.pageComments.set(row.id as string, { kind: "page", id: row.page_id, inComment: true });
      }
    }
  }

  const messages: Row[] = [];
  for (let i = 0, list = ids("numo_message"); i < list.length; i += 100) {
    const { data, error } = await service.from("assistant_messages")
      .select("id,conversation_id,role,content,context,metadata,tool_calls,tool_call_id,tool_name,user_payload_version,tool_payload_version")
      .in("id", list.slice(i, i + 100));
    if (error) throw new Error("Unable to read library messages");
    messages.push(...((data ?? []) as Row[]));
  }
  if (messages.length === 0) return result;
  // A message says nothing of whose conversation it is in: only the
  // reader's own conversations count.
  const conversations = [...new Set(messages.map((row) => row.conversation_id as string))];
  const own = new Set<string>();
  for (let i = 0; i < conversations.length; i += 100) {
    const { data, error } = await service.from("conversations").select("id")
      .eq("user_id", userId).in("id", conversations.slice(i, i + 100));
    if (error) throw new Error("Unable to read library conversations");
    for (const row of data ?? []) own.add(row.id as string);
  }
  await Promise.all(messages.filter((row) => own.has(row.conversation_id as string)).map(async (row) => {
    const names = new Map<string, string>();
    if (row.role === "user") {
      const decoded = await decodeNumoUserMessage(userId,
        row as Parameters<typeof decodeNumoUserMessage>[1], userId);
      const sent = (decoded.metadata as { attachments?: unknown } | null)?.attachments;
      for (const file of Array.isArray(sent) ? sent as Row[] : []) {
        if (typeof file?.storage_path === "string" && typeof file.file_name === "string") {
          names.set(file.storage_path.toLowerCase(), file.file_name);
        }
      }
    } else if (row.role === "tool") {
      const decoded = await decodeNumoToolMessage(userId,
        row as Parameters<typeof decodeNumoToolMessage>[1], userId);
      let parsed: unknown = null;
      try {
        parsed = typeof decoded.content === "string" ? JSON.parse(decoded.content) : null;
      } catch {
        parsed = null;
      }
      const file = generatedFileFromResult(parsed);
      if (file) names.set(file.storage_path.toLowerCase(), file.file_name);
    }
    result.messages.set(row.id as string, { conversation: row.conversation_id as string, names });
  }));
  return result;
}

/** Where a reference says its object is, or null when it cannot be told. */
function pendingOf(reference: Reference, userId: string, found: Lookups): Pending | null {
  switch (reference.source_kind) {
    case "issue": return { kind: "issue", id: reference.source_id, inComment: false };
    case "objective": return { kind: "objective", id: reference.source_id, inComment: false };
    case "routine": return { kind: "routine", id: reference.source_id, inComment: false };
    case "feedback_post": return { kind: "feedback", id: reference.source_id, inComment: false };
    case "comment": return found.comments.get(reference.source_id) ?? null;
    case "page_comment": return found.pageComments.get(reference.source_id) ?? null;
    // The notebook and a conversation belong to one account.
    case "scratchpad":
      return reference.source_id === userId
        ? { kind: "scratchpad", id: SCRATCHPAD_MENTION_ID, inComment: false } : null;
    case "numo_message": {
      const message = found.messages.get(reference.source_id);
      return message ? { kind: "conversation", id: message.conversation, inComment: false } : null;
    }
  }
}

const pendingKey = (pending: Pending) => `${pending.kind}:${pending.id}`;

/** Turn pending locations into the ones this reader may see. */
async function resolveLocations(service: SupabaseClient, userId: string, projectIds: ReadonlySet<string>,
  pending: Pending[]): Promise<Map<string, Omit<LibraryLocation, "inComment">>> {
  const resolved = new Map<string, Omit<LibraryLocation, "inComment">>();
  const unique = new Map(pending.map((item) => [pendingKey(item), item]));

  const refs: MentionRef[] = [...unique.values()].filter((item) => MENTION_KINDS.has(item.kind))
    .map((item) => ({ type: item.kind as MentionRef["type"], id: item.id }));
  const mentions: ResolvedMention[] = [];
  for (let i = 0; i < refs.length; i += MAX_MENTION_REFS) {
    mentions.push(...await resolvedMentionsForReader(userId, refs.slice(i, i + MAX_MENTION_REFS), service));
  }
  for (const mention of mentions) {
    // No label: unknown, in the trash, or not this reader's to see.
    if (mention.label === null) continue;
    resolved.set(mentionKey(mention), {
      kind: mention.type as LibraryLocationKind, id: mention.id,
      projectId: mention.projectId ?? null, label: mention.label,
      ...(mention.issueStatus ? { issueStatus: mention.issueStatus } : {}),
      ...(mention.status ? { objectiveStatus: mention.status } : {}),
      ...(mention.icon !== undefined ? { icon: mention.icon } : {}),
      ...(mention.database !== undefined ? { database: mention.database } : {}),
    });
  }

  const feedback = [...unique.values()].filter((item) => item.kind === "feedback").map((item) => item.id);
  for (let i = 0; i < feedback.length; i += 100) {
    const { data, error } = await feedbackPostStore(service, userId)
      .select("id, project_id, deleted_at").in("id", feedback.slice(i, i + 100));
    if (error) throw new Error("Unable to read library feedback posts");
    for (const row of (data ?? []) as Row[]) {
      if (row.deleted_at || !projectIds.has(row.project_id as string)) continue;
      resolved.set(`feedback:${row.id}`, { kind: "feedback", id: row.id as string,
        projectId: row.project_id as string, label: null });
    }
  }
  for (const item of unique.values()) {
    // Ownership was checked when the pending location was made.
    if (item.kind === "scratchpad" || item.kind === "conversation") {
      resolved.set(pendingKey(item), { kind: item.kind, id: item.id, projectId: null, label: null });
    }
  }
  return resolved;
}

/** Name the candidates, find where each one is, and drop the unreachable. */
async function hydrate(service: SupabaseClient, userId: string, projectIds: ReadonlySet<string>,
  candidates: Candidate[]): Promise<LibraryItem[]> {
  if (candidates.length === 0) return [];
  const paths = candidates.map((candidate) => candidate.row.storage_path as string);
  const byPath = await referencesOf(service, paths);
  const found = await lookups(service, userId, [...byPath.values()].flat());

  const drafts = await Promise.all(candidates.map(async (candidate) => {
    const { row } = candidate;
    const path = row.storage_path as string;
    const references = byPath.get(path) ?? [];
    const pending: Pending[] = references.map((reference) => pendingOf(reference, userId, found))
      .filter((item): item is Pending => item !== null);
    if (candidate.source === "resource") {
      const decoded = await decodeAttachmentRow("attachments", row, userId);
      const parent = parentOf(row);
      if (parent) pending.unshift({ ...parent, inComment: typeof row.comment_id === "string" });
      return { candidate, pending, source: "resource" as LibrarySource, name: decoded.file_name as string,
        mimeType: row.mime_type as string | null, sizeBytes: Number(row.size_bytes),
        createdBy: row.created_by as string | null, projectId: row.project_id as string,
        url: attachmentFileUrl(path) };
    }
    if (candidate.source === "page") {
      const decoded = await decodeAttachmentRow("page_files", row, userId);
      pending.unshift({ kind: "page", id: row.page_id as string, inComment: false });
      return { candidate, pending, source: "page" as LibrarySource, name: decoded.file_name as string,
        mimeType: row.mime_type as string | null, sizeBytes: Number(row.size_bytes),
        createdBy: row.created_by as string | null, projectId: row.project_id as string,
        url: pageFileUrl(row.project_id as string, row.id as string) };
    }
    const numo = references.find((reference) => reference.origin !== "inline" &&
      found.messages.has(reference.source_id));
    const name = numo ? found.messages.get(numo.source_id)!.names.get(path) ?? null : null;
    const scope = references[0];
    return { candidate, pending, source: (numo ? "numo" : "inline") as LibrarySource, name,
      mimeType: numo?.mime_type ?? null,
      sizeBytes: row.size_bytes === null || row.size_bytes === undefined ? null : Number(row.size_bytes),
      createdBy: scope?.object_owner_id ?? null, projectId: scope?.object_project_id ?? null,
      url: attachmentFileUrl(path) };
  }));

  const resolved = await resolveLocations(service, userId, projectIds,
    drafts.flatMap((draft) => draft.pending));
  const items: LibraryItem[] = [];
  for (const draft of drafts) {
    const locations: LibraryLocation[] = [];
    for (const pending of draft.pending) {
      const location = resolved.get(pendingKey(pending));
      const known = locations.find((other) => other.kind === pending.kind && other.id === pending.id);
      // The element itself wins over one of its comments.
      if (known) known.inComment &&= pending.inComment;
      else if (location) locations.push({ ...location, inComment: pending.inComment });
    }
    if (locations.length === 0) continue;
    items.push({
      id: draft.candidate.id, source: draft.source, name: draft.name,
      type: libraryFileType(draft.mimeType, draft.source), mimeType: draft.mimeType,
      sizeBytes: draft.sizeBytes, createdAt: draft.candidate.createdAt,
      createdBy: draft.createdBy, projectId: draft.projectId, url: draft.url,
      storagePath: draft.candidate.row.storage_path as string, locations,
    });
  }
  return items;
}

export async function listLibrary(userId: string, filters: LibraryFilters = {},
  service: SupabaseClient = getServiceClient()): Promise<LibraryPage> {
  const limit = Math.min(Math.max(Math.trunc(filters.limit ?? LIBRARY_PAGE_SIZE), 1), LIBRARY_MAX_PAGE_SIZE);
  const live = await liveProjectIds(service, userId);
  // A project filter the reader has no right to is an empty library, not an error.
  const projectIds = filters.projectId ? live.filter((id) => id === filters.projectId) : live;
  // A personal file belongs to no project: a project filter leaves it out.
  const personal = !filters.projectId;
  const wanted = new Set<LibrarySource>(filters.source ? [filters.source] : ["resource", "page", "inline", "numo"]);

  let indexing = false;
  if (wanted.has("inline") || wanted.has("numo")) {
    try {
      indexing = !(await indexFileReferences(service, { projectIds, userId: personal ? userId : null }));
    } catch (error) {
      // The files with a row are still worth listing.
      console.error("[library] index_failed", (error as Error).message);
      indexing = true;
    }
  }

  const all = stores(service, userId, projectIds, personal, wanted);
  const search = filters.search?.trim().toLowerCase() || null;
  const matches = (item: LibraryItem) =>
    wanted.has(item.source) && (!filters.type || item.type === filters.type) &&
    (!search || (item.name?.toLowerCase().includes(search) ?? false));

  const start = parseCursor(filters.cursor);
  let cursor = start;
  const reachable = new Set(projectIds);
  // Every row read since `start`, in the order the library lists them.
  const seen: Candidate[] = [];
  const items: LibraryItem[] = [];
  let exhausted = all.length === 0;
  /** Rows of each store consumed at exactly `at`, among the first `count` seen. */
  const takenAt = (at: string, count: number): Cursor["taken"] => {
    const taken: Cursor["taken"] = start && micros(start.before) === micros(at) ? { ...start.taken } : {};
    for (const candidate of seen.slice(0, count)) {
      if (micros(candidate.createdAt) === micros(at)) taken[candidate.store] = (taken[candidate.store] ?? 0) + 1;
    }
    return taken;
  };
  for (let round = 0; round < MAX_ROUNDS && !exhausted && items.length <= limit; round++) {
    const batches = await Promise.all(all.map((store) =>
      store.read(cursor?.before ?? null, cursor?.taken[store.key] ?? 0)));
    // Below the oldest row of a store that had more to give, the merge is
    // incomplete: stop there and resume from that time.
    const full = batches.filter((batch) => batch.length >= BATCH);
    const horizon = full.length
      ? full.map((batch) => batch.at(-1)!.createdAt)
        .reduce((max, value) => micros(value) > micros(max) ? value : max)
      : null;
    // A stable sort on the time alone keeps each store's own order of ties.
    const candidates = batches.flat()
      .filter((candidate) => !horizon || micros(candidate.createdAt) >= micros(horizon))
      .sort((a, b) => micros(b.createdAt) - micros(a.createdAt));
    seen.push(...candidates);
    items.push(...(await hydrate(service, userId, reachable, candidates)).filter(matches));
    if (!horizon) exhausted = true;
    else cursor = { before: horizon, taken: takenAt(horizon, seen.length) };
  }

  if (items.length <= limit) {
    return { items, nextCursor: exhausted || !cursor ? null : formatCursor(cursor), indexing };
  }
  const page = items.slice(0, limit);
  const last = page.at(-1)!;
  const consumed = seen.findIndex((candidate) => candidate.id === last.id) + 1;
  return {
    items: page,
    nextCursor: formatCursor({ before: last.createdAt, taken: takenAt(last.createdAt, consumed) }),
    indexing,
  };
}
