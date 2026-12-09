#!/usr/bin/env node
/**
 * Fails when a budgeted route loads more JavaScript up front than its budget
 * in scripts/route-js-budget.json. Run after `next build`, which writes the
 * chunks each route loads to .next/diagnostics/route-bundle-stats.json; sizes
 * are gzip at level 9, close to what the browser downloads.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

/** Compare measured sizes (bytes) with budgets (KB); returns the failures. */
export function compareRouteBudgets(budgets, measured) {
  const failures = [];
  for (const [route, budget] of Object.entries(budgets)) {
    const bytes = measured.get(route);
    if (bytes === undefined) failures.push(`${route}: missing from the build statistics`);
    else if (bytes > budget * 1024) failures.push(`${route}: ${Math.ceil(bytes / 1024)} KB, over its ${budget} KB budget`);
  }
  return failures;
}

function main(root) {
  const { routes: budgets } = JSON.parse(readFileSync(path.join(root, "scripts/route-js-budget.json"), "utf8"));
  const statsFile = path.join(root, ".next/diagnostics/route-bundle-stats.json");
  let stats;
  try { stats = JSON.parse(readFileSync(statsFile, "utf8")); } catch {
    console.error("No route bundle statistics: run `next build` first.");
    process.exit(1);
  }
  const sizes = new Map();
  const gzip = (file) => {
    if (!sizes.has(file)) sizes.set(file, gzipSync(readFileSync(path.join(root, file)), { level: 9 }).length);
    return sizes.get(file);
  };
  const measured = new Map(stats.filter((entry) => entry.route in budgets)
    .map((entry) => [entry.route, entry.firstLoadChunkPaths.reduce((total, file) => total + gzip(file), 0)]));
  for (const [route, budget] of Object.entries(budgets)) {
    const bytes = measured.get(route);
    console.log(`${route.padEnd(32)} ${bytes === undefined ? "?" : Math.ceil(bytes / 1024)} / ${budget} KB`);
  }
  const failures = compareRouteBudgets(budgets, measured);
  if (failures.length) {
    console.error(`\nFirst-load JavaScript over budget:\n${failures.map((failure) => `- ${failure}`).join("\n")}`);
    process.exit(1);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."));
}
