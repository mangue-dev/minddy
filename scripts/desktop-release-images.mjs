#!/usr/bin/env node
/**
 * MIN-1147 — the server images a desktop release build runs, read from the
 * container identity files the core release published
 * (`minddy-vX-container.txt`, `minddy-vX-ops-container.txt`).
 *
 * Prints the variables `scripts/build-desktop.mjs` reads, one `KEY=value` per
 * line, for `$GITHUB_ENV` or a shell `export`:
 *
 *   gh release download vX --pattern 'minddy-vX-*container.txt' --dir images
 *   node scripts/desktop-release-images.mjs X images >> "$GITHUB_ENV"
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

/** The `reference=` line of an identity file: the image pinned by digest. */
export function identityReference(text) {
  const reference = /^reference=(\S+)$/m.exec(text)?.[1];
  if (!reference || !/@sha256:[0-9a-f]{64}$/.test(reference)) {
    throw new Error("The container identity file has no reference pinned by an sha256 digest.");
  }
  return reference;
}

export function desktopReleaseImageEnv(version, folder) {
  const read = (name) => identityReference(readFileSync(join(folder, name), "utf8"));
  return [
    `MINDDY_SERVER_IMAGE=${read(`minddy-v${version}-container.txt`)}`,
    `MINDDY_OPS_IMAGE=${read(`minddy-v${version}-ops-container.txt`)}`,
    "MINDDY_DESKTOP_REQUIRE_PINNED_IMAGES=1",
  ].join("\n");
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [version, folder] = process.argv.slice(2);
  if (!version || !folder) {
    console.error("Usage: node scripts/desktop-release-images.mjs <version> <folder>");
    process.exit(2);
  }
  console.log(desktopReleaseImageEnv(version, folder));
}
