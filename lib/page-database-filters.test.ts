import { describe, expect, it } from "vitest";
import type { DatabaseProperty, DatabaseValues } from "./page-databases";
import {
  MAX_DATABASE_FILTER_CONDITIONS,
  databaseFilterOperators,
  databaseRelativeDateRange,
  legacyDatabaseViewFields,
  legacyDatabaseViewFilter,
  matchesDatabaseFilter,
  normalizeDatabaseViewFilter,
  resolveDatabaseViewFilter,
  type DatabaseFilterCondition,
  type DatabaseViewFilter,
} from "./page-database-filters";

const TEXT = "10000000-0000-4000-8000-000000000001";
const NUMBER = "10000000-0000-4000-8000-000000000002";
const SELECT = "10000000-0000-4000-8000-000000000003";
const MULTI = "10000000-0000-4000-8000-000000000004";
const PEOPLE = "10000000-0000-4000-8000-000000000005";
const DATE = "10000000-0000-4000-8000-000000000006";
const CREATED = "10000000-0000-4000-8000-000000000007";
const CHECK = "10000000-0000-4000-8000-000000000008";
const PAGES = "10000000-0000-4000-8000-000000000009";
const OPEN = "20000000-0000-4000-8000-000000000001";
const OPENED = "20000000-0000-4000-8000-000000000002";
const CLOSED = "20000000-0000-4000-8000-000000000003";
const ALICE = "30000000-0000-4000-8000-000000000001";
const BOB = "30000000-0000-4000-8000-000000000002";
const GHOST = "40000000-0000-4000-8000-000000000001";

const options = [
  { id: OPEN, name: "Open", color: "#00aa00" },
  { id: OPENED, name: "Reopened", color: "#00aaaa" },
  { id: CLOSED, name: "Closed", color: "#aa0000" },
];
const schema: DatabaseProperty[] = [
  { id: TEXT, name: "Client", type: "text" },
  { id: NUMBER, name: "Amount", type: "number" },
  { id: SELECT, name: "Status", type: "select", options },
  { id: MULTI, name: "Tags", type: "multi_select", options },
  { id: PEOPLE, name: "Owner", type: "people" },
  { id: DATE, name: "Due", type: "date" },
  { id: CREATED, name: "Created", type: "created_at" },
  { id: CHECK, name: "Done", type: "checkbox" },
  { id: PAGES, name: "Related", type: "pages" },
];

const entry = (values: DatabaseValues, created_at = "2026-09-06T12:00:00Z") =>
  ({ created_at, property_values: values });
const one = (propertyId: string, operator: DatabaseFilterCondition["operator"],
  value?: string): DatabaseViewFilter =>
  ({ match: "and", conditions: [{ id: "c", propertyId, operator, ...(value !== undefined && { value }) }] });
const keeps = (filter: DatabaseViewFilter, values: DatabaseValues, created?: string) =>
  matchesDatabaseFilter(entry(values, created), schema, filter);

describe("operators per property type", () => {
  it("lists them in editor order", () => {
    expect(databaseFilterOperators("text")).toEqual(["contains", "not_contains", "eq", "neq", "empty", "not_empty"]);
    expect(databaseFilterOperators("number")).toEqual(["eq", "neq", "gt", "lt", "empty", "not_empty"]);
    expect(databaseFilterOperators("select")).toEqual(["eq", "neq", "empty", "not_empty"]);
    expect(databaseFilterOperators("multi_select")).toEqual(["contains", "not_contains", "empty", "not_empty"]);
    expect(databaseFilterOperators("people")).toEqual(["contains", "not_contains", "empty", "not_empty"]);
    expect(databaseFilterOperators("pages")).toEqual(["contains", "not_contains", "empty", "not_empty"]);
    expect(databaseFilterOperators("date")).toEqual(["eq", "within", "not_within", "gt", "lt", "empty", "not_empty"]);
    expect(databaseFilterOperators("created_at")).toEqual(["eq", "within", "not_within", "gt", "lt", "empty", "not_empty"]);
    expect(databaseFilterOperators("checkbox")).toEqual(["eq"]);
  });
});

describe("matchesDatabaseFilter", () => {
  it("matches text case-insensitively", () => {
    const acme = { [TEXT]: "ACME Corp" };
    expect(keeps(one(TEXT, "contains", "acme"), acme)).toBe(true);
    expect(keeps(one(TEXT, "not_contains", "acme"), acme)).toBe(false);
    expect(keeps(one(TEXT, "not_contains", "acme"), {})).toBe(true);
    expect(keeps(one(TEXT, "eq", "acme corp"), acme)).toBe(true);
    expect(keeps(one(TEXT, "eq", "acme"), acme)).toBe(false);
    expect(keeps(one(TEXT, "neq", "acme"), acme)).toBe(true);
    expect(keeps(one(TEXT, "empty"), { [TEXT]: "" })).toBe(true);
    expect(keeps(one(TEXT, "not_empty"), acme)).toBe(true);
  });

  it("reads the text around a mention, never its address (MIN-1187)", () => {
    const noted = { [TEXT]: "Ask [@](mention:page/11111111-1111-4111-8111-111111111111) first" };
    expect(keeps(one(TEXT, "contains", "first"), noted)).toBe(true);
    expect(keeps(one(TEXT, "contains", "mention:page"), noted)).toBe(false);
  });

  it("compares numbers, with a dot or a comma", () => {
    expect(keeps(one(NUMBER, "eq", "1,5"), { [NUMBER]: 1.5 })).toBe(true);
    expect(keeps(one(NUMBER, "neq", "1.5"), { [NUMBER]: 1.5 })).toBe(false);
    expect(keeps(one(NUMBER, "neq", "1.5"), {})).toBe(true);
    expect(keeps(one(NUMBER, "gt", "10"), { [NUMBER]: 11 })).toBe(true);
    expect(keeps(one(NUMBER, "gt", "10"), { [NUMBER]: 10 })).toBe(false);
    expect(keeps(one(NUMBER, "lt", "10"), { [NUMBER]: -2 })).toBe(true);
    expect(keeps(one(NUMBER, "lt", "10"), {})).toBe(false);
    expect(keeps(one(NUMBER, "empty"), { [NUMBER]: null })).toBe(true);
    expect(keeps(one(NUMBER, "not_empty"), { [NUMBER]: 0 })).toBe(true);
  });

  it("compares a select with an option id", () => {
    expect(keeps(one(SELECT, "eq", OPEN), { [SELECT]: OPEN })).toBe(true);
    expect(keeps(one(SELECT, "eq", OPEN), { [SELECT]: CLOSED })).toBe(false);
    expect(keeps(one(SELECT, "neq", OPEN), {})).toBe(true);
    expect(keeps(one(SELECT, "empty"), {})).toBe(true);
    expect(keeps(one(SELECT, "not_empty"), { [SELECT]: OPEN })).toBe(true);
  });

  it("looks for an option in a multi-select and a member in people", () => {
    expect(keeps(one(MULTI, "contains", OPEN), { [MULTI]: [CLOSED, OPEN] })).toBe(true);
    expect(keeps(one(MULTI, "not_contains", OPEN), { [MULTI]: [CLOSED] })).toBe(true);
    expect(keeps(one(MULTI, "empty"), { [MULTI]: [] })).toBe(true);
    expect(keeps(one(PEOPLE, "contains", ALICE), { [PEOPLE]: [ALICE, BOB] })).toBe(true);
    expect(keeps(one(PEOPLE, "not_contains", ALICE), { [PEOPLE]: [BOB] })).toBe(true);
    expect(keeps(one(PEOPLE, "not_empty"), { [PEOPLE]: [] })).toBe(false);
  });

  it("looks for a page among linked pages", () => {
    expect(keeps(one(PAGES, "contains", OPEN), { [PAGES]: [CLOSED, OPEN] })).toBe(true);
    expect(keeps(one(PAGES, "contains", OPEN), { [PAGES]: [CLOSED] })).toBe(false);
    expect(keeps(one(PAGES, "not_contains", OPEN), {})).toBe(true);
    expect(keeps(one(PAGES, "empty"), { [PAGES]: null })).toBe(true);
    expect(keeps(one(PAGES, "not_empty"), { [PAGES]: [OPEN] })).toBe(true);
  });

  it("compares dates by calendar day", () => {
    expect(keeps(one(DATE, "eq", "2026-09-06"), { [DATE]: "2026-09-06" })).toBe(true);
    expect(keeps(one(DATE, "gt", "2026-09-05"), { [DATE]: "2026-09-06" })).toBe(true);
    expect(keeps(one(DATE, "gt", "2026-09-06"), { [DATE]: "2026-09-06" })).toBe(false);
    expect(keeps(one(DATE, "lt", "2026-09-07"), { [DATE]: "2026-09-06" })).toBe(true);
    expect(keeps(one(DATE, "lt", "2026-09-07"), {})).toBe(false);
    expect(keeps(one(DATE, "empty"), {})).toBe(true);
    expect(keeps(one(DATE, "not_empty"), { [DATE]: "2026-09-06" })).toBe(true);
    // The day of creation is read from the entry, as its local day.
    const created = new Date(2026, 8, 6, 12).toISOString();
    expect(keeps(one(CREATED, "eq", "2026-09-06"), {}, created)).toBe(true);
    expect(keeps(one(CREATED, "lt", "2026-09-06"), {}, created)).toBe(false);
  });

  it("keeps the dates of a relative period on the viewer's calendar", () => {
    // Thursday 2026-12-10, local time.
    const now = new Date(2026, 11, 10, 9);
    const within = (period: string, day: string, weekStart?: 0 | 1 | 6) =>
      matchesDatabaseFilter(entry({ [DATE]: day }), schema, one(DATE, "within", period), { now, weekStart });
    expect(within("this_week", "2026-12-07")).toBe(true);
    expect(within("this_week", "2026-12-13")).toBe(true);
    expect(within("this_week", "2026-12-06")).toBe(false);
    // A week starting on Sunday runs from the 6th to the 12th.
    expect(within("this_week", "2026-12-06", 0)).toBe(true);
    expect(within("this_week", "2026-12-13", 0)).toBe(false);
    expect(within("this_month", "2026-12-31")).toBe(true);
    expect(within("this_month", "2026-11-30")).toBe(false);
    expect(within("this_year", "2026-01-01")).toBe(true);
    expect(within("this_year", "2027-01-01")).toBe(false);
    expect(matchesDatabaseFilter(entry({}), schema, one(DATE, "within", "this_year"), { now })).toBe(false);
  });

  it("keeps the dates outside a period, and the entries without a date, for not_within", () => {
    const now = new Date(2026, 11, 10, 9);
    const outside = (period: string, value: DatabaseValues) =>
      matchesDatabaseFilter(entry(value), schema, one(DATE, "not_within", period), { now });
    expect(outside("this_week", { [DATE]: "2026-12-07" })).toBe(false);
    expect(outside("this_week", { [DATE]: "2026-12-06" })).toBe(true);
    expect(outside("this_month", { [DATE]: "2026-11-30" })).toBe(true);
    expect(outside("this_year", { [DATE]: "2026-06-15" })).toBe(false);
    expect(outside("this_year", {})).toBe(true);
    expect(keeps(one(DATE, "not_within", "2026-09-06"), {})).toBe(true);
  });

  it("spans a week across a month and a year boundary", () => {
    expect(databaseRelativeDateRange("this_week", { now: new Date(2027, 0, 1), weekStart: 1 }))
      .toEqual({ start: "2026-12-28", end: "2027-01-03" });
    expect(databaseRelativeDateRange("this_week", { now: new Date(2026, 11, 5), weekStart: 6 }))
      .toEqual({ start: "2026-12-05", end: "2026-12-11" });
    expect(databaseRelativeDateRange("this_month", { now: new Date(2028, 1, 10) }))
      .toEqual({ start: "2028-02-01", end: "2028-02-29" });
  });

  it("ignores a period on an operator that expects a day, and a day on within", () => {
    expect(keeps(one(DATE, "eq", "this_week"), {})).toBe(true);
    expect(keeps(one(DATE, "within", "2026-09-06"), {})).toBe(true);
    expect(normalizeDatabaseViewFilter({ conditions: [
      { propertyId: DATE, operator: "within", value: "2026-09-06" },
      { propertyId: TEXT, operator: "within", value: "this_week" },
      { propertyId: DATE, operator: "within", value: "this_month" },
    ] }, schema)?.conditions.map((c) => c.value)).toEqual(["this_month"]);
    expect(legacyDatabaseViewFields(one(DATE, "within", "this_week"), schema))
      .toEqual({ filter: "", filterValue: "" });
  });

  it("compares a checkbox with true or false", () => {
    expect(keeps(one(CHECK, "eq", "true"), { [CHECK]: true })).toBe(true);
    expect(keeps(one(CHECK, "eq", "false"), {})).toBe(true);
    expect(keeps(one(CHECK, "eq", "false"), { [CHECK]: true })).toBe(false);
  });

  it("joins conditions with AND or OR", () => {
    const conditions: DatabaseFilterCondition[] = [
      { id: "a", propertyId: SELECT, operator: "eq", value: OPEN },
      { id: "b", propertyId: NUMBER, operator: "gt", value: "10" },
    ];
    const both = { [SELECT]: OPEN, [NUMBER]: 20 };
    const first = { [SELECT]: OPEN, [NUMBER]: 5 };
    expect(keeps({ match: "and", conditions }, both)).toBe(true);
    expect(keeps({ match: "and", conditions }, first)).toBe(false);
    expect(keeps({ match: "or", conditions }, first)).toBe(true);
    expect(keeps({ match: "or", conditions }, { [NUMBER]: 1 })).toBe(false);
  });

  it("ignores conditions it cannot evaluate, and keeps everything without any", () => {
    expect(keeps({ match: "or", conditions: [] }, {})).toBe(true);
    expect(keeps(one(GHOST, "empty"), { [TEXT]: "x" })).toBe(true);
    expect(keeps(one(TEXT, "contains"), { [TEXT]: "x" })).toBe(true);
    expect(keeps(one(CHECK, "contains", "true"), {})).toBe(true);
    expect(keeps(one(SELECT, "eq", GHOST), { [SELECT]: OPEN })).toBe(true);
    expect(keeps({ match: "and", conditions: [
      { id: "a", propertyId: GHOST, operator: "empty" },
      { id: "b", propertyId: TEXT, operator: "contains", value: "zzz" },
    ] }, { [TEXT]: "x" })).toBe(false);
  });
});

describe("normalizeDatabaseViewFilter", () => {
  it("keeps a valid filter and fills in missing or repeated ids", () => {
    const normalized = normalizeDatabaseViewFilter({ match: "or", extra: 1, conditions: [
      { id: "a", propertyId: TEXT, operator: "contains", value: "x" },
      { id: "a", propertyId: NUMBER, operator: "gt", value: "2" },
      { propertyId: SELECT, operator: "empty", value: "dropped" },
    ] });
    expect(normalized?.match).toBe("or");
    expect(normalized?.conditions.map((condition) => condition.operator)).toEqual(["contains", "gt", "empty"]);
    expect(normalized?.conditions[0].id).toBe("a");
    expect(new Set(normalized?.conditions.map((condition) => condition.id)).size).toBe(3);
    expect(normalized?.conditions[2]).not.toHaveProperty("value");
  });

  it("drops malformed conditions and caps the list", () => {
    const valid = { propertyId: TEXT, operator: "contains", value: "x" };
    const normalized = normalizeDatabaseViewFilter({ conditions: [
      { ...valid, propertyId: "title" },
      { ...valid, operator: "like" },
      { ...valid, value: 3 },
      { ...valid, value: "x".repeat(201) },
      null,
      ...Array.from({ length: 12 }, () => valid),
    ] });
    expect(normalized?.match).toBe("and");
    expect(normalized?.conditions).toHaveLength(MAX_DATABASE_FILTER_CONDITIONS);
  });

  it("refuses what is not a filter", () => {
    expect(normalizeDatabaseViewFilter(null)).toBeNull();
    expect(normalizeDatabaseViewFilter([])).toBeNull();
    expect(normalizeDatabaseViewFilter({ match: "xor" })).toBeNull();
    expect(normalizeDatabaseViewFilter({ conditions: {} })).toBeNull();
  });

  it("checks conditions against a schema, keeping one still waiting for its value", () => {
    const normalized = normalizeDatabaseViewFilter({ conditions: [
      { id: "ghost", propertyId: GHOST, operator: "empty" },
      { id: "operator", propertyId: CHECK, operator: "empty" },
      { id: "option", propertyId: SELECT, operator: "eq", value: GHOST },
      { id: "number", propertyId: NUMBER, operator: "gt", value: "ten" },
      { id: "draft", propertyId: NUMBER, operator: "gt" },
      { id: "kept", propertyId: SELECT, operator: "eq", value: OPEN },
    ] }, schema);
    expect(normalized?.conditions.map((condition) => condition.id)).toEqual(["draft", "kept"]);
  });
});

describe("the single filter of the previous release", () => {
  const legacy = (filter: string, value: string) =>
    legacyDatabaseViewFilter(filter, value, schema).conditions;

  it("converts each property type with its former meaning", () => {
    expect(legacy(CHECK, "true")).toMatchObject([{ operator: "eq", value: "true" }]);
    expect(legacy(CHECK, "")).toMatchObject([{ operator: "eq", value: "false" }]);
    expect(legacy(TEXT, "")).toMatchObject([{ propertyId: TEXT, operator: "empty" }]);
    expect(legacy(DATE, "2026-09-06")).toMatchObject([{ operator: "eq", value: "2026-09-06" }]);
    expect(legacy(PEOPLE, ALICE)).toMatchObject([{ operator: "contains", value: ALICE }]);
    expect(legacy(TEXT, "Acme")).toMatchObject([{ operator: "contains", value: "Acme" }]);
    expect(legacy(NUMBER, "1,5")).toMatchObject([{ operator: "eq", value: "1.5" }]);
  });

  it("maps a select's text to the option it names", () => {
    expect(legacy(SELECT, "open")).toMatchObject([{ operator: "eq", value: OPEN }]);
    expect(legacy(SELECT, "pen")).toMatchObject([{ operator: "eq", value: OPEN }]);
    expect(legacy(MULTI, "clo")).toMatchObject([{ operator: "contains", value: CLOSED }]);
    expect(legacy(SELECT, "pending")).toEqual([]);
  });

  it("drops what cannot be converted", () => {
    expect(legacy(GHOST, "x")).toEqual([]);
    expect(legacy("", "x")).toEqual([]);
    expect(legacy(DATE, "tomorrow")).toEqual([]);
    expect(legacy(NUMBER, "ten")).toEqual([]);
  });

  it("is read when a view has no conditions, and gives stable ids", () => {
    const old = { filters: { match: "and" as const, conditions: [] }, filter: TEXT, filterValue: "Acme" };
    expect(resolveDatabaseViewFilter(old, schema)).toEqual(resolveDatabaseViewFilter(old, schema));
    expect(resolveDatabaseViewFilter(old, schema).conditions).toHaveLength(1);
    const current = { ...old, filters: one(NUMBER, "gt", "1") };
    expect(resolveDatabaseViewFilter(current, schema)).toBe(current.filters);
  });

  it("reads a view the previous release cached on the device, which has no filters at all", () => {
    // The shape a persisted query cache still holds: crashed the database on open.
    const cached = { filter: TEXT, filterValue: "Acme" } as unknown as Parameters<typeof resolveDatabaseViewFilter>[0];
    expect(resolveDatabaseViewFilter(cached, schema).conditions).toHaveLength(1);
    const bare = { filter: "", filterValue: "" } as unknown as Parameters<typeof resolveDatabaseViewFilter>[0];
    expect(resolveDatabaseViewFilter(bare, schema)).toEqual({ match: "and", conditions: [] });
  });

  it("is written back as a superset a former client can apply", () => {
    expect(legacyDatabaseViewFields(one(SELECT, "eq", OPEN), schema))
      .toEqual({ filter: SELECT, filterValue: "Open" });
    expect(legacyDatabaseViewFields(one(CHECK, "eq", "true"), schema))
      .toEqual({ filter: CHECK, filterValue: "true" });
    expect(legacyDatabaseViewFields(one(DATE, "empty"), schema))
      .toEqual({ filter: DATE, filterValue: "" });
    expect(legacyDatabaseViewFields(one(NUMBER, "gt", "3"), schema))
      .toEqual({ filter: "", filterValue: "" });
    const conditions: DatabaseFilterCondition[] = [
      { id: "a", propertyId: NUMBER, operator: "gt", value: "3" },
      { id: "b", propertyId: TEXT, operator: "contains", value: "Acme" },
    ];
    expect(legacyDatabaseViewFields({ match: "and", conditions }, schema))
      .toEqual({ filter: TEXT, filterValue: "Acme" });
    expect(legacyDatabaseViewFields({ match: "or", conditions }, schema))
      .toEqual({ filter: "", filterValue: "" });
  });
});

describe("metadata and recurring dates (MIN-990)", () => {
  const EDITED = "10000000-0000-4000-8000-000000000011";
  const AUTHOR = "10000000-0000-4000-8000-000000000012";
  const EDITOR = "10000000-0000-4000-8000-000000000013";
  const DUE = "10000000-0000-4000-8000-000000000014";
  const columns: DatabaseProperty[] = [
    { id: EDITED, name: "Edited", type: "updated_at" },
    { id: AUTHOR, name: "Author", type: "created_by" },
    { id: EDITOR, name: "Editor", type: "updated_by" },
    { id: DUE, name: "Due", type: "date" },
  ];
  const row = {
    created_at: "2026-01-02T12:00:00.000Z",
    updated_at: "2026-02-03T12:00:00.000Z",
    created_by: ALICE,
    updated_by: BOB,
    updated_kind: "human",
    property_values: {},
  };
  const only = (propertyId: string, operator: DatabaseFilterCondition["operator"], value?: string):
    DatabaseViewFilter => ({ match: "and", conditions: [{ id: "c", propertyId, operator, value }] });

  it("filters on the day of the last edit", () => {
    expect(matchesDatabaseFilter(row, columns, only(EDITED, "gt", "2026-01-31"))).toBe(true);
    expect(matchesDatabaseFilter(row, columns, only(EDITED, "lt", "2026-01-31"))).toBe(false);
  });

  it("filters on who created and who last edited an entry", () => {
    expect(databaseFilterOperators("created_by")).toEqual(["eq", "neq"]);
    expect(matchesDatabaseFilter(row, columns, only(AUTHOR, "eq", ALICE))).toBe(true);
    expect(matchesDatabaseFilter(row, columns, only(EDITOR, "eq", ALICE))).toBe(false);
    expect(matchesDatabaseFilter(row, columns, only(EDITOR, "neq", ALICE))).toBe(true);
    // An agent's edit is minddy's, never the account that authorized it.
    expect(matchesDatabaseFilter({ ...row, updated_kind: "agent" }, columns, only(EDITOR, "eq", BOB)))
      .toBe(false);
  });

  it("compares a recurring date through its next occurrence", () => {
    const yearly = { ...row, property_values: { [DUE]: "R/2000-01-01/P1Y" } };
    // The anchor is decades old; the occurrence is never in the past.
    expect(matchesDatabaseFilter(yearly, columns, only(DUE, "lt", "2001-01-01"))).toBe(false);
    expect(matchesDatabaseFilter(yearly, columns, only(DUE, "gt", "2001-01-01"))).toBe(true);
    expect(matchesDatabaseFilter(yearly, columns, only(DUE, "not_empty"))).toBe(true);
  });
});
