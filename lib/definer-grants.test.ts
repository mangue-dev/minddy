import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * MIN-1106: pg_dump writes function ACLs relative to `acldefault()`, so the
 * squashed baseline grants a service-only SECURITY DEFINER function to
 * `service_role` without revoking `anon` and `authenticated`. Supabase's
 * default privileges grant both roles at CREATE time on a fresh stack, which
 * makes such a function callable with the public anon key. Every baseline
 * definer that the baseline grants to neither client role must be revoked
 * from both by a later migration (or dropped).
 */
const DIR = join(process.cwd(), "supabase", "migrations");
const files = readdirSync(DIR).filter((name) => name.endsWith(".sql")).sort();
const baselineName = files.find((name) => name.endsWith("_baseline.sql"));

function serviceOnlyBaselineDefiners(baseline: string): string[] {
  const definers = new Set<string>();
  const createRe = /CREATE OR REPLACE FUNCTION "public"\."(\w+)"\([^]*?AS \$/g;
  for (const match of baseline.matchAll(createRe)) {
    if (/SECURITY DEFINER/.test(match[0])) definers.add(match[1]);
  }
  const clientGranted = new Set<string>();
  const grantRe = /GRANT (?:ALL|EXECUTE) ON FUNCTION "public"\."(\w+)"\([^;]*\) TO "(anon|authenticated)";/g;
  for (const match of baseline.matchAll(grantRe)) clientGranted.add(match[1]);
  return [...definers].filter((name) => !clientGranted.has(name)).sort();
}

function namesRevokedOrDroppedLater(later: string[]): Set<string> {
  const out = new Set<string>();
  for (const sql of later) {
    for (const match of sql.matchAll(/(?:REVOKE[^;]*ON FUNCTION|DROP FUNCTION(?: IF EXISTS)?)\s+(?:"?public"?\.)?"?(\w+)"?[^;]*;/gi)) {
      const statement = match[0];
      if (/^DROP/i.test(statement) || (/\banon\b/i.test(statement) && /\bauthenticated\b/i.test(statement))) {
        out.add(match[1]);
      }
    }
    // A DO loop that revokes both roles from every name of its array.
    if (/REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated/.test(sql)) {
      for (const match of sql.matchAll(/'(\w+)'/g)) out.add(match[1]);
    }
  }
  return out;
}

describe("service-only SECURITY DEFINER grants", () => {
  it("revokes anon and authenticated from every service-only baseline definer", () => {
    expect(baselineName).toBeDefined();
    const baseline = readFileSync(join(DIR, baselineName!), "utf8");
    const later = files
      .filter((name) => name > baselineName!)
      .map((name) => readFileSync(join(DIR, name), "utf8"));
    const serviceOnly = serviceOnlyBaselineDefiners(baseline);
    expect(serviceOnly.length).toBeGreaterThan(0);
    const covered = namesRevokedOrDroppedLater(later);
    expect(serviceOnly.filter((name) => !covered.has(name))).toEqual([]);
  });
});
