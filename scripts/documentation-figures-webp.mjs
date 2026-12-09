#!/usr/bin/env node
/**
 * Manual screenshots ship as lossless WebP: the same pixels at about a third
 * of the PNG weight (MIN-910). Captures still write PNG, the format Playwright
 * produces. Run this after a capture: it converts every PNG under
 * public/documentation, checks that the pixels survived, deletes the PNG and
 * points the articles at the WebP file. `npm run check:documentation` fails
 * while a PNG figure remains.
 */
import { readdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Point `/documentation/<locale>/<name>.png` at its WebP copy, for converted figures only. */
export function rewriteFigureReferences(text, converted) {
  return text.replace(/\/documentation\/([A-Za-z-]+)\/([\w-]+)\.png\b/g, (match, locale, name) =>
    converted.has(`${locale}/${name}`) ? `/documentation/${locale}/${name}.webp` : match);
}

async function files(directory, extension) {
  const entries = await readdir(directory, { withFileTypes: true, recursive: true });
  return entries.filter((entry) => entry.isFile() && entry.name.endsWith(extension))
    .map((entry) => path.join(entry.parentPath, entry.name));
}

async function main(root) {
  const { default: sharp } = await import("sharp");
  const figures = path.join(root, "public/documentation");
  const converted = new Set();
  for (const png of await files(figures, ".png")) {
    const webp = png.slice(0, -".png".length) + ".webp";
    // `exact` keeps the colour under transparent pixels, so the check below is strict.
    await sharp(png).keepIccProfile().webp({ lossless: true, exact: true, effort: 6 }).toFile(webp);
    const [before, after] = await Promise.all([png, webp].map((file) =>
      sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true })));
    if (before.info.width !== after.info.width || before.info.height !== after.info.height || !before.data.equals(after.data)) {
      await unlink(webp);
      throw new Error(`${path.relative(root, png)}: the WebP copy does not keep the same pixels.`);
    }
    await unlink(png);
    converted.add(path.relative(figures, webp).slice(0, -".webp".length).split(path.sep).join("/"));
  }
  let articles = 0;
  for (const article of await files(path.join(root, "content/documentation"), ".md")) {
    const text = await readFile(article, "utf8");
    const next = rewriteFigureReferences(text, converted);
    if (next !== text) { await writeFile(article, next); articles++; }
  }
  console.log(`Converted ${converted.size} figures to lossless WebP and updated ${articles} articles.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."));
}
