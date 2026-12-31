import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import { recordAcceptedPageWrite } from "./optimistic-page-writes";
import { addRelationOptimistically, beginRelationRemoval } from "./optimistic/relation-writes";
import type { IssueRelation } from "./types";
import {
  canonicalSql,
  migrationFiles,
  readBaseline,
  readMigration,
} from "@/test/sql-migrations";

import {
  applyProjectCounterBump,
  keysForProjectEvent,
  projectCounterBump,
  keysForUserEvent,
  userCatchUpKeysForTable,
  ownEchoCheck,
  ownPageEchoCheck,
  USER_SCOPE_KEYS,
  projectScopeKeys,
  type BroadcastChange,
} from "./realtime-keys";
import { emitPageHead, onPageStreamHeads } from "./page-collaboration-signals";

const PROJECT = "11111111-1111-4111-8111-111111111111";
const PAGE = "44444444-4444-4444-8444-444444444444";

it("refreshes application tabs on account broadcasts and reconnect", () => {
  expect(keysForUserEvent(change("app_tabs"))).toEqual([{ key: ["app-tabs"], refetch: "active" }]);
  expect(USER_SCOPE_KEYS).toContainEqual(["app-tabs"]);
});

it("reads the machines again when one comes online or leaves, and the commands' inbox when one arrives (MIN-1200)", () => {
  expect(keysForUserEvent(change("code_devices"))).toEqual([
    { key: ["code-devices"], refetch: "active" }, { key: ["code-machine-usage"], refetch: "active" }]);
  // A new reading of the plans does not read every machine again (MIN-1431).
  expect(keysForUserEvent(change("code_device_usage"))).toEqual([{ key: ["code-machine-usage"], refetch: "active" }]);
  expect(keysForUserEvent(change("code_session_commands"))).toEqual([{ key: ["code-commands"], refetch: "active" }]);
  expect(keysForUserEvent(change("code_machine_requests"))).toEqual([{ key: ["code-commands"], refetch: "active" }]);
  expect(USER_SCOPE_KEYS).toEqual(expect.arrayContaining([["code-devices"], ["code-commands"]]));
});

it("narrows a load's first catch-up to what one user table feeds (MIN-910)", () => {
  // The page's own tab writes must not re-read the board and every account list.
  expect(userCatchUpKeysForTable("app_tabs")).toEqual([["app-tabs"]]);
  // A project change without its row still refreshes every list it can move.
  expect(userCatchUpKeysForTable("projects")).toEqual(expect.arrayContaining([["projects"]]));
  expect(userCatchUpKeysForTable("projects").length).toBeGreaterThan(1);
  // An unknown table gives nothing, so the whole scope is re-read.
  expect(userCatchUpKeysForTable("something_new")).toEqual([]);
});

function change(
  table: string,
  overrides: Partial<BroadcastChange> = {}
): BroadcastChange {
  return {
    operation: "INSERT",
    table,
    schema: "public",
    record: null,
    old_record: null,
    ...overrides,
  };
}

/** The `pages` line as the trigger broadcasts it (without body, see migration). */
function pageRow(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: PAGE,
    project_id: PROJECT,
    parent_id: null,
    title: "Brief initial",
    icon: null,
    version: 1,
    position: "a0",
    favorite: false,
    deleted_at: null,
    deleted_root_id: null,
    ...overrides,
  };
}

const hasKey = (keys: { key: readonly unknown[] }[], expected: unknown[]) =>
  keys.some((k) => JSON.stringify(k.key) === JSON.stringify(expected));

/* ── PAGES (MIN-346) ───────────────────────────────── ──────────────────
 The original hole: the table was broadcasting (since this same delivery) but
 the switcher did not have a branch for it — the tree remained that of
 loading, and a page created on the web app did not exist for the
 desktop app. */

describe("keysForProjectEvent — pages", () => {
  it("rafraîchit l'arbre du projet quand une page est créée ailleurs", () => {
    const keys = keysForProjectEvent(
      change("pages", { operation: "INSERT", record: pageRow() }),
      PROJECT
    );
    expect(hasKey(keys, ["pages", PROJECT])).toBe(true);
    // And it GOES AGAIN to the server: a mounted tree must be repaint, not only
    // mark yourself expired.
    expect(keys.find((k) => k.key[0] === "pages")?.refetch).toBe("active");
  });

  it("rafraîchit l'arbre sur un renommage, un déplacement, un épinglage", () => {
    for (const patch of [
      { title: "Architecture" },
      { parent_id: PAGE, position: "a1" },
      { favorite: true },
    ]) {
      const keys = keysForProjectEvent(
        change("pages", {
          operation: "UPDATE",
          record: pageRow(patch),
          old_record: pageRow(),
        }),
        PROJECT
      );
      expect(hasKey(keys, ["pages", PROJECT])).toBe(true);
    }
  });

  it("refetches the body of the affected open page", () => {
    const keys = keysForProjectEvent(
      change("pages", { operation: "UPDATE", record: pageRow() }),
      PROJECT
    );
    expect(hasKey(keys, ["page", PAGE])).toBe(true);
    expect(
      keys.find((key) => JSON.stringify(key.key) === JSON.stringify(["page", PAGE]))
        ?.refetch
    ).toBe("active");
  });

  it("bouge la corbeille et l'index de la palette, pas le board cross-projet", () => {
    const keys = keysForProjectEvent(
      change("pages", {
        operation: "UPDATE",
        record: pageRow({ deleted_at: "2026-08-14T09:00:00Z" }),
        old_record: pageRow(),
      }),
      PROJECT
    );
    expect(hasKey(keys, ["me", "trash"])).toBe(true);
    // The palette index has the page titles, but it is marked outdated
    // without request: it is a snapshot which revalidates when opened.
    expect(
      keys.find((k) => JSON.stringify(k.key) === '["me","search-index"]')?.refetch
    ).toBe("none");
    // A page is not a ticket: nothing to ask again from `/api/me/board`.
    expect(hasKey(keys, ["me", "board"])).toBe(false);
  });

  it("does not reload the page list for a write that only advanced the materialized body (MIN-688)", () => {
    const keys = keysForProjectEvent(
      change("pages", {
        operation: "UPDATE",
        record: pageRow({ body_revision: 8, title_revision: 2, version: 4 }),
        old_record: pageRow({ body_revision: 7, title_revision: 2, version: 3 }),
      }),
      PROJECT
    );
    expect(hasKey(keys, ["pages", PROJECT])).toBe(false);
    expect(hasKey(keys, ["app-tab-metadata"])).toBe(false);
    // Without a live session here, the open document still refetches.
    expect(hasKey(keys, ["page", PAGE])).toBe(true);
  });

  it("still reloads the list when the title stream moved", () => {
    const keys = keysForProjectEvent(
      change("pages", {
        operation: "UPDATE",
        record: pageRow({ body_revision: 7, title_revision: 3 }),
        old_record: pageRow({ body_revision: 7, title_revision: 2 }),
      }),
      PROJECT
    );
    expect(hasKey(keys, ["pages", PROJECT])).toBe(true);
  });

  it("leaves the document of a page open in a live session to that session (MIN-688)", () => {
    const stop = onPageStreamHeads(PAGE, () => {});
    try {
      const typing = keysForProjectEvent(
        change("pages", { operation: "UPDATE", record: pageRow({ body_revision: 2 }), old_record: pageRow({ body_revision: 1 }) }),
        PROJECT
      );
      expect(hasKey(typing, ["page", PAGE])).toBe(false);
      // Trashing it still reaches the surface.
      const trashed = keysForProjectEvent(
        change("pages", {
          operation: "UPDATE",
          record: pageRow({ deleted_at: "2026-10-17T10:00:00Z" }),
          old_record: pageRow(),
        }),
        PROJECT
      );
      expect(hasKey(trashed, ["page", PAGE])).toBe(true);
    } finally {
      stop();
    }
  });

  it("rattrape l'arbre après une coupure", () => {
    // The page cache is persisted to disk and its staleTime is five
    // minutes: without this entry, a tab that has slept does not request anything again.
    expect(
      projectScopeKeys(PROJECT).some(
        (key) => JSON.stringify(key) === JSON.stringify(["pages", PROJECT])
      )
    ).toBe(true);
  });

  it("recognizes only the exact echo of an accepted own PATCH", () => {
    const client = new QueryClient(), other = new QueryClient();
    const at = "2026-10-15T10:00:00.123456+00:00";
    recordAcceptedPageWrite(client, { id: PAGE, version: 17, updated_at: at }, ["content", "version"]);
    const echo = (record: Record<string, unknown>) => {
      const event = change("pages", { operation: "UPDATE", record: pageRow(record), old_record: pageRow() });
      return Object.fromEntries(keysForProjectEvent(event, PROJECT).map((invalidation) =>
        [JSON.stringify(invalidation.key), ownPageEchoCheck(event, invalidation)?.(client) ?? false]));
    };
    expect(echo({ version: 17, updated_at: at })).toMatchObject({
      [JSON.stringify(["page", PAGE])]: true, [JSON.stringify(["pages", PROJECT])]: true,
      [JSON.stringify(["app-tab-metadata"])]: true, [JSON.stringify(["me", "trash"])]: false,
    });
    // The same instant in another textual offset is still the same row.
    expect(echo({ version: 17, updated_at: "2026-10-15T12:00:00.123456+02:00" })[JSON.stringify(["page", PAGE])]).toBe(true);
    // A teammate's next version, or a move that keeps the version, is not ours.
    for (const record of [{ version: 18, updated_at: at }, { version: 17, updated_at: "2026-10-15T10:00:01.000000+00:00" }]) {
      expect(Object.values(echo(record)).some(Boolean)).toBe(false);
    }
    const event = change("pages", { operation: "UPDATE", record: pageRow({ version: 17, updated_at: at }) });
    expect(ownPageEchoCheck(event, { key: ["page", PAGE], refetch: "active" })?.(other)).toBe(false);
    // A rename acknowledged locally still refreshes the tab labels.
    recordAcceptedPageWrite(client, { id: PAGE, version: 18, updated_at: at }, ["title"]);
    expect(echo({ version: 18, updated_at: at })).toMatchObject({
      [JSON.stringify(["page", PAGE])]: true, [JSON.stringify(["app-tab-metadata"])]: false,
    });
  });

  it("catches up document bodies after a missed broadcast without treating the tree as their contents", () => {
    expect(projectScopeKeys(PROJECT)).toContainEqual(["pages", PROJECT]);
    expect(projectScopeKeys(PROJECT)).toContainEqual(["page"]);
    expect(projectScopeKeys(PROJECT)).not.toContainEqual(["page", PROJECT]);
  });
});

describe("keysForUserEvent — project counter", () => {
  const OTHER = "66666666-6666-4666-8666-666666666666";
  const stored = { id: PROJECT, owner_id: "owner", name: null, issue_seq: 41, updated_at: "2026-10-15T09:00:00.000000+00:00",
    deleted_at: null, encrypted_content: "ciphertext:v1", encryption_version: 1, content_revision: 7,
    encryption_checked_at: "2026-10-14T09:00:00.000000+00:00", automations: null, smart_assign_rules: null };
  // As broadcast: guard_project_content also increments content_revision on the reservation.
  const bumped = { ...stored, issue_seq: 42, updated_at: "2026-10-15T10:00:00.000000+00:00", content_revision: 8 };
  const update = (record: Record<string, unknown>) => change("projects", { operation: "UPDATE", record, old_record: stored });
  const cachedList = () => {
    const client = new QueryClient();
    client.setQueryData(["projects"], [
      { id: OTHER, name: "Other", updated_at: "2026-10-15T09:30:00.000000+00:00", deleted_at: null },
      { id: PROJECT, name: "Decoded", issue_seq: 41, updated_at: stored.updated_at, deleted_at: null },
    ]);
    return client;
  };

  it("patches an issue number reservation into the list without refetching it", () => {
    expect(projectCounterBump(update(bumped))?.fields).toEqual({ issue_seq: 42, updated_at: bumped.updated_at, content_revision: 8 });
    const client = cachedList();
    expect(keysForUserEvent(update(bumped))).toEqual([]);
    expect(applyProjectCounterBump(client, update(bumped))).toBe(true);
    expect(client.getQueryData(["projects"])).toEqual([
      { id: PROJECT, name: "Decoded", issue_seq: 42, updated_at: bumped.updated_at, deleted_at: null },
      { id: OTHER, name: "Other", updated_at: "2026-10-15T09:30:00.000000+00:00", deleted_at: null },
    ]);
  });

  it("matches the revision bump of the project content guard", () => {
    // Outside encryption maintenance, guard_project_content increments
    // content_revision on every UPDATE, the reservation included.
    const sql = canonicalSql(readMigration("20270109200008_content_backfill_attempt_revisions.sql"));
    expect(sql).toContain("'guard_project_content'");
    expect(sql).toContain("then old.content_revision else old.content_revision+1 end");
    expect(projectCounterBump(update({ ...bumped, content_revision: stored.content_revision }))).not.toBeNull();
  });

  it.each([
    ["a trash", { deleted_at: "2026-10-15T10:00:00.000000+00:00" }],
    ["a content rewrite", { encrypted_content: "ciphertext:v2" }],
    ["a settings change", { smart_assign_rules: { enabled: true } }],
    ["an unknown column", { revision: 2 }],
  ])("keeps the full refresh for %s", (_case, extra) => {
    const client = cachedList();
    const before = client.getQueryData(["projects"]);
    const event = update({ ...bumped, ...extra });
    expect(keysForUserEvent(event).map((k) => k.key)).toEqual([["projects"], ["me", "smart-assign-warnings"], ["me", "triage-counts"]]);
    expect(applyProjectCounterBump(client, event)).toBe(false);
    expect(client.getQueryData(["projects"])).toBe(before);
  });

  it("asks for a refetch when the bumped project is missing, and never regresses a newer row", () => {
    const client = new QueryClient();
    client.setQueryData(["projects"], [{ id: OTHER, updated_at: stored.updated_at }]);
    expect(applyProjectCounterBump(client, update(bumped))).toBe(false);
    const newer = cachedList();
    newer.setQueryData<Record<string, unknown>[]>(["projects"], (rows) => rows!.map((row) =>
      row.id === PROJECT ? { ...row, issue_seq: 43, updated_at: "2026-10-15T11:00:00.000000+00:00" } : row));
    const before = newer.getQueryData(["projects"]);
    expect(applyProjectCounterBump(newer, update(bumped))).toBe(true);
    expect(newer.getQueryData(["projects"])).toBe(before);
    // INSERT and DELETE keep their invalidations.
    expect(keysForUserEvent(change("projects", { record: bumped }))).toHaveLength(3);
    expect(keysForUserEvent(change("projects", { operation: "DELETE", old_record: stored }))).toHaveLength(3);
  });
});

describe("keysForProjectEvent — remote tickets", () => {
  const ISSUE = "55555555-5555-4555-8555-555555555555";
  const board = (event: BroadcastChange) => keysForProjectEvent(event, PROJECT).filter((k) => JSON.stringify(k.key) === '["me","board"]');

  it("names the changed ticket so the board can read it alone", () => {
    const metadata = { id: ISSUE, project_id: PROJECT, updated_at: "2026-10-15T10:00:00.000Z" };
    expect(board(change("issues", { operation: "UPDATE", record: metadata, old_record: metadata })))
      .toEqual([{ key: ["me", "board"], refetch: "active", issueId: ISSUE }]);
    expect(board(change("issue_categories", { operation: "DELETE", old_record: { issue_id: ISSUE, category_id: "c" } })))
      .toEqual([{ key: ["me", "board"], refetch: "active", issueId: ISSUE }]);
    // Without a ticket id the whole board is still refetched.
    expect(board(change("issue_categories", { record: { category_id: "c" } }))).toEqual([{ key: ["me", "board"], refetch: "active" }]);
  });

  it("reads the changed ticket into the project list instead of refetching it whole", () => {
    const metadata = { id: ISSUE, project_id: PROJECT, updated_at: "2026-10-15T10:00:00.000Z" };
    const list = (event: BroadcastChange) => keysForProjectEvent(event, PROJECT)
      .filter((k) => JSON.stringify(k.key) === JSON.stringify(["issues", PROJECT]));
    expect(list(change("issues", { operation: "UPDATE", record: metadata, old_record: metadata })))
      .toEqual([{ key: ["issues", PROJECT], refetch: "active", issueId: ISSUE }]);
    expect(list(change("issue_categories", { record: { issue_id: ISSUE, category_id: "c" } })))
      .toEqual([{ key: ["issues", PROJECT], refetch: "active", issueId: ISSUE }]);
    expect(list(change("issue_categories", { record: { category_id: "c" } })))
      .toEqual([{ key: ["issues", PROJECT], refetch: "active" }]);
  });
});

describe("keysForProjectEvent — issue relations", () => {
  const relation: IssueRelation & Record<string, unknown> = { id: "22222222-2222-4222-8222-222222222222", project_id: PROJECT, source_id: "a", source_type: "issue", target_id: "b", target_type: "issue", type: "blocks" };
  const checks = (client: QueryClient, event: BroadcastChange) => Object.fromEntries(
    keysForProjectEvent(event, PROJECT).map((invalidation) =>
      [JSON.stringify(invalidation.key), ownEchoCheck(event, invalidation)?.(client) ?? false]));

  it("skips only the aggregate board refetch for the echo of our own relation writes", async () => {
    const client = new QueryClient(), other = new QueryClient();
    let confirm!: (row: IssueRelation) => void;
    const added = addRelationOptimistically(client, PROJECT, { source_id: "a", target_id: "b", type: "blocks" },
      () => new Promise((resolve) => { confirm = resolve; }));
    const insert = change("issue_relations", { record: relation });
    // The broadcast leaves at commit, usually before the POST acknowledgement.
    expect(checks(client, insert)).toEqual({ [JSON.stringify(["issue-relations", PROJECT])]: false, [JSON.stringify(["me", "board"])]: true });
    confirm(relation);
    await added;
    expect(checks(client, insert)[JSON.stringify(["me", "board"])]).toBe(true);
    const removal = beginRelationRemoval(client, PROJECT, relation.id);
    removal.settle();
    expect(checks(client, change("issue_relations", { operation: "DELETE", old_record: relation }))[JSON.stringify(["me", "board"])]).toBe(true);
    // Another window, a teammate, Numo or the MCP still refreshes the board.
    expect(checks(other, insert)[JSON.stringify(["me", "board"])]).toBe(false);
    expect(checks(client, change("issue_relations", { record: { ...relation, id: "33333333-3333-4333-8333-333333333333", target_id: "c" } }))[JSON.stringify(["me", "board"])]).toBe(false);
  });
});

/* ── The safeguard: no distributed table must remain silent ─────────────
 This is the fault that MIN-346 corrected, and it raises NOTHING — neither at the
 type-check, nor at execution. The only way to see it happen again is to confront the switcher with the actual list of triggers. */

const baselineSql = canonicalSql(readBaseline());
const allMigrationsSql = canonicalSql(
  migrationFiles().map((file) => readMigration(file)).join("\n"),
);

/** All tables for which a trigger emits on a `project:{id}` topic. */
function projectBroadcastTables(): string[] {
  const sql = allMigrationsSql;

  const projectFns = new Set<string>();
  const fnRe =
    /create or replace function public\.(\w+)\s*\(\s*\)\s*returns trigger([\s\S]*?)\$\$;/g;
  for (const m of sql.matchAll(fnRe)) {
    if (m[2].includes("'project:'")) projectFns.add(m[1]);
  }

  const tables = new Set<string>();
  const trigRe =
    /create (?:or replace )?trigger\s+\w+\s+after[\s\S]*?on public\.(\w+)[\s\S]*?execute function public\.(\w+)\s*\(\s*\)/gi;
  for (const m of sql.matchAll(trigRe)) {
    if (projectFns.has(m[2])) tables.add(m[1]);
  }
  return [...tables].sort();
}

// Tables still broadcast by their database trigger whose readers were removed
// with the code agent (MIN-721); nothing on the client listens to them.
const RETIRED_BROADCAST_TABLES = new Set(["agent_runs", "agent_chains"]);

describe("a code agent session's change (MIN-1132)", () => {
  const before = {
    id: "77777777-7777-4777-8777-777777777777", issue_id: null, pull_request_id: null, status: "running",
    model: "opus", effort: "high", updated_at: "2026-12-17T10:00:00Z", heartbeat_at: "2026-12-17T10:00:00Z",
    archived_at: null,
  };
  const keys = (record: Record<string, unknown>, operation: "INSERT" | "UPDATE" = "UPDATE") =>
    keysForProjectEvent(change("code_sessions", {
      operation, record: { ...before, project_id: PROJECT, ...record }, old_record: operation === "UPDATE" ? before : null,
    }), PROJECT).map(({ key }) => key);
  const conversation = ["code-session", before.id];

  it("has the computer that ran it look for its CLI session to delete once it is deleted (MIN-1361)", () => {
    expect(keys({ archived_at: "2026-12-17T10:00:05Z" })).toContainEqual(["code-commands"]);
  });

  it("refreshes only the open conversation when its owner saves new events", () => {
    expect(keys({ updated_at: "2026-12-17T10:00:05Z" })).toEqual([conversation]);
  });

  it("refreshes the lists and the boards when it starts, stops or changes settings", () => {
    expect(keys({}, "INSERT")).toEqual([conversation, ["code-sessions"]]);
    expect(keys({ status: "idle" })).toEqual([conversation, ["code-sessions"]]);
    expect(keys({ effort: "low" })).toEqual([conversation, ["code-sessions"]]);
  });

  it("refreshes them when the agent is heard from again after a silence", () => {
    expect(keys({ heartbeat_at: "2026-12-17T10:01:00Z" })).toEqual([conversation]);
    expect(keys({ heartbeat_at: "2026-12-17T10:40:00Z" })).toEqual([conversation, ["code-sessions"]]);
  });

  it("refreshes them when its title changes (MIN-1197)", () => {
    expect(keys({ updated_at: "2026-12-17T10:00:05Z", title_changed: true })).toEqual([conversation, ["code-sessions"]]);
    expect(keys({ updated_at: "2026-12-17T10:00:05Z", title_changed: false })).toEqual([conversation]);
  });

  it("refreshes them for what the record does not carry, such as another pull request (MIN-1307)", () => {
    expect(keys({})).toEqual([conversation, ["code-sessions"]]);
  });

  it("moves the same lists when it is personal, and so reaches its owner alone (MIN-1275)", () => {
    const mine = (record: Record<string, unknown>) => keysForUserEvent(change("code_sessions", {
      operation: "UPDATE", record: { ...before, ...record }, old_record: before,
    })).map(({ key }) => key);
    expect(mine({ updated_at: "2026-12-17T10:00:05Z" })).toEqual([conversation]);
    expect(mine({ status: "idle" })).toEqual([conversation, ["code-sessions"]]);
    // Read on another device (MIN-1300): the broadcast names the conversation alone.
    expect(keysForUserEvent(change("code_sessions", { operation: "UPDATE", record: { id: before.id }, old_record: null }))
      .map(({ key }) => key)).toEqual([conversation, ["code-sessions"]]);
    expect(userCatchUpKeysForTable("code_sessions")).toEqual([["code-sessions"]]);
  });
});

describe("every table broadcast on project:{id} has an answer", () => {
  const tables = projectBroadcastTables().filter((table) => !RETIRED_BROADCAST_TABLES.has(table));

  it("reads the list from the migrations", () => {
    // Two probes: one historic, one new. If the extraction breaks, it
    // would return an empty list and the next test would pass for nothing.
    expect(tables).toContain("issues");
    expect(tables).toContain("pages");
    expect(tables.length).toBeGreaterThan(10);
  });

  it.each(tables)("%s has a branch in keysForProjectEvent", (table) => {
    // The four possible parents are informed at once: this test does not judge
    // no fine switching (the tests by table take care of it), only one
    // distribution of this table does not fall into the `default:`.
    const record = {
      id: "22222222-2222-4222-8222-222222222222",
      project_id: PROJECT,
      issue_id: "33333333-3333-4333-8333-333333333333",
      objective_id: "55555555-5555-4555-8555-555555555555",
      page_id: PAGE,
      feedback_post_id: "66666666-6666-4666-8666-666666666666",
    };
    expect(
      keysForProjectEvent(change(table, { record }), PROJECT).length
    ).toBeGreaterThan(0);
  });
});

/* ── The payload of a page does not carry its body ──────────────────────
 `content` goes up to 1 MB and autosave writes the page one
 times per second of typing. A successful broadcast would push the
 document to all project members, every second. */

describe("le trigger des pages", () => {
  const sql = baselineSql;

  it("retranche le corps et ses deux dérivées de la charge utile", () => {
    for (const column of ["content", "search_text", "search_tsv"]) {
      expect(sql).toContain(`- '${column}'`);
    }
  });

  it("ne déclenche pas sur une écriture du corps", () => {
    // The `when (…)` of the UPDATE ONLY names visible columns: neither
    // `content`, nor `version`, nor the write timestamp columns.
    const triggerStart = sql.indexOf("create or replace trigger pages_broadcast_update");
    const trigger = sql.slice(triggerStart, sql.indexOf(";", triggerStart));
    const when = /when \(([\s\S]*?)\)\s*execute function/.exec(trigger)?.[1] ?? "";
    expect(when).not.toBe("");
    for (const column of ["content", "version", "updated_at", "updated_by"]) {
      expect(when).not.toContain(column);
    }
    for (const column of ["title", "icon", "parent_id", "position", "favorite", "deleted_at"]) {
      expect(when).toContain(column);
    }
  });
});

describe("page body Realtime migration", () => {
  it("broadcasts body updates without adding the body to the payload", () => {
    const sql = canonicalSql(
      readMigration("20270106094000_page_broadcast_and_pull_request_notification_deduplication.sql")
    );
    expect(sql).toContain("drop trigger if exists pages_broadcast_update on public.pages");
    expect(sql).toContain("old.content is distinct from new.content");
    expect(sql).toContain("execute function public.broadcast_page_row()");
  });
});

describe("routine realtime", () => {
  it("refreshes the routine list after an external edit", () => {
    const keys = keysForProjectEvent(
      change("agent_routines", {
        operation: "UPDATE",
        record: { id: "routine-1", project_id: PROJECT },
      }),
      PROJECT,
    );

    expect(hasKey(keys, ["routines"])).toBe(true);
    expect(keys.find((key) => key.key[0] === "routines")?.refetch).toBe("active");
  });

  it("catches routine edits missed while the tab was disconnected", () => {
    expect(hasKey(projectScopeKeys(PROJECT).map((key) => ({ key })), ["routines"])).toBe(
      true,
    );
  });

  it("broadcasts identifiers without exposing the routine instruction", () => {
    const sql = canonicalSql(
      readMigration("20270106230000_agent_routines_realtime.sql"),
    );

    expect(sql).toContain("create trigger agent_routines_broadcast");
    expect(sql).toContain("after insert or update or delete on public.agent_routines");
    expect(sql).toContain("execute function public.broadcast_agent_routine_row()");
    expect(sql).not.toContain("to_jsonb(new)");
    expect(sql).not.toContain("new.prompt");
  });
});

describe("database view realtime", () => {
  const VIEW = "77777777-7777-4777-8777-777777777777";

  it("refetches the views of the database a view belongs to, deletions included", () => {
    for (const operation of ["INSERT", "UPDATE", "DELETE"] as const) {
      const row = { id: VIEW, page_id: PAGE, project_id: PROJECT };
      const keys = keysForProjectEvent(change("page_database_views", {
        operation,
        record: operation === "DELETE" ? null : row,
        old_record: operation === "INSERT" ? null : row,
      }), PROJECT);
      expect(keys).toEqual([{ key: ["page-database-views", PROJECT, PAGE], refetch: "active" }]);
    }
  });

  it("catches view edits missed while the tab was disconnected", () => {
    expect(projectScopeKeys(PROJECT)).toContainEqual(["page-database-views", PROJECT]);
  });

  it("broadcasts identifiers without the view name or configuration", () => {
    const sql = canonicalSql(readMigration("20270109200092_page_database_views_realtime.sql"));
    expect(sql).toContain("create trigger page_database_views_broadcast");
    expect(sql).toContain("after insert or update or delete on public.page_database_views");
    expect(sql).not.toContain("to_jsonb(new)");
    expect(sql).not.toContain("new.name");
    expect(sql).not.toContain("new.view");
    expect(sql).not.toContain("encrypted_content");
  });
});

describe("page stream wake-ups (MIN-688)", () => {
  const head = (field: "body" | "title", revision: number, pageId = PAGE) =>
    change("page_collaboration_heads", {
      operation: "UPDATE",
      record: { page_id: pageId, field, revision },
      old_record: { page_id: pageId, field, revision: revision - 1 },
    });

  it("hands each live session its page's stream heads, and only those", () => {
    const seen: unknown[] = [];
    const stop = onPageStreamHeads(PAGE, (heads) => seen.push(heads));
    emitPageHead({ page_id: PAGE, field: "body", revision: 5 });
    emitPageHead({ page_id: PAGE, field: "title", revision: 1 });
    emitPageHead({ page_id: "55555555-5555-4555-8555-555555555555", field: "body", revision: 9 });
    stop();
    emitPageHead({ page_id: PAGE, field: "body", revision: 6 });
    expect(seen).toEqual([
      { pageId: PAGE, body: 5, title: null },
      { pageId: PAGE, body: null, title: 1 },
    ]);
  });

  it("refetches an open page without a live session, and the list only for a title", () => {
    const body = keysForProjectEvent(head("body", 3), PROJECT);
    expect(hasKey(body, ["page", PAGE])).toBe(true);
    expect(hasKey(body, ["pages", PROJECT])).toBe(false);
    const title = keysForProjectEvent(head("title", 2), PROJECT);
    expect(hasKey(title, ["pages", PROJECT])).toBe(true);
    expect(hasKey(title, ["app-tab-metadata"])).toBe(true);
  });

  it("leaves a live session's document to the session", () => {
    const stop = onPageStreamHeads(PAGE, () => {});
    try {
      expect(keysForProjectEvent(head("body", 3), PROJECT)).toEqual([]);
    } finally {
      stop();
    }
  });
});

// MIN-1106: a personal view of a project now comes on its owner's topic.
it("refreshes a project's views when a personal view of it changes", () => {
  const personal = change("views", { record: { id: "v1", project_id: PROJECT, user_id: "u1" } });
  expect(keysForUserEvent(personal)).toEqual(keysForProjectEvent(change("views"), PROJECT));
  expect(keysForUserEvent(change("views", { record: { id: "v2", project_id: null } })))
    .not.toEqual(keysForProjectEvent(change("views"), PROJECT));
});
