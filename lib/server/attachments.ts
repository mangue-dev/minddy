import "server-only";

import { isSafeStoragePath } from "@/lib/storage-path";
import { createHash } from "node:crypto";
import { SITE_URL } from "@/lib/site";

import type { SupabaseClient } from "@supabase/supabase-js";
import { isInlineSafeMimeType, resolveUploadedMimeType } from "@/lib/inline-safe";
import { getProjectAccess } from "@/lib/server/project-access";
import { projectStorageAllowed } from "@/lib/server/storage-quota";
import type {
  Attachment,
  LinkResourceInput,
  PageResourceInput,
  ResourceInput,
} from "@/lib/types";
import { isLinkResource, isPageResource } from "@/lib/types";
import { isContentEncryptionEnabled } from "@/lib/server/encryption/content-config";
import { decodeAttachmentObject, encodeAttachmentObject,
  isEncryptedAttachmentObject, attachmentObjectMetadata } from "@/lib/server/encryption/attachment-object-content";
import { signAttachmentRead } from "@/lib/server/encryption/attachment-url-token";
import { attachmentObjectScope } from
  "@/lib/server/encryption/attachment-object-content";
import { blindIndex } from "@/lib/server/encryption/store";
import { getBlindIndexKeys } from "@/lib/server/encryption/registry";
import { decodeAttachmentRow, encodeAttachmentValue,
  shouldEncryptAttachmentMetadata } from "@/lib/server/attachment-content";
import { findCitedUploads, recordCitedUploads,
  uploadObjectId } from "@/lib/server/upload-citations";

/** Retain the historical descriptor limit so existing stored files remain usable. */
export const MAX_ATTACHMENT_BYTES = 20 * 1024 * 1024; // 20 MB
/** Files and links confounded — a resource is a resource (MIN-184). */
export const MAX_ATTACHMENTS_PER_ENTITY = 10;
export const MAX_LINK_URL_LENGTH = 2000;
/** A favicon reduced to 32 px WebP weighs ~1-2 Ko; past this it isn't one. */
export const MAX_ICON_DATA_URL_BYTES = 24 * 1024;
/** A link's og:image thumbnail (MIN-742): 192 × 144 px of WebP is ~5-20 kB. */
export const MAX_PREVIEW_DATA_URL_BYTES = 64 * 1024;

/** `data:image/png;base64,…` — the only shape a favicon may take in a row. */
const ICON_DATA_URL_RE = /^data:image\/(png|jpeg|webp|x-icon|vnd\.microsoft\.icon|gif);base64,[A-Za-z0-9+/=]+$/;
/** A link's thumbnail, as the link preview produces it. */
const PREVIEW_DATA_URL_RE = /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/;

/** The link half of {@link parseResourcesInput}. Null on anything malformed. */
function parseLinkResource(a: Record<string, unknown>): LinkResourceInput | null {
  if (typeof a.url !== "string" || typeof a.file_name !== "string") return null;
  const raw = a.url.trim();
  if (!raw || raw.length > MAX_LINK_URL_LENGTH) return null;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  // http(s) only: `javascript:`, `data:` and friends have no business here.
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;

  const fileName = a.file_name.trim().slice(0, 200);
  if (!fileName) return null;

  let icon: string | null = null;
  if (a.icon_data_url != null) {
    if (typeof a.icon_data_url !== "string") return null;
    const candidate = a.icon_data_url.trim();
    if (
      !ICON_DATA_URL_RE.test(candidate) ||
      candidate.length > MAX_ICON_DATA_URL_BYTES
    ) {
      return null;
    }
    icon = candidate;
  }

  let preview: string | null = null;
  if (a.preview_data_url != null) {
    if (typeof a.preview_data_url !== "string") return null;
    const candidate = a.preview_data_url.trim();
    if (!PREVIEW_DATA_URL_RE.test(candidate) || candidate.length > MAX_PREVIEW_DATA_URL_BYTES) {
      return null;
    }
    preview = candidate;
  }

  return {
    kind: "link", url: raw, file_name: fileName, icon_data_url: icon,
    ...(preview ? { preview_data_url: preview } : {}),
  };
}

const UUID_RE =
  /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

/**
 * The page half of {@link parseResourcesInput} (MIN-275). Only the shape is
 * checked here — that the page exists, lives in the parent's project and isn't
 * in the trash is a question for the database, answered at the single write
 * choke point ({@link insertAttachments}).
 */
function parsePageResource(a: Record<string, unknown>): PageResourceInput | null {
  if (typeof a.page_id !== "string" || !UUID_RE.test(a.page_id.trim())) return null;
  // A page resource carries neither bytes nor an address: anything else in the
  // payload is a caller confusing the three kinds.
  if (a.storage_path != null || a.url != null) return null;
  const fileName =
    typeof a.file_name === "string" ? a.file_name.trim().slice(0, 200) : "";
  return {
    kind: "page",
    page_id: a.page_id.trim(),
    // An untitled page is the ordinary state of a page just created; the live
    // join is what names it anyway.
    file_name: fileName || "Page",
  };
}

/**
 * Validate the resource descriptors a client sends — a FILE (after its
 * authenticated upload) or a LINK (after /link-preview resolved its title
 * and favicon). `requiredPrefix` pins the path family a file is allowed to
 * reference (`projects/{pid}/` or `chat/{uid}/`) so nobody can register a row
 * pointing at someone else's file. Returns null when the payload is malformed
 * (callers answer 400); absent/empty input yields [].
 */
export function parseResourcesInput(
  raw: unknown,
  requiredPrefix: string,
  max = MAX_ATTACHMENTS_PER_ENTITY
): ResourceInput[] | null {
  if (raw == null) return [];
  if (!Array.isArray(raw) || raw.length > max) return null;

  const out: ResourceInput[] = [];
  const ids = new Set<string>();
  for (const item of raw) {
    if (!item || typeof item !== "object") return null;
    const a = item as Record<string, unknown>;
    const kind = a.kind ?? "file";
    if (kind !== "file" && kind !== "link" && kind !== "page") return null;
    // The id a composer chose (MIN-742), so a mention written before the save
    // points at the row. Optional; when present it must be a fresh UUID.
    let id: string | undefined;
    if (a.id != null) {
      if (typeof a.id !== "string" || !UUID_RE.test(a.id)) return null;
      id = a.id.toLowerCase();
      if (ids.has(id)) return null;
      ids.add(id);
    }
    const withId = <T extends ResourceInput>(resource: T): T =>
      id ? { ...resource, id } : resource;

    if (kind === "link") {
      const link = parseLinkResource(a);
      if (!link) return null;
      out.push(withId(link));
      continue;
    }

    if (kind === "page") {
      const page = parsePageResource(a);
      if (!page) return null;
      out.push(withId(page));
      continue;
    }

    if (
      typeof a.storage_path !== "string" ||
      typeof a.file_name !== "string" ||
      typeof a.mime_type !== "string" ||
      typeof a.size_bytes !== "number"
    ) {
      return null;
    }
    const path = a.storage_path.trim();
    if (
      !path.startsWith(requiredPrefix) ||
      !isSafeStoragePath(path)
    ) {
      return null;
    }
    const fileName = a.file_name.trim().slice(0, 200);
    if (!fileName) return null;
    if (
      !Number.isFinite(a.size_bytes) ||
      a.size_bytes < 0 ||
      a.size_bytes > MAX_ATTACHMENT_BYTES
    ) {
      return null;
    }
    out.push(withId({
      storage_path: path,
      file_name: fileName,
      mime_type: a.mime_type.slice(0, 120) || "application/octet-stream",
      size_bytes: Math.round(a.size_bytes),
    }));
  }
  return out;
}

/** Storage keys contain only an opaque ID, not a user-supplied file name. */
export function opaqueAttachmentPath(prefix: string): string {
  if (!/^(projects|chat)\/[0-9a-f-]{36}(?:\/pages\/[0-9a-f-]{36})?$/.test(prefix)) {
    throw new Error("Invalid attachment object prefix");
  }
  return `${prefix}/${crypto.randomUUID()}`;
}

async function protectAttachmentObjectWrites(service: SupabaseClient): Promise<boolean> {
  if (isContentEncryptionEnabled()) return true;
  const { data, error } = await service.from("attachment_object_encryption_scope")
    .select("id").eq("id", true).maybeSingle();
  if (error && error.code !== "42P01" && error.code !== "PGRST205") {
    throw new Error("Unable to resolve attachment object encryption state");
  }
  return !!data;
}

export async function attachmentPathDigest(path: string): Promise<string> {
  attachmentObjectScope(path);
  const scope = { kind: "system" as const,
    id: "00000000-0000-0000-0000-000000000000" };
  const initial = await getBlindIndexKeys().current(scope);
  initial.bytes.fill(0);
  const key = await getBlindIndexKeys().byVersion(scope, 1);
  try {
    return blindIndex(path, { scope, table: "attachment_object_aliases",
      column: "old_path_digest" }, key.bytes);
  } finally { key.bytes.fill(0); }
}

/** Follow a blind alias installed while moving historical named objects. */
export async function resolveAttachmentObjectPath(service: SupabaseClient,
  path: string): Promise<string> {
  if (!process.env.MINDDY_DATA_ROOT_KEY) return path;
  const digest = await attachmentPathDigest(path);
  const { data, error } = await service.from("attachment_object_aliases")
    .select("new_path").eq("old_path_digest", digest).maybeSingle();
  if (error && error.code !== "42P01" && error.code !== "PGRST205") {
    throw new Error("Unable to resolve attachment object alias");
  }
  return data?.new_path ?? path;
}

/**
 * Server-only object write; the browser never supplies bytes to Storage.
 *
 * `uploaderId` records who sent the bytes in the object's metadata. The
 * service role leaves `owner_id` empty, so this is the only proof of who
 * uploaded an object when a client later names its path as a resource
 * ({@link assertUploadedByActor}) or a failed request cleans it up
 * ({@link removeUnretainedResources}).
 */
export async function uploadPrivateAttachmentObject(service: SupabaseClient,
  path: string, bytes: Uint8Array, mimeType: string,
  upsert = false, uploaderId: string | null = null): Promise<void> {
  const protect = await protectAttachmentObjectWrites(service);
  if (protect) {
    const activated = await service.from("attachment_object_encryption_scope")
      .upsert({ id: true }, { onConflict: "id", ignoreDuplicates: true });
    if (activated.error) throw new Error("Unable to activate attachment object encryption");
  }
  const stored = protect ? await encodeAttachmentObject(path, bytes) : bytes;
  const metadata: Record<string, string | number> = {
    ...(protect ? { minddy_logical_size: bytes.byteLength } : {}),
    ...(uploaderId ? { minddy_uploader: uploaderId } : {}),
  };
  const { error } = await service.storage.from("attachments").upload(path, stored,
    { contentType: protect ? "application/octet-stream" : mimeType, upsert,
      ...(Object.keys(metadata).length > 0 ? { metadata } : {}) });
  if (error) throw new Error(`attachment upload failed: ${error.message}`);
  if (protect) {
    const metadata = attachmentObjectMetadata(stored);
    const marked = await service.from("attachment_object_encrypted")
      .upsert({ path, ...metadata }, { onConflict: "path", ignoreDuplicates: true });
    if (marked.error) throw new Error("Unable to register encrypted attachment object");
  }
}

/**
 * Server-side upload + row registration in one step — for callers that carry
 * the file content themselves (MCP agents send it inline as base64; they have
 * no browser to do the authenticated upload). Callers have checked
 * project access. Throws on failure; a failed row insert cleans up the
 * just-uploaded object.
 */
export async function uploadAttachment(
  service: SupabaseClient,
  args: {
    projectId: string;
    issueId: string;
    commentId?: string | null;
    createdBy: string | null;
    fileName: string;
    mimeType?: string;
    data: Buffer;
  }
): Promise<Attachment> {
  // The type is inferred from BYTES, not from what the caller announces (MIN-340):
  // here we hold the content, so we have no reason to take his word for it.
  // It is this type which goes into the header of the object AND into the line, to
  // that both say the same thing when serving.
  const mime = resolveUploadedMimeType(args.mimeType, args.data).slice(0, 120);
  // The account quota (MIN-348): this sending comes from the SERVICE client, who
  // does not see the policy where the ceiling is placed.
  if (!(await projectStorageAllowed(service, args.projectId, args.data.byteLength))) {
    throw new Error("attachment upload refused: storage quota exceeded");
  }
  const path = opaqueAttachmentPath(`projects/${args.projectId}`);
  await uploadPrivateAttachmentObject(service, path, args.data, mime, false, args.createdBy);

  try {
    const [row] = await insertAttachments(service, {
      projectId: args.projectId,
      issueId: args.issueId,
      commentId: args.commentId ?? null,
      createdBy: args.createdBy,
      resources: [
        {
          storage_path: path,
          file_name: args.fileName.trim().slice(0, 200) || "fichier",
          mime_type: mime,
          size_bytes: args.data.byteLength,
        },
      ],
    });
    return row;
  } catch (e) {
    await removeStorageObjects(service, [path]);
    throw e;
  }
}

/** `projects/{uuid}/…` — extracts the project a storage key belongs to. */
const PROJECT_PATH_RE = /^projects\/([0-9a-fA-F-]{36})\//;

/**
 * Copy files uploaded under their SOURCE project's prefix into `targetProjectId`,
 * returning descriptors (with the new target paths) ready for insertAttachments.
 * Cross-project issue creation needs this: the browser uploaded the files under
 * the source project, and a storage object can't be referenced across projects.
 * A LINK has no storage object to copy — it goes through untouched. A PAGE
 * belongs to a project and cannot follow: it is kept only when the target
 * project is already its own.
 *
 * Each source project is access-checked against the actor (cached) so a client
 * can't smuggle another project's file into one it owns; files whose source is
 * unreadable or whose copy fails are skipped (best-effort, like all resource
 * handling). A null actor (integration) can't be access-checked, so nothing is
 * copied.
 */
export async function copyResourcesToProject(
  service: SupabaseClient,
  args: {
    targetProjectId: string;
    actorId: string | null;
    resources: ResourceInput[];
  }
): Promise<ResourceInput[]> {
  if (args.resources.length === 0 || !args.actorId) return [];
  const access = new Map<string, boolean>();
  const out: ResourceInput[] = [];

  for (const a of args.resources) {
    if (isLinkResource(a)) {
      out.push(a);
      continue;
    }
    // A PAGE belongs to one project and doesn't travel: the ticket created in
    // another project would cite a page nobody there can open. Dropped like an
    // unreachable file, not refused — the rest of the creation goes through.
    if (isPageResource(a)) {
      const { data: page } = await service
        .from("pages")
        .select("id")
        .eq("id", a.page_id)
        .eq("project_id", args.targetProjectId)
        .is("deleted_at", null)
        .maybeSingle();
      if (page) out.push(a);
      continue;
    }
    if (!isSafeStoragePath(a.storage_path)) continue;
    const sourcePid = PROJECT_PATH_RE.exec(a.storage_path)?.[1];
    if (!sourcePid) continue;
    // Copied even within the target project: a row may only name an object
    // its creator uploaded (assertUploadedByActor), and the source may be
    // someone else's file or an image cited only by a description. Deleting
    // the new row then removes the copy, never the source.
    let canReach = access.get(sourcePid);
    if (canReach === undefined) {
      canReach = !!(await getProjectAccess(args.actorId, sourcePid));
      access.set(sourcePid, canReach);
    }
    if (!canReach) continue;

    const targetPath = opaqueAttachmentPath(`projects/${args.targetProjectId}`);
    try {
      const bytes = await downloadAttachment(service, a.storage_path);
      if (!bytes) throw new Error("Source object missing");
      if (!(await projectStorageAllowed(service, args.targetProjectId,
        Math.ceil(bytes.byteLength * 1.4) + 4096))) {
        throw new Error("Target storage quota exceeded");
      }
      await uploadPrivateAttachmentObject(service, targetPath, bytes, a.mime_type,
        false, args.actorId);
    } catch (error) {
      console.error("[attachments] cross-project copy failed:",
        (error as Error).message);
      continue;
    }
    out.push({ ...a, storage_path: targetPath });
  }
  return out;
}

/** The parent columns of an attachment row — exactly one of the four ids is
    set (the attachments_parent_ck constraint). */
export interface AttachmentParent {
  projectId: string;
  issueId?: string | null;
  objectiveId?: string | null;
  feedbackPostId?: string | null;
  commentId?: string | null;
  createdBy: string | null;
}

/** One resource + its parent, as a row ready for `attachments`. Extracted so
    the bulk importer can build a whole batch WITHOUT re-deriving the shape —
    a second copy of it would drift the day a column moves. */
function attachmentRow(parent: AttachmentParent, a: ResourceInput) {
  const columns = {
    project_id: parent.projectId,
    issue_id: parent.issueId ?? null,
    objective_id: parent.objectiveId ?? null,
    feedback_post_id: parent.feedbackPostId ?? null,
    comment_id: parent.commentId ?? null,
    created_by: parent.createdBy,
  };
  // A link weighs nothing and isn't a file: the MIME says "an URL",
  // which is what keeps the type-icon branch of the pill honest.
  if (isLinkResource(a)) {
    return {
      ...columns,
      kind: "link" as const,
      url: a.url,
      icon_data_url: a.icon_data_url ?? null,
      preview_data_url: a.preview_data_url ?? null,
      storage_path: null,
      page_id: null,
      file_name: a.file_name,
      mime_type: "text/uri-list",
      size_bytes: 0,
    };
  }
  // A page is neither: no bytes, no address — a foreign key, and a snapshot of
  // the title for whoever reads the row without the join (MIN-275).
  if (isPageResource(a)) {
    return {
      ...columns,
      kind: "page" as const,
      page_id: a.page_id,
      storage_path: null,
      url: null,
      file_name: a.file_name,
      mime_type: "application/vnd.minddy.page",
      size_bytes: 0,
    };
  }
  return {
    ...columns,
    kind: "file" as const,
    storage_path: a.storage_path,
    page_id: null,
    file_name: a.file_name,
    mime_type: a.mime_type,
    size_bytes: a.size_bytes,
  };
}

async function prepareAttachmentRow(parent: AttachmentParent, resource: ResourceInput,
  id: string, protect: boolean) {
  const row = { ...attachmentRow(parent, resource), id };
  if (!protect) return row;
  return {
    ...row,
    file_name: await encodeAttachmentValue("attachments", parent.projectId,
      id, "file_name", row.file_name),
    url: "url" in row && row.url
      ? await encodeAttachmentValue("attachments", parent.projectId,
        id, "url", row.url) : null,
    icon_data_url: "icon_data_url" in row && row.icon_data_url
      ? await encodeAttachmentValue("attachments", parent.projectId,
        id, "icon_data_url", row.icon_data_url) : null,
    preview_data_url: "preview_data_url" in row && row.preview_data_url
      ? await encodeAttachmentValue("attachments", parent.projectId,
        id, "preview_data_url", row.preview_data_url) : null,
  };
}

/**
 * A resource pointing at a page that isn't a live page of the parent's project
 * (MIN-275). Typed because the routes answer 400 on it — a client naming
 * someone else's page is a malformed request, not a server failure.
 */
export class ResourceScopeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ResourceScopeError";
  }
}

/**
 * The one place a page resource is checked against its project.
 *
 * `parseResourcesInput` is pure — it validates shapes, and can't ask the
 * database anything. So the check lives at the WRITE choke point instead, where
 * every writer passes: the resources routes, ticket and objective creation, the
 * MCP tool, Numo, the importer. A guard on each of those would be six guards,
 * and the seventh writer would be written without one.
 *
 * Trashed pages are refused too: citing a page nobody can open would produce a
 * resource that is inert from birth.
 */
async function assertPagesInProject(
  service: SupabaseClient,
  projectId: string,
  resources: ResourceInput[]
): Promise<void> {
  const ids = [...new Set(resources.filter(isPageResource).map((r) => r.page_id))];
  if (ids.length === 0) return;
  const { data, error } = await service
    .from("pages")
    .select("id")
    .eq("project_id", projectId)
    .is("deleted_at", null)
    .in("id", ids);
  if (error) throw new Error(`page resource check failed: ${error.message}`);
  const live = new Set((data ?? []).map((p) => (p as { id: string }).id));
  const missing = ids.filter((id) => !live.has(id));
  if (missing.length > 0) {
    throw new ResourceScopeError(
      `page not found in this project: ${missing.join(", ")}`
    );
  }
}

/**
 * WHO UPLOADED THE OBJECT (MIN-343, MIN-1106).
 *
 * `parseResourcesInput` only pins the path PREFIX (`projects/{id}/`): it says
 * which project the file lives in, never who it belongs to. A row naming a
 * colleague's file, or an image that a description cites by address only,
 * would let its creator destroy that object by deleting their own row.
 *
 * The uploader is recorded by the server at upload time
 * (`uploadPrivateAttachmentObject`, metadata `minddy_uploader`), because the
 * service role leaves `storage.objects.owner_id` empty; the
 * `attachment_object_owners` RPC returns either. Rules:
 * - an object uploaded by someone else is refused;
 * - an existing object with no recorded uploader (written before MIN-1106, or
 *   by a server path that records none, such as inline description images)
 *   is refused too: nothing proves it belongs to the actor;
 * - an absent object is accepted: a row naming nothing destroys nothing, and
 *   refusing it would drop legitimate records when Storage lags;
 * - a path the encryption backfill moved is judged by the object it now
 *   names, since removal follows the same alias (MIN-1106).
 */
async function assertUploadedByActor(
  service: SupabaseClient,
  createdBy: string | null,
  resources: ResourceInput[]
): Promise<void> {
  const paths = [
    ...new Set(
      resources
        .filter((r) => !isLinkResource(r) && !isPageResource(r))
        .map((r) => (r as { storage_path: string }).storage_path)
    ),
  ];
  if (paths.length === 0) return;

  const resolved = new Map(await Promise.all(paths.map(async (p) =>
    [p, await resolveAttachmentObjectPath(service, p)] as const)));
  const owners = await attachmentObjectOwners(service, [...new Set(resolved.values())]);
  const stolen = paths.filter((p) => {
    const target = resolved.get(p) ?? p;
    if (!owners.has(target)) return false;
    const owner = owners.get(target);
    return owner == null || owner !== createdBy;
  });
  if (stolen.length > 0) {
    throw new ResourceScopeError(
      `file uploaded by someone else: ${stolen.join(", ")}`
    );
  }
}

/** Existing objects of `paths` → their recorded uploader (null when unknown). */
async function attachmentObjectOwners(
  service: SupabaseClient,
  paths: string[]
): Promise<Map<string, string | null>> {
  const { data, error } = await service.rpc("attachment_object_owners", { paths });
  if (error) throw new Error(`resource owner check failed: ${error.message}`);
  const owners = new Map<string, string | null>();
  for (const row of (data ?? []) as { name: string; owner_id: string | null }[]) {
    owners.set(row.name, row.owner_id);
  }
  return owners;
}

/** Insert the rows for resources — files already uploaded to storage, links
    already resolved, pages cited by id (service client — callers have checked
    project access). The parent is an issue OR an objective OR a feedback post
    (exactly one — the attachments_parent_ck constraint). */
export async function insertAttachments(
  service: SupabaseClient,
  args: AttachmentParent & { resources: ResourceInput[]; idempotencyKey?: string }
): Promise<Attachment[]> {
  if (args.resources.length === 0) return [];
  await assertPagesInProject(service, args.projectId, args.resources);
  await assertUploadedByActor(service, args.createdBy, args.resources);
  const protect = await shouldEncryptAttachmentMetadata(service);
  // A composer names each resource before it is saved (MIN-742), so the text
  // written next to it can already mention it. A retry sends the same ids,
  // which keeps the upsert below idempotent.
  const rows = await Promise.all(args.resources.map((resource, index) =>
    prepareAttachmentRow(args, resource,
      resource.id ?? (args.idempotencyKey
        ? commentResourceId(args.idempotencyKey, index)
        : crypto.randomUUID()), protect)));
  const table = service.from("attachments");
  // Only explicit comment retries use deterministic IDs. A lost response can
  // then retry the atomic resource batch without duplicating successful rows.
  const insert = args.idempotencyKey
    ? table.upsert(rows, { onConflict: "id", ignoreDuplicates: true })
    : table.insert(rows);
  const { data, error } = await insert.select("*");
  if (error) throw new Error(`resources insert failed: ${error.message}`);
  return Promise.all((data ?? []).map((row) =>
    decodeAttachmentRow("attachments", row))) as Promise<Attachment[]>;
}

/**
 * Give one resource a new display name (MIN-742). The name goes through the
 * attachment codec like every other write, so a protected project stores it
 * encrypted. Callers have checked who may rename; a page resource is refused
 * here as well, because its name is the page's live title.
 *
 * Returns the decoded row, or `null` when no row matched.
 */
export async function renameAttachment(
  service: SupabaseClient,
  args: { id: string; projectId: string; fileName: string },
): Promise<Attachment | null> {
  const protect = await shouldEncryptAttachmentMetadata(service);
  const fileName = protect
    ? await encodeAttachmentValue("attachments", args.projectId, args.id,
      "file_name", args.fileName)
    : args.fileName;
  const { data, error } = await service
    .from("attachments")
    .update({ file_name: fileName })
    .eq("id", args.id)
    .eq("project_id", args.projectId)
    .neq("kind", "page")
    .select("*")
    .maybeSingle();
  if (error) throw new Error(`resource rename failed: ${error.message}`);
  return data ? await decodeAttachmentRow("attachments", data) as Attachment : null;
}

/** Stable per-comment slot IDs keep concurrent attachment retries idempotent. */
export function commentResourceId(commentId: string, index: number): string {
  const hex = createHash("sha256").update(`comment-resource:${commentId.toLowerCase()}:${index}`).digest("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

/**
 * Same insert, but for resources whose parents DIFFER — one link per imported
 * issue (`importIssuesIntoProject`). `insertAttachments` pins a single parent
 * for the whole call, so an import would have to call it once per ticket: 500
 * round-trips where the rest of that module holds one per BATCH. Here the
 * batching survives.
 */
export async function insertAttachmentsFor(
  service: SupabaseClient,
  entries: { parent: AttachmentParent; resource: ResourceInput }[]
): Promise<void> {
  if (entries.length === 0) return;
  // Same guard as insertAttachments, per project — an import batch can carry
  // several (the importer writes into one project at a time, but nothing in the
  // signature says so).
  const byProject = new Map<string, ResourceInput[]>();
  for (const e of entries) {
    const list = byProject.get(e.parent.projectId) ?? [];
    list.push(e.resource);
    byProject.set(e.parent.projectId, list);
  }
  for (const [projectId, resources] of byProject) {
    await assertPagesInProject(service, projectId, resources);
  }
  // Same guard as for the unit, grouped by uploader: the import only writes
  // links today, and this is exactly the kind of caller who would receive
  // files tomorrow without anyone thinking about custody.
  const byActor = new Map<string | null, ResourceInput[]>();
  for (const e of entries) {
    const list = byActor.get(e.parent.createdBy) ?? [];
    list.push(e.resource);
    byActor.set(e.parent.createdBy, list);
  }
  for (const [createdBy, resources] of byActor) {
    await assertUploadedByActor(service, createdBy, resources);
  }
  const protect = await shouldEncryptAttachmentMetadata(service);
  const rows = await Promise.all(entries.map((entry) =>
    prepareAttachmentRow(entry.parent, entry.resource,
      crypto.randomUUID(), protect)));
  const { error } = await service
    .from("attachments")
    .insert(rows);
  if (error) throw new Error(`resources insert failed: ${error.message}`);
}

/**
 * Reads the MIME type that Storage will send with the object. The database row
 * contains the client's declared value, while direct browser uploads can set a
 * different object header. An unavailable type fails closed to attachment mode.
 */
async function storedContentType(
  service: SupabaseClient,
  storagePath: string
): Promise<string> {
  try {
    const { data } = await service.storage.from("attachments").info(storagePath);
    return data?.contentType ?? "";
  } catch {
    return "";
  }
}

/**
 * Short-lived signed URL on the private bucket (service role bypasses the
 * absence of a storage select policy). Null when the object is missing.
 *
 * This is the single boundary that turns a private object into a URL (MIN-340).
 * Inline mode is allowed only for {@link isInlineSafeMimeType}; every other
 * type receives an attachment disposition. Callers may pass a trusted, sniffed
 * `mimeType` to avoid a Storage `info()` round trip.
 */
export async function signedAttachmentUrl(
  service: SupabaseClient,
  storagePath: string,
  {
    download = false,
    expiresIn = 600,
    mimeType,
  }: {
    download?: string | boolean;
    expiresIn?: number;
    /** Trusted type when the caller already has one, as described above. */
    mimeType?: string | null;
  } = {}
): Promise<string | null> {
  if (await protectAttachmentObjectWrites(service)) {
    const disposition = download ? "1" : "0";
    const token = await signAttachmentRead(storagePath, expiresIn, disposition);
    const url = new URL("/api/attachments/file", SITE_URL);
    url.searchParams.set("path", storagePath);
    url.searchParams.set("expires", String(token.expires));
    url.searchParams.set("version", String(token.version));
    url.searchParams.set("sig", token.sig);
    if (download) url.searchParams.set("download", "1");
    return url.toString();
  }
  let disposition: string | boolean = download;
  if (!disposition) {
    const type = mimeType ?? (await storedContentType(service, storagePath));
    if (!isInlineSafeMimeType(type)) disposition = true;
  }

  const { data, error } = await service.storage
    .from("attachments")
    .createSignedUrl(storagePath, expiresIn, disposition ? { download: disposition } : undefined);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}

/** Fetch an attachment's bytes from the private bucket (service role bypasses
    the absence of a storage select policy). Null when the object is missing. */
export async function downloadAttachment(
  service: SupabaseClient,
  storagePath: string
): Promise<Buffer | null> {
  const resolved = await resolveAttachmentObjectPath(service, storagePath);
  const { data, error } = await service.storage
    .from("attachments")
    .download(resolved);
  if (error || !data) return null;
  const bytes = Buffer.from(await data.arrayBuffer());
  if (isEncryptedAttachmentObject(bytes)) return decodeAttachmentObject(resolved, bytes);
  const marked = await service.from("attachment_object_encrypted")
    .select("path").eq("path", resolved).maybeSingle();
  if (marked.error && !["42P01", "PGRST205"].includes(marked.error.code)) {
    throw new Error("Unable to verify attachment object protection state");
  }
  if (marked.data) throw new Error("Protected attachment object is not encrypted");
  return bytes;
}

/**
 * The paths of a batch that NO MORE lines name (MIN-343) — the only ones from which
 * the bytes can leave.
 *
 * The same object can be cited by two lines: two tables reference it
 * (`attachments`, `page_files`), and nothing prevents two rows in the same table
 * from naming the same path. Deleting one line was then enough to take away
 * the object of the others — the surviving line became a dead attachment, and
 * in the case which opened this ticket it was a colleague's file.
 *
 * Called at the bottleneck below, therefore valid for the eight places which do the
 * household, and not only for the one where we saw the defect. The expected order is
 * the one that everyone already respects: the LINE first, the bytes then.
 */
async function unreferencedPaths(
  service: SupabaseClient,
  paths: string[]
): Promise<string[]> {
  const held = new Set<string>();
  // In installments: an emptying of the trash or a retention purge brings some
  // hundreds, and an unlimited `in` clause ends up overtaking the URL.
  const CHUNK = 100;
  for (let i = 0; i < paths.length; i += CHUNK) {
    const slice = paths.slice(i, i + CHUNK);
    // Both tables are read together; each result only adds to `held`.
    const reads = await Promise.all((["attachments", "page_files"] as const)
      .map(async (table) => ({ table, ...await service
        .from(table)
        .select("storage_path")
        .in("storage_path", slice) })));
    for (const { table, data, error } of reads) {
      if (error) {
        // We no longer know who references what: we do not delete anything from this
        // slice. An orphan costs bytes, too much deletion costs
        // someone's file.
        console.error(`[attachments] reference check failed (${table}):`, error.message);
        slice.forEach((p) => held.add(p));
        continue;
      }
      for (const row of (data ?? []) as { storage_path: string | null }[]) {
        if (row.storage_path) held.add(row.storage_path);
      }
    }
  }
  return paths.filter((p) => !held.has(p));
}

/** Forget aliases before their registry parents, only after Storage deletion succeeds. */
async function forgetRemovedAttachmentObjects(
  service: SupabaseClient,
  paths: string[],
): Promise<void> {
  for (let i = 0; i < paths.length; i += 100) {
    const chunk = paths.slice(i, i + 100);
    const aliases = await service.from("attachment_object_aliases")
      .delete().in("new_path", chunk);
    if (aliases.error) throw new Error("Unable to remove retired attachment aliases");
    const registry = await service.from("attachment_object_encrypted")
      .delete().in("path", chunk);
    if (registry.error) throw new Error("Unable to unregister retired attachment objects");
    // The library index (MIN-1044). Best effort: its reader already skips an
    // object that is gone, so a line left behind shows nothing.
    const references = await service.from("file_references")
      .delete().in("storage_path", chunk);
    if (references.error) console.error("[attachments] file_reference_cleanup_failed");
  }
}

/**
 * Best-effort storage cleanup — a failure must never fail the business write
 * (the leftover is an orphan object, same class as an abandoned upload).
 *
 * ONLY removes objects that are no longer named in any line ({@link unreferencedPaths}).
 *
 * Empty paths are discarded HERE, at the bottleneck, because a single null poisons
 * the ENTIRE BATCH: `storage.remove()` posts `{ prefixes: [...] }` and the service
 * refuses the entire query if an element is not a string — so no more nothing
 * is erased, silently (the error is only logged). Since MIN-184
 * a resource can be a LINK, without an object in the bucket: the `storage_path`
 * null has become an ordinary value, and each caller that picks up paths
 * must already filter it. This guardrail is the second belt, for those who
 * forget it.
 */
export async function removeStorageObjects(
  service: SupabaseClient,
  paths: (string | null | undefined)[]
): Promise<void> {
  const supplied = [
    ...new Set(paths.filter((p): p is string => typeof p === "string" && p !== "")),
  ];
  const cleaned = [...new Set(await Promise.all(supplied.map((path) =>
    resolveAttachmentObjectPath(service, path))))];
  if (cleaned.length === 0) return;
  const orphans = await unreferencedPaths(service, cleaned);
  if (orphans.length === 0) return;
  try {
    const { error } = await service.storage.from("attachments").remove(orphans);
    if (error) {
      console.error("[attachments] storage_cleanup_failed");
      return;
    }
    await forgetRemovedAttachmentObjects(service, orphans);
  } catch {
    console.error("[attachments] storage_cleanup_failed");
  }
}

/**
 * Remove pre-uploaded file objects whose resource rows could not be retained.
 *
 * The descriptors come from the client, so only objects that `actorId`
 * uploaded are removed (MIN-1106): a failed request that names a colleague's
 * file, or an image a description cites by address only, must not destroy it.
 * Objects left behind are swept at night once nothing cites them.
 */
export async function removeUnretainedResources(
  service: SupabaseClient,
  resources: ResourceInput[],
  actorId: string | null,
): Promise<void> {
  if (!actorId) return;
  const paths = [...new Set(resources.flatMap((resource) =>
    isLinkResource(resource) || isPageResource(resource) || !resource.storage_path
      ? []
      : [resource.storage_path]))];
  if (paths.length === 0) return;
  let owners: Map<string, string | null>;
  try {
    owners = await attachmentObjectOwners(service, paths);
  } catch {
    console.error("[attachments] unretained_owner_check_failed");
    return;
  }
  await removeStorageObjects(service, paths.filter((p) => owners.get(p) === actorId));
}

/** The grace period for an orphaned object in the `attachments` bucket (MIN-348).
 Aligned with that of page files (ORPHAN_PAGE_FILE_DAYS): this is the same
 kind of accident — a successful send and a line that never came — and two different deadlines for a same phenomenon would be two
 things to remember instead of one. */
export const ORPHAN_ATTACHMENT_DAYS = 7;

/** Which candidate ids a document still cites; see `lib/server/upload-citations.ts`. */
export type CitedUploadsFinder = (
  service: SupabaseClient,
  ids: Iterable<string>,
  chatOwners: Iterable<string>
) => Promise<Set<string>>;

/**
 * Objects in the bucket that are no longer designated by any line, after the timeout.
 *
 * Uploading an attachment stores the bytes before the resource is saved.
 * Everything that happens
 * in between — a composer closed, a tab lost, a creation canceled —
 * leaves the object alone in the bucket. Nobody showed it anymore, nobody counted it, and nothing deleted it.
 * The `chat/` family follows the same rule (MIN-792): Numo attachments and
 * notebook images whose conversation or text is gone.
 *
 * Sorting is in SQL (`orphan_attachment_objects`): the object table lives in
 * the `storage` schema, which PostgREST does not expose, and "this path is cited
 * nowhere” is exactly what an anti-join can do and we can't.
 *
 * A row is not the only reference, though (MIN-792): editors write images
 * into descriptions, plans, the notebook and pages by address, and that
 * address travels with the text. Before deleting, every such text is read
 * ({@link CitedUploadsFinder}); a candidate it still cites stays, and is
 * recorded so the next nights move on to other candidates. An object whose
 * name does not end with an opaque id cannot be matched in text, so it stays
 * too. A failed read throws: nothing is deleted that night.
 *
 * Bounded batch like other nightly sweep purges; the next day resumes
 * the rest. Also retries retirement of metadata whose bytes are already gone.
 * Returns the number of retired object paths.
 */
export async function sweepOrphanAttachments(
  service: SupabaseClient,
  before: string,
  limit = 500,
  { findCited = findCitedUploads, now = new Date() }:
    { findCited?: CitedUploadsFinder; now?: Date } = {}
): Promise<number> {
  const { data, error } = await service.rpc("orphan_attachment_objects", {
    p_before: before,
    p_limit: limit,
  });
  if (error) throw new Error(error.message);

  const candidates = ((data ?? []) as { name: string }[]).map((row) => row.name);
  if (candidates.length === 0) return 0;

  const ids = new Map<string, string>();
  const owners = new Set<string>();
  for (const path of candidates) {
    const id = uploadObjectId(path);
    if (id) ids.set(path, id);
    const [family, owner] = path.split("/");
    if (family === "chat" && owner) owners.add(owner);
  }
  const cited = await findCited(service, new Set(ids.values()), owners);
  // A staged part (`chat/<user>/uploads/<upload>/<index>`) is never cited by
  // address: older than the sweep's delay, its upload was abandoned. Kept as
  // "uncitable", they used to stay forever and fill every night's batch.
  const stagedPart = /^chat\/[0-9a-f-]{36}\/uploads\/[0-9a-f-]{36}\/\d+$/;
  const isKept = (path: string) => {
    if (stagedPart.test(path)) return false;
    const id = ids.get(path);
    return !id || cited.has(id);
  };
  await recordCitedUploads(service, candidates.filter(isKept), now);
  const paths = candidates.filter((path) => !isKept(path));
  if (paths.length === 0) return 0;

  // The RPC already checked both reference tables; do not repeat those reads.
  let removed = 0;
  for (let i = 0; i < paths.length; i += 100) {
    const chunk = paths.slice(i, i + 100);
    const { error: removeError } = await service.storage
      .from("attachments")
      .remove(chunk);
    if (removeError) {
      console.error("[attachments] orphan_sweep_failed");
      break;
    }
    await forgetRemovedAttachmentObjects(service, chunk);
    removed += chunk.length;
  }
  return removed;
}
