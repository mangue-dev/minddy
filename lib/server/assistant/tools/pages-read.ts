import "server-only";
import { executePageTool } from "./helpers";
import { defineNumoTool } from "../tool-registry";


export const PAGES_READ_NUMO_TOOLS = [
  defineNumoTool({
    name: "list_pages",
    definition: {
      type: "function",
      function: {
        name: "list_pages",
        description:
          "The project's WIKI as a flat list of pages — id, title, icon, parent id, last update — without any body. It is the map, and the only place page ids come from. Pages hold the durable knowledge the issues assume (specs, decisions and their why, conventions, runbooks), so read them before answering a 'why is it like this?' question or writing issues from a document. When you are after a SUBJECT rather than the map, use search_pages instead — it reads the bodies too. parent_page_id carries the nesting (any depth); rebuild the tree yourself. Then read one with get_page.",
        parameters: { type: "object", properties: {}, required: [] },
      },
    },
    execute: async (args, ctx, projectId) => executePageTool("list_pages", args, ctx, projectId),
  }),
  defineNumoTool({
    name: "search_pages",
    definition: {
      type: "function",
      function: {
        name: "search_pages",
        description:
          "Full-text search across the wiki — page TITLES and page BODIES — ranked, each hit with the passage that matched and the path of its parent pages. Use it BEFORE list_pages whenever you have a subject rather than a page in mind: 'where did we write the decision about X', 'is there a convention for Y', 'what does the spec say about Z'. Listing the tree and reading pages one by one to answer that burns the whole wiki and still misses what is buried three levels down. A title match outranks a body match. The excerpt is a fragment, never the answer — open the page you picked with get_page.",
        parameters: {
          type: "object",
          properties: {
            query: {
              type: "string",
              description:
                'The words to look for, as typed in a search box. Quotes force a phrase ("smart assign"), a leading - excludes a word. Prefer the distinctive nouns of the subject over a whole question: every word must appear in the page for it to match.',
            },
            limit: {
              type: "number",
              description: "How many pages to return, 1–50 (default 20).",
            },
          },
          required: ["query"],
        },
      },
    },
    execute: async (args, ctx, projectId) => executePageTool("search_pages", args, ctx, projectId),
  }),
  defineNumoTool({
    name: "get_page",
    definition: {
      type: "function",
      function: {
        name: "get_page",
        description:
          "ONE page in full: title, icon, body in MARKDOWN, version, and its direct subpages. is_database says whether the page IS a database: true even when database_schema is an empty array and database_revision is 0 — that is a database with no properties yet, to fill with update_page_database, never to recreate with create_page. Database pages also return database_schema (property and option ids/names/colors), database_revision, database_title_name, and, for each entry in subpages, property_values plus what the read-only metadata columns show (created_at, updated_at, created_by, updated_by as member ids; updated_by is \"minddy\" when an agent made the last edit). A pages value lists the ids of the pages it links to; read one with get_page. A date value written R/YYYY-MM-DD/P1W recurs from that date (P1D daily, P1W weekly, P1M monthly, P1Y yearly). Its saved views (sort, filter, hidden columns, and the calculation under each number column: sum, average, min, max or count) are read with list_page_database_views and changed with update_page_database_views. Read a database entry separately for its body. Use update_page_database for properties, never markdown tables. This is what you read before writing: copy passages from here verbatim for edit_page_text, and keep the version to replace the body safely with update_page. A page mention '[@Title](mention:page/<id>)' — how a page cites its subpages — is a LINK, never its content: read that page too if you need it. It also returns THREADS: the open discussion on the page (resolved threads are left out), each with the passage it hangs off. The body says what was decided; the threads say what is contested. Rewriting a passage under a thread settles a debate nobody asked you to settle — answer it with add_page_comment instead, and close it with resolve_page_thread once it is settled.",
        parameters: {
          type: "object",
          properties: {
            page_id: { type: "string", description: "Page id, from list_pages." },
          },
          required: ["page_id"],
        },
      },
    },
    execute: async (args, ctx, projectId) => executePageTool("get_page", args, ctx, projectId),
  }),
];
