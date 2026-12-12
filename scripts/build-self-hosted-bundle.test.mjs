import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { BUNDLE_FILES, BUNDLE_NAME, buildBundle, releaseEnvironment } from "./build-self-hosted-bundle.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const APP = `ghcr.io/mangue-dev/minddy@sha256:${"1".repeat(64)}`;
const OPS = `ghcr.io/mangue-dev/minddy-ops@sha256:${"2".repeat(64)}`;
const ROW = {
  referenceCompose: {
    caddyImage: `caddy:2.10.2-alpine@sha256:${"3".repeat(64)}`,
    schedulerImage: `node:24.22.3-alpine3.23@sha256:${"4".repeat(64)}`,
  },
};

function releaseFolder(t, manifest) {
  const dir = mkdtempSync(join(tmpdir(), "minddy-bundle-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const version = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).version;
  writeFileSync(join(dir, "release-manifest.json"), JSON.stringify({
    release: { version, tag: `v${version}` },
    container: { reference: APP },
    opsContainer: { reference: OPS },
    ...manifest,
  }));
  return { dir, version };
}

test("release.env pins both minddy images by digest and the proxy and scheduler images", () => {
  const text = releaseEnvironment({ release: { version: "1.2.3" }, container: { reference: APP }, opsContainer: { reference: OPS } }, ROW);
  assert.equal(text, [
    "MINDDY_RELEASE=1.2.3",
    `MINDDY_IMAGE=${APP}`,
    `MINDDY_OPS_IMAGE=${OPS}`,
    `CADDY_IMAGE=${ROW.referenceCompose.caddyImage}`,
    `SCHEDULER_IMAGE=${ROW.referenceCompose.schedulerImage}`,
    "",
  ].join("\n"));
  assert.throws(
    () => releaseEnvironment({ release: { version: "1.2.3" }, container: { reference: APP }, opsContainer: { reference: "ghcr.io/mangue-dev/minddy-ops:v1.2.3" } }, ROW),
    /no opsContainer digest reference/,
  );
  assert.throws(
    () => releaseEnvironment({ release: { version: "1.2.3" }, container: { reference: APP }, opsContainer: { reference: OPS } }, { referenceCompose: {} }),
    /CADDY_IMAGE is missing/,
  );
});

test("the bundle extracts under minddy/ with an executable minddyctl and is byte-stable", (t) => {
  const { dir, version } = releaseFolder(t);
  return buildBundle({ output: dir, mtime: 1_700_000_000 }).then(async ({ bundle }) => {
    const first = readFileSync(bundle);
    await buildBundle({ output: dir, mtime: 1_700_000_000 });
    assert.deepEqual(readFileSync(bundle), first, "two builds give the same bytes");

    const listing = execFileSync("tar", ["-tzf", bundle], { encoding: "utf8" }).trim().split("\n");
    assert.deepEqual(listing, ["minddy/", ...["release.env", ...BUNDLE_FILES.map(([name]) => name)].sort().map((name) => `minddy/${name}`)]);

    const unpacked = join(dir, "unpacked");
    mkdirSync(unpacked);
    execFileSync("tar", ["-xzf", bundle, "-C", unpacked]);
    assert.equal(statSync(join(unpacked, "minddy/minddyctl")).mode & 0o777, 0o755);
    assert.equal(statSync(join(unpacked, "minddy/compose.full.yml")).mode & 0o777, 0o644);
    assert.deepEqual(readFileSync(join(unpacked, "minddy/minddyctl")), readFileSync(join(ROOT, "deploy/self-hosted/minddyctl")));
    const env = readFileSync(join(unpacked, "minddy/release.env"), "utf8");
    assert.match(env, new RegExp(`^MINDDY_RELEASE=${version.replaceAll(".", "\\.")}$`, "m"));
    assert.match(env, new RegExp(`^MINDDY_OPS_IMAGE=${OPS}$`, "m"));

    const sums = readFileSync(join(dir, "SHA256SUMS"), "utf8");
    assert.match(sums, new RegExp(`  ${BUNDLE_NAME.replaceAll(".", "\\.")}\n`));
    assert.match(sums, /  install\.sh\n/);
  });
});

test("the bundle is not built before the operations image is published", async (t) => {
  const { dir } = releaseFolder(t, { opsContainer: undefined });
  await assert.rejects(buildBundle({ output: dir }), /no opsContainer digest reference/);
});
