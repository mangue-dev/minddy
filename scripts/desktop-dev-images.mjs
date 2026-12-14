#!/usr/bin/env node
/**
 * MIN-1160 — builds the server and operations images from this working tree,
 * so a development build of the desktop app runs the same version as the kit
 * it ships. `scripts/build-desktop.mjs` does not fall back on a published
 * release: without these images the app refuses to install a local instance.
 *
 *   node scripts/desktop-dev-images.mjs            # build, then print the variables
 *   eval "$(node scripts/desktop-dev-images.mjs)"  # build and export them
 *   npm --prefix desktop start
 *
 * The tag names the commit, and adds `-dirty-<time>` when the tree has
 * uncommitted changes, so a rebuild of a changed tree never reuses an image.
 * Build output goes to stderr; stdout carries only the `export` lines.
 */

import { execFileSync, spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

import { DEV_IMAGE_REPOSITORY } from "./desktop-self-host-kit.mjs";

/** The tag of the images built from a commit, with or without local changes. */
export function devImageTag({ commit, dirty, now = new Date() }) {
  const short = commit.slice(0, 12);
  if (!dirty) return `dev-${short}`;
  const stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z").toLowerCase();
  return `dev-${short}-dirty-${stamp}`;
}

export function devImages(tag) {
  return { server: `${DEV_IMAGE_REPOSITORY}:${tag}`, ops: `${DEV_IMAGE_REPOSITORY}-ops:${tag}` };
}

export function devImageEnv(images) {
  return [`export MINDDY_SERVER_IMAGE=${images.server}`, `export MINDDY_OPS_IMAGE=${images.ops}`].join("\n");
}

function build(repo, args) {
  // Docker's progress goes to stderr, where the person reads it.
  const result = spawnSync("docker", ["build", ...args, repo], { cwd: repo, stdio: ["ignore", process.stderr, process.stderr] });
  if (result.status !== 0) {
    console.error(`docker build ${args.join(" ")} failed.`);
    process.exit(result.status ?? 1);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const repo = resolve(import.meta.dirname, "..");
  const git = (...args) => execFileSync("git", args, { cwd: repo, encoding: "utf8" }).trim();
  const commit = git("rev-parse", "HEAD");
  const dirty = git("status", "--porcelain").length > 0;
  const images = devImages(devImageTag({ commit, dirty }));
  build(repo, ["--build-arg", `MINDDY_GIT_COMMIT_SHA=${commit}`, "--tag", images.server]);
  build(repo, ["--file", "deploy/self-hosted/ops.Dockerfile", "--tag", images.ops]);
  console.error(`Built ${images.server} and ${images.ops}.`);
  console.log(devImageEnv(images));
}
