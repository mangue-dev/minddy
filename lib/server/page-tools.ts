import "server-only";

import type { JSONContent } from "@tiptap/core";
import {
  createPage,
  editPageBodyLive,
  getPage,
  listPages,
  searchProjectPages,
  updatePage,
  type PageErrorKey,
} from "@/lib/server/pages";
import {
  bodyFromMarkdownServer,
  markdownToPageServer,
  pageBodyToMarkdownServer,
  reconcileBodyBlocksServer,
} from "@/lib/server/pages-projection";
import { editTextPassages, type TextPassageEdit } from "@/lib/server/text-edit";
import { restoreStoredMentions } from "@/lib/mention-link";
import {
  pageBacklinks,
  type BacklinkQueryable,
  type PageBacklink,
} from "@/lib/server/page-backlinks";
import { accessibleProjectIds, getProjectAccess } from "@/lib/server/project-access";
import {
  addPageComment,
  resolvePageThread,
  openPageThreadsForAgent,
  type PageThreadAuthor,
} from "@/lib/server/page-comments";
import { resolveApiKeyActors } from "@/lib/server/api-key-actors";
import { pageBlockTexts } from "@/lib/pages-mentions";
import { fetchAuthUsersById, toNamed } from "@/lib/server/auth-users";
import { getServiceClient } from "@/lib/supabase-service";
import { displayName } from "@/lib/display-name";
import { SITE_NAME } from "@/lib/site";
import { convertPageDatabase, updatePageDatabase } from "@/lib/server/page-databases";
import type { DatabaseConversionPreview } from "@/lib/page-database-conversion";
import { databasePropertyValue, type DatabaseProperty, type DatabaseValues } from "@/lib/page-databases";

/** Stands for an "updated by" column when reading an entry's last author. */
const UPDATED_BY: DatabaseProperty = { id: "", name: "", type: "updated_by" };
import type { Page, PageWriteKind } from "@/lib/pages";
import { HUGEICONS_PAGE_ICON_PREFIX } from "@/lib/page-icon";
import { PAGE_ICON_CATEGORIES, isPageIconName } from "@/lib/page-icon-catalog";
import { pageIconFromSite, pageIconFromWebp } from "@/lib/server/page-icon-upload";
import { locateDocumentImage, readDocumentImage, resolveDocumentImage } from "@/lib/server/document-images";
import { compressIconFile } from "@/lib/server/project-icon";
import { pageFileUrl } from "@/lib/page-files";

/**
 * THE GESTURES of an agent on the pages (MIN-273), only once.
 *
 * Six originally, seven since MIN-276: search. This is the one that was missing the
 * more — the tree says what exists, not what speaks of what.
 *
 * Three surfaces serve them — the MCP server (`minddy_*_page`), the Numo
 * chat (`*_page`) and the code agent —, and it is precisely why the logic does not live
 * in any of the three: an agent who reads a page in the chat and corrects it
 * from the MCP must see the SAME document, refused in the same way. The
 * adapters therefore only translate the arguments and error codes.
 *
 * Two rules hold the entire module:
 *
 * 1. **the agent only sees markdown.** The JSON ProseMirror does not output never
 * from here: the projection (`lib/server/pages-projection.ts`) translates it in both ways, and that's what makes MIN-269 a strict dependency and
 * not a convenience.
 * 2. **writing goes through the same core as the UI** (`lib/server/pages.ts`):
 * same access guard, same cycle guard, same `version` counter. A
 * parallel path would have its own holes.
 * 3. **all writing here is signed `kind: "agent"`** (MIN-277). It's the
 * only place in the repository that knows: the `actorId` that arrives is that of a
 * human account — the bearer of the MCP key, the Numo user, the
 * owner of the project —, and letting him sign alone would display "modified
 * by Clément" on a page that Clément did not write. The gesture is
 * automated, so it has the name minddy, in the header as in
 * the history.
 *
 * Which is NOT exposed, and it is a decision: the trash. An agent who
 * deletes pages is an unrequited risk, and deleting remains a human gesture — the UI does it very well.
 */

/* ─── Results ─────────────────────────────── ─────────────────────────────── */

export type PageToolCode =
  | "invalid_params"
  | "project_not_found"
  | "page_not_found"
  | "parent_not_found"
  | "page_cycle"
  | "page_stale"
  | "page_not_empty"
  | "page_too_large"
  | "text_not_found"
  | "text_ambiguous"
  | "forbidden"
  | "database_error";

export type PageToolResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: PageToolCode; message: string };

const CODES: Record<PageErrorKey, PageToolCode> = {
  projectNotFound: "project_not_found",
  pageNotFound: "page_not_found",
  pageVersionNotFound: "page_not_found",
  pageParentNotFound: "parent_not_found",
  pageCycle: "page_cycle",
  pageStale: "page_stale",
  pageNotEmpty: "page_not_empty",
  pageTooLarge: "page_too_large",
  pageTooDeep: "page_too_large",
  pageContentRefused: "invalid_params",
  noFieldsToUpdate: "invalid_params",
  pageDatabaseInvalid: "invalid_params",
  pageDatabaseMove: "invalid_params",
  pageDatabaseRestoreParent: "invalid_params",
  pageDatabaseStale: "page_stale",
  readOnlyProject: "forbidden",
  shareForbidden: "forbidden",
  databaseError: "database_error",
};

/** Kernel refusals, said in English and in stable codes — like the rest of
 the agent surface (see lib/server/mcp/tool-helpers.ts). */
const MESSAGES: Record<PageErrorKey, string> = {
  projectNotFound: "Project not found or not accessible.",
  pageNotFound: "Page not found in this project.",
  pageVersionNotFound: "That version of the page no longer exists.",
  pageParentNotFound:
    "The parent page does not exist in this project (or is in the trash).",
  pageCycle: "Refused: that move would put the page under one of its own subpages.",
  pageStale:
    "The page was written by someone else since you read it. Read it again and " +
    "re-apply your change on the current text.",
  pageNotEmpty:
    "Refused: that page is no longer empty. Only a page created and left blank " +
    "can be discarded; move a written page to the trash instead.",
  pageTooLarge: "The page body is too large; split it into subpages.",
  pageTooDeep:
    "The page body nests blocks too deeply; flatten it or split it into subpages.",
  pageContentRefused:
    "The page body carries a block minddy does not know, or a link whose " +
    "protocol it refuses (only http, https and mailto are stored).",
  noFieldsToUpdate: "Nothing to update: pass a title, an icon or a markdown body.",
  pageDatabaseInvalid: "Invalid database property or value.",
  pageDatabaseMove: "This page cannot move into another database with its current properties.",
  pageDatabaseRestoreParent: "Restore the parent database before restoring this entry.",
  pageDatabaseStale: "This property changed. Read its current value and retry.",
  readOnlyProject: "Refused: you can only read this project.",
  // Agents act as members: only the guest of a share link meets this refusal.
  shareForbidden: "Refused: a share link does not allow this.",
  databaseError: "Database error.",
};

function refuse<T>(errorKey: PageErrorKey): PageToolResult<T> {
  return { ok: false, code: CODES[errorKey], message: MESSAGES[errorKey] };
}

/**
 * The markdown limit accepted in INPUT. The kernel already bounds the stored JSON
 * (1 MB), but it does it AFTER projection: refusing early avoids mounting a
 * editor on a document that will not be written, and returns a message that talks about this
 * that the agent sent rather than its translation.
 */
export const MAX_PAGE_MARKDOWN = 400_000;

/* ─── Ce que l'agent lit ───────────────────────────────────────────────────── */

/** A page in the tree, without its body. */
export interface PageTreeEntry {
  page_id: string;
  title: string;
  icon: string | null;
  /** `null` = page racine. L'arbre se reconstruit chez l'appelant. */
  parent_page_id: string | null;
  updated_at: string;
  database_schema?: DatabaseProperty[] | null;
  database_revision?: number;
  database_title_name?: string | null;
  property_values?: DatabaseValues;
  created_at?: string;
}

/** A page read in its entirety: its header, its body in markdown, its children. */
export interface PageRead extends PageTreeEntry {
  /**
 * WHO wrote last (MIN-277), and what nature was the gesture.
 *
 * An agent who rereads a page must know if a human has passed through it since his
 * last turn: it's the difference between "I'm resuming my text" and "I
 * I'm about to crush someone's." The name follows the identity rule —
 * “minddy” when the last write came from an agent, regardless of the
 * account that allowed it.
 */
  last_edited_by: string;
  last_edited_kind: PageWriteKind;
  /**
   * Whether the page IS a database (MIN-738), stated rather than inferred.
   *
   * A database without columns yet carries an empty `database_schema` and
   * revision 0: an agent reading that empty array as "not a database" created
   * a second database next to the one the user had open.
   */
  is_database: boolean;
  /** The body ALONE, in markdown (the title and icon are above). */
  markdown: string;
  /** The body writing counter — to be ironed to write without overwriting. */
  version: number;
  /** DIRECT subpages, to go down the tree without a second call. */
  subpages: Array<{
    page_id: string;
    title: string;
    icon: string | null;
    property_values?: DatabaseValues;
    created_at?: string;
    /** What the read-only metadata columns of a database show for an entry. */
    updated_at?: string;
    created_by?: string | null;
    updated_by?: string | null;
  }>;
  /**
 * WHICH relies on this page (MIN-279) — tickets, objectives and other pages,
 * by the resource as well as by the mention.
 *
 * This is what an agent who opens a spec misses the most: without that, "what
 * does we break by changing this decision? » is answered by searching the entire
 * project, or is not answered. The link went one way.
 */
  backlinks: PageBacklink[];
  /**
 * The open threads of the page (MIN-282); resolved ones are left out.
 *
 * This is often where the real constraint is: a spec says what has been
 * decided, its comments say what is contested and has not yet been
 * rewritten. An agent who rewrites a page without having read them decides without knowing a debate in progress.
 */
  threads: PageThreadForAgent[];
}

/** A thread, as an agent reads it: what he is talking about, and what was said there. */
export interface PageThreadForAgent {
  /** The address of the thread, to return to `parent_comment_id` to respond DEDANS
 rather than opening a second one next to it. */
  thread_id: string;
  /** The commented extract, frozen at the time of the comment. Null = on the page. */
  quote: string | null;
  /** The anchor, to return to `minddy_add_page_comment` to respond to the same
 location. Null = a comment on the entire page. */
  block_id: string | null;
  messages: { author: string; body: string; at: string }[];
}

/** The writing, as an agent rereads it: enough to confirm, not the document. */
export interface PageWritten extends PageTreeEntry {
  version: number;
  /** Body length in markdown, after writing. */
  markdown_length: number;
  /** Part of a targeted edit was dropped over a collaborator's change (MIN-688). */
  partial?: true;
  note?: string;
}

function entry(page: {
  id: string;
  title: string;
  icon: string | null;
  parent_id: string | null;
  updated_at: string;
  database_schema?: DatabaseProperty[] | null;
  database_revision?: number;
  database_title_name?: string | null;
  property_values?: DatabaseValues;
  created_at?: string;
}): PageTreeEntry {
  return {
    page_id: page.id,
    title: page.title,
    icon: page.icon,
    parent_page_id: page.parent_id ?? null,
    updated_at: page.updated_at,
    database_schema: page.database_schema,
    database_revision: page.database_revision,
    database_title_name: page.database_title_name,
    property_values: page.property_values,
    created_at: page.created_at,
  };
}

/* ─── Lecture ──────────────────────────────────────────────────────────────── */

/** The project's page tree, flat, without bodies. */
export async function listPagesForAgent({
  projectId,
  actorId,
}: {
  projectId: string;
  actorId: string;
}): Promise<PageToolResult<{ pages: PageTreeEntry[] }>> {
  const result = await listPages(projectId, actorId);
  if (!result.ok) return refuse(result.errorKey);
  return { ok: true, data: { pages: result.pages.map(entry) } };
}

/** A markdown page, header and direct subpages included. */
export async function readPageForAgent({
  pageId,
  projectId,
  actorId,
  withBacklinks = true,
}: {
  pageId: string;
  /** The expected project: a page from ANOTHER accessible project does not respond here. */
  projectId?: string;
  actorId: string;
  /** Cut off by INTERNAL READS (adding a block, rewriting a passage): they only want the markdown and the version, and paying for trackback requests on each edit would be paying for a list that no one reads. */
  withBacklinks?: boolean;
}): Promise<PageToolResult<PageRead>> {
  const result = await getPage(pageId, actorId);
  if (!result.ok) return refuse(result.errorKey);
  const page = result.page;
  if (projectId && page.project_id !== projectId) return refuse("pageNotFound");

  // The KEY to the project, so ticket trackbacks read “MIN-42”
  // and not in UUID — it is in this form that the agent will pass them on to others
  // tools. SERVICE client for the reading itself: the access guard comes
  // to be made by `getPage`, and RLS does not apply here.
  // The WIRES (MIN-282), under the same care as the trackbacks: both
  // answer “what does this text commit to?” ”, and internal readings
  // (add a block, correct a passage) don't want any.
  const related = withBacklinks
    ? Promise.all([
        getProjectAccess(actorId, page.project_id).then((projectAccess) => pageBacklinks(
          getServiceClient() as unknown as BacklinkQueryable,
          {
            pageId: page.id,
            projectId: page.project_id,
            projectKey: (projectAccess?.project.key as string | undefined) ?? "",
            // The service client ignores RLS: a source from a project the
            // actor cannot open stays out (MIN-1041).
            readableProjects: (projectIds) => accessibleProjectIds(actorId, projectIds),
          }
        )),
        readThreads(page.id, actorId),
      ])
    : Promise.resolve([[], []] as [PageBacklink[], PageThreadForAgent[]]);

  // The children come from the project LIST: one more request, but it
  // is already indexed and without a body, and it saves the agent from a second call
  // just to know if the page has descendants.
  const [markdown, siblings, [backlinks, threads], lastEditedBy] = await Promise.all([
    pageBodyToMarkdownServer((page.content as JSONContent | null) ?? null),
    listPages(page.project_id, actorId),
    related,
    lastWriterName(page),
  ]);
  const subpages = siblings.ok
    ? siblings.pages
        .filter((p) => p.parent_id === page.id)
        .map((p) => ({
          page_id: p.id,
          title: p.title,
          icon: p.icon,
          ...(page.database_schema != null
            ? {
                property_values: p.property_values ?? {},
                created_at: p.created_at,
                updated_at: p.updated_at,
                created_by: p.created_by,
                // "minddy" when an agent made the last edit (identity rule).
                updated_by: databasePropertyValue(p, UPDATED_BY) as string | null,
              }
            : {}),
        }))
    : [];

  return {
    ok: true,
    data: {
      ...entry(page),
      last_edited_by: lastEditedBy,
      last_edited_kind: page.updated_kind ?? "human",
      is_database: page.database_schema != null,
      markdown,
      version: page.version,
      subpages,
      backlinks,
      threads,
    },
  };
}

/**
 * The threads of a page, authors NAMED.
 *
 * The names come out of the accounts, like everywhere else — never the raw email
 * (lib/display-name.ts) —, and an agent's writing is named after the agent
 * (Numo, or the key's agent): the rule of identity is valid for what an agent
 * reads as well as for what a human reads.
 */
async function readThreads(pageId: string, actorId: string): Promise<PageThreadForAgent[]> {
  const service = getServiceClient();
  const raw = await openPageThreadsForAgent(service, pageId, actorId);
  const authors = raw.flatMap((thread) => thread.messages.map((m) => m.author));
  const userIds = [
    ...new Set(authors.map((a) => a.authorId).filter((id): id is string => !!id)),
  ];
  const [users, keyActors] = await Promise.all([
    userIds.length ? fetchAuthUsersById(service, userIds) : Promise.resolve(new Map()),
    resolveApiKeyActors(authors.map((a) => a.apiKeyId)),
  ]);
  // Same attribution as the comments of an issue (lib/server/issue-reads.ts):
  // Numo's replies are Numo's, a key's are its agent's, never the account's.
  // Without it, an agent rereading a thread takes its own reply for the user's.
  const name = (author: PageThreadAuthor) => {
    if (author.viaAssistant) return "Numo";
    if (author.apiKeyId) return `${keyActors.get(author.apiKeyId)?.name ?? "Agent"} (mcp)`;
    const user = author.authorId ? users.get(author.authorId) : undefined;
    return user ? displayName(toNamed(user), "") || SITE_NAME : SITE_NAME;
  };
  return raw.map((thread) => ({
    ...thread,
    messages: thread.messages.map((m) => ({ ...m, author: name(m.author) })),
  }));
}

/** Refusals from the comments core, translated into the vocabulary of page tools
 (stable codes, messages in English). */
const COMMENT_REFUSALS: Record<
  "commentEmpty" | "pageNotFound" | "commentNotFound" | "commentNotAllowed" | "databaseError",
  { ok: false; code: PageToolCode; message: string }
> = {
  commentNotAllowed: {
    ok: false,
    code: "forbidden",
    message: "Refused: you cannot comment in this project.",
  },
  commentEmpty: {
    ok: false,
    code: "invalid_params",
    message: "A comment cannot be empty.",
  },
  pageNotFound: {
    ok: false,
    code: "page_not_found",
    message: MESSAGES.pageNotFound,
  },
  commentNotFound: {
    ok: false,
    code: "invalid_params",
    message:
      "That comment is not on this page — pass a thread_id from the threads " +
      "the page read returned.",
  },
  databaseError: {
    ok: false,
    code: "database_error",
    message: MESSAGES.databaseError,
  },
};

/**
 * COMMENT on a page, or one of its blocks, as an agent (MIN-282).
 *
 * The only gesture of writing pages which does not touch the document: respond to
 * an objection, raise one, say why we did not do what was done
 *asked. Without it, an agent read questions without being able to answer them.
 *
 * The anchor is the `block_id` of a thread already read (`threads`): an agent does not
 * create an anchor, it takes one — the block ids are not in the
 * markdown it reads, and an invented anchor would make a detached thread at the second
 * where it is written.
 */
export async function addPageCommentForAgent({
  pageId,
  projectId,
  actorId,
  body,
  blockId,
  parentCommentId,
  viaAssistant = false,
  mcpKeyId = null,
}: {
  pageId: string;
  projectId?: string;
  actorId: string;
  body: string;
  blockId?: string | null;
  parentCommentId?: string | null;
  viaAssistant?: boolean;
  mcpKeyId?: string | null;
}): Promise<PageToolResult<{ page_id: string; comment_id: string }>> {
  // The page first: access control and custody of “this project” are the
  // same as for a reading, and they must be — a comment on a
  // page invisible en apprendrait l'existence.
  const found = await getPage(pageId, actorId);
  if (!found.ok) return refuse(found.errorKey);
  if (projectId && found.page.project_id !== projectId) return refuse("pageNotFound");

  // The extract: we RE-READ it in the document rather than asking it to
  // the agent. A dictated extract would be a quote that he could have reformulated,
  // displayed to the human as the text of its page.
  const quote = blockId
    ? (pageBlockTexts((found.page.content as JSONContent | null) ?? null).find(
        (block) => block.blockId === blockId
      )?.text ?? null)
    : null;

  const result = await addPageComment({
    pageId,
    actorId,
    body,
    blockId: blockId ?? null,
    quote,
    parentId: parentCommentId ?? null,
    viaAssistant,
    mcpKeyId,
  });
  if (!result.ok) return COMMENT_REFUSALS[result.errorKey];
  return {
    ok: true,
    data: { page_id: pageId, comment_id: result.comment.id as string },
  };
}

/**
 * RESOLVE a thread of a page, or reopen it, as an agent (MIN-1002).
 *
 * The same gesture as the Resolve button beside a thread, under the same
 * right: whoever can comment can settle a discussion. A resolved thread
 * leaves the page and the threads an agent reads; it stays in the page's
 * activity, where a person reopens it.
 */
export async function resolvePageThreadForAgent({
  pageId,
  projectId,
  actorId,
  threadId,
  resolved,
}: {
  pageId: string;
  projectId?: string;
  actorId: string;
  threadId: string;
  resolved: boolean;
}): Promise<PageToolResult<{ page_id: string; thread_id: string; resolved: boolean }>> {
  // The page first, as for a comment: a refusal must not reveal a page the
  // caller cannot read.
  const found = await getPage(pageId, actorId);
  if (!found.ok) return refuse(found.errorKey);
  if (projectId && found.page.project_id !== projectId) return refuse("pageNotFound");

  const result = await resolvePageThread({ pageId, commentId: threadId, actorId, resolved });
  if (!result.ok) return COMMENT_REFUSALS[result.errorKey];
  return {
    ok: true,
    data: { page_id: pageId, thread_id: result.comment.id as string, resolved },
  };
}

/**
 * The name of the last author, as required by minddy's identity rule.
 *
 * An agent write carries the id of the account that authorized it; we don't read it
 * — returning it would make it appear as his, in the eyes of the next agent, a
 * text that no one wrote.
 */
async function lastWriterName(page: Page): Promise<string> {
  if (page.updated_kind === "agent") return SITE_NAME;
  const id = page.updated_by ?? page.created_by;
  if (!id) return "";
  const users = await fetchAuthUsersById(getServiceClient(), [id]);
  const user = users.get(id);
  return user ? displayName(toNamed(user), "") : "";
}

/** A page found: enough to decide which one to open, without opening it. */
export interface PageSearchResult {
  page_id: string;
  title: string;
  icon: string | null;
  /** The path of ancestors, from the highest to the direct parent — “Specs › API”.
 Two “Notes” pages in a wiki, it is the path that distinguishes them. */
  path: string[];
  /** The passage of the body that responded. Empty when only the title responded. */
  excerpt: string;
  updated_at: string;
}

/**
 * Search the wiki, title AND content (MIN-276).
 *
 * This is the tool that an agent lacked the most: without it, "where was it written
 * the decision on X" can be answered by reading the entire wiki, or not answered not.
 * The tree (`list_pages`) says what exists, not what speaks of what.
 *
 * The ancestor path is reconstructed here, from the flat list that the
 * kernel already renders — one more request, without a body, versus a round trip by
 * agent side page.
 */
export async function searchPagesForAgent({
  projectId,
  actorId,
  query,
  limit,
}: {
  projectId: string;
  actorId: string;
  query: string;
  limit?: number;
}): Promise<PageToolResult<{ query: string; pages: PageSearchResult[] }>> {
  if (!query.trim()) {
    return {
      ok: false,
      code: "invalid_params",
      message: "query must carry the words to look for.",
    };
  }

  const found = await searchProjectPages({ projectId, actorId, query, limit });
  if (!found.ok) return refuse(found.errorKey);
  if (found.hits.length === 0) {
    return { ok: true, data: { query, pages: [] } };
  }

  const all = await listPages(projectId, actorId);
  const byId = new Map(
    (all.ok ? all.pages : []).map((page) => [page.id, page] as const)
  );
  const pathOf = (parentId: string | null): string[] => {
    const path: string[] = [];
    let cursor = parentId;
    // A safeguard is better than trust: the depth is unlimited,
    // and a loop in the data would run this loop endlessly.
    while (cursor && path.length < 20) {
      const parent = byId.get(cursor);
      if (!parent) break;
      path.unshift(parent.title || "(untitled)");
      cursor = parent.parent_id ?? null;
    }
    return path;
  };

  return {
    ok: true,
    data: {
      query,
      pages: found.hits.map((hit) => ({
        page_id: hit.id,
        title: hit.title,
        icon: hit.icon,
        path: pathOf(hit.parent_id),
        excerpt: hit.excerpt,
        updated_at: hit.updated_at,
      })),
    },
  };
}

/* ─── Writing ─────────────────────────────── ──────────────────────────────── */

/**
 * The body, read from the agent's markdown.
 *
 * `consumeHead` decides the fate of a `# ` at the head: CONSUMED as title (and its
 * emoji as icon), or kept as content. This is the delicate point of all
 * this module, and it is only seen on the second round trip.
 *
 * At CREATION without title, consuming is the service provided: Numo writes an entire page
 * in one go, header included, as does `markdownToPage`
 * (MIN-269). The `title` field is required on the tool side (a small model does not fill in
 * an optional field), so "I don't have a separate title" is written as
 * necessarily `""` — hence the empty title being treated as absent.
 *
 * UPDATE, never. A level 1 title block is a perfectly legitimate
 * page block: `minddy_get_page` therefore renders bodies that BEGIN
 * with `# `, and returning them as is to `minddy_update_page` would bring up
 * this first line in the page title — a document which loses its
 * first title each time it is written, without anything saying so. On a page that
 * exists, a body is a body.
 */
async function readBody(
  markdown: string,
  { consumeHead }: { consumeHead: boolean }
): Promise<
  | { ok: true; content: JSONContent | null; title?: string; icon?: string | null }
  | { ok: false; code: PageToolCode; message: string }
> {
  if (markdown.length > MAX_PAGE_MARKDOWN) {
    return {
      ok: false,
      code: "page_too_large",
      message:
        `The markdown body is capped at ${MAX_PAGE_MARKDOWN} characters (got ` +
        `${markdown.length}); split the page into subpages.`,
    };
  }
  if (consumeHead) {
    const projected = await markdownToPageServer(markdown);
    if (projected.title || projected.icon) {
      return {
        ok: true,
        content: projected.content,
        title: projected.title,
        icon: projected.icon,
      };
    }
    return { ok: true, content: projected.content };
  }
  return { ok: true, content: await bodyFromMarkdownServer(markdown) };
}

/**
 * What an agent passes as a page icon (MIN-1153): an emoji, a drawing
 * `hugeicons:<Name>` of the catalog, an image stored in minddy, or a site's
 * address, whose favicon becomes the icon once the page exists. An unknown
 * drawing is refused with the catalog's names, rather than stored as nothing.
 *
 * An image is the `src` of a picture minddy stores: one `minddy_upload_image`
 * or Numo's `embed_image` returned, or one read from a text or a page. A file
 * of a page of the same project is cited as it is; any other image is copied
 * into a file of the page, as a file sent from the picker is, so the icon
 * stays when the text that held the image changes.
 */
type AgentIcon =
  | { ok: true; icon: string | null | undefined; siteUrl: string | null; imageSrc: string | null }
  | { ok: false; code: PageToolCode; message: string };

const SITE_ICON = /^https?:\/\//i;

function readAgentIcon(icon: string | null | undefined): AgentIcon {
  if (icon === undefined || icon === null) return { ok: true, icon, siteUrl: null, imageSrc: null };
  const value = icon.trim();
  if (value.startsWith("/") || SITE_ICON.test(value)) {
    const located = locateDocumentImage(value);
    if (located && located.kind !== "external") return { ok: true, icon: undefined, siteUrl: null, imageSrc: value };
    if (SITE_ICON.test(value)) return { ok: true, icon: undefined, siteUrl: value, imageSrc: null };
  }
  if (value.startsWith(HUGEICONS_PAGE_ICON_PREFIX)) {
    const name = value.slice(HUGEICONS_PAGE_ICON_PREFIX.length);
    // The Hugeicons export name ends with "Icon"; the catalog's does not.
    const bare = name.endsWith("Icon") && !isPageIconName(name) ? name.slice(0, -4) : name;
    if (!isPageIconName(bare)) {
      return {
        ok: false,
        code: "invalid_params",
        message: `Unknown drawing "${name}". The names, by category: ` +
          PAGE_ICON_CATEGORIES.map((category) => `${category.id}: ${category.names.join(", ")}`).join("; ") + ".",
      };
    }
    return { ok: true, icon: `${HUGEICONS_PAGE_ICON_PREFIX}${bare}`, siteUrl: null, imageSrc: null };
  }
  return { ok: true, icon, siteUrl: null, imageSrc: null };
}

/**
 * An image icon, read before anything is written so that a wrong `src` is
 * refused rather than leaving a page without the icon it was given. A file of
 * a page of `projectId` is the icon as it is; any other image must belong to
 * `projectId` (or be the actor's own chat upload) and is reduced to a WebP
 * square, stored once the page exists.
 */
type ImageIcon =
  | { ok: true; icon: string; webp?: undefined }
  | { ok: true; icon?: undefined; webp: Buffer }
  | { ok: false; code: PageToolCode; message: string };

async function readImageIcon(src: string, projectId: string, actorId: string): Promise<ImageIcon> {
  const located = locateDocumentImage(src);
  if (located?.kind === "page-file" && located.projectId.toLowerCase() === projectId.toLowerCase()) {
    return { ok: true, icon: pageFileUrl(located.projectId, located.fileId) };
  }
  const service = getServiceClient();
  const resolved = await resolveDocumentImage(service, src, { userId: actorId, projectId });
  if (!resolved.ok || resolved.image.kind !== "stored") {
    return {
      ok: false,
      code: "invalid_params",
      message: resolved.ok || resolved.reason === "unknown"
        ? "This icon is not an image address minddy recognizes."
        : "No image of this page's project at this address. Upload the file to that project " +
          "first and pass the src the upload returns.",
    };
  }
  const read = await readDocumentImage(service, resolved.image);
  const webp = read?.mimeType.startsWith("image/") ? await compressIconFile(read.data).catch(() => null) : null;
  if (!webp) {
    return {
      ok: false,
      code: "invalid_params",
      message: "This file cannot be an icon: send a PNG, JPEG, GIF, WebP or AVIF image.",
    };
  }
  return { ok: true, webp };
}

/** The icon a page gets once it exists: a site's favicon, or a reduced image. */
type FileIcon = { kind: "site"; siteUrl: string } | { kind: "image"; webp: Buffer };

/**
 * Sets a page's icon to a file of the page: a site's favicon or an image an
 * agent sent. The page is already written: a site without a favicon, or a
 * file that could not be stored, only leaves a note.
 */
async function setFileIcon({ page, projectId, actorId, source, mcpKeyId }: {
  page: Page;
  projectId: string;
  actorId: string;
  source: FileIcon;
  mcpKeyId?: string | null;
}): Promise<{ page: Page; note?: string }> {
  try {
    const target = { projectId, pageId: page.id, createdBy: actorId };
    const icon = source.kind === "site"
      ? await pageIconFromSite(getServiceClient(), target, source.siteUrl)
      : await pageIconFromWebp(getServiceClient(), target, source.webp);
    const updated = await updatePage({ pageId: page.id, actorId, kind: "agent", mcpKeyId, input: { icon } });
    if (updated.ok) return { page: updated.page };
  } catch (error) {
    console.error("[page-tools] file icon failed:", (error as Error).message);
  }
  return {
    page,
    note: source.kind === "site"
      ? `No icon could be read from ${source.siteUrl}; the page keeps its icon.`
      : "The image could not be stored as the icon; the page keeps its icon.",
  };
}

export async function createPageForAgent({
  projectId,
  actorId,
  title,
  icon,
  markdown,
  parentPageId,
  database,
  values,
  mcpKeyId,
}: {
  projectId: string;
  actorId: string;
  title?: string;
  icon?: string | null;
  markdown?: string;
  parentPageId?: string | null;
  database?: boolean;
  /** Property values of a new database entry, keyed by property id (MIN-784). */
  values?: Record<string, unknown>;
  /** The MCP key behind the call, when the surface has one (MIN-278): it is
 which NAMES the agent in the activity of the page and in the quotes
 that he places there. Absent on chat and code agent, which are Numo. */
  mcpKeyId?: string | null;
}): Promise<PageToolResult<PageWritten>> {
  const agentIcon = readAgentIcon(icon);
  if (!agentIcon.ok) return agentIcon;
  const image = agentIcon.imageSrc ? await readImageIcon(agentIcon.imageSrc, projectId, actorId) : null;
  if (image && !image.ok) return image;
  const input: Record<string, unknown> = {
    parent_id: parentPageId ?? null,
  };
  if (database) input.database_schema = [];
  if (values !== undefined) input.property_values = values;
  let body = "";

  if (markdown !== undefined && markdown.trim()) {
    const read = await readBody(markdown, { consumeHead: !title?.trim() });
    if (!read.ok) return read;
    input.content = read.content;
    if (read.title !== undefined) input.title = read.title;
    if (read.icon !== undefined) input.icon = read.icon;
    body = markdown;
  }
  if (title?.trim()) input.title = title;
  if (agentIcon.icon !== undefined) input.icon = agentIcon.icon;
  if (image?.icon) input.icon = image.icon;
  if (input.title === undefined) input.title = "";

  const result = await createPage({
    projectId,
    actorId,
    kind: "agent",
    mcpKeyId,
    input,
  });
  if (!result.ok) return refuse(result.errorKey);
  const fileIcon: FileIcon | null = agentIcon.siteUrl ? { kind: "site", siteUrl: agentIcon.siteUrl }
    : image?.webp ? { kind: "image", webp: image.webp } : null;
  const shown = fileIcon
    ? await setFileIcon({ page: result.page, projectId, actorId, source: fileIcon, mcpKeyId })
    : { page: result.page };
  return {
    ok: true,
    data: {
      ...entry(shown.page),
      version: shown.page.version,
      markdown_length: body.trim().length,
      ...(shown.note ? { note: shown.note } : {}),
    },
  };
}

/**
 * Replace body, title, icon. Absent fields don't move.
 *
 * `version` is the concurrent write guardrail (MIN-271): passed, it
 * causes the write to fail if someone — a human in the editor, another
 * agent — has written the body in the meantime. This is the same lock as that of
 * the editor, and that's why an agent replacing a body should always pass it.
 */
export async function updatePageForAgent({
  pageId,
  projectId,
  actorId,
  title,
  icon,
  markdown,
  version,
  parentPageId,
  mcpKeyId,
}: {
  pageId: string;
  projectId?: string;
  actorId: string;
  title?: string;
  icon?: string | null;
  markdown?: string;
  version?: number;
  parentPageId?: string | null;
  /** Cf. `createPageForAgent`. */
  mcpKeyId?: string | null;
}): Promise<PageToolResult<PageWritten>> {
  if (
    !title?.trim() &&
    icon === undefined &&
    markdown === undefined &&
    parentPageId === undefined
  ) {
    return refuse("noFieldsToUpdate");
  }
  const agentIcon = readAgentIcon(icon);
  if (!agentIcon.ok) return agentIcon;

  // Project guard cannot live in core (it works by id of
  // page): we reread the page to place it, and this reading also serves as a 404
  // frank before writing. An image icon is read in the page's project, so it
  // needs that read too.
  let image: ImageIcon | null = null;
  if (projectId || agentIcon.imageSrc) {
    const current = await getPage(pageId, actorId);
    if (!current.ok) return refuse(current.errorKey);
    if (projectId && current.page.project_id !== projectId) return refuse("pageNotFound");
    if (agentIcon.imageSrc) {
      image = await readImageIcon(agentIcon.imageSrc, current.page.project_id, actorId);
      if (!image.ok) return image;
    }
  }

  const input: Record<string, unknown> = {};
  let body = "";
  if (markdown !== undefined) {
    // An agent's rewrite keeps the stored form of the mentions it copied
    // (MIN-734): it read them relabeled for itself.
    if (markdown.includes("](mention:")) {
      const stored = await getPage(pageId, actorId);
      if (stored.ok) {
        markdown = restoreStoredMentions(markdown,
          await pageBodyToMarkdownServer((stored.page.content as JSONContent | null) ?? null));
      }
    }
    // No header consumption on a page that exists: cf. `readBody`.
    const read = await readBody(markdown, { consumeHead: false });
    if (!read.ok) return read;
    input.content = read.content ?? { type: "doc", content: [] };
    if (version !== undefined) input.version = version;
    body = markdown;
  }
  if (title?.trim()) input.title = title;
  if (agentIcon.icon !== undefined) input.icon = agentIcon.icon;
  if (image?.ok && image.icon) input.icon = image.icon;
  if (parentPageId !== undefined) input.parent_id = parentPageId;

  const fileIcon: FileIcon | null = agentIcon.siteUrl ? { kind: "site", siteUrl: agentIcon.siteUrl }
    : image?.ok && image.webp ? { kind: "image", webp: image.webp } : null;
  // Only a file icon: storing the file is the whole write.
  const result = Object.keys(input).length === 0 && fileIcon
    ? await getPage(pageId, actorId)
    : await updatePage({
      pageId,
      actorId,
      kind: "agent",
      mcpKeyId,
      input,
    });
  if (!result.ok) return refuse(result.errorKey);
  // A reader stores no icon file: the write that would cite it is refused.
  if (fileIcon && !(await getProjectAccess(actorId, result.page.project_id))?.canWrite) {
    return refuse("readOnlyProject");
  }
  const shown = fileIcon
    ? await setFileIcon({
      page: result.page, projectId: result.page.project_id, actorId, source: fileIcon, mcpKeyId,
    })
    : { page: result.page };
  return {
    ok: true,
    data: {
      ...entry(shown.page),
      version: shown.page.version,
      markdown_length: body.trim().length,
      ...(shown.note ? { note: shown.note } : {}),
    },
  };
}

/**
 * Add a block AT THE END of the page, without returning the document.
 *
 * The page is reread, the block pasted at the end of the markdown, and the writing starts again
 * with the `version` which has just been read: if someone has written in
 * interval, addition is disallowed rather than overwriting. It's the same pattern
 * as `minddy_append_to_plan`, except for the merge — a plan is a text field,
 * a page is a versioned document.
 */
export async function appendToPageForAgent({
  pageId,
  projectId,
  actorId,
  markdown,
  mcpKeyId,
}: {
  pageId: string;
  projectId?: string;
  actorId: string;
  markdown: string;
  /** Cf. `createPageForAgent`. */
  mcpKeyId?: string | null;
}): Promise<PageToolResult<PageWritten>> {
  if (!markdown.trim()) {
    return {
      ok: false,
      code: "invalid_params",
      message: "markdown must carry the block to add.",
    };
  }

  // Appending means "at the end of the page as it is NOW": a body that moved
  // since the read (someone typing in it live) is read again, and the block
  // appended to that, rather than refusing the agent.
  return writeDerivedBody({
    pageId,
    projectId,
    actorId,
    mcpKeyId,
    derive: (current) => {
      const body = current.trim();
      // Mentions the agent copied as it read them keep their stored form.
      const block = restoreStoredMentions(markdown.trim(), body);
      return { ok: true, markdown: body ? `${body}\n\n${block}` : block };
    },
  });
}

/** Rewrite ONE passage of the body: `old_string` → `new_string`. */
export async function editPageTextForAgent({
  pageId,
  projectId,
  actorId,
  edits,
  tools,
  mcpKeyId,
}: {
  pageId: string;
  projectId?: string;
  actorId: string;
  /** The replacements, applied in order in ONE live write, all or nothing. */
  edits: readonly TextPassageEdit[];
  /** The names that the calling surface bears, so that refusals refer to
 tools that exist on it (see IssueTextTools). */
  tools: { read: string; replaceWhole: string };
  /** Cf. `createPageForAgent`. */
  mcpKeyId?: string | null;
}): Promise<
  PageToolResult<PageWritten & { diff: string; additions: number; deletions: number }>
> {
  // The passage is matched on the page as it is when the write happens: if
  // the body moved since the read (a collaborator typing), the edit is
  // recomputed on the fresh text — and refused exactly as before when
  // `old_string` no longer matches there, or matches ambiguously.
  let summary: { diff: string; additions: number; deletions: number } | null = null;
  const written = await writeDerivedBody({
    pageId,
    projectId,
    actorId,
    mcpKeyId,
    derive: (current) => {
      const edit = editTextPassages({
        field: "body",
        subject: "page",
        current,
        edits,
        read: tools.read,
        otherWay: `Use ${tools.replaceWhole} to write the whole body.`,
      });
      if (!edit.ok) return { ok: false, code: edit.code, message: edit.message };
      summary = { diff: edit.diff, additions: edit.additions, deletions: edit.deletions };
      return { ok: true, markdown: edit.content };
    },
  });
  if (!written.ok) return written;
  const { diff, additions, deletions } = summary!;
  return { ok: true, data: { ...written.data, diff, additions, deletions } };
}

/**
 * Derives a new body from the current one's Markdown and writes it LIVE, the
 * way a second person typing would (MIN-688, `editPageBodyLive`): only the
 * words and blocks the derivation changed become steps, and they are rebased
 * onto whatever collaborators type meanwhile instead of being refused by a
 * version check. Untouched blocks keep their IDs, pills and attributes.
 */
async function writeDerivedBody({
  pageId,
  projectId,
  actorId,
  mcpKeyId,
  derive,
}: {
  pageId: string;
  projectId?: string;
  actorId: string;
  mcpKeyId?: string | null;
  derive: (markdown: string) =>
    | { ok: true; markdown: string }
    | { ok: false; code: PageToolCode; message: string };
}): Promise<PageToolResult<PageWritten>> {
  let markdownLength = 0;
  const result = await editPageBodyLive<{ ok: false; code: PageToolCode; message: string }>({
    pageId,
    projectId,
    actorId,
    kind: "agent",
    mcpKeyId,
    derive: async (current) => {
      const derived = derive(await pageBodyToMarkdownServer(current));
      if (!derived.ok) return { refusal: derived };
      if (derived.markdown.length > MAX_PAGE_MARKDOWN) {
        return {
          refusal: {
            ok: false,
            code: "page_too_large",
            message:
              `The page body would reach ${derived.markdown.length} characters, over the ` +
              `${MAX_PAGE_MARKDOWN} cap; split it into subpages.`,
          },
        };
      }
      markdownLength = derived.markdown.trim().length;
      const parsed = await bodyFromMarkdownServer(derived.markdown);
      return { doc: await reconcileBodyBlocksServer(current, parsed) };
    },
  });
  if ("refusal" in result) return result.refusal;
  if (!result.ok) {
    if (result.errorKey === "pageStale") {
      return {
        ok: false,
        code: "page_stale",
        message: "Collaborators changed this passage while the edit was applied, so none of " +
          "it could be kept. Read the page again before editing it.",
      };
    }
    return refuse(result.errorKey);
  }
  return {
    ok: true,
    data: {
      ...entry(result.page),
      version: result.page.version,
      markdown_length: markdownLength,
      ...(result.partial ? {
        partial: true,
        note: "Collaborators changed part of this passage meanwhile: only part of the edit " +
          "was applied. Read the page again to check the result.",
      } : {}),
    },
  };
}

/** All agent surfaces share the table's revision, cell, and conversion guards. */
export async function updateDatabaseForAgent({ projectId, pageId, actorId, input, mcpKeyId = null }: {
  projectId: string; pageId: string; actorId: string; input: unknown; mcpKeyId?: string | null;
}): Promise<PageToolResult<PageTreeEntry | DatabaseConversionPreview>> {
  if (input && typeof input === "object" && "operation" in input && input.operation === "convert") {
    const result = await convertPageDatabase(projectId, pageId, actorId, input, "agent", mcpKeyId);
    if (!result.ok) return refuse(result.errorKey);
    return { ok: true, data: "status" in result.page ? result.page : entry(result.page) };
  }
  const result = await updatePageDatabase(projectId, pageId, actorId, input, "agent", mcpKeyId);
  return result.ok ? { ok: true, data: entry(result.page) } : refuse(result.errorKey);
}
