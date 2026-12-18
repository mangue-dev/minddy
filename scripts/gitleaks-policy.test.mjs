import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";

const root = new URL("..", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");

test("Gitleaks extends maintained rules and adds publication-specific markers", () => {
  const policy = read(".gitleaks.toml");
  assert.match(policy, /useDefault\s*=\s*true/);
  assert.match(policy, /id\s*=\s*"minddy-internal-network-url"/);
  assert.match(policy, /id\s*=\s*"minddy-personal-email-marker"/);
  assert.match(policy, /targetRules\s*=\s*\["private-key"\]/);
  assert.doesNotMatch(policy, /paths\s*=\s*\[[^\]]*(?:\*\*|fixtures\?)/s);
  assert.doesNotMatch(policy, /paths\s*=\s*\[\s*'''(?:\.\*|\(\?:\^\|\/\)\.\*)/s);
});

test("CI scans Git history with the checked-in policy and redacts findings", () => {
  const workflow = read(".github/workflows/ci.yml");
  assert.match(
    workflow,
    /ghcr\.io\/gitleaks\/gitleaks:v8\.30\.1@sha256:c00b6bd0aeb3071cbcb79009cb16a60dd9e0a7c60e2be9ab65d25e6bc8abbb7f/,
  );
  assert.match(workflow, /--config \/repo\/\.gitleaks\.toml/);
  // Pushes scan every ref; a pull request scans its own range (see
  // ci-history-scope.test.mjs for the scope decision).
  assert.match(workflow, /--log-opts="\$LOG_OPTS"/);
  assert.match(workflow, /echo "log_opts=--all"/);
  assert.match(workflow, /--redact=100/);
});


test("reserved example values pass everywhere; near misses and other exceptions stay scoped", (context) => {
  const probe = spawnSync("gitleaks", ["version"], { encoding: "utf8" });
  if (probe.error?.code === "ENOENT") {
    context.skip("Gitleaks is unavailable; CI runs the pinned history scanner separately.");
    return;
  }
  assert.equal(probe.status, 0);
  const directory = mkdtempSync(join(tmpdir(), "minddy-documentation-secret-policy-"));
  // Values are assembled so this file itself carries none of them.
  const at = (user, domain) => [user, domain].join("@");
  const lan = (...octets) => "http://" + octets.join(".");
  const sentinel = ["scheduler-test-", "secret-with-32-characters"].join("");
  const counterexample = ["min664-synthetic-", "k9RwB72P5nMxQ38v"].join("");
  const allowed = [
    at("demo", "example.invalid"),
    at("ops", "example.test"),
    at("someone", "mail.example.com"),
    at("team", "example.org"),
    at("local", "machine.localhost"),
    `postgresql://postgres:secret@${["db", "example"].join(".")}:5432/postgres`,
    `postgresql://u:p%40ss@${["db", "example"].join(".")}/postgres`,
    lan(192, 168, 1, 50),
    `${lan(192, 168, 1, 50)}:3000/api/mcp`,
    `\`${lan(192, 168, 1, 50)}/api/health\`,`,
  ];
  const rejected = [
    at("person", "example.co"),
    at("ops", "test.com"),
    at("team", "example.org.uk"),
    at("ops", "examples.com"),
    lan(192, 168, 1, 51),
    lan(192, 168, 1, 5),
    `${lan(192, 168, 1, 501)}/`,
    `${lan(10, 0, 0, 5)}:8080/`,
    `${lan(172, 16, 0, 1)}/`,
  ];
  const fixtures = new Map([
    ["docs/reserved-values.txt", allowed.join("\n")],
    ["docs/near-misses.txt", rejected.join("\n")],
    ["scripts/self-hosted-scheduler.test.mjs", `const secret = "${sentinel}";\nconst other_secret = "${counterexample}";`],
    ["docs/unrelated-publication-probe.txt", `const secret = "${sentinel}";`],
  ]);
  const expected = new Map([
    ["docs/reserved-values.txt", 0],
    ["docs/near-misses.txt", rejected.length],
    ["scripts/self-hosted-scheduler.test.mjs", 1],
    ["docs/unrelated-publication-probe.txt", 1],
  ]);
  for (const [path, content] of fixtures) {
    const target = join(directory, path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, content);
  }
  const report = join(directory, "redacted-report.json");
  const result = spawnSync("gitleaks", [
    "dir", directory, "--config", new URL(".gitleaks.toml", root).pathname,
    "--no-banner", "--redact=100", "--report-format", "json", "--report-path", report,
  ], { encoding: "utf8" });
  assert.equal(result.status, 1, "The scanner must reject the counterexamples.");
  const findings = JSON.parse(readFileSync(report, "utf8"));
  const counts = new Map();
  for (const finding of findings) {
    assert.equal(finding.Secret, "REDACTED");
    const path = [...fixtures.keys()].find((candidate) => finding.File.endsWith(candidate));
    assert.ok(path, "Every finding belongs to a deliberate counterexample.");
    counts.set(path, (counts.get(path) ?? 0) + 1);
  }
  for (const [path, count] of expected) assert.equal(counts.get(path) ?? 0, count, path);
});

test("a runner machine token is a secret wherever it appears", (context) => {
  const probe = spawnSync("gitleaks", ["version"], { encoding: "utf8" });
  if (probe.error?.code === "ENOENT") {
    context.skip("Gitleaks is unavailable; CI runs the pinned history scanner separately.");
    return;
  }
  assert.match(read(".gitleaks.toml"), /id\s*=\s*"minddy-runner-token"/);
  const directory = mkdtempSync(join(tmpdir(), "minddy-runner-token-policy-"));
  // Assembled so this file itself carries no token.
  const token = ["mdr", "_", "Q7".repeat(21), "x"].join("");
  writeFileSync(join(directory, "credentials.json"), `{"token":"${token}"}\n`);
  writeFileSync(join(directory, "short.txt"), `${["mdr", "_", "short"].join("")}\n`);
  const report = join(directory, "redacted-report.json");
  const result = spawnSync("gitleaks", [
    "dir", directory, "--config", new URL(".gitleaks.toml", root).pathname,
    "--no-banner", "--redact=100", "--report-format", "json", "--report-path", report,
  ], { encoding: "utf8" });
  assert.equal(result.status, 1);
  const findings = JSON.parse(readFileSync(report, "utf8"));
  assert.deepEqual(findings.map((finding) => [finding.RuleID, finding.File.endsWith("credentials.json")]), [["minddy-runner-token", true]]);
});
