import "server-only";

/** Select string that embeds the N–N category links alongside the issue row. */
export const ISSUE_SELECT = "*, issue_categories(category_id)";

type IssueRow = Record<string, unknown> & {
  issue_categories?: { category_id: string }[] | null;
};

/**
 * Flatten the embedded issue_categories into a `category_ids: string[]` field.
 * `encryption_attempted_at` is the encryption backfill's bookkeeping, which
 * reads raw rows itself: no client reads it, and on a board it weighed more
 * than any other field (MIN-910).
 */
export function mapIssueRow(row: IssueRow) {
  const { issue_categories, automation_override: _archivedOverride,
    encryption_attempted_at: _backfillBookkeeping, ...rest } = row;
  return {
    ...rest,
    category_ids: (issue_categories ?? []).map((c) => c.category_id),
  };
}
