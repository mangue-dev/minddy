import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { compareRouteBudgets } from "./check-route-js-budget.mjs";

test("fails a route over its budget or missing from the build", () => {
  const budgets = { "/": 500, "/all": 1000, "/gone": 100 };
  const measured = new Map([["/", 500 * 1024], ["/all", 1000 * 1024 + 1]]);
  assert.deepEqual(compareRouteBudgets(budgets, measured), [
    "/all: 1001 KB, over its 1000 KB budget",
    "/gone: missing from the build statistics",
  ]);
});

test("budgets name routes with a positive size in KB", () => {
  const { routes } = JSON.parse(readFileSync(new URL("./route-js-budget.json", import.meta.url), "utf8"));
  assert.ok(Object.keys(routes).length > 0);
  for (const [route, budget] of Object.entries(routes)) {
    assert.match(route, /^\//);
    assert.ok(Number.isInteger(budget) && budget > 0, route);
  }
});
