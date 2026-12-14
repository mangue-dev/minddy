/**
 * MIN-1147 — the self-hosting kit the desktop app ships.
 *
 * The local instance runs the release's server image in Docker; what runs on
 * the computer itself is the bootstrap of the database stack: the same
 * scripts as `pnpm self-host:local`, the Supabase configuration, migrations
 * and email templates, and the scheduler the instance's scheduler container
 * runs. They ship inside the app (`Resources/self-host/`), so the instance
 * always gets the release the app was built from, and the app runs them in an
 * Electron utility process with `MINDDY_SELF_HOST_ROOT` pointing at the
 * instance folder.
 *
 * `scripts/build-desktop.mjs` assembles the kit into `desktop/dist/self-host/`
 * and records the SHA-256 of every file in `kit-manifest.json`; the app checks
 * the scripts against it before it runs them.
 */

import { createHash } from "node:crypto";
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";

/** The modules the app runs; everything they import comes along. */
export const KIT_ENTRY_POINTS = [
  "scripts/desktop-kit-runner.mjs",
  "scripts/bootstrap-supabase.mjs",
  "deploy/self-hosted/scheduler.mjs",
];

/** Data the bootstrap reads from the instance folder, copied there before each start. */
export const KIT_DATA = ["supabase/config.toml", "supabase/email-templates", "supabase/migrations"];

export const KIT_MANIFEST = "kit-manifest.json";

/** Relative `import` and `export … from` specifiers of a module. */
export function relativeImports(source) {
  const specifiers = new Set();
  for (const match of source.matchAll(/(?:^|[\s;])(?:import|export)\s[^"'`]*?from\s*["']([^"']+)["']|import\s*\(\s*["']([^"']+)["']\s*\)/g)) {
    const specifier = match[1] ?? match[2];
    if (specifier?.startsWith(".")) specifiers.add(specifier);
  }
  return [...specifiers];
}

/** Every repository file the entry points need, entry points included, sorted. */
export function kitModules(repo, entries = KIT_ENTRY_POINTS) {
  const seen = new Set();
  const visit = (file) => {
    const absolute = resolve(repo, file);
    const path = relative(repo, absolute).split(sep).join("/");
    if (path.startsWith("..")) throw new Error(`${file} imports a module outside the repository.`);
    if (seen.has(path)) return;
    seen.add(path);
    for (const specifier of relativeImports(readFileSync(absolute, "utf8"))) {
      visit(join(dirname(path), specifier));
    }
  };
  for (const entry of entries) visit(entry);
  return [...seen].sort();
}

function walk(root, folder) {
  const absolute = join(root, folder);
  if (!statSync(absolute).isDirectory()) return [folder];
  return readdirSync(absolute)
    .filter((name) => !name.startsWith("."))
    .flatMap((name) => walk(root, `${folder}/${name}`));
}

export function sha256(file) {
  return createHash("sha256").update(readFileSync(file)).digest("hex");
}

/**
 * Copies the kit into `output` (emptied first) and writes its manifest.
 * Returns the manifest, whose own SHA-256 the build injects into the app.
 */
export function assembleKit(repo, output) {
  rmSync(output, { recursive: true, force: true });
  mkdirSync(output, { recursive: true });
  const files = [...kitModules(repo), ...KIT_DATA.flatMap((entry) => walk(repo, entry))].sort();
  const entries = {};
  for (const file of files) {
    const target = join(output, file);
    mkdirSync(dirname(target), { recursive: true });
    cpSync(join(repo, file), target);
    entries[file] = sha256(target);
  }
  const manifest = { format: 1, files: entries };
  const text = `${JSON.stringify(manifest, null, 2)}\n`;
  writeFileSync(join(output, KIT_MANIFEST), text);
  return { manifest, sha256: createHash("sha256").update(text).digest("hex") };
}

const PINNED_IMAGE = /^ghcr\.io\/[a-z0-9][a-z0-9._-]*\/minddy(-ops)?(?::v[0-9A-Za-z.-]+)?@sha256:[0-9a-f]{64}$/;

/** What `scripts/desktop-dev-images.mjs` tags the images it builds from the working tree. */
export const DEV_IMAGE_REPOSITORY = "minddy-dev/minddy";
const DEV_IMAGE = /^minddy-dev\/minddy(-ops)?:dev-[0-9A-Za-z._-]+$/;

/**
 * The images the app runs, always of the version its kit comes from (MIN-1160).
 *
 * A release build gets the server and operations images of its own version,
 * pinned by digest, from the published release (`desktop-release.yml` reads
 * `minddy-vX-container.txt` and sets `MINDDY_SERVER_IMAGE` and
 * `MINDDY_OPS_IMAGE`). A development build runs the images
 * `scripts/desktop-dev-images.mjs` built from the same working tree as its
 * kit. Without either, the build has no server image (`server: null`) and the
 * app refuses to install a local instance rather than run another release's
 * image against this kit's migrations. `MINDDY_DESKTOP_REQUIRE_PINNED_IMAGES=1`
 * accepts digests only.
 */
export function desktopServerImages({ version, compatibilityEntry, env = process.env }) {
  const scheduler = compatibilityEntry.referenceCompose?.schedulerImage;
  if (typeof scheduler !== "string" || !/@sha256:[0-9a-f]{64}$/.test(scheduler)) {
    throw new Error("The compatibility row has no scheduler image pinned by digest.");
  }
  const server = env.MINDDY_SERVER_IMAGE?.trim();
  const ops = env.MINDDY_OPS_IMAGE?.trim();
  const requirePinned = env.MINDDY_DESKTOP_REQUIRE_PINNED_IMAGES === "1";
  if (!server && !ops) {
    if (requirePinned) {
      throw new Error("A release build needs MINDDY_SERVER_IMAGE and MINDDY_OPS_IMAGE (see desktop-release.yml).");
    }
    return { release: version, server: null, ops: null, scheduler, pinned: false };
  }
  const dev = !requirePinned && DEV_IMAGE.test(server ?? "") && DEV_IMAGE.test(ops ?? "");
  if (!dev) {
    if (!server || !PINNED_IMAGE.test(server) || server.includes("/minddy-ops")) {
      throw new Error(
        `MINDDY_SERVER_IMAGE must be ghcr.io/<owner>/minddy pinned by an sha256 digest${requirePinned ? "" : `, or ${DEV_IMAGE_REPOSITORY}:dev-<tag> from scripts/desktop-dev-images.mjs`}.`,
      );
    }
    if (!ops || !PINNED_IMAGE.test(ops) || !ops.includes("/minddy-ops")) {
      throw new Error(
        `MINDDY_OPS_IMAGE must be ghcr.io/<owner>/minddy-ops pinned by an sha256 digest${requirePinned ? "" : `, or ${DEV_IMAGE_REPOSITORY}-ops:dev-<tag> from scripts/desktop-dev-images.mjs`}.`,
      );
    }
  } else if (server.includes("/minddy-ops") || !ops.includes("/minddy-ops")) {
    throw new Error(`MINDDY_SERVER_IMAGE must be ${DEV_IMAGE_REPOSITORY}:dev-<tag> and MINDDY_OPS_IMAGE ${DEV_IMAGE_REPOSITORY}-ops:dev-<tag>.`);
  }
  if (!dev) {
    for (const image of [server, ops]) {
      const tag = /:v([0-9A-Za-z.-]+)@/.exec(image)?.[1];
      if (tag && tag !== version) throw new Error(`${image} is not the image of version ${version}.`);
    }
  }
  return { release: version, server, ops, scheduler, pinned: !dev };
}
