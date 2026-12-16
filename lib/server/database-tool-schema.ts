import "server-only";
import { withoutUuidPatterns } from "@/lib/server/json-schema-compact";

import { z } from "zod";
import { DATABASE_PROPERTY_TYPES } from "@/lib/page-databases";
import { DATABASE_CURRENCIES, DATABASE_NUMBER_FORMATS } from "@/lib/page-database-number";

/** Shared model contract for MCP, Numo chat, and the coding agent. */
export function databaseToolDescription(readTool: string, createTool: string): string {
  return DESCRIPTION.replaceAll("get_page", readTool).replaceAll("create_page", createTool);
}

const DESCRIPTION = "Update a database schema or the properties of one entry. Read get_page first. For schema, send the FULL schema preserving existing properties/options and its database_revision as revision; option ids are stable UUIDs, names are unique per property, colors are #RRGGBB. Removing a property or option clears its entry values. For value, use the entry page_id and exact previous value as expected (null when empty). To set several properties of the same entry at once, use operation=values with the entry page_id, values mapping property ids to new values and expected mapping the SAME property ids to their exact previous values (null when empty); all cells are written together or none is. To create an entry with its properties, prefer create_page with parent_page_id set to the database and values. Number values must be finite JSON numbers (compute a calculation yourself and send its result), select is one option id, multi_select an array of option ids, people an array of project member ids, pages an array of page ids (pages of any project you can read, up to 100), date YYYY-MM-DD, checkbox boolean, text string; null clears. A date that RECURS is written R/YYYY-MM-DD/P1D (daily), P1W (weekly), P1M (monthly) or P1Y (yearly), and every N units with a larger number from 1 to 99 (P3M every 3 months, P2W every other week): the date is where the rhythm starts, and readers show its next occurrence, so never rewrite it when a day passes; send the plain date again to stop the recurrence. A number property may carry number_format: percent (25 reads 25 %) or currency, with currency set to an ISO 4217 code among " + DATABASE_CURRENCIES.join(", ") + "; omit both for a plain number, and keep them when resending the schema. The stored value stays a plain number in every format. created_at, updated_at, created_by and updated_by are read-only metadata filled from the entry itself (its creation and last edit, and who made them): add them as columns, never write their values. To change a column type, use operation=convert with the database page_id, propertyId, targetType, revision, optional new name, and preview=true. Inspect totalCount and incompatibleCount; then apply the SAME settings with preview=false and the returned token. Set confirmLoss=true only after the user authorizes clearing incompatible values. Never change a type through schema. A stale edit is refused: reread and reapply, never overwrite blindly.";

const value = z.union([z.string(), z.number(), z.boolean(), z.array(z.string()), z.null()]);
/** Entry cells keyed by property id, shared by operation=values and page creation. */
export const DATABASE_ENTRY_VALUES = z.record(z.string().uuid(), value);
const columnName = z.string().min(1).max(80);
export const DATABASE_TOOL_SCHEMA = z.object({
  page_id: z.string().uuid(),
  operation: z.enum(["schema", "value", "values", "convert"]),
  revision: z.number().int().nonnegative().optional(),
  titleName: columnName.nullable().optional(),
  schema: z.array(z.object({
    id: z.string().uuid(),
    name: columnName,
    type: z.enum(DATABASE_PROPERTY_TYPES),
    number_format: z.enum(DATABASE_NUMBER_FORMATS).optional(),
    currency: z.enum(DATABASE_CURRENCIES).optional(),
    options: z.array(z.object({
      id: z.string().uuid(),
      name: columnName,
      color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    })).max(100).optional(),
  })).max(30).optional(),
  propertyId: z.string().uuid().optional(),
  value: value.optional(),
  values: DATABASE_ENTRY_VALUES.optional(),
  expected: z.union([value, DATABASE_ENTRY_VALUES]).optional(),
  targetType: z.enum(DATABASE_PROPERTY_TYPES).optional(),
  preview: z.boolean().optional(),
  token: z.string().regex(/^[0-9a-f]{32}$/).optional(),
  confirmLoss: z.boolean().optional(),
  name: columnName.optional(),
});

const jsonSchema = withoutUuidPatterns(z.toJSONSchema(DATABASE_TOOL_SCHEMA));
export const DATABASE_TOOL_PARAMETERS: {
  type: "object";
  properties: Record<string, unknown>;
  required: string[];
} = {
  type: "object",
  properties: jsonSchema.properties ?? {},
  required: jsonSchema.required ?? [],
};
