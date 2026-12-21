import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { assertProductionRelease } from "./release-policy.mjs";
import { selectReleaseScopes } from "./release-scope.mjs";

const productionSha = "a".repeat(40);

test("allows only the SHA checked out and deployed to production", () => {
  assert.equal(
    assertProductionRelease({
      ref: "refs/heads/production",
      requestedSha: productionSha,
      checkoutSha: productionSha,
      productionSha,
    }),
    productionSha,
  );
});

test("rejects a tag requested outside the production SHA", () => {
  assert.throws(
    () => assertProductionRelease({
      ref: "refs/heads/production",
      requestedSha: "b".repeat(40),
      checkoutSha: "b".repeat(40),
      productionSha,
    }),
    /production .* differs from requested SHA/,
  );
});

test("rejects a trigger from main", () => {
  assert.throws(
    () => assertProductionRelease({
      ref: "refs/heads/main",
      requestedSha: productionSha,
      checkoutSha: productionSha,
      productionSha,
    }),
    /triggered from production/,
  );
});

test("a public core release always includes production promotion", () => {
  assert.deepEqual(
    selectReleaseScopes("custom", { core: false, web: false, desktop: false }, {
      core: true,
      web: false,
      desktop: false,
    }),
    { core: true, web: true, desktop: false },
  );
});

test("the release entry point promotes main before tagging production", () => {
  const deploy = readFileSync(new URL("../deploy.sh", import.meta.url), "utf8");
  const releaseWorkflow = readFileSync(
    new URL("../.github/workflows/release.yml", import.meta.url),
    "utf8",
  );
  const releaseScope = readFileSync(new URL("./release-scope.mjs", import.meta.url), "utf8");

  const requireRemoteMain = deploy.indexOf('"$(git rev-parse HEAD)" != "$(git rev-parse origin/main)"');
  const promote = deploy.indexOf('dispatch_and_wait promote-production.yml main "$DEPLOYED_SHA"');
  const verifyProduction = deploy.indexOf('git rev-parse origin/production)" != "$DEPLOYED_SHA"');
  const release = deploy.indexOf('dispatch_and_wait release.yml production "$DEPLOYED_SHA"');

  assert.doesNotMatch(deploy, /git push/, "the assistant never pushes: main only accepts pull requests");
  assert.ok(
    requireRemoteMain !== -1 && requireRemoteMain < promote,
    "the candidate is the remote main commit",
  );
  assert.ok(promote < verifyProduction, "production is checked after promotion");
  assert.ok(verifyProduction < release, "the verified production SHA is tagged last");
  assert.match(releaseWorkflow, /description: "Exact production SHA to tag"/);
  assert.match(releaseWorkflow, /git fetch origin production --tags/);
  assert.match(releaseScope, /rev-parse", "--verify", "origin\/production"/);
  assert.match(releaseScope, /changedFiles\(`\$\{productionRef\}\.\.HEAD`\)/);
});

test("production migrations run after approval and before the fast-forward, plan first", () => {
  const workflow = readFileSync(
    new URL("../.github/workflows/promote-production.yml", import.meta.url),
    "utf8",
  );
  const approval = workflow.indexOf("environment: cloud-production");
  const step = workflow.indexOf("- name: Apply production database migrations");
  const fastForward = workflow.indexOf("- name: Fast-forward production");
  assert.ok(approval !== -1 && approval < step, "migrations wait for the cloud-production approval");
  assert.ok(step < fastForward, "the schema reaches production before Vercel builds the promoted SHA");

  const block = workflow.slice(step, fastForward).match(/        run: \|\n([\s\S]*?)\n\n/)?.[1];
  assert.ok(block, "the migration step has a run block");
  const script = block.replace(/^          /gm, "");
  const directory = mkdtempSync(join(tmpdir(), "minddy-production-migrations-"));
  const bin = join(directory, "bin");
  const migrations = join(directory, "supabase", "migrations");
  mkdirSync(bin);
  mkdirSync(migrations, { recursive: true });
  // A stand-in for `npx supabase@…` that records each call in order.
  writeFileSync(join(bin, "npx"), '#!/bin/sh\necho "$*" >> "$CALLS"\necho "Would push these migrations"\n');
  chmodSync(join(bin, "npx"), 0o755);
  const run = (env) => spawnSync("bash", ["-e", "-o", "pipefail", "-c", script], {
    cwd: directory,
    encoding: "utf8",
    env: {
      PATH: `${bin}:${process.env.PATH}`,
      CALLS: join(directory, "calls.txt"),
      GITHUB_STEP_SUMMARY: join(directory, "summary.md"),
      SUPABASE_CLI_VERSION: "2.115.0",
      PRODUCTION_DATABASE_URL: "postgresql://fixture@pooler.example.test:5432/postgres",
      ...env,
    },
  });
  const calls = () => readFileSync(join(directory, "calls.txt"), "utf8").trim().split("\n");
  try {
    // Built from a variable: lib/sql-migration-references.test.ts rejects
    // literal migration names that are absent from supabase/migrations.
    const version = "20270101000000";
    writeFileSync(join(migrations, `${version}_first.sql`), "select 1;");
    assert.notEqual(run({ PRODUCTION_DATABASE_URL: "" }).status, 0, "a missing secret stops the step");

    const applied = run({});
    assert.equal(applied.status, 0, applied.stderr);
    assert.deepEqual(calls(), [
      "--yes supabase@2.115.0 db push --db-url postgresql://fixture@pooler.example.test:5432/postgres --dry-run",
      "--yes supabase@2.115.0 db push --db-url postgresql://fixture@pooler.example.test:5432/postgres --yes",
    ]);
    assert.match(readFileSync(join(directory, "summary.md"), "utf8"), /Production database migrations[\s\S]*Would push/);

    rmSync(join(directory, "calls.txt"));
    writeFileSync(join(migrations, `${version}_second.sql`), "select 2;");
    const duplicated = run({});
    assert.notEqual(duplicated.status, 0);
    assert.match(duplicated.stdout, /Duplicate migration versions: 20270101000000/);
    assert.throws(() => calls(), "a duplicated version stops before touching the database");
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

const promotion = readFileSync(new URL("../.github/workflows/promote-production.yml", import.meta.url), "utf8");

/** One step of the promotion: its text, and its `run` script ready for bash. */
function promotionStep(name) {
  const start = promotion.indexOf(`      - name: ${name}\n`);
  assert.notEqual(start, -1, `the workflow has a step named ${name}`);
  const text = promotion.slice(start).split(/\n\n(?= {6}(?:#|- ))/)[0];
  const script = text.match(/        run: \|\n([\s\S]*)$/)?.[1].replace(/^ {10}/gm, "");
  return { start, text, script };
}

const runStep = (script, env) => spawnSync("bash", ["-e", "-o", "pipefail", "-c", script], {
  encoding: "utf8",
  env: { PATH: process.env.PATH, ...env },
});

test("production stays on Vercel until PRODUCTION_VPS is exactly 'enabled'", () => {
  const directory = mkdtempSync(join(tmpdir(), "minddy-production-host-"));
  const output = join(directory, "output");
  const { script } = promotionStep("Select the production host");
  const select = (env) => {
    rmSync(output, { force: true });
    const result = runStep(script, {
      GITHUB_OUTPUT: output, PRODUCTION_VPS: "", SSH_KEY: "", KNOWN_HOSTS: "", TARGET: "", ...env,
    });
    return result.status === 0 ? readFileSync(output, "utf8").trim() : "refused";
  };
  try {
    const secrets = { SSH_KEY: "key", KNOWN_HOSTS: "host", TARGET: "account@host" };
    assert.equal(select({}), "vps=false");
    assert.equal(select(secrets), "vps=false", "secrets alone do not move production");
    assert.equal(select({ PRODUCTION_VPS: "enabled", ...secrets }), "vps=true");
    assert.equal(select({ PRODUCTION_VPS: "true", ...secrets }), "refused");
    assert.equal(select({ PRODUCTION_VPS: "enabled", ...secrets, KNOWN_HOSTS: "" }), "refused");
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("a promotion deploys to one host, and moves production only after the server answered", () => {
  const onServer = "if: steps.host.outputs.vps == 'true'";
  const onVercel = "if: steps.host.outputs.vps != 'true'";
  for (const name of [
    "Find the images deployed to preview",
    "Deploy to the production server",
    "Check the commit served at www.minddy.app",
    "Purge the Cloudflare cache of the production host",
  ]) assert.ok(promotionStep(name).text.includes(onServer), `${name} belongs to the server`);
  for (const name of ["Apply production database migrations", "Verify Vercel production deployment"]) {
    assert.ok(promotionStep(name).text.includes(onVercel), `${name} belongs to Vercel`);
  }
  const deploy = promotionStep("Deploy to the production server");
  assert.match(deploy.text, /StrictHostKeyChecking=yes/);
  const order = [
    deploy,
    promotionStep("Check the commit served at www.minddy.app"),
    promotionStep("Fast-forward production"),
    promotionStep("Purge the Cloudflare cache of the production host"),
    promotionStep("Publish changelog after verified production deployment"),
  ].map((step) => step.start);
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
});

test("production receives the images the preview server ran for the same commit", () => {
  const directory = mkdtempSync(join(tmpdir(), "minddy-production-images-"));
  const output = join(directory, "output");
  const sha = "a".repeat(40);
  const digest = `sha256:${"1".repeat(64)}`;
  const references = {
    commit: sha,
    app: `ghcr.io/mangue-dev/minddy@${digest}`,
    ops: `ghcr.io/mangue-dev/minddy-ops@${digest}`,
  };
  // Stand-ins for `gh run list` and `gh run download`; the wait is skipped.
  writeFileSync(join(directory, "gh"), `#!/bin/sh
if [ "$2" = list ]; then echo "$RUN"; exit 0; fi
for last; do :; done
mkdir -p "$last" && printf '%s' "$REFERENCES" > "$last/images.json"
`);
  writeFileSync(join(directory, "sleep"), "#!/bin/sh\n");
  chmodSync(join(directory, "gh"), 0o755);
  chmodSync(join(directory, "sleep"), 0o755);
  const { script } = promotionStep("Find the images deployed to preview");
  const find = (run, overrides = {}) => {
    rmSync(output, { force: true });
    return runStep(script, {
      PATH: `${directory}:${process.env.PATH}`,
      RUN: run,
      REFERENCES: JSON.stringify({ ...references, ...overrides }),
      RUNNER_TEMP: directory,
      GITHUB_OUTPUT: output,
      GITHUB_STEP_SUMMARY: join(directory, "summary.md"),
      GITHUB_REPOSITORY_OWNER: "mangue-dev",
      TARGET_SHA: sha,
    });
  };
  try {
    const found = find("42 completed success");
    assert.equal(found.status, 0, found.stderr);
    assert.equal(readFileSync(output, "utf8"), `app=${references.app}\nops=${references.ops}\n`);

    assert.match(find("42 completed failure").stdout, /has not succeeded .*\(failure\)/);
    assert.match(find("").stdout, /has not succeeded .*\(no run\)/);
    assert.notEqual(find("42 completed success", { commit: "b".repeat(40) }).status, 0);
    assert.notEqual(find("42 completed success", { app: `ghcr.io/other/minddy@${digest}` }).status, 0);
    assert.notEqual(find("42 completed success", { ops: "ghcr.io/mangue-dev/minddy-ops:v1" }).status, 0);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
