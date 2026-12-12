import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";

import {
  KIT_ENTRY_POINTS,
  KIT_MANIFEST,
  assembleKit,
  desktopServerImages,
  kitModules,
  relativeImports,
  sha256,
} from "./desktop-self-host-kit.mjs";
import { selfHostRoot } from "./self-host-root.mjs";

const REPO = resolve(import.meta.dirname, "..");
const DIGEST = "a".repeat(64);
const ROW = { minddyRelease: "0.50.0", referenceCompose: { schedulerImage: `node:24@sha256:${"b".repeat(64)}` } };

test("reads relative static, re-exported and dynamic imports only", () => {
  const source = [
    'import { a } from "./a.mjs";',
    'export { b } from "../lib/b.mjs";',
    'const c = await import("./c.mjs");',
    'import fs from "node:fs";',
    'import x from "pkg";',
  ].join("\n");
  assert.deepEqual(relativeImports(source).sort(), ["../lib/b.mjs", "./a.mjs", "./c.mjs"]);
});

test("ships every module the desktop app runs, and nothing outside the repository", () => {
  const modules = kitModules(REPO);
  for (const entry of KIT_ENTRY_POINTS) assert.ok(modules.includes(entry), entry);
  assert.ok(modules.includes("scripts/self-host-root.mjs"));
  assert.ok(modules.includes("scripts/local-supabase-secrets.mjs"));
  assert.ok(modules.every((file) => !file.startsWith("..")));
});

test("records the digest of every file it copies", () => {
  const output = mkdtempSync(join(tmpdir(), "minddy-kit-"));
  try {
    const { manifest, sha256: manifestDigest } = assembleKit(REPO, output);
    assert.ok(manifest.files["supabase/config.toml"]);
    assert.ok(Object.keys(manifest.files).some((file) => file.startsWith("supabase/migrations/")));
    for (const [file, digest] of Object.entries(manifest.files)) assert.equal(sha256(join(output, file)), digest, file);
    assert.equal(sha256(join(output, KIT_MANIFEST)), manifestDigest);
    assert.deepEqual(JSON.parse(readFileSync(join(output, KIT_MANIFEST), "utf8")).files, manifest.files);
  } finally {
    rmSync(output, { recursive: true, force: true });
  }
});

test("a release build runs its own images, pinned by digest", () => {
  const env = {
    MINDDY_SERVER_IMAGE: `ghcr.io/mangue-dev/minddy:v0.51.0@sha256:${DIGEST}`,
    MINDDY_OPS_IMAGE: `ghcr.io/mangue-dev/minddy-ops:v0.51.0@sha256:${DIGEST}`,
  };
  const images = desktopServerImages({ version: "0.51.0", compatibilityEntry: ROW, env });
  assert.equal(images.pinned, true);
  assert.equal(images.release, "0.51.0");
  assert.equal(images.server, env.MINDDY_SERVER_IMAGE);
  assert.throws(() => desktopServerImages({ version: "0.52.0", compatibilityEntry: ROW, env }), /not the image of version/);
  assert.throws(
    () => desktopServerImages({ version: "0.51.0", compatibilityEntry: ROW, env: { ...env, MINDDY_OPS_IMAGE: "ghcr.io/mangue-dev/minddy-ops:latest" } }),
    /MINDDY_OPS_IMAGE/,
  );
  assert.throws(
    () => desktopServerImages({ version: "0.51.0", compatibilityEntry: ROW, env: { MINDDY_SERVER_IMAGE: env.MINDDY_SERVER_IMAGE } }),
    /MINDDY_OPS_IMAGE/,
  );
});

test("a development build falls back to the newest release by tag, unless pinning is required", () => {
  const images = desktopServerImages({ version: "0.51.0-dev", compatibilityEntry: ROW, env: {} });
  assert.deepEqual(images, {
    release: "0.50.0",
    server: "ghcr.io/mangue-dev/minddy:v0.50.0",
    ops: "ghcr.io/mangue-dev/minddy-ops:v0.50.0",
    scheduler: ROW.referenceCompose.schedulerImage,
    pinned: false,
  });
  assert.throws(
    () => desktopServerImages({ version: "0.51.0", compatibilityEntry: ROW, env: { MINDDY_DESKTOP_REQUIRE_PINNED_IMAGES: "1" } }),
    /needs MINDDY_SERVER_IMAGE/,
  );
  assert.throws(() => desktopServerImages({ version: "0.51.0", compatibilityEntry: { minddyRelease: "0.50.0" }, env: {} }), /scheduler/);
});

test("the bootstrap works in the instance folder the app names, else in the clone", () => {
  assert.equal(selfHostRoot("/repo/scripts", {}), "/repo");
  assert.equal(selfHostRoot("/repo/scripts", { MINDDY_SELF_HOST_ROOT: " /data/instances/default " }), "/data/instances/default");
  assert.equal(selfHostRoot("/repo/scripts", { MINDDY_SELF_HOST_ROOT: "  " }), "/repo");
});

test("a release build reads its images from the core release's identity files", async () => {
  const { desktopReleaseImageEnv, identityReference } = await import("./desktop-release-images.mjs");
  const { writeFileSync } = await import("node:fs");
  const folder = mkdtempSync(join(tmpdir(), "minddy-images-"));
  try {
    const identity = (image) => `image=${image}\ntag=${image}:v0.51.0\ndigest=sha256:${DIGEST}\nreference=${image}@sha256:${DIGEST}\n`;
    writeFileSync(join(folder, "minddy-v0.51.0-container.txt"), identity("ghcr.io/mangue-dev/minddy"));
    writeFileSync(join(folder, "minddy-v0.51.0-ops-container.txt"), identity("ghcr.io/mangue-dev/minddy-ops"));
    const lines = Object.fromEntries(desktopReleaseImageEnv("0.51.0", folder).split("\n").map((line) => line.split(/=(.*)/s).slice(0, 2)));
    assert.equal(lines.MINDDY_DESKTOP_REQUIRE_PINNED_IMAGES, "1");
    // What the build accepts as the release's own images.
    const images = desktopServerImages({ version: "0.51.0", compatibilityEntry: ROW, env: lines });
    assert.equal(images.server, `ghcr.io/mangue-dev/minddy@sha256:${DIGEST}`);
    assert.equal(images.ops, `ghcr.io/mangue-dev/minddy-ops@sha256:${DIGEST}`);
    assert.throws(() => identityReference("reference=ghcr.io/mangue-dev/minddy:v0.51.0\n"), /sha256/);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});

test("the operations image ships every script its own scripts import", () => {
  // The ops image copies its scripts one by one: a new shared module missing here only fails
  // the Docker build, so check the copy list and the build-context allowlist against the imports.
  const dockerfile = readFileSync(join(REPO, "deploy/self-hosted/ops.Dockerfile"), "utf8");
  const allowlist = new Set(readFileSync(join(REPO, "deploy/self-hosted/ops.Dockerfile.dockerignore"), "utf8").split("\n").map((line) => line.trim()));
  const copied = new Set(
    [...dockerfile.replace(/\\\n/g, " ").matchAll(/^COPY ([^\n]+) scripts\/$/gm)]
      .flatMap((match) => match[1].split(/\s+/))
      .filter((path) => path.startsWith("scripts/")),
  );
  assert.ok(copied.has("scripts/self-hosting-ops.mjs"));
  for (const script of copied) {
    for (const specifier of relativeImports(readFileSync(join(REPO, script), "utf8"))) {
      if (!specifier.startsWith("./")) continue;
      const needed = `scripts/${specifier.slice(2)}`;
      assert.ok(copied.has(needed), `${script} imports ${needed}, which ops.Dockerfile does not copy`);
      assert.ok(allowlist.has(`!${needed}`), `${needed} is not in the ops build context`);
    }
  }
});
