import "server-only";
import { createPageForAgent } from "@/lib/server/page-tools";
import { MAX_BULK_ISSUES } from "@/lib/server/mcp/surface-limits";
import { toolError, executePageTool } from "./helpers";
import type { ToolContext, ToolExecution } from "./context";
import { MENTIONS_IN_MARKDOWN, IMAGES_IN_MARKDOWN, TEXT_EDITS_PROPERTY } from "./schemas";
import { defineNumoTool } from "../tool-registry";

/**
 * Images and files of a page (MIN-280), told to the model because it cannot
 * guess them: `update_page` replaces the WHOLE body, so an image line the
 * model does not copy back detaches the file from its document.
 */
const PAGE_FILES_DESCRIPTION =
  "An image reads '![caption](url)' and a file '[name](url)' — those are REAL " +
  "files stored by minddy. Keep such lines exactly as you read them when you " +
  "rewrite a body: dropping one detaches the file from the page. To add an " +
  "image, get its markdown from embed_image; you cannot add another kind of " +
  "file, and you must never invent one of those urls.";

/**
 * What a page body accepts, said where the model reads it: it cannot use a
 * syntax nobody told it about, nor guess how a page links another. The MCP's
 * page body (`lib/server/mcp/page-tools.ts`) says more than this one: it adds
 * callouts and that a dollar that is not math stays plain.
 */
const PAGE_BODY_DESCRIPTION =
  "The page BODY in markdown. Supported: headings (## and ###, since a single " +
  "'# ' is the page title), bold/italic/inline code, links, bullet and numbered " +
  "lists, task lists ('- [ ]' / '- [x]'), quotes, fenced code blocks, horizontal " +
  "rules, <details><summary>…</summary>…</details> collapsibles, LaTeX equations " +
  "('$E = mc^2$' inline; a block is a '$$' line, the LaTeX, then a closing '$$' " +
  "line), and " +
  "page mentions '[@Title](mention:page/<page_id>)' to link another page (inline: text " +
  "can follow it; '[[page:<page_id>]]' is read as the same mention). Anything " +
  "else degrades to plain text." + MENTIONS_IN_MARKDOWN + " " +
  PAGE_FILES_DESCRIPTION;

/** The creation has no `page_id`: it leaves the dispatch above. */
async function executeCreatePage(
  args: Record<string, unknown>,
  ctx: ToolContext,
  projectId: string,
): Promise<ToolExecution> {
  const parentPageId =
    typeof args.parent_page_id === "string" ? args.parent_page_id : null;
  const createOne = (page: Record<string, unknown>) =>
    createPageForAgent({
      projectId,
      actorId: ctx.userId,
      database: page.database === true,
      title: typeof page.title === "string" ? page.title : "",
      icon: typeof page.icon === "string" ? page.icon : undefined,
      markdown: typeof page.markdown === "string" ? page.markdown : undefined,
      parentPageId,
      // Shape and contents are checked against the database schema by the core.
      values: page.values === undefined || page.values === null
        ? undefined : page.values as Record<string, unknown>,
    });
  if (!Array.isArray(args.pages) || args.pages.length === 0) {
    const result = await createOne(args);
    return result.ok
      ? { result: result.data, success: true }
      : toolError(result.message);
  }
  // The top-level page is index 0; `pages` follow it under the same parent,
  // created in order so siblings sit in the tree in the order given.
  const { pages: more, ...first } = args;
  const pages = [first, ...(more as unknown[])];
  if (pages.length > MAX_BULK_ISSUES) {
    return toolError(`One call creates at most ${MAX_BULK_ISSUES} pages.`);
  }
  const created: Array<Record<string, unknown>> = [];
  const failed: Array<{ index: number; error: string }> = [];
  for (const [index, page] of pages.entries()) {
    const result = await createOne(
      page && typeof page === "object" ? (page as Record<string, unknown>) : {},
    );
    if (result.ok) created.push({ index, ...result.data });
    else failed.push({ index, error: result.message });
  }
  return { result: { pages: created, failed }, success: failed.length === 0 };
}
export const PAGES_NUMO_TOOLS = [
  //
  // The same kernel as the MCP and the code agent (lib/server/page-tools.ts):
  // this block only translates Numo's arguments and renders his refusals.
  defineNumoTool({
    name: "create_page",
    definition: {
      type: "function",
      function: {
        name: "create_page",
        description:
          "Create a page in the project's wiki, optionally UNDER an existing page. For a COLLECTION of items that share fields (a tracker, a list with properties, an inventory, a comparison, a log), use create_page_database instead: a document with a table is not a database. Write it FILLED — a title and a real body in one call, not an empty page to fill later. A page is for knowledge that outlives a ticket; work to do belongs in an issue (create_issue), not here. Prefer a subpage of the right parent over a new root page: a flat wiki stops being read. Several pages under the same parent (a database's entries, the chapters of a spec)? Pass the others in pages: one call creates them all, in order.",
        parameters: {
          type: "object",
          properties: {
            database: {
              type: "boolean",
              description:
                "Create an empty database instead of a document; prefer create_page_database, which creates it with its properties and rows in one call. Then add properties with update_page_database. Never create one to stand in for a database that already exists: when the user asks for a database while on a page, read it with get_page first — if is_database is true (even with an empty schema), add the properties to THAT page; if it is a document, ask before creating a new page. Create entries with parent_page_id set to this database id and their property values in values; an empty markdown body is valid for databases and entries.",
            },
            values: {
              type: "object",
              additionalProperties: true,
              description:
                "Only for a new ENTRY of a database (parent_page_id is the database): its property values, keyed by property id from the database_schema of get_page, so the entry is created with every property in ONE call instead of one update_page_database call per property. Same value formats as update_page_database; the metadata columns (created_at, updated_at, created_by, updated_by) are read-only. Omit for any other page.",
            },
            title: {
              type: "string",
              description:
                "Page title, plain text (no leading '#', no emoji — the emoji is the icon).",
            },
            markdown: {
              type: "string",
              description: PAGE_BODY_DESCRIPTION,
            },
            icon: {
              type: "string",
              description:
                "A single emoji shown next to the title in the sidebar. Omit for the default icon.",
            },
            parent_page_id: {
              type: "string",
              description:
                "Nest the new page under this one (from list_pages). Omit for a root page.",
            },
            pages: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  markdown: { type: "string" },
                  icon: { type: "string" },
                  values: { type: "object", additionalProperties: true },
                },
                required: ["title", "markdown"],
              },
              description:
                "MORE pages created in the same call, after this one and under the same parent_page_id — e.g. every entry of a database, each with its values. The result then lists the created pages in `pages` and the refused ones in `failed` (index 0 is the page above). 50 pages in all at most.",
            },
          },
          required: ["title", "markdown"],
        },
      },
    },
    execute: async (args, ctx, projectId) => executeCreatePage(args, ctx, projectId),
  }),
  defineNumoTool({
    name: "update_page",
    definition: {
      type: "function",
      function: {
        name: "update_page",
        description:
          "Replace a page's body, title or icon. markdown REPLACES the whole body and drops anything you don't resend — so use it to write a page from scratch, never to change part of one: append_to_page adds a block at the end, edit_page_text rewrites one passage. When you do replace the body, pass the version from get_page: the write is then refused if a human or another agent wrote the page meanwhile, instead of silently overwriting them. It also MOVES a page in the wiki tree: parent_page_id nests it under another page, null brings it back to the root.",
        parameters: {
          type: "object",
          properties: {
            page_id: { type: "string", description: "Page id, from list_pages." },
            markdown: {
              type: "string",
              description:
                "The FULL new body in markdown — it replaces the current one entirely. Omit to change only the title or the icon.",
            },
            version: {
              type: "integer",
              description:
                "The version from get_page, to refuse the write if the page changed since. Always pass it with markdown.",
            },
            title: { type: "string", description: "New title, plain text." },
            icon: {
              type: ["string", "null"],
              description: "New emoji icon; null clears it.",
            },
            parent_page_id: {
              type: ["string", "null"],
              description:
                "Move the page under this one (from list_pages); null moves it to the root of the wiki. Its subpages move with it. Omit to leave it where it is.",
            },
          },
          required: ["page_id"],
        },
      },
    },
    execute: async (args, ctx, projectId) => executePageTool("update_page", args, ctx, projectId),
  }),
  defineNumoTool({
    name: "append_to_page",
    definition: {
      type: "function",
      function: {
        name: "append_to_page",
        description:
          "Add a DISTINCT new block at the END of a page WITHOUT touching what is already there, and without re-sending the document — a new section, a decision that just landed, a note. Prefer it to update_page, which rewrites the whole body. Do not use it to fill an existing outline or placeholder: replace that exact passage with edit_page_text, using finished reader-ready prose rather than a 'to add' list. Send ONLY what is new. It lands at the end of the page as it is when you write, live for anyone who has it open: text typed meanwhile is kept.",
        parameters: {
          type: "object",
          properties: {
            page_id: { type: "string", description: "Page id, from list_pages." },
            markdown: {
              type: "string",
              description:
                "The block to ADD, in markdown. Only what is new — everything already on the page is kept as-is, so never repeat it here." + MENTIONS_IN_MARKDOWN + IMAGES_IN_MARKDOWN,
            },
          },
          required: ["page_id", "markdown"],
        },
      },
    },
    execute: async (args, ctx, projectId) => executePageTool("append_to_page", args, ctx, projectId),
  }),
  defineNumoTool({
    name: "edit_page_text",
    definition: {
      type: "function",
      function: {
        name: "edit_page_text",
        description:
          "Rewrite passages of a page IN PLACE, the way a code editor patches a file: old_string → new_string, copied VERBATIM from get_page, unique match (add the surrounding lines, or set replace_all). Every other byte is left alone. This is how a sentence gets corrected without re-emitting the page — and it is the safe way round: a full rewrite silently overwrites someone else's edit, a stale old_string fails loudly. Only the words you change are written, merged with what people type meanwhile like a second person editing in parallel; untouched blocks keep their formatting and anchors. To ADD text, append_to_page. Several passages to change (a renamed term, three sections to fix)? Put the first in old_string/new_string and the others in edits: one call, one write, all or nothing.",
        parameters: {
          type: "object",
          properties: {
            page_id: { type: "string", description: "Page id, from list_pages." },
            old_string: {
              type: "string",
              description:
                "The exact passage to replace, copied VERBATIM from the markdown get_page returned — whitespace and line breaks included.",
            },
            new_string: {
              type: "string",
              description:
                "What replaces it. An empty string deletes the passage.",
            },
            replace_all: {
              type: "boolean",
              description:
                "Replace EVERY occurrence instead of requiring a unique match (default false).",
            },
            edits: TEXT_EDITS_PROPERTY,
          },
          required: ["page_id", "old_string", "new_string"],
        },
      },
    },
    execute: async (args, ctx, projectId) => executePageTool("edit_page_text", args, ctx, projectId),
  }),
  defineNumoTool({
    name: "add_page_comment",
    definition: {
      type: "function",
      function: {
        name: "add_page_comment",
        description:
          "Say something ABOUT a page without touching a single byte of it: answer an open thread, raise an objection, explain why you did not do what the page asks. When a passage looks wrong, a comment asks the person who wrote it; an edit overwrites them. Reply inside a thread by passing its thread_id from get_page as parent_comment_id. To open a thread on a block, pass the block_id of a thread you read in get_page; never invent a block_id — they are not in the markdown, and a made-up one produces a thread pointing at nothing. Omit both to comment on the page as a whole. The page's author and everyone already in the thread are notified.",
        parameters: {
          type: "object",
          properties: {
            page_id: { type: "string", description: "Page id, from list_pages." },
            body: {
              type: "string",
              description:
                "The comment, in markdown. Short and specific — it is read next to the text it is about, not instead of it." + MENTIONS_IN_MARKDOWN + IMAGES_IN_MARKDOWN,
            },
            block_id: {
              type: "string",
              description:
                "Anchor the comment to that block, copied VERBATIM from the threads of get_page. Omit to comment on the whole page.",
            },
            parent_comment_id: {
              type: "string",
              description:
                "Reply INSIDE an existing thread instead of opening a new one: the thread_id of a thread you read in get_page. The reply inherits the thread's anchor, so block_id is then ignored.",
            },
          },
          required: ["page_id", "body"],
        },
      },
    },
    execute: async (args, ctx, projectId) => executePageTool("add_page_comment", args, ctx, projectId),
  }),
  defineNumoTool({
    name: "resolve_page_thread",
    definition: {
      type: "function",
      function: {
        name: "resolve_page_thread",
        description:
          "Mark a page thread as RESOLVED once its question is settled, or reopen it with resolved: false. Pass the thread_id of a thread you read in get_page: the thread then leaves the page and the threads get_page returns, and stays in the page's activity, where anyone who can comment reopens it. Resolve only a thread whose question is actually answered — you made the change it called for, or the people in it agreed. When the answer is yours, say it in the thread first with add_page_comment: a thread closed without a word reads as a question nobody wanted. Never resolve a thread to make room for an edit.",
        parameters: {
          type: "object",
          properties: {
            page_id: { type: "string", description: "Page id, from list_pages." },
            thread_id: {
              type: "string",
              description: "The thread_id of a thread you read in get_page.",
            },
            resolved: {
              type: "boolean",
              description: "true (default) resolves the thread; false reopens it.",
            },
          },
          required: ["page_id", "thread_id"],
        },
      },
    },
    execute: async (args, ctx, projectId) => executePageTool("resolve_page_thread", args, ctx, projectId),
  }),
];
