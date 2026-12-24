#!/usr/bin/env node
// Builds minddy-self-hosted.tar.gz, the bundle install.sh downloads and
// verifies: the Compose profiles, Caddyfiles, helper scripts, minddyctl and a
// release.env that pins this release's images by digest. The archive is
// reproducible (fixed order, owner and time), so its signature covers exactly
// what a review of the tag shows. Run it after both container identities are
// in release-manifest.json; it copies install.sh next to it and rewrites
// SHA256SUMS.

import { copyFile, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { assertReleaseCompatibility, writeChecksums } from "./release-lib.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const BUNDLE_NAME = "minddy-self-hosted.tar.gz";
export const INSTALLER_NAME = "install.sh";

/** Files of deploy/self-hosted/ that a server needs, with their mode. */
export const BUNDLE_FILES = [
  [".env.example", 0o644],
  ["Caddyfile", 0o644],
  ["Caddyfile.full", 0o644],
  ["README.md", 0o644],
  ["compose.continuous.yml", 0o644],
  ["compose.full.yml", 0o644],
  ["compose.managed.yml", 0o644],
  ["continuous-backup.mjs", 0o644],
  ["database-proxy.mjs", 0o644],
  ["minddyctl", 0o755],
  ["scheduler.mjs", 0o644],
];

const DIGEST_REFERENCE = {
  container: /^ghcr\.io\/mangue-dev\/minddy@sha256:[a-f0-9]{64}$/,
  opsContainer: /^ghcr\.io\/mangue-dev\/minddy-ops@sha256:[a-f0-9]{64}$/,
};

/** release.env: KEY=value lines minddyctl reads without evaluating them. */
export function releaseEnvironment(manifest, compatibilityRow) {
  const version = manifest.release?.version;
  for (const [key, pattern] of Object.entries(DIGEST_REFERENCE)) {
    const reference = manifest[key]?.reference;
    if (!pattern.test(reference ?? "")) {
      throw new Error(`release-manifest.json has no ${key} digest reference; publish that image first.`);
    }
  }
  const values = {
    MINDDY_RELEASE: version,
    MINDDY_IMAGE: manifest.container.reference,
    MINDDY_OPS_IMAGE: manifest.opsContainer.reference,
    CADDY_IMAGE: compatibilityRow.referenceCompose?.caddyImage,
    SCHEDULER_IMAGE: compatibilityRow.referenceCompose?.schedulerImage,
  };
  for (const [key, value] of Object.entries(values)) {
    if (!/^[A-Za-z0-9._:/@+=-]+$/.test(value ?? "")) throw new Error(`${key} is missing or malformed.`);
  }
  return `${Object.entries(values).map(([key, value]) => `${key}=${value}`).join("\n")}\n`;
}

function octal(value, length) {
  return `${value.toString(8).padStart(length - 1, "0")}\0`;
}

function tarHeader(name, { size = 0, mode, type, mtime }) {
  if (Buffer.byteLength(name) > 100) throw new Error(`${name} is too long for a tar header.`);
  const header = Buffer.alloc(512);
  header.write(name, 0, "utf8");
  header.write(octal(mode, 8), 100, "ascii");
  header.write(octal(0, 8), 108, "ascii");
  header.write(octal(0, 8), 116, "ascii");
  header.write(octal(size, 12), 124, "ascii");
  header.write(octal(mtime, 12), 136, "ascii");
  header.fill(" ", 148, 156);
  header.write(type, 156, "ascii");
  header.write("ustar\0", 257, "ascii");
  header.write("00", 263, "ascii");
  header.write("root", 265, "ascii");
  header.write("root", 297, "ascii");
  let checksum = 0;
  for (const byte of header) checksum += byte;
  header.write(`${checksum.toString(8).padStart(6, "0")}\0 `, 148, "ascii");
  return header;
}

/** A gzip-compressed ustar archive of `minddy/<name>` entries, byte-stable. */
export function bundleArchive(entries, { mtime = 0 } = {}) {
  const blocks = [tarHeader("minddy/", { mode: 0o755, type: "5", mtime })];
  for (const { name, data, mode } of [...entries].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
    blocks.push(tarHeader(`minddy/${name}`, { size: data.length, mode, type: "0", mtime }));
    blocks.push(data, Buffer.alloc((512 - (data.length % 512)) % 512));
  }
  blocks.push(Buffer.alloc(1024));
  return gzipSync(Buffer.concat(blocks), { level: 9 });
}

export async function buildBundle({ output, root = ROOT, mtime = 0 }) {
  const manifest = JSON.parse(await readFile(path.join(output, "release-manifest.json"), "utf8"));
  const compatibility = JSON.parse(await readFile(path.join(root, "deploy/self-hosted/compatibility.json"), "utf8"));
  const row = assertReleaseCompatibility(compatibility, manifest.release?.version);
  const entries = [{ name: "release.env", data: Buffer.from(releaseEnvironment(manifest, row)), mode: 0o644 }];
  for (const [name, mode] of BUNDLE_FILES) {
    entries.push({ name, data: await readFile(path.join(root, "deploy/self-hosted", name)), mode });
  }
  await writeFile(path.join(output, BUNDLE_NAME), bundleArchive(entries, { mtime }));
  await copyFile(path.join(root, "deploy/self-hosted", INSTALLER_NAME), path.join(output, INSTALLER_NAME));
  await writeChecksums(output);
  return { bundle: path.join(output, BUNDLE_NAME), installer: path.join(output, INSTALLER_NAME) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2).filter((arg) => arg !== "--");
  const output = path.resolve(args[0] ?? path.join(ROOT, ".release"));
  const epoch = Number(process.env.SOURCE_DATE_EPOCH ?? 0);
  if (!Number.isSafeInteger(epoch) || epoch < 0) throw new Error("SOURCE_DATE_EPOCH must be a whole number of seconds.");
  const { bundle } = await buildBundle({ output, mtime: epoch });
  console.log(`Self-hosted bundle written to ${bundle}`);
}
