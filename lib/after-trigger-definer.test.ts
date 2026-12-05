import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

/**
 * Deleting an account is one DELETE on `auth.users`, run by GoTrue as
 * `supabase_auth_admin`. Its foreign keys cascade to the owned projects and
 * their rows. Postgres runs the cascades as the tables' owner, but it queues
 * the AFTER triggers they fire and runs them at the end of GoTrue's statement,
 * as `supabase_auth_admin`, which holds no privilege on the public tables.
 * An AFTER DELETE or UPDATE trigger that writes to a table therefore has to
 * run as its owner (`security definer`), or every account that owns a project
 * fails to delete: "Database error deleting user" (December 2026,
 * `purge_issue_relations`).
 *
 * The inventory read here is the reviewed snapshot of the database functions
 * and triggers (docs/security/encryption/README.md).
 */

type Inventory = {
  functions: Record<string, { securityDefiner: boolean; relations: string[] }>;
  triggers: Record<string, { function: string; definition: string }>;
};

const inventory = JSON.parse(
  readFileSync(join(import.meta.dirname, "..", "docs", "security", "encryption", "sql-consumers.json"), "utf8"),
) as Inventory;

/**
 * Invoker AFTER triggers no account deletion can reach, each with the reason.
 */
const INVOKER_ALLOWED: Record<string, string> = {
  // Fires only when a database page's schema is edited, which no cascade
  // does; it runs under the editor's own policies on purpose.
  "pages.pages_remove_deleted_database_properties": "schema edits only",
};

/** AFTER triggers on DELETE or UPDATE whose function runs as the caller and names a table. */
export function invokerAfterTriggers(source: Inventory): string[] {
  return Object.entries(source.triggers)
    .filter(([, trigger]) => /\bAFTER\b[^]*?\b(DELETE|UPDATE)\b[^]*?\bON\b/.test(trigger.definition))
    .filter(([, trigger]) => {
      const fn = source.functions[trigger.function];
      return fn !== undefined && !fn.securityDefiner && fn.relations.length > 0;
    })
    .map(([name]) => name)
    .sort();
}

describe("AFTER triggers reached by an account deletion", () => {
  it("run as their owner when they write to a table", () => {
    const offenders = invokerAfterTriggers(inventory).filter((name) => !(name in INVOKER_ALLOWED));
    expect(offenders).toEqual([]);
  });

  it("flags an invoker AFTER DELETE trigger that names a table", () => {
    const sample: Inventory = {
      functions: {
        "purge()": { securityDefiner: false, relations: ["issue_relations"] },
        "stamp()": { securityDefiner: true, relations: ["issues"] },
      },
      triggers: {
        "issues.purge": { function: "purge()", definition: "CREATE TRIGGER purge AFTER DELETE ON issues FOR EACH ROW EXECUTE FUNCTION purge()" },
        "issues.stamp": { function: "stamp()", definition: "CREATE TRIGGER stamp AFTER UPDATE ON issues FOR EACH ROW EXECUTE FUNCTION stamp()" },
        "issues.guard": { function: "purge()", definition: "CREATE TRIGGER guard BEFORE DELETE ON issues FOR EACH ROW EXECUTE FUNCTION purge()" },
      },
    };
    expect(invokerAfterTriggers(sample)).toEqual(["issues.purge"]);
  });
});
