import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import {
  assertSecurityRelease,
  SECURITY_CHECKLIST_VERSION,
} from "./release-security-policy.mjs";

const valid = {
  checklistVersion: SECURITY_CHECKLIST_VERSION,
  reviewRef: "minddy-cloud-ops#123",
  residualRisks: "none",
  pentest: "not-required",
  privateTestRelease: false,
};

test("accepts a current review with no residual risk or required pentest", () => {
  assert.deepEqual(assertSecurityRelease(valid), valid);
});

test("accepts documented risks and a completed pentest", () => {
  assert.deepEqual(
    assertSecurityRelease({
      ...valid,
      reviewRef: "https://github.com/mangue-dev/minddy-cloud-ops/issues/123",
      residualRisks: "documented",
      pentest: "completed",
    }),
    {
      ...valid,
      reviewRef: "https://github.com/mangue-dev/minddy-cloud-ops/issues/123",
      residualRisks: "documented",
      pentest: "completed",
    },
  );
});

test("rejects an old checklist or missing evidence", () => {
  for (const checklistVersion of ["0.9", "1.0"]) {
    assert.throws(() => assertSecurityRelease({ ...valid, checklistVersion }), /version 2\.0/);
  }
  assert.throws(() => assertSecurityRelease({ ...valid, reviewRef: " " }), /required/);
  assert.throws(
    () => assertSecurityRelease({ ...valid, reviewRef: "review;echo-pwned" }),
    /unauthorized characters/,
  );
});

test("rejects promotion when the required pentest is not complete", () => {
  assert.throws(
    () => assertSecurityRelease({ ...valid, pentest: "required-not-completed" }),
    /Promotion rejected/,
  );
});

test("accepts an explicitly documented private test release with an incomplete pentest", () => {
  assert.deepEqual(
    assertSecurityRelease({
      ...valid,
      residualRisks: "documented",
      pentest: "required-not-completed",
      privateTestRelease: true,
    }),
    {
      ...valid,
      residualRisks: "documented",
      pentest: "required-not-completed",
      privateTestRelease: true,
    },
  );
});

test("rejects an undocumented or unnecessary private test exception", () => {
  assert.throws(
    () =>
      assertSecurityRelease({
        ...valid,
        pentest: "required-not-completed",
        privateTestRelease: true,
      }),
    /document residual risks/,
  );
  assert.throws(
    () => assertSecurityRelease({ ...valid, privateTestRelease: true }),
    /only valid for an incomplete required pentest/,
  );
});

test("rejects ambiguous statuses", () => {
  assert.throws(
    () => assertSecurityRelease({ ...valid, residualRisks: "unknown" }),
    /none or documented/,
  );
  assert.throws(() => assertSecurityRelease({ ...valid, pentest: "planned" }), /not-required/);
});

test("the deployment and workflow require the current version and three attestations", () => {
  const workflow = readFileSync(
    new URL("../.github/workflows/promote-production.yml", import.meta.url),
    "utf8",
  );
  const deploy = readFileSync(new URL("../deploy.sh", import.meta.url), "utf8");
  const checklist = readFileSync(
    new URL("../docs/security-release-checklist.md", import.meta.url),
    "utf8",
  );

  for (const source of [workflow, deploy, checklist]) {
    assert.match(
      source,
      new RegExp(`version[^\\n]*${SECURITY_CHECKLIST_VERSION.replace(".", "\\.")}`, "i"),
    );
    assert.match(source, /security_review_ref|SECURITY_REVIEW_REF/);
    assert.match(source, /residual_risks|RESIDUAL_RISKS/);
    assert.match(source, /pentest_status|PENTEST_STATUS/);
  }
  assert.match(workflow, /test "\$PRIVATE_TEST_RELEASE" = "true".*Required pentest is not complete/);
  assert.match(workflow, /test "\$RESIDUAL_RISKS" = "documented"/);
  assert.match(workflow, /github\.event\.repository\.private/);
  assert.match(workflow, /PRIVATE_TEST_RELEASE/);

  const protectedCredential = workflow.indexOf(
    "ssh-key: ${{ secrets.PRODUCTION_DEPLOY_KEY }}",
  );
  const protectedFetch = workflow.indexOf("git fetch origin main production");
  assert.ok(
    protectedCredential !== -1 && protectedCredential < protectedFetch,
    "the protected promotion receives its dedicated credential before fetching refs",
  );
  assert.doesNotMatch(workflow, /x-access-token:\$GH_TOKEN/);

  // The version is prepared in a pull request, so the candidate is the remote
  // main commit: the review names it and blocks before any workflow starts.
  const candidate = deploy.indexOf('"$(git rev-parse HEAD)" != "$(git rev-parse origin/main)"');
  const securityGate = deploy.indexOf("node scripts/release-security-policy.mjs");
  const promotion = deploy.indexOf("dispatch_and_wait promote-production.yml");
  assert.ok(candidate !== -1 && candidate < securityGate, "the review covers the remote main commit");
  assert.ok(securityGate < promotion, "the review blocks before requesting the promotion");
});

test("the actual workflow gate accepts current reviews and rejects stale or incomplete public reviews", () => {
  const workflow = readFileSync(
    new URL("../.github/workflows/promote-production.yml", import.meta.url), "utf8",
  );
  const block = workflow.match(/        run: \|\n([\s\S]*?)\n  promote:/)?.[1];
  assert.ok(block, "the protected promotion has a standalone review gate");
  const script = block.replace(/^          /gm, "");
  const directory = mkdtempSync(join(tmpdir(), "minddy-review-gate-"));
  const run = (overrides = {}) => spawnSync("bash", ["-e", "-o", "pipefail", "-c", script], {
    encoding: "utf8",
    env: {
      PATH: process.env.PATH,
      CHECKLIST_VERSION: SECURITY_CHECKLIST_VERSION,
      SECURITY_REVIEW_REF: "minddy-security:fixture:focused-review",
      RESIDUAL_RISKS: "documented",
      PENTEST_STATUS: "not-required",
      PRIVATE_TEST_RELEASE: "false",
      REPOSITORY_PRIVATE: "false",
      GITHUB_STEP_SUMMARY: join(directory, "summary.md"),
      ...overrides,
    },
  });
  try {
    assert.equal(run().status, 0);
    assert.notEqual(run({ CHECKLIST_VERSION: "1.0" }).status, 0);
    assert.notEqual(run({ PENTEST_STATUS: "required-not-completed" }).status, 0);
    assert.notEqual(run({ PENTEST_STATUS: "required-not-completed", PRIVATE_TEST_RELEASE: "true" }).status, 0);
    assert.notEqual(run({ SECURITY_REVIEW_REF: "" }).status, 0);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("daily CI checks every edition contract and builds each deployable edition in parallel", () => {
  const workflow = readFileSync(new URL("../.github/workflows/ci.yml", import.meta.url), "utf8");
  assert.match(workflow, /name: Check all edition contracts/);
  for (const edition of [
    "self-hosted-minimal",
    "self-hosted-byok",
    "minddy-cloud",
    "managed-forge",
    "partial-billing",
    "partial-ai",
    "implicit-identifiers",
  ]) {
    assert.match(workflow, new RegExp(edition));
  }
  const editions = workflow.match(/^  editions:\n([\s\S]*?)(?=^  \w+:)/m)?.[1];
  assert.ok(editions, "the deployable edition matrix must remain present");
  assert.match(editions, /edition: \[self-hosted-minimal, minddy-cloud, managed-forge\]/);
  assert.match(editions, /fail-fast: false/);
  assert.match(editions, /pnpm run build/);
  assert.match(editions, /pnpm exec next start -p 3100/);
});

test("daily CI scans Git history beside the dependency jobs", () => {
  const workflow = readFileSync(new URL("../.github/workflows/ci.yml", import.meta.url), "utf8");
  const guards = workflow.match(/^  guards:\n([\s\S]*?)(?=^  \w+:)/m)?.[1];
  assert.ok(guards, "the history guard job must remain present");
  assert.match(guards, /fetch-depth: 0/);
  // Only pull requests skip historical file contents; pushes keep a full clone.
  assert.match(guards, /filter: \$\{\{ github\.event_name == 'pull_request' && 'blob:none' \|\| '' \}\}/);
  assert.match(guards, /node scripts\/check-workflow-action-pins\.mjs/);
  assert.match(guards, /node scripts\/check-public-repo\.mjs \$\{SINCE:\+--new-since "\$SINCE"\}/);
  assert.match(guards, /--log-opts="\$LOG_OPTS"/);
  // Scanners must fail on a blob the scope step did not fetch.
  assert.equal(guards.match(/GIT_NO_LAZY_FETCH/g)?.length, 3);
});

test("daily CI validates every main push, including release records, without repeating production", () => {
  const workflow = readFileSync(new URL("../.github/workflows/ci.yml", import.meta.url), "utf8");
  assert.match(workflow, /^    branches: \[main\]$/m);
  assert.doesNotMatch(workflow, /branches: \[main, production\]/);
  assert.doesNotMatch(workflow, /^    paths(?:-ignore)?:/m);
});

test("the required CI gate rejects failed, cancelled, and skipped guard, validation, edition or test jobs", () => {
  const workflow = readFileSync(new URL("../.github/workflows/ci.yml", import.meta.url), "utf8");
  const gate = workflow.match(/^  checks:\n([\s\S]*?)(?=^  \w+:)/m)?.[1];
  assert.ok(gate, "the required check must remain present");
  assert.match(gate, /name: Tests & typecheck/);
  assert.match(gate, /if: always\(\)/);
  assert.match(gate, /needs: \[guards, validation, editions, tests, installer\]/);
  const script = gate.match(/^        run: (.+)$/m)?.[1];
  assert.ok(script, "the gate must execute its dependency result checks");

  const shards = workflow.match(/^  tests:\n([\s\S]*?)(?=^  \w+:)/m)?.[1];
  assert.ok(shards, "the unit test matrix must remain present");
  assert.match(shards, /shard: \[1, 2, 3, 4\]/);
  assert.match(shards, /--shard=\$\{\{ matrix.shard \}\}\/4/);
  assert.match(shards, /pnpm exec vitest run --shard=/);
  assert.doesNotMatch(shards, /pnpm run test -- /);
  assert.match(shards, /fail-fast: false/);

  const results = ["success", "failure", "cancelled", "skipped"];
  const jobs = ["GUARDS_RESULT", "VALIDATION_RESULT", "EDITIONS_RESULT", "TEST_RESULT", "INSTALLER_RESULT"];
  for (const failing of jobs) {
    for (const result of results) {
      const env = Object.fromEntries(jobs.map((job) => [job, job === failing ? result : "success"]));
      const run = spawnSync("bash", ["-e", "-c", script], { env: { PATH: process.env.PATH, ...env } });
      assert.equal(run.status === 0, result === "success", `${failing}=${result}`);
    }
  }
});

test("promotion only fast-forwards a green main SHA and waits for Vercel Production", () => {
  const workflow = readFileSync(
    new URL("../.github/workflows/promote-production.yml", import.meta.url),
    "utf8",
  );

  const validateMainRef = workflow.indexOf('test "$GITHUB_REF" = "refs/heads/main"');
  const validateMainSha = workflow.indexOf(
    'test "$(git rev-parse origin/main)" = "$TARGET_SHA"',
  );
  const validateFastForward = workflow.indexOf(
    'git merge-base --is-ancestor origin/production "$TARGET_SHA"',
  );
  const pushProduction = workflow.indexOf(
    'git push origin "$TARGET_SHA:refs/heads/production"',
  );
  const verifyRemote = workflow.indexOf(
    'git ls-remote origin refs/heads/production | cut -f1',
  );
  const findVercelDeployment = workflow.indexOf(
    'deployments?sha=$TARGET_SHA&environment=Production&per_page=10',
  );

  assert.ok(validateMainRef !== -1, "promotion must be dispatched from main");
  assert.ok(validateMainRef < validateMainSha, "the workflow validates the main candidate");
  assert.ok(validateMainSha < validateFastForward, "the exact main SHA is checked first");
  assert.ok(validateFastForward < pushProduction, "non-fast-forward promotion is rejected");
  assert.ok(pushProduction < verifyRemote, "the remote production SHA is verified after push");
  assert.ok(verifyRemote < findVercelDeployment, "deployment verification follows promotion");
  assert.match(workflow, /case "\$state" in[\s\S]*success\) break/);
});

test("the public release authenticates every protected fetch", () => {
  const workflow = readFileSync(new URL("../.github/workflows/release.yml", import.meta.url), "utf8");
  const authenticatedRemote =
    'git remote set-url origin "https://x-access-token:$GH_TOKEN@github.com/$GITHUB_REPOSITORY.git"';
  const protectedFetch = "git fetch origin production --tags";
  const offsetsOf = (needle) => {
    const offsets = [];
    let offset = workflow.indexOf(needle);
    while (offset !== -1) {
      offsets.push(offset);
      offset = workflow.indexOf(needle, offset + needle.length);
    }
    return offsets;
  };
  const authenticationOffsets = offsetsOf(authenticatedRemote);
  const fetchOffsets = offsetsOf(protectedFetch);

  assert.equal(fetchOffsets.length, 2, "both release validation stages fetch protected refs");
  assert.equal(
    authenticationOffsets.length,
    fetchOffsets.length,
    "each protected release fetch configures authentication",
  );
  for (let index = 0; index < fetchOffsets.length; index += 1) {
    assert.ok(
      authenticationOffsets[index] < fetchOffsets[index],
      "release authentication precedes its protected fetch",
    );
  }
});

test("the desktop release authenticates every protected tag fetch", () => {
  const workflow = readFileSync(
    new URL("../.github/workflows/desktop-release.yml", import.meta.url),
    "utf8",
  );
  const authenticatedRemote =
    'git remote set-url origin "https://x-access-token:$GH_TOKEN@github.com/$GITHUB_REPOSITORY.git"';
  const protectedFetch =
    'git fetch origin "refs/tags/v$RELEASE_VERSION:refs/tags/v$RELEASE_VERSION"';
  const offsetsOf = (needle) => {
    const offsets = [];
    let offset = workflow.indexOf(needle);
    while (offset !== -1) {
      offsets.push(offset);
      offset = workflow.indexOf(needle, offset + needle.length);
    }
    return offsets;
  };
  const authenticationOffsets = offsetsOf(authenticatedRemote);
  const fetchOffsets = offsetsOf(protectedFetch);

  assert.equal(fetchOffsets.length, 2, "both desktop jobs fetch the protected release tag");
  assert.equal(
    authenticationOffsets.length,
    fetchOffsets.length,
    "each desktop fetch configures authentication",
  );
  // macOS is signed on the maintainer's Mac, so no Apple credential and no
  // push to the protected main branch belong to this workflow.
  assert.doesNotMatch(workflow, /runs-on: macos|APPLE_|MACOS_CERTIFICATE|git push/);
  for (let index = 0; index < fetchOffsets.length; index += 1) {
    assert.ok(
      authenticationOffsets[index] < fetchOffsets[index],
      "desktop release authentication precedes its protected fetch",
    );
  }
});

test("the public release only requests GitHub attestations when supported", () => {
  const workflow = readFileSync(
    new URL("../.github/workflows/release.yml", import.meta.url),
    "utf8",
  );

  assert.match(
    workflow,
    /name: Attest release artifacts\n\s+if: github\.event\.repository\.visibility == 'public'/,
  );
  assert.match(workflow, /name: Document unavailable GitHub attestation/);
  assert.match(workflow, /verify the published SHA256SUMS/);
});

test("the public release publishes a signed multi-platform OCI image", () => {
  const workflow = readFileSync(new URL("../.github/workflows/release.yml", import.meta.url), "utf8");

  assert.match(workflow, /packages: write/);
  assert.match(workflow, /platform: linux\/amd64\n/);
  assert.match(workflow, /platform: linux\/arm64\n/);
  assert.match(workflow, /release_tag=v\$VERSION/);
  assert.match(workflow, /minor_tag=v\$major\.\$minor/);
  assert.match(workflow, /major_tag=v\$major/);
  assert.match(workflow, /provenance: mode=max/);
  assert.match(workflow, /sbom: true/);
  assert.match(
    workflow,
    /aquasecurity\/trivy-action@ed142fd0673e97e23eac54620cfb913e5ce36c25 # v0\.36\.0/,
  );
  assert.match(workflow, /severity: CRITICAL,HIGH/);
  assert.match(
    workflow,
    /uses: actions\/attest@1e69f48acb82d1966a394da916b4c1698aa569d6 # v4\.2\.2/,
  );
  assert.match(workflow, /push-to-registry: true/);
  assert.match(
    workflow,
    /cosign sign --yes --new-bundle-format=false --use-signing-config=false /,
  );
  assert.match(workflow, /Reject an existing OCI release tag/);
  // Inputs reach the shell through env, never interpolated into it (MIN-1106).
  assert.match(workflow, /minddy-v\$RELEASE_VERSION-container\.txt/);
  assert.doesNotMatch(workflow, /run:[^\n]*\$\{\{ inputs\./);
});
