import { spawn, execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

// Opt-in like routine-events.integration.test.ts: a disposable PostgreSQL
// container, never a connection URL. MINDDY_ROUTINE_DB_TEST=1 enables it.
const enabled = process.env.MINDDY_ROUTINE_DB_TEST === "1";
const container = `minddy-column-emptied-test-${randomUUID()}`;
const owner = randomUUID(), routine = randomUUID();
let project = "";

function sql(statement: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn("docker", ["exec", "-i", container, "psql", "-XAtq", "-v", "ON_ERROR_STOP=1", "-U", "postgres"], { stdio: ["pipe", "pipe", "pipe"] });
    let out = "", err = "";
    child.stdout.on("data", chunk => { out += chunk; });
    child.stderr.on("data", chunk => { err += chunk; });
    child.on("error", reject);
    child.on("close", code => code === 0 ? resolve(out.trim()) : reject(new Error(err)));
    child.stdin.end(statement);
  });
}
/** Create issues in `status` and return their ids. */
async function issues(count: number, status = "todo") {
  const ids = Array.from({ length: count }, () => randomUUID());
  await sql(`INSERT INTO issues(id,project_id,status) VALUES${ids.map(id => `('${id}','${project}','${status}')`).join(",")};`);
  return ids;
}
const move = (ids: string[], status: string) => sql(`UPDATE issues SET status='${status}' WHERE id IN (${ids.map(id => `'${id}'`).join(",")});`);
/** The columns journaled as emptied, in order. */
const emptied = async () => (await sql(`SELECT before_state->>'status' FROM routine_events WHERE project_id='${project}' AND event='issue.column_emptied' ORDER BY id;`)).split("\n").filter(Boolean);

describe.skipIf(!enabled)("emptied board columns on isolated PostgreSQL (MIN-1381)", () => {
  beforeAll(async () => {
    execFileSync("docker", ["run", "--name", container, "-e", "POSTGRES_HOST_AUTH_METHOD=trust", "-d", "postgres:17"], { stdio: "pipe" });
    for (let i = 0; i < 100; i++) {
      try { execFileSync("docker", ["exec", container, "pg_isready", "-h", "127.0.0.1", "-U", "postgres"], { stdio: "pipe" }); break; }
      catch { await new Promise(resolve => setTimeout(resolve, 100)); }
    }
    for (const file of [
      "test/routine-events-fixture.sql", "test/numo-event-batches-fixture.sql",
      "supabase/migrations/20270106780000_numo_routine_occurrences.sql",
      "supabase/migrations/20270109200043_enriched_routines.sql",
      "supabase/migrations/20270109200071_routine_event_cascade_guard.sql",
      "supabase/migrations/20270109200103_numo_event_batches.sql",
      "supabase/migrations/20270109200104_numo_event_batches_review.sql",
      "supabase/migrations/20270109200277_routine_column_emptied.sql",
    ]) await sql(readFileSync(file, "utf8"));
  }, 30_000);
  afterAll(() => { if (enabled) execFileSync("docker", ["rm", "-f", container], { stdio: "pipe" }); });
  // A project of its own per case, watched by one event routine.
  beforeEach(async () => {
    project = randomUUID();
    await sql(`DELETE FROM agent_routines; INSERT INTO projects VALUES('${project}','${owner}',NULL);
      INSERT INTO agent_routines(id,project_id,owner_id,title,prompt,trigger_type,trigger) VALUES('${routine}','${project}','${owner}','Test','Test','event','{"type":"event","event":"issue.column_emptied","status":"todo"}');`);
  });

  it("journals the moment the last issue leaves, and nothing else", async () => {
    const [first, last] = await issues(2);
    await issues(1, "backlog");
    await move([first], "in_progress");
    expect(await emptied()).toEqual([]);
    await sql(`UPDATE issues SET priority='high' WHERE id='${last}';`);
    expect(await emptied()).toEqual([]);
    await move([last], "in_progress");
    expect(await emptied()).toEqual(["todo"]);
    // Neither another column's edits, nor a creation or a return in this one.
    await sql(`UPDATE issues SET priority='low' WHERE id='${first}';`);
    await issues(1);
    await move([first], "todo");
    expect(await emptied()).toEqual(["todo"]);
  });

  it("carries the issue that left, its new state and no private text", async () => {
    const [issue] = await issues(1);
    await sql(`UPDATE issues SET status='done',title='private' WHERE id='${issue}';`);
    const event = JSON.parse(await sql(`SELECT row_to_json(e) FROM routine_events e WHERE project_id='${project}' AND event='issue.column_emptied';`));
    expect(event).toMatchObject({ subject_type: "issue", subject_id: issue, before_state: { status: "todo" }, after_state: { status: "done", deleted: null } });
    expect(JSON.stringify(event)).not.toContain("private");
  });

  it("counts a move to the trash, but not the purge or restoration that follows", async () => {
    const [issue] = await issues(1);
    await sql(`UPDATE issues SET deleted_at=now() WHERE id='${issue}';`);
    expect(await emptied()).toEqual(["todo"]);
    await sql(`UPDATE issues SET deleted_at=NULL WHERE id='${issue}';`);
    expect(await emptied()).toEqual(["todo"]);
    await sql(`UPDATE issues SET deleted_at=now() WHERE id='${issue}'; DELETE FROM issues WHERE id='${issue}';`);
    expect(await emptied()).toEqual(["todo", "todo"]);
  });

  it("journals a bulk edit once per column", async () => {
    const moved = [...await issues(3), ...await issues(2, "backlog")];
    await move(moved, "in_progress");
    expect(await emptied()).toEqual(["backlog", "todo"]);
  });

  it("journals once when the last two issues leave at the same time", async () => {
    for (let round = 1; round <= 5; round++) {
      const [a, b] = await issues(2);
      // Each transaction changes its issue before the other one commits.
      const leave = (id: string) => sql(`BEGIN; UPDATE issues SET status='in_progress' WHERE id='${id}'; SELECT pg_sleep(0.05); COMMIT;`);
      await Promise.all([leave(a), leave(b)]);
      expect(await emptied()).toHaveLength(round);
    }
  });

  it("records the causing routine, and honors suppression from the service role only", async () => {
    const as = (role: string, headers: Record<string, string>, id: string) => sql(`BEGIN; SET LOCAL request.jwt.claims='{"role":"${role}"}'; SET LOCAL request.headers='${JSON.stringify(headers)}'; UPDATE issues SET status='done' WHERE id='${id}'; COMMIT;`);
    const suppress = { "x-minddy-routine-suppress": "true" };
    await as("service_role", suppress, (await issues(1))[0]);
    expect(await emptied()).toEqual([]);
    await as("authenticated", suppress, (await issues(1))[0]);
    expect(await emptied()).toEqual(["todo"]);
    await as("service_role", { "x-minddy-routine-cause": routine, "x-minddy-routine-ancestors": JSON.stringify([routine]) }, (await issues(1))[0]);
    const id = await sql(`SELECT max(id) FROM routine_events WHERE project_id='${project}' AND event='issue.column_emptied';`);
    expect(await sql(`SELECT cause_routine_id FROM routine_events WHERE id=${id};`)).toBe(routine);
    expect(await sql(`SELECT id FROM arm_routine_event('${routine}',1,${id});`)).toBe("");
  });

  it("writes nothing in a project no event routine watches", async () => {
    await sql("UPDATE agent_routines SET enabled=false;");
    await move(await issues(1), "done");
    await sql("UPDATE agent_routines SET enabled=true,trigger_type='schedule';");
    await move(await issues(1), "done");
    expect(await emptied()).toEqual([]);
  });

  it("lets a project deletion cascade through its issues", async () => {
    await issues(2);
    await sql(`DELETE FROM agent_routines; DELETE FROM projects WHERE id='${project}';`);
    expect(await sql(`SELECT count(*) FROM routine_events WHERE project_id='${project}';`)).toBe("0");
  });
});
