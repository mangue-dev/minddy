#!/usr/bin/env node
// Measures what a film's timeline needs from the rendered page and stores it in locales/<lang>.json "layout":
// where each cursor clicks, how many characters are typed and how wide they are, how tall the Smart Fill card
// is before and after the fill. Run it after any change to a locale's text or to the UI fragments.
//
//   node video/tools/measure.mjs landing --locale fr
//
// It builds the page, waits for the fonts (a measure taken before Inter loads is wrong by tens of pixels),
// then calls the page's window.__measure().
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

const args = process.argv.slice(2);
const film = args.find((a) => !a.startsWith("--"));
const lang = args.includes("--locale") ? args[args.indexOf("--locale") + 1] : "en";
if (!film) {
  console.error("Usage: node video/tools/measure.mjs <film> [--locale <lang>]");
  process.exit(1);
}
const tools = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(tools, "..", film);
execFileSync(process.execPath, [path.join(tools, "build.mjs"), film, "--locale", lang], { stdio: "inherit" });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (error) => console.error("Page error:", error.message));
await page.goto(pathToFileURL(path.join(root, "index.html")).href);
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(300);
const layout = await page.evaluate(() => window.__measure());
await browser.close();

const file = path.join(root, `locales/${lang}.json`);
const source = fs.readFileSync(file, "utf8");
const line = `  "layout": ${JSON.stringify(layout)},\n`;
const next = /^ {2}"layout": .*\n/m.test(source)
  ? source.replace(/^ {2}"layout": .*\n/m, () => line)
  : source.replace(/^ {2}"text": /m, (m) => line + m);
fs.writeFileSync(file, next);
console.log(`locales/${lang}.json layout:`, JSON.stringify(layout));
// The page measured above was built with the previous layout (or placeholders): build it again with this one.
execFileSync(process.execPath, [path.join(tools, "build.mjs"), film, "--locale", lang], { stdio: "inherit" });
