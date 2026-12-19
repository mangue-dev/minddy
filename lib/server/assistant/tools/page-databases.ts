import "server-only";
import { createPageDatabase } from "../create-page-database";
import { DATABASE_TOOL_PARAMETERS, databaseToolDescription } from "@/lib/server/database-tool-schema";
import { DATABASE_VIEWS_TOOL_PARAMETERS, NUMO_DATABASE_VIEW_TOOL_NAMES, databaseViewsToolDescriptions } from "@/lib/server/database-view-tools";
import { DATABASE_NUMBER_FORMATS } from "@/lib/page-database-number";
import { toolError, executePageTool } from "./helpers";
import { defineNumoTool } from "../tool-registry";

const VIEW_DESCRIPTIONS = databaseViewsToolDescriptions(NUMO_DATABASE_VIEW_TOOL_NAMES);
export const PAGE_DATABASES_NUMO_TOOLS = [
  defineNumoTool({
    name: "create_page_database",
    definition: {
      type: "function",
      function: {
        name: "create_page_database",
        description:
          "Create a DATABASE page: a table whose rows are subpages sharing the same properties (columns), with its first rows, in ONE call. Use it whenever the user wants to track, list or compare several items that share fields — a tracker (\"suivi de mes candidatures\"), a list with properties, an inventory, a reading list, a comparison, a log — even if they never say \"database\". Use create_page only for a document (notes, a spec, a guide). Name columns in the user's language. Every row has a title (the title column); do not repeat it in properties. Before creating one while on a page, read that page with get_page: if it is already a database (is_database true, even empty), fill it with update_page_database instead.",
        parameters: {
          type: "object",
          properties: {
            title: { type: "string", description: "Database title, plain text (no leading '#', no emoji)." },
            icon: { type: ["string", "null"], description: "The icon next to the title: an emoji, a drawing 'hugeicons:<Name>' (e.g. 'hugeicons:BookOpen01', 'hugeicons:Rocket01', 'hugeicons:Bug01'; an unknown name is refused with the list), or a site's https address whose favicon becomes the icon; null for the default icon." },
            parent_page_id: { type: ["string", "null"], description: "Nest the database under this page (from list_pages), or null for a root page." },
            title_column: { type: ["string", "null"], description: "Name of the title column, e.g. \"Company\" for job applications; null keeps the default name." },
            properties: {
              type: "array",
              minItems: 1,
              maxItems: 30,
              description: "The columns besides the title, in display order.",
              items: {
                type: "object",
                properties: {
                  name: { type: "string", description: "Column name, unique in this database." },
                  type: { type: "string", enum: ["text", "number", "select", "multi_select", "date", "checkbox", "people", "pages", "created_at", "updated_at", "created_by", "updated_by"], description: "select for a status or a category (one choice), multi_select for tags, date for any date (it may recur), number for amounts, percentages and scores, checkbox for yes/no, people for project members, pages for links to other pages (several per row, from any project you can read), text otherwise. Four read-only columns fill themselves from each row: created_at (creation date), updated_at (last edit), created_by and updated_by (who created and last edited it)." },
                  number_format: { type: ["string", "null"], enum: [...DATABASE_NUMBER_FORMATS, null], description: "For a number column: percent shows 25 as 25 %, currency shows an amount in the column's currency, number or null shows the figure as typed. null for other types." },
                  currency: { type: ["string", "null"], description: "For number_format currency: the ISO 4217 code, e.g. EUR, USD or GBP. null otherwise." },
                  options: { type: ["array", "null"], items: { type: "string" }, description: "For select and multi_select: the choice names, e.g. [\"Applied\", \"Interview\", \"Offer\", \"Rejected\"]. null for other types." },
                },
                required: ["name", "type", "number_format", "currency", "options"],
              },
            },
            rows: {
              type: ["array", "null"],
              maxItems: 50,
              description: "First rows to create, or null for an empty database. Add more later with create_page (parent_page_id = the database, values by property id).",
              items: {
                type: "object",
                properties: {
                  title: { type: "string", description: "The row's title (its title column value)." },
                  values: { type: "object", additionalProperties: true, description: "Cell values keyed by property NAME: text and date (YYYY-MM-DD) as strings, number as a number, select as one option name, multi_select as a list of option names, checkbox as a boolean, people as member ids, pages as page ids. A date that recurs is written R/YYYY-MM-DD/P1W (P1D daily, P1W weekly, P1M monthly, P1Y yearly); a larger number repeats every N units, 1 to 99 (P3M every 3 months, P2W every other week). Leave the read-only columns out." },
                },
                required: ["title", "values"],
              },
            },
          },
          required: ["title", "icon", "parent_page_id", "title_column", "properties", "rows"],
        },
      },
    },
    execute: async (args, ctx, projectId) => {
      const result = await createPageDatabase(args, { projectId, actorId: ctx.userId });
      return result.ok
        ? { result: result.data, success: result.success }
        : toolError(result.message);
    },
  }),
  defineNumoTool({
    name: "update_page_database",
    definition: {
      type: "function",
      function: {
        name: "update_page_database",
        description: databaseToolDescription("get_page", "create_page"),
        parameters: DATABASE_TOOL_PARAMETERS,
      },
    },
    execute: async (args, ctx, projectId) => executePageTool("update_page_database", args, ctx, projectId),
  }),
  defineNumoTool({
    name: "update_page_database_views",
    definition: {
      type: "function",
      function: {
        name: "update_page_database_views",
        description: VIEW_DESCRIPTIONS.update,
        parameters: {
          ...DATABASE_VIEWS_TOOL_PARAMETERS,
          properties: {
            ...DATABASE_VIEWS_TOOL_PARAMETERS.properties,
            page_id: { type: "string", description: "The database page id (is_database true in get_page)." },
          },
        },
      },
    },
    execute: async (args, ctx, projectId) => executePageTool("update_page_database_views", args, ctx, projectId),
  }),
  defineNumoTool({
    name: "list_page_database_views",
    definition: {
      type: "function",
      function: {
        name: "list_page_database_views",
        description: VIEW_DESCRIPTIONS.list,
        parameters: {
          type: "object",
          properties: {
            page_id: { type: "string", description: "The database page id (is_database true in get_page)." },
          },
          required: ["page_id"],
        },
      },
    },
    execute: async (args, ctx, projectId) => executePageTool("list_page_database_views", args, ctx, projectId),
  }),
];
