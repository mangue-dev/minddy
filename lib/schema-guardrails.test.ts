import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";
import { BASELINE_MIGRATION, canonicalSql } from "@/test/sql-migrations";

/**
 * Schema guardrail: what was hardened once must stay hardened.
 *
 * MIN-118 closed four doors and MIN-338 found them open again, through
 * oversight rather than intent. Each faulty migration (`pages` and its DELETE,
 * `ai_usage_run_spend` and its definer, agent `*_select` policies without a TO
 * clause) looked fine on its own; the rule only lived in a comment of a file
 * nobody had a reason to open.
 *
 * This test enforces those rules on the migrations themselves. It replays
 * them in order, the baseline included, and checks the state they leave
 * behind: `create or replace` keeps a function's grants and a re-created
 * policy keeps its table's triggers, so a per-file check over-reports, while
 * the final state is what the database actually serves. The live state is
 * also probed by `node scripts/security-probe.mjs`, which exercises the same
 * invariants through PostgREST with the real anon key and a real JWT.
 *
 * When this test fails, the fix is almost never to edit an old migration
 * (production already applied it): add a migration that closes what is open.
 */

const ROOT = join(import.meta.dirname, "..");
const MIGRATIONS = join(ROOT, "supabase", "migrations");

/** The baseline includes the last sweep. Statement-level rules apply to the files after it. */
const SWEEP = BASELINE_MIGRATION.split("_")[0];

/**
 * The `security definer` functions that `authenticated` may execute. Policy
 * expressions call them, so revoking them makes the whole policy RAISE (same
 * reason as `20260926093000_definer_grants_sweep.sql`): a family, not a list,
 * because a list does not know the functions written after it.
 */
const POLICY_HELPERS =
  /^(can_access_.*|can_comment_.*|can_write_.*|can_watch_.*|is_project_member|is_project_owner|.*_quota_ok)$/;

/**
 * The other definers a signed-in client calls directly. Each checks its
 * caller itself; adding one here is a deliberate review step.
 */
const CLIENT_DEFINERS = new Set([
  "accessible_project_ids",
  "attachment_browser_upload_allowed",
  "auth_session_is_current",
  "delete_comment_thread_atomic",
  "is_numo_background_conversation",
  "is_numo_routine_conversation",
  "mfa_aal_ok",
  "move_app_tab",
  "mutate_app_tab",
  "realtime_topic_is_current",
  "realtime_topic_tables_changed_since",
  "realtime_topics_changed_since",
  "resolve_realtime_topic",
]);

/**
 * Tables whose `project_id` is frozen by a guard other than
 * `freeze_project_id`: the trigger function that pins it, by table.
 * `guard_comment_client_update` lets clients change the body only.
 */
const FROZEN_BY_GUARD: Record<string, string> = {
  comments: "guard_comment_client_update",
};

/** The roles a policy may target. Never `public` or `anon`. */
const ALLOWED_POLICY_ROLES = new Set(["authenticated", "service_role"]);

type Migration = { version: string; file: string; sql: string; statements: string[] };

/**
 * Splits a SQL file into statements, comments removed.
 *
 * Dollar quoting is the delicate part: a body `$$ … ; -- … $$` holds `;` and
 * `--` that neither end a statement nor start a comment. The scan therefore
 * walks character by character instead of `split(";")`, and copies bodies
 * whole: a sweep's loop lives in its body, and the rules below read it.
 */
function statementsOf(sql: string): string[] {
  const out: string[] = [];
  let current = "";
  let i = 0;
  while (i < sql.length) {
    const rest = sql.slice(i);
    const tag = /^\$[A-Za-z_]*\$/.exec(rest);
    if (tag) {
      const end = sql.indexOf(tag[0], i + tag[0].length);
      const stop = end === -1 ? sql.length : end + tag[0].length;
      current += sql.slice(i, stop);
      i = stop;
      continue;
    }
    if (rest.startsWith("--")) {
      const nl = sql.indexOf("\n", i);
      i = nl === -1 ? sql.length : nl;
      continue;
    }
    if (rest.startsWith("'")) {
      const end = sql.indexOf("'", i + 1);
      const stop = end === -1 ? sql.length : end + 1;
      current += sql.slice(i, stop);
      i = stop;
      continue;
    }
    if (sql[i] === ";") {
      out.push(current.trim());
      current = "";
      i += 1;
      continue;
    }
    current += sql[i];
    i += 1;
  }
  if (current.trim()) out.push(current.trim());
  return out.filter(Boolean).map((s) => s.replace(/\s+/g, " "));
}

/**
 * Splits the RAW text, then canonicalizes each statement. Canonicalizing first
 * folds every line break away, so the first `--` comment used to swallow the
 * rest of the file and every rule passed on an empty list (MIN-1106).
 */
function parse(file: string, sql: string): Migration {
  return {
    version: file.split("_")[0],
    file,
    sql: canonicalSql(sql),
    statements: statementsOf(sql).map(canonicalSql).filter(Boolean),
  };
}

const migrations: Migration[] = readdirSync(MIGRATIONS)
  .filter((f) => f.endsWith(".sql"))
  .sort()
  .map((file) => parse(file, readFileSync(join(MIGRATIONS, file), "utf8")));

/** Files subject to the statement-level rules: those written after the last sweep. */
const after = migrations.filter((m) => m.version > SWEEP);

/**
 * Tables carrying `project_id`, accumulated over ALL migrations: the column
 * can arrive well after its table was created.
 */
function projectScopedTables(all: Migration[], upTo: string): Set<string> {
  const tables = new Set<string>();
  for (const m of all) {
    if (m.version > upTo) break;
    // The baseline is a pg_dump: its CREATE TABLE statements hold
    // expressions the small statement splitter need not understand, but the
    // closing `);` stays stable.
    const creates =
      /create table (?:if not exists )?(?:public\.)?(\w+)\s*\(([\s\S]*?)\);/gi;
    for (const create of m.sql.matchAll(creates)) {
      if (/\bproject_id\b/i.test(create[2])) tables.add(create[1]);
    }
    for (const st of m.statements) {
      const alter = /^alter table (?:public\.)?(\w+)\b/i.exec(st);
      if (alter && /\badd column\b[\s\S]*\bproject_id\b/i.test(st)) tables.add(alter[1]);
    }
  }
  return tables;
}

// ── Function signatures ───────────────────────────────────────────────────
// Postgres keys a function by name AND argument types: a changed signature
// is a new function, born with the default grants. pg_dump writes argument
// names in its grants, migrations usually do not, so both are reduced to
// their types.

const MULTIWORD_TYPES = new Set([
  "timestamp with time zone",
  "timestamp without time zone",
  "time with time zone",
  "time without time zone",
  "double precision",
  "character varying",
  "bit varying",
]);

const TYPE_ALIASES: Record<string, string> = {
  int: "integer",
  int4: "integer",
  int8: "bigint",
  int2: "smallint",
  bool: "boolean",
  float8: "double precision",
  float4: "real",
  "timestamp with time zone": "timestamptz",
  "character varying": "varchar",
  "time with time zone": "timetz",
  "timestamp without time zone": "timestamp",
};

/** Splits on the commas that sit outside parentheses. */
function topLevelSplit(text: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = "";
  for (const ch of text) {
    if (ch === "(") depth += 1;
    if (ch === ")") depth -= 1;
    if (ch === "," && depth === 0) {
      parts.push(current);
      current = "";
    } else current += ch;
  }
  if (current.trim()) parts.push(current);
  return parts.map((p) => p.trim()).filter(Boolean);
}

/** `p_id uuid default null` → `uuid`; an OUT parameter is not part of the signature. */
function argumentType(param: string): string | null {
  let text = param.replace(/\s+(?:default|=)\s[\s\S]*$/i, "").trim();
  const mode = /^(in|out|inout|variadic)\s+/i.exec(text);
  if (mode) {
    if (mode[1].toLowerCase() === "out") return null;
    text = text.slice(mode[0].length);
  }
  const bare = text.replace(/\(.*\)/, "").replace(/\[\]/g, "").trim();
  if (bare.split(" ").length > 1 && !MULTIWORD_TYPES.has(bare)) {
    text = text.slice(text.indexOf(" ") + 1);
  }
  const type = text.replace(/^public\./, "").replace(/\(.*\)/, "").trim();
  const array = type.endsWith("[]") ? "[]" : "";
  const base = type.replace(/\[\]$/, "");
  return (TYPE_ALIASES[base] ?? base) + array;
}

/** `f(p uuid, q text)` → `f(uuid,text)`, or `f` when the reference gives no argument list. */
function functionKey(ref: string): { name: string; key: string | null } | null {
  const match = /^(?:public\.)?(\w+)\s*(?:\(([\s\S]*)\))?$/.exec(ref.trim());
  if (!match) return null;
  if (match[2] === undefined) return { name: match[1], key: null };
  const types = topLevelSplit(match[2]).map(argumentType).filter((t): t is string => t !== null);
  return { name: match[1], key: `${match[1]}(${types.join(",")})` };
}

/** The text between the `(` that follows `at` and its matching `)`. */
function balancedFrom(st: string, at: number): { inner: string; end: number } | null {
  const open = st.indexOf("(", at);
  if (open === -1) return null;
  let depth = 0;
  for (let i = open; i < st.length; i += 1) {
    if (st[i] === "(") depth += 1;
    if (st[i] === ")") {
      depth -= 1;
      if (depth === 0) return { inner: st.slice(open + 1, i), end: i + 1 };
    }
  }
  return null;
}

// ── The rules ─────────────────────────────────────────────────────────────
// Each returns its faults as `file : what is wrong`. They run twice below:
// on the real migrations, and on synthetic files that carry the fault, so a
// rule that silently reads nothing cannot stay green.

/** Without a `TO` clause, a policy applies to `public`, and so to `anon`. */
function policiesTargetARole(files: Migration[]): string[] {
  const offenders: string[] = [];
  for (const m of files) {
    for (const st of m.statements) {
      const policy = /^create policy (\w+) on (?:public\.)?(\w+)\b/i.exec(st);
      if (!policy) continue;
      const to = /\bto ([\w\s,]+?)\s+(?:using|with check)\b/i.exec(st);
      if (!to) {
        offenders.push(`${m.file} : ${policy[1]} has no TO clause`);
        continue;
      }
      for (const role of to[1].split(",").map((r) => r.trim().toLowerCase())) {
        if (!ALLOWED_POLICY_ROLES.has(role)) {
          offenders.push(`${m.file} : ${policy[1]} targets \`${role}\``);
        }
      }
    }
  }
  return offenders;
}

/**
 * A table without RLS is readable and writable with the anon key as soon as a
 * GRANT reaches it. Revoking the grants is not enough: that left
 * `issue_encryption_scopes` one GRANT away from exposure (MIN-1287). A
 * server-only table enables RLS too, without a policy.
 */
function tablesWithoutRls(files: Migration[]): string[] {
  const secured = new Map<string, { file: string; rls: boolean }>();
  for (const m of files) {
    for (const st of m.statements) {
      const create = /^create (?:unlogged )?table (if not exists )?(?:public\.)?(\w+)(?![\w.])/i.exec(st);
      if (create && !(create[1] && secured.has(create[2]))) secured.set(create[2], { file: m.file, rls: false });

      const alter = /^alter table (?:if exists )?(?:only )?(?:public\.)?(\w+)(?![\w.])(.*)$/i.exec(st);
      const table = alter && secured.get(alter[1]);
      if (table) {
        const change = /\b(enable|disable) row level security\b/i.exec(alter[2]);
        if (change) secured.set(alter[1], { file: m.file, rls: change[1].toLowerCase() === "enable" });
        const renamed = /^ rename to (\w+)/i.exec(alter[2]);
        if (renamed) {
          secured.delete(alter[1]);
          secured.set(renamed[1], table);
        }
      }

      const drop = /^drop table (?:if exists )?(.+?)(?: cascade| restrict)?$/i.exec(st);
      if (drop) for (const name of drop[1].split(",")) secured.delete(name.trim().replace(/^public\./i, ""));
    }
  }
  return [...secured].filter(([, { rls }]) => !rls)
    .map(([table, { file }]) => `${file} : ${table} has no \`enable row level security\``);
}

type DefinerState = { file: string; definer: boolean; open: Set<string> };

/**
 * Replays function creation, grants and revokes over every migration and
 * returns the state they leave.
 *
 * Outside the baseline, a new function is born executable by `public`, and
 * the Supabase bootstrap's `alter default privileges … grant all on functions
 * to anon, authenticated` opens it to both roles: `revoke … from public` IS
 * NOT ENOUGH, the exact form that left `get_ai_run_spend` open. `create or
 * replace` of an existing signature keeps its grants. Inside the baseline
 * (a pg_dump), the dump states each ACL in full: only `public` is implied.
 */
function replayFunctionGrants(all: Migration[]): Map<string, DefinerState> {
  const fns = new Map<string, DefinerState>();
  const targets = (ref: string): string[] => {
    const fn = functionKey(ref);
    if (!fn) return [];
    if (fn.key) return fns.has(fn.key) ? [fn.key] : [];
    return [...fns.keys()].filter((k) => k.startsWith(`${fn.name}(`));
  };
  for (const m of all) {
    const baseline = m.version === SWEEP;
    for (const st of m.statements) {
      const create = /^create (or replace )?function (?:public\.)?(\w+)\s*\(/i.exec(st);
      if (create) {
        const args = balancedFrom(st, create[0].length - 1);
        const fn = args && functionKey(`${create[2]}(${args.inner})`);
        if (!fn?.key) continue;
        const bodyAt = st.search(/\$[A-Za-z_]*\$/);
        const header = bodyAt === -1 ? st : st.slice(0, bodyAt);
        const definer = /\bsecurity definer\b/i.test(header);
        const existing = fns.get(fn.key);
        if (existing && create[1]) {
          existing.definer = definer;
          existing.file = m.file;
        } else {
          fns.set(fn.key, {
            file: m.file,
            definer,
            open: new Set(baseline ? ["public"] : ["public", "anon", "authenticated"]),
          });
        }
        continue;
      }
      const drop = /^drop function (?:if exists )?([\s\S]+?)(?: cascade| restrict)?$/i.exec(st);
      if (drop) {
        for (const ref of topLevelSplit(drop[1])) for (const key of targets(ref)) fns.delete(key);
        continue;
      }
      const acl = /^(grant|revoke) (?:grant option for )?[\w\s,]+? on (?:function|routine)s? ([\s\S]+?) (to|from) ([\w\s,]+?)(?: granted by \w+)?(?: cascade| restrict)?$/i.exec(st);
      if (acl) {
        const roles = acl[4].split(",").map((r) => r.trim().toLowerCase());
        const refs = /^all (?:function|routine)s in schema public$/i.test(acl[2])
          ? [...fns.keys()]
          : topLevelSplit(acl[2]).flatMap(targets);
        for (const key of refs) {
          const state = fns.get(key);
          if (!state) continue;
          for (const role of roles) {
            if (acl[1].toLowerCase() === "grant") state.open.add(role);
            else state.open.delete(role);
          }
        }
        continue;
      }
      // A sweep, copied: closes every definer at once.
      if (/^do /i.test(st) && /revoke all on function/i.test(st) && /prosecdef/i.test(st)) {
        for (const state of fns.values()) {
          if (!state.definer) continue;
          for (const role of ["public", "anon", "authenticated"]) state.open.delete(role);
        }
      }
    }
  }
  return fns;
}

/**
 * Every definer written after the sweep pins its `search_path`, and no
 * definer is left executable by `anon`, nor by `authenticated` unless it is
 * a policy helper or a reviewed client entry point.
 */
function definersAreClosed(files: Migration[], all: Migration[] = files): string[] {
  const offenders: string[] = [];
  for (const m of files) {
    for (const st of m.statements) {
      const fn = /^create (?:or replace )?function (?:public\.)?(\w+)\s*\(/i.exec(st);
      if (!fn) continue;
      const bodyAt = st.search(/\$[A-Za-z_]*\$/);
      const header = bodyAt === -1 ? st : st.slice(0, bodyAt);
      if (/\bsecurity definer\b/i.test(header) && !/\bset search_path\b/i.test(header)) {
        offenders.push(`${m.file} : ${fn[1]} has no \`set search_path\``);
      }
    }
  }
  for (const [key, state] of replayFunctionGrants(all)) {
    if (!state.definer) continue;
    const name = key.slice(0, key.indexOf("("));
    const anon = state.open.has("anon") || state.open.has("public");
    const authenticated = state.open.has("authenticated") || state.open.has("public");
    if (anon) {
      offenders.push(`${state.file} : ${key} stays executable by anon (revoke … from public, anon, authenticated)`);
    } else if (authenticated && !POLICY_HELPERS.test(name) && !CLIENT_DEFINERS.has(name)) {
      offenders.push(`${state.file} : ${key} stays executable by authenticated`);
    }
  }
  return offenders;
}

/**
 * A `with check` only sees the NEW row: it cannot pin `project_id`. Opening
 * UPDATE on a project-scoped table without a trigger that freezes the column
 * lets a member move the row into another of their projects.
 */
function updatePoliciesFreezeProjectId(all: Migration[]): string[] {
  const scoped = projectScopedTables(all, "99999999999999");
  const updatable = new Map<string, string>();
  const frozen = new Set<string>();
  let sweptAt = "";
  for (const m of all) {
    for (const st of m.statements) {
      const policy = /^create policy (\w+) on (?:public\.)?(\w+) (?:as \w+ )?for (update|all)\b/i.exec(st);
      if (policy && scoped.has(policy[2])) updatable.set(policy[2], `${m.file} : ${policy[1]}`);
      const trigger = /^create (?:or replace )?(?:constraint )?trigger \w+ .*? on (?:public\.)?(\w+) .*execute (?:function|procedure) (?:public\.)?(\w+)\(/i.exec(st);
      if (trigger && (trigger[2] === "freeze_project_id" || FROZEN_BY_GUARD[trigger[1]] === trigger[2])) {
        frozen.add(trigger[1]);
      }
      // A loop that installs the freeze on every project-scoped table.
      if (/^do /i.test(st) && /freeze_project_id/i.test(st) && /create trigger/i.test(st)) sweptAt = m.version;
    }
  }
  const swept = projectScopedTables(all, sweptAt || "0");
  return [...updatable]
    .filter(([table]) => !frozen.has(table) && !swept.has(table))
    .map(([table, where]) => `${where} opens UPDATE on ${table} without freezing \`project_id\``);
}

// ── The real migrations ───────────────────────────────────────────────────

describe("schema guardrail", () => {
  it("has no duplicate migration versions", () => {
    // The recurring trap: the version is the primary key of the remote
    // registry. When two files share it, the second stays pending FOREVER,
    // silently skipped by `db push` (happened twice).
    const seen = new Map<string, string[]>();
    for (const m of migrations) seen.set(m.version, [...(seen.get(m.version) ?? []), m.file]);
    expect([...seen.values()].filter((files) => files.length > 1)).toEqual([]);
  });

  it("has the reference sweep", () => {
    // If the constant named no file, everything else would pass without
    // inspecting anything.
    expect(migrations.some((m) => m.version === SWEEP)).toBe(true);
  });

  it("reads every statement of every migration", () => {
    // The first `--` comment once hid the rest of each file (MIN-1106).
    const blind = migrations.filter((m) => /;/.test(m.sql) && m.statements.length === 0);
    expect(blind.map((m) => m.file)).toEqual([]);
    const baseline = migrations.find((m) => m.version === SWEEP);
    expect(baseline?.statements.length).toBeGreaterThan(1000);
  });

  it("identifies the project-scoped tables from the baseline", () => {
    expect(projectScopedTables(migrations, SWEEP)).toContain("issues");
  });

  it("every policy explicitly targets a role, never `public` or `anon`", () => {
    expect(policiesTargetARole(after)).toEqual([]);
  });

  it("every table has RLS enabled once all migrations are applied", () => {
    expect(tablesWithoutRls(migrations)).toEqual([]);
  });

  it("every `security definer` pins its search_path and is closed to anon and authenticated", () => {
    expect(definersAreClosed(after, migrations)).toEqual([]);
  });

  it("every UPDATE policy on a table with `project_id` is backed by a freeze", () => {
    expect(updatePoliciesFreezeProjectId(migrations)).toEqual([]);
  });
});

// ── The rules themselves ──────────────────────────────────────────────────
// The four mistakes of MIN-338, written as they were committed, next to
// their correct form. This block proves that the one above looks at
// something.

const later = (sql: string) => [parse("29990101000000_probe.sql", sql)];

describe("schema guardrail — the mistakes it catches", () => {
  it("catches a policy without a TO clause and allows `to authenticated`", () => {
    // As written in 20261126090000 and the following files.
    expect(
      policiesTargetARole(
        later("create policy comments_select on public.comments for select using (true);")
      )
    ).toHaveLength(1);
    expect(policiesTargetARole(later("create policy p on public.t for select to anon using (true);")))
      .toHaveLength(1);
    expect(
      policiesTargetARole(
        later("create policy p on public.t for select to authenticated using (true);")
      )
    ).toEqual([]);
  });

  it("catches a table left without RLS, even with its grants revoked", () => {
    const create = "create table public.t (id uuid primary key);\n";
    const enable = "alter table public.t enable row level security;\n";
    expect(tablesWithoutRls(later(create))).toHaveLength(1);
    // The exact form of issue_encryption_scopes (20270107130000).
    expect(tablesWithoutRls(later(create + "revoke all on public.t from public, anon, authenticated;")))
      .toHaveLength(1);
    expect(tablesWithoutRls(later(create + enable))).toEqual([]);
    expect(tablesWithoutRls(later(create + enable + create.replace("table", "table if not exists")))).toEqual([]);
    expect(tablesWithoutRls(later(create + enable + enable.replace("enable", "disable")))).toHaveLength(1);
    expect(tablesWithoutRls(later(create + "drop table public.t;"))).toEqual([]);
  });

  it("reads past a leading comment", () => {
    // The fault the parser used to miss: every file opens with a header.
    const leaky = later(
      "-- Header comment.\n" +
        "create function public.leak(p uuid) returns numeric language sql " +
        "security definer set search_path = public as $$ select 1 $$;"
    );
    expect(leaky[0].statements).toHaveLength(1);
    expect(definersAreClosed(leaky)).toHaveLength(1);
  });

  it("catches a definer that revokes only `from public`", () => {
    // The exact form of get_ai_run_spend (20261118090000).
    const leaky =
      "create function public.get_ai_run_spend(p uuid) returns numeric language sql " +
      "security definer set search_path = public as $$ select 1 $$;\n" +
      "revoke all on function public.get_ai_run_spend(uuid) from public;";
    expect(definersAreClosed(later(leaky))).toHaveLength(1);

    const closed = leaky.replace("from public;", "from public, anon, authenticated;");
    expect(definersAreClosed(later(closed))).toEqual([]);
  });

  it("keeps the grants of a replaced function, but not of a new signature", () => {
    const closed = later(
      "create function public.f(p uuid) returns int language sql security definer " +
        "set search_path = '' as $$ select 1 $$;\n" +
        "revoke all on function public.f(uuid) from public, anon, authenticated;\n" +
        "create or replace function public.f(p_id uuid) returns int language sql security definer " +
        "set search_path = '' as $$ select 2 $$;"
    );
    expect(definersAreClosed(closed)).toEqual([]);

    const overload = later(
      closed[0].statements.join(";\n") +
        ";\ncreate or replace function public.f(p uuid, q text) returns int language sql " +
        "security definer set search_path = '' as $$ select 3 $$;"
    );
    expect(definersAreClosed(overload)).toEqual([
      "29990101000000_probe.sql : f(uuid,text) stays executable by anon (revoke … from public, anon, authenticated)",
    ]);
  });

  it("catches a definer whose search_path floats", () => {
    const floating =
      "create function public.f() returns numeric language sql security definer as $$ select 1 $$;\n" +
      "revoke all on function public.f() from public, anon, authenticated;";
    expect(definersAreClosed(later(floating))).toHaveLength(1);
  });

  it("requires a new trigger definer to give up its anon and authenticated grants", () => {
    const trigger =
      "create function public.notify() returns trigger language plpgsql security definer " +
      "set search_path = public as $$ begin return new; end $$;";
    expect(definersAreClosed(later(trigger))).toHaveLength(1);
    expect(
      definersAreClosed(later(trigger + "\nrevoke all on function public.notify() from public, anon, authenticated;"))
    ).toEqual([]);
  });

  it("lets a policy helper stay open to authenticated, never to anon", () => {
    const helper =
      "create function public.can_watch_thing(t text) returns boolean language sql " +
      "security definer set search_path = public as $$ select true $$;\n";
    expect(
      definersAreClosed(later(helper + "revoke all on function public.can_watch_thing(text) from public, anon;"))
    ).toEqual([]);
    expect(definersAreClosed(later(helper))).toHaveLength(1);
  });

  it("catches an open UPDATE policy without the `project_id` freeze", () => {
    const table = "create table public.t (id uuid primary key, project_id uuid not null);\n";
    const policy =
      "create policy t_update on public.t for update to authenticated " +
      "using (public.can_access_project(project_id)) with check (public.can_access_project(project_id));";
    expect(updatePoliciesFreezeProjectId(later(table + policy))).toHaveLength(1);
    expect(
      updatePoliciesFreezeProjectId(
        later(
          table + policy + "\ncreate trigger t_freeze_project_id before update of project_id on public.t " +
            "for each row execute function public.freeze_project_id();"
        )
      )
    ).toEqual([]);
  });

  it("splits a dollar-quoted body without being cut by its `;` characters", () => {
    const st = statementsOf(
      "create function public.f() returns void language plpgsql as $$ begin -- ; not a comment\n" +
        " perform 1; perform 2; end $$;\nselect 1;"
    );
    expect(st).toHaveLength(2);
    expect(st[1]).toBe("select 1");
  });
});
