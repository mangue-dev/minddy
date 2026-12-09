import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const migration = readFileSync(
  join(process.cwd(), "supabase/migrations/20270109200212_set_based_select_policies.sql"),
  "utf8"
);
const statements = migration
  .replace(/--[^\n]*/g, "")
  .split(";")
  .map((statement) => statement.trim())
  .filter(Boolean);

describe("set-based SELECT policies (MIN-910)", () => {
  it("only alters the predicate of existing SELECT policies", () => {
    expect(statements.length).toBeGreaterThan(0);
    for (const statement of statements) {
      expect(statement).toMatch(/^ALTER POLICY \w+_select(_own)? ON public\.\w+\s+USING /);
      expect(statement).not.toMatch(/WITH CHECK|CREATE|DROP|GRANT|FOR (INSERT|UPDATE|DELETE|ALL)/);
    }
  });

  it("leaves no per-row project helper or bare auth.uid() behind", () => {
    const body = statements.join("\n");
    expect(body).not.toMatch(/can_access_project|is_project_member/);
    expect(body.replaceAll("(SELECT auth.uid())", "")).not.toContain("auth.uid()");
    expect(body).toContain("project_id IN (SELECT public.accessible_project_ids())");
    expect(body).toMatch(/projects_select ON public\.projects\s+USING \(id IN \(SELECT public\.accessible_project_ids\(\)\)\)/);
  });

  it("keeps the soft-delete filters of the policies it rewrites", () => {
    for (const table of ["pages", "agent_routines"]) {
      const statement = statements.find((sql) => sql.includes(`ON public.${table}\n`));
      expect(statement).toContain("deleted_at IS NULL");
    }
  });
});

describe("projects_select after 20270109200214 (MIN-910)", () => {
  const fix = readFileSync(
    join(process.cwd(), "supabase/migrations/20270109200214_projects_select_sees_new_rows.sql"),
    "utf8"
  ).replace(/--[^\n]*/g, "").trim();

  // accessible_project_ids() reads public.projects with the snapshot of the
  // statement's start, so `INSERT ... RETURNING` on projects needs a test
  // that reads the new row itself.
  it("admits the owner from the row itself, so a project can be read back on creation", () => {
    expect(fix).toMatch(
      /^ALTER POLICY projects_select ON public\.projects\s+USING \(\(owner_id = \(SELECT auth\.uid\(\)\)\) OR \(id IN \(SELECT public\.accessible_project_ids\(\)\)\)\);$/
    );
  });

  it("is the last migration to change projects_select", () => {
    const later = readdirSync(join(process.cwd(), "supabase/migrations"))
      .filter((name) => name.slice(0, 14) > "20270109200214")
      .filter((name) => readFileSync(join(process.cwd(), "supabase/migrations", name), "utf8").includes("projects_select"));
    expect(later).toEqual([]);
  });
});
