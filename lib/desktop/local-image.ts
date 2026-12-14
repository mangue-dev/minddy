/**
 * MIN-1160 — whether the server image the desktop app runs can serve the
 * database its kit migrates.
 *
 * The kit applies its own migrations before the server starts. An image built
 * before the newest of them would run against a schema it does not know, so
 * the app compares the newest migration stamped in the image
 * (`/app/.minddy-schema`, written by the Dockerfile) with the kit's, and
 * refuses an image that is older or carries no stamp: every image published
 * before the stamp existed is older than a kit that checks for it.
 */

/** Where the Dockerfile writes the image's newest migration. */
export const IMAGE_SCHEMA_FILE = "/app/.minddy-schema";

const MIGRATION = /^(\d{14})_[0-9A-Za-z_]+\.sql$/;

/** The newest migration among `files` (file names), without `.sql`; null when there is none. */
export function newestMigration(files: readonly string[]): string | null {
  const names = files.filter((file) => MIGRATION.test(file)).sort();
  const newest = names.at(-1);
  return newest ? newest.slice(0, -".sql".length) : null;
}

/** The stamp as the image holds it: one migration name, or null when unreadable. */
export function parseImageSchema(text: string | null | undefined): string | null {
  const value = text?.trim() ?? "";
  return /^\d{14}_[0-9A-Za-z_]+$/.test(value) ? value : null;
}

export type ImageCompatibility = "compatible" | "older" | "unknown";

/**
 * Migration names start with their 14-digit timestamp, so comparing the
 * names compares the versions. An image ahead of the kit is compatible:
 * migrations only ever add before they remove (see CLAUDE.md).
 */
export function imageCompatibility(imageSchema: string | null, kitSchema: string): ImageCompatibility {
  if (!imageSchema) return "unknown";
  return imageSchema < kitSchema ? "older" : "compatible";
}
