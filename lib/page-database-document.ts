import type { JSONContent } from "@tiptap/core";
import type { DatabaseProperty, DatabaseValues } from "./page-databases";
import { databasePropertyValue, databaseValueText } from "./page-databases";

export interface DatabaseDocumentPage {
  id: string;
  parent_id: string | null;
  title: string;
  content?: unknown;
  created_at?: string;
  database_schema?: DatabaseProperty[] | null;
  database_title_name?: string | null;
  property_values?: DatabaseValues;
}

/** Project database data into ordinary blocks for publication, print, and export. */
export function pageDatabaseDocument(
  page: DatabaseDocumentPage,
  visiblePages: readonly DatabaseDocumentPage[],
  names: ReadonlyMap<string, string>,
  href?: (pageId: string) => string,
): JSONContent | null {
  const paragraph = (text: string): JSONContent => ({
    type: "paragraph",
    content: text ? [{ type: "text", text }] : [],
  });
  // A linked page is named only when it is part of what this document shows:
  // a published or exported database never reveals another page's title
  // (MIN-1186). `databaseValueText` leaves the others out.
  const pageTitles = new Map(visiblePages.map((visible) => [visible.id, visible.title || "Untitled"]));
  const values = (entry: DatabaseDocumentPage, schema: DatabaseProperty[]) =>
    schema.flatMap((property) => {
      const value = databasePropertyValue(entry, property);
      if (
        value == null ||
        value === "" ||
        (Array.isArray(value) && !value.length)
      )
        return [];
      const text =
        typeof value === "boolean"
          ? value
            ? "☑"
            : "☐"
          : databaseValueText(value, property.type === "pages" ? pageTitles : names, property);
      if (!text) return [];
      return [paragraph(`${property.name}: ${text}`)];
    });
  if (page.database_schema != null) {
    const entries = visiblePages.filter((entry) => entry.parent_id === page.id);
    return {
      type: "doc",
      content: entries.length
        ? [
            {
              type: "bulletList",
              content: entries.map((entry) => ({
                type: "listItem",
                content: [
                  {
                    type: "paragraph",
                    content: [
                      {
                        type: "text",
                        text: entry.title || "Untitled",
                        ...(href
                          ? {
                              marks: [
                                {
                                  type: "link",
                                  attrs: { href: href(entry.id) },
                                },
                              ],
                            }
                          : {}),
                      },
                    ],
                  },
                  ...values(entry, page.database_schema!),
                ],
              })),
            },
          ]
        : [],
    };
  }
  const schema = visiblePages.find(
    (parent) => parent.id === page.parent_id,
  )?.database_schema;
  if (!schema) return (page.content as JSONContent | null) ?? null;
  const body = (page.content as JSONContent | null)?.content ?? [];
  return { type: "doc", content: [...values(page, schema), ...body] };
}
