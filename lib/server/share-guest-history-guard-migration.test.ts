import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * MIN-1065: a share guest's history rows reference `share_guests` with
 * ON DELETE SET NULL. The history guard refuses any change that does not
 * advance the encryption revision, unless the changed column is attribution a
 * foreign key may clear. Leaving `guest_id` out of that list blocked the
 * deletion of every project a guest had written in.
 */

const dir = path.join(process.cwd(), "supabase/migrations");
const files = readdirSync(dir).filter((file) => file.endsWith(".sql")).sort();

/** The latest definition of the guard, across migrations. */
function latestGuard(): string {
  let body = "";
  for (const file of files) {
    const sql = readFileSync(path.join(dir, file), "utf8");
    const match = /CREATE (?:OR REPLACE )?FUNCTION public\.guard_history_encryption\(\)[\s\S]*?\$function\$;/.exec(sql);
    if (match) body = match[0];
  }
  return body;
}

describe("history guard and guest attribution", () => {
  it("lets a foreign key clear guest_id on both sides of the comparison", () => {
    const exemptions = [...latestGuard().matchAll(/to_jsonb\((?:NEW|OLD)\) - ARRAY\[([^\]]+)\]/g)]
      .map((match) => match[1]);
    expect(exemptions).toHaveLength(2);
    for (const list of exemptions) {
      expect(list).toContain("'guest_id'");
      expect(list).toContain("'actor_id'");
      expect(list).toContain("'author_id'");
    }
  });

  it("keeps ignoring the backfill retry column", () => {
    // MIN-1080: rewriting the guard from an old body dropped this exemption,
    // and every backfill attempt on the history tables raised
    // history_revision_must_advance.
    const exemptions = [...latestGuard().matchAll(/to_jsonb\((?:NEW|OLD)\) - ARRAY\[([^\]]+)\]/g)]
      .map((match) => match[1]);
    expect(exemptions).toHaveLength(2);
    for (const list of exemptions) {
      expect(list).toContain("'encryption_attempted_at'");
      expect(list).toContain("'encryption_checked_at'");
    }
  });

  it("covers the guarded tables that reference a share guest", () => {
    const sql = files.map((file) => readFileSync(path.join(dir, file), "utf8")).join("\n");
    for (const table of ["issue_events", "page_versions"]) {
      expect(sql).toMatch(new RegExp(
        `ALTER TABLE public\\.${table}\\s+ADD COLUMN guest_id uuid REFERENCES public\\.share_guests\\(id\\) ON DELETE SET NULL`));
    }
  });
});
