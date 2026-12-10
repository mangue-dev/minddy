import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/** The definition in force: `marker` in the last migration that contains it. */
function latestFunction(marker: string): string {
  const dir = join(process.cwd(), "supabase/migrations");
  const files = readdirSync(dir).filter((name) => name.endsWith(".sql")).sort().reverse();
  for (const name of files) {
    const sql = readFileSync(join(dir, name), "utf8");
    const start = sql.lastIndexOf(marker);
    if (start >= 0) return sql.slice(start, sql.indexOf("$$;", start) + 3);
  }
  throw new Error(`no migration defines ${marker}`);
}

// Deleting an auth user sets these columns to NULL through foreign keys,
// as GoTrue's role, on pages that may be in the trash (MIN-1106).
describe("account deletion passes the page guards", () => {
  it.each([
    ["FUNCTION public.guard_page_content()", ["created_by", "updated_by", "deleted_by"]],
    ["FUNCTION public.guard_live_page_comment_mutation()", ["author_id", "resolved_by", "api_key_id"]],
  ])("%s lets a cascade that only clears authors through", (marker, columns) => {
    const fn = latestFunction(marker);
    const exemption = fn.indexOf("only_clears_columns(");
    expect(exemption).toBeGreaterThan(-1);
    expect(fn.slice(0, exemption)).toContain("pg_trigger_depth() > 1");
    for (const column of columns) expect(fn).toContain(`'${column}'`);
    // The exemption comes before any refusal.
    expect(exemption).toBeLessThan(fn.indexOf("RAISE EXCEPTION"));
  });
});
