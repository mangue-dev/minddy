#!/usr/bin/env node
// Builds a film's HyperFrames page for one language: video/<film>/index.html.
//
//   node video/tools/build.mjs landing --locale fr
//
// The template (composition.tpl) holds the scenes and the timeline. This script fills it from
// locales/<lang>.json and inlines the shared assets:
//   {{icon:name}}       assets/icons/name.svg
//   {{ui:name}}         assets/ui/name.html, a fragment of minddy's own markup, with the locale's
//                       text map (ui["*"] and ui[name]) applied to its text nodes
//   {{t:path}}          a string of locale.text (HTML allowed), e.g. {{t:cloud.ready}}
//   {{words:path}}      an array of locale.text as <span class="v-word"> words, for word-by-word reveals
//   {{json:key}}        a top-level locale value as JSON, for the timeline script
//   {{scene:name}}      data-start and data-duration of a scene clip
//   {{lang}} {{duration}} {{voiceDuration}}
// Finally the demo project is renamed: the film's team is "Sorbet" (SOR-12), not the demo's "Aurora" (AUR-12).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const GSAP_VERSION = "3.15.0";

const args = process.argv.slice(2);
const film = args.find((a) => !a.startsWith("--"));
const lang = args.includes("--locale") ? args[args.indexOf("--locale") + 1] : "en";
if (!film) {
  console.error("Usage: node video/tools/build.mjs <film> [--locale <lang>]");
  process.exit(1);
}
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", film);
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const locale = JSON.parse(read(`locales/${lang}.json`));
if (!locale.layout) {
  // A new locale has not been measured yet: build with placeholders so video/tools/measure.mjs can open the page.
  console.warn(`locales/${lang}.json has no layout yet: run video/tools/measure.mjs ${film} --locale ${lang}`);
  locale.layout = { vote: { x: 0, y: 0 }, create: { x: 0, y: 0 }, invite: { x: 0, y: 0 }, typed: { chars: 1, width: 0 }, invited: { chars: 1 }, sweep: [0, 0] };
}

/** A value of the locale by dotted path ("cloud.ready", "headline.0"). */
function at(obj, dotted) {
  const value = dotted.split(".").reduce((v, key) => (v == null ? undefined : v[key]), obj);
  if (value === undefined) throw new Error(`locales/${lang}.json has no ${dotted}`);
  return value;
}

/**
 * Replaces whole text nodes of a markup fragment with [from, to] pairs, and input placeholders, the one
 * attribute shown on screen. Other attributes stay English: the timeline selects elements by aria-label.
 */
function translate(html, pairs) {
  const map = new Map(pairs);
  const used = new Set();
  const out = html
    .replace(/>([^<]+)</g, (whole, text) => {
      const key = text.trim();
      if (!map.has(key)) return whole;
      used.add(key);
      return ">" + text.replace(key, () => map.get(key)) + "<";
    })
    .replace(/ placeholder="([^"]*)"/g, (whole, text) => {
      if (!map.has(text)) return whole;
      used.add(text);
      return ` placeholder="${map.get(text)}"`;
    });
  return { out, used };
}

const uiMaps = locale.ui || {};
const unusedPairs = new Map(Object.entries(uiMaps).map(([name, pairs]) => [name, new Set(pairs.map(([from]) => from))]));
function ui(name) {
  let html = read(`assets/ui/${name}.html`);
  for (const key of ["*", name]) {
    const pairs = uiMaps[key] || [];
    if (!pairs.length) continue;
    const { out, used } = translate(html, pairs);
    html = out;
    for (const from of used) unusedPairs.get(key)?.delete(from);
  }
  return html;
}

// GSAP is fetched once and kept out of the repository (its licence is not the AGPL).
const gsapFile = path.join(root, "assets/vendor/gsap.min.js");
if (!fs.existsSync(gsapFile)) {
  const res = await fetch(`https://cdn.jsdelivr.net/npm/gsap@${GSAP_VERSION}/dist/gsap.min.js`);
  if (!res.ok) throw new Error(`GSAP download failed: ${res.status}`);
  fs.mkdirSync(path.dirname(gsapFile), { recursive: true });
  fs.writeFileSync(gsapFile, await res.text());
}

let html = read("composition.tpl")
  .replace(/\{\{icon:([a-z-]+)\}\}/g, (_, name) => read(`assets/icons/${name}.svg`).replace("<svg ", '<svg class="v-icon" '))
  .replace(/\{\{ui:([a-z0-9-]+)\}\}/g, (_, name) => ui(name))
  .replace(/\{\{t:([a-zA-Z0-9.]+)\}\}/g, (_, key) => at(locale.text, key))
  .replace(/\{\{words:([a-zA-Z0-9.]+)\}\}/g, (_, key) => at(locale.text, key).map((w) => `<span class="v-word">${w}</span>`).join(" "))
  .replace(/\{\{json:([a-zA-Z]+)\}\}/g, (_, key) => JSON.stringify(at(locale, key)))
  .replace(/\{\{scene:([a-zA-Z]+)\}\}/g, (_, key) => {
    const [start, duration] = at(locale.scenes, key);
    return `data-start="${start}" data-duration="${duration}"`;
  })
  .replace(/\{\{lang\}\}/g, locale.lang)
  .replace(/\{\{duration\}\}/g, String(locale.duration))
  .replace(/\{\{voiceDuration\}\}/g, String(locale.voiceDuration));
const left = html.match(/\{\{[^}]*\}\}/);
if (left) throw new Error(`Unfilled placeholder: ${left[0]}`);
// Text only: data URLs (base64) never hold a hyphen, so "AUR-" cannot match inside them.
html = html.replace(/AUR-/g, "SOR-").replace(/>(\s*)Aurora(\s*)</g, ">$1Sorbet$2<");
fs.writeFileSync(path.join(root, "index.html"), html);

for (const [name, rest] of unusedPairs) {
  if (rest.size) console.warn(`ui.${name}: no text node matched ${[...rest].map((t) => JSON.stringify(t)).join(", ")}`);
}
console.log(`Built video/${film}/index.html (${lang})`);
