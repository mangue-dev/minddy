#!/usr/bin/env node
// Renders chosen moments of a built film to PNG, the timeline seeked as the renderer does, for a quick check
// without a full render. Build first (video/tools/build.mjs).
//
//   node video/tools/frames.mjs landing 3.6 26 31.5        -> output/video/landing/frames/f-3.60.png …
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

const [film, ...rest] = process.argv.slice(2);
const times = rest.map(Number).filter((t) => Number.isFinite(t));
if (!film || !times.length) {
  console.error("Usage: node video/tools/frames.mjs <film> <seconds…>");
  process.exit(1);
}
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const out = path.join(repo, "output/video", film, "frames");
fs.mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (error) => console.error("Page error:", error.message));
await page.goto(pathToFileURL(path.join(repo, "video", film, "index.html")).href);
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(300);
for (const t of times) {
  await page.evaluate((time) => {
    window.__timelines.main.seek(time);
    // Only the clips live at this time are shown, as in the render.
    for (const clip of document.querySelectorAll("#root > .clip")) {
      const start = Number(clip.dataset.start);
      const end = start + Number(clip.dataset.duration);
      clip.style.visibility = time >= start && time < end ? "visible" : "hidden";
    }
  }, t);
  await page.waitForTimeout(60);
  const file = path.join(out, `f-${t.toFixed(2)}.png`);
  await page.screenshot({ path: file });
  console.log(path.relative(repo, file));
}
await browser.close();
