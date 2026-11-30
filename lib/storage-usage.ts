/**
 * Storage charged to an account (MIN-1045), as the Usage & billing page shows
 * it. The database owns the figures (`account_storage_usage`); this module
 * holds the category order and the display arithmetic shared by both sides.
 */

/** Display order: files first, largest kinds of content before the rows. */
export const STORAGE_CATEGORIES = [
  "attachments",
  "pages",
  "inline",
  "numo",
  "pullRequests",
  "data",
] as const;

export type StorageCategoryId = (typeof STORAGE_CATEGORIES)[number];

export interface StorageUsage {
  /** Storage included in the plan of the account, in bytes. */
  limitBytes: number;
  /** Sum of every category: the figure the quota compares with the limit. */
  usedBytes: number;
  /** One entry per category, in the order of `STORAGE_CATEGORIES`. */
  categories: Array<{ id: StorageCategoryId; bytes: number }>;
}

/** Category names as the database function returns them. */
const DATABASE_CATEGORY: Record<string, StorageCategoryId> = {
  attachments: "attachments",
  pages: "pages",
  inline: "inline",
  numo: "numo",
  pull_requests: "pullRequests",
  data: "data",
};

/**
 * Builds the usage from the rows of `account_storage_usage`. A category the
 * database did not return weighs nothing; an unknown one still counts in the
 * total, under the rows, so the total never disagrees with the quota.
 */
export function storageUsageFromRows(
  rows: ReadonlyArray<{ category: string; bytes: number | string | null }>,
  limitBytes: number,
): StorageUsage {
  const totals = new Map<StorageCategoryId, number>();
  for (const row of rows) {
    const bytes = Number(row.bytes);
    if (!Number.isFinite(bytes) || bytes <= 0) continue;
    const id = DATABASE_CATEGORY[row.category] ?? "data";
    totals.set(id, (totals.get(id) ?? 0) + bytes);
  }
  const categories = STORAGE_CATEGORIES.map((id) => ({
    id,
    bytes: totals.get(id) ?? 0,
  }));
  return {
    limitBytes,
    usedBytes: categories.reduce((sum, category) => sum + category.bytes, 0),
    categories,
  };
}

/** Share of the limit a number of bytes takes, from 0 to 100. */
export function storagePercent(bytes: number, limitBytes: number): number {
  if (!(limitBytes > 0) || !(bytes > 0)) return 0;
  return Math.min(100, (bytes / limitBytes) * 100);
}

const UNITS = ["kilobyte", "megabyte", "gigabyte", "terabyte"] as const;

/**
 * A stored size in the units of the plan: the plan card promises "100 GB" for
 * 100 × 1024³ bytes, so sizes divide by 1024 here and a full quota reads
 * "100 GB of 100 GB".
 */
export function formatStorageSize(bytes: number, locale: string): string {
  let value = Number.isFinite(bytes) && bytes > 0 ? bytes / 1024 : 0;
  let unit = 0;
  while (value >= 1024 && unit < UNITS.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return new Intl.NumberFormat(locale, {
    style: "unit",
    unit: UNITS[unit],
    unitDisplay: "short",
    maximumFractionDigits: value < 10 && value > 0 ? 1 : 0,
  }).format(value);
}
