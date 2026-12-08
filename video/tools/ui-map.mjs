#!/usr/bin/env node
// Lists the visible text of a film's UI fragments (assets/ui/*.html) that a locale does not translate yet, with
// the translation the app's own catalogs give when one exists, to fill the locale's "ui" text maps.
//
//   node video/tools/ui-map.mjs landing --locale fr
//
// A string whose English value has one translation in messages/<lang>.json is printed as a ready pair; one with
// several (the same English word under different keys) lists them with their keys to choose by context; the
// rest must be translated by hand, following docs/localization-and-copy.md. Product names, people's names and
// issue keys stay as they are. The reviewed pairs go in the locale's "ui": "*" for every fragment, or the
// fragment's name for one only.
import fs from "node:fs";
import path from "node:path";
import { REPO, filmPaths, parseArgs, readLocale } from "./lib.mjs";

const { film, lang } = parseArgs("node video/tools/ui-map.mjs <film> --locale <lang>");
const paths = filmPaths(film, lang);
// A locale that is not written yet translates nothing.
const locale = fs.existsSync(paths.locale) ? readLocale(paths.locale) : {};

const flatten = (obj, prefix = "", out = {}) => {
  for (const [key, value] of Object.entries(obj)) {
    const name = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") out[name] = value;
    else flatten(value, name, out);
  }
  return out;
};
const catalog = (code) => flatten(JSON.parse(fs.readFileSync(path.join(REPO, "messages", `${code}.json`), "utf8")));
const english = catalog("en");
const target = catalog(lang);
const keysByValue = new Map();
for (const [key, value] of Object.entries(english)) keysByValue.set(value, [...(keysByValue.get(value) ?? []), key]);

const mapped = (name) => new Set([...(locale.ui?.["*"] ?? []), ...(locale.ui?.[name] ?? [])].map(([from]) => from));
const ready = [];
const choose = [];
const manual = [];
const dir = path.join(paths.root, "assets/ui");
for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".html"))) {
  const name = file.replace(/\.html$/, "");
  // Visible text only: no SVG, no attribute values (class lists hold ">" too) except input placeholders.
  const html = fs.readFileSync(path.join(dir, file), "utf8").replace(/<svg[\s\S]*?<\/svg>/g, "").replace(/="[^"]*"/g, "");
  const raw = fs.readFileSync(path.join(dir, file), "utf8");
  const placeholders = [...raw.matchAll(/ placeholder="([^"]*)"/g)].map((m) => m[1]);
  const texts = new Set([...[...html.matchAll(/>([^<]+)</g)].map((m) => m[1].trim()), ...placeholders].filter((t) => /\p{L}{2}/u.test(t)));
  const done = mapped(name);
  for (const text of texts) {
    if (done.has(text) || /^[A-Z]{3}-\d+$/.test(text)) continue;
    const keys = keysByValue.get(text) ?? [];
    const translations = [...new Set(keys.map((k) => target[k]).filter(Boolean))];
    if (translations.length === 1) ready.push([name, text, translations[0]]);
    else if (translations.length > 1) choose.push([name, text, keys.map((k) => `${target[k]} (${k})`)]);
    else manual.push([name, text]);
  }
}

console.log(`Ready (one translation in messages/${lang}.json):`);
for (const [name, from, to] of ready) console.log(`  ${name.padEnd(16)} ${JSON.stringify([from, to])},`);
console.log("\nChoose by context:");
for (const [name, from, options] of choose) console.log(`  ${name.padEnd(16)} ${JSON.stringify(from)}\n${options.slice(0, 6).map((o) => `      ${o}`).join("\n")}`);
console.log("\nTranslate by hand (or keep, for names):");
for (const [name, from] of manual) console.log(`  ${name.padEnd(16)} ${JSON.stringify(from)}`);
