#!/usr/bin/env node
// Totals what a film's generations cost, from output/video/<film>/generations.jsonl (written by voice.mjs and
// music.mjs) and OpenRouter's generation lookup. A generation can take a minute to appear there; run it again.
//
//   node video/tools/costs.mjs landing
import fs from "node:fs";
import path from "node:path";
import { REPO, openRouterKey, parseArgs } from "./lib.mjs";

const { film } = parseArgs("node video/tools/costs.mjs <film>");
const file = path.join(REPO, "output/video", film, "generations.jsonl");
if (!fs.existsSync(file)) {
  console.log("No generation logged yet.");
  process.exit(0);
}
const entries = fs.readFileSync(file, "utf8").trim().split("\n").map((line) => JSON.parse(line));
const key = openRouterKey();
const totals = new Map();
let missing = 0;
for (const entry of entries) {
  const group = entry.music ? "music" : `voice ${entry.lang}`;
  let cost = null;
  if (entry.id) {
    const res = await fetch(`https://openrouter.ai/api/v1/generation?id=${encodeURIComponent(entry.id)}`, { headers: { Authorization: `Bearer ${key}` } });
    if (res.ok) cost = (await res.json()).data?.total_cost ?? null;
  }
  if (cost === null) missing++;
  const total = totals.get(group) ?? { calls: 0, cost: 0 };
  totals.set(group, { calls: total.calls + 1, cost: total.cost + (cost ?? 0) });
}
let sum = 0;
for (const [group, { calls, cost }] of totals) {
  console.log(`${group.padEnd(10)} ${String(calls).padStart(4)} calls  $${cost.toFixed(4)}`);
  sum += cost;
}
console.log(`${"total".padEnd(10)} ${String(entries.length).padStart(4)} calls  $${sum.toFixed(4)}`);
if (missing) console.log(`${missing} call(s) without a known cost yet (no id, or not in OpenRouter's lookup yet).`);
