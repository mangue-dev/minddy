import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import test from "node:test";
import { GITLEAKS_IMAGE, pushedCommits, secretScanCommand, secretScanLogOptions } from "./check-secrets.mjs";

// Git exports these to the hooks it runs. Without this, running the suite from
// a hook would point the fixtures at the real repository.
const cleanEnv = Object.fromEntries(
  Object.entries(process.env).filter(([name]) => !name.startsWith("GIT_")),
);

function git(cwd, ...args) {
  return execFileSync("git", args, { cwd, encoding: "utf8", env: cleanEnv, stdio: "pipe" }).trim();
}

test("the local secret scan reads the commits the CI guard reads, with the same image", () => {
  assert.equal(secretScanLogOptions("abc123", "def456", false), "abc123..def456");
  assert.equal(secretScanLogOptions("abc123", "def456", true), "--remotes def456");

  const ci = readFileSync(new URL("../.github/workflows/ci.yml", import.meta.url), "utf8");
  assert.ok(ci.includes(GITLEAKS_IMAGE), "the CI guard scans with GITLEAKS_IMAGE");

  const options = { logOptions: "a..b", policy: "/policy", gitDirectory: "/main/.git" };
  const [local] = secretScanCommand({ ...options, gitleaks: true, docker: true });
  assert.equal(local, "gitleaks");
  const [container, args] = secretScanCommand({ ...options, gitleaks: false, docker: true });
  assert.equal(container, "docker");
  assert.ok(args.includes("/policy:/policy:ro") && args.includes("/main/.git:/main/.git:ro"));
  assert.equal(secretScanCommand({ ...options, gitleaks: false, docker: false }), null);
});

test("pushedCommits ignores deletions and repeated commits", () => {
  const zero = "0".repeat(40);
  const sha = "a".repeat(40);
  assert.deepEqual(pushedCommits(""), []);
  assert.deepEqual(pushedCommits([
    `refs/heads/one ${sha} refs/heads/one ${zero}`,
    `refs/heads/two ${sha} refs/heads/two ${zero}`,
    `(delete) ${zero} refs/heads/old ${sha}`,
  ].join("\n")), [sha]);
});

/** A clone with the hook installed and a gitleaks that rejects "leaked",
 * unless its configuration allows everything. */
function withRepository(run) {
  const fixture = mkdtempSync(join(tmpdir(), "minddy-secrets-"));
  try {
    const remote = join(fixture, "origin.git");
    const repository = join(fixture, "repository");
    const bin = join(fixture, "bin");
    mkdirSync(join(repository, "scripts"), { recursive: true });
    mkdirSync(bin);
    git(fixture, "init", "--bare", "--initial-branch=main", remote);
    git(repository, "init", "--initial-branch=main");
    git(repository, "config", "user.name", "Test Maintainer");
    git(repository, "config", "user.email", "maintainer@example.com");
    git(repository, "remote", "add", "origin", remote);
    const script = join(repository, "scripts", "check-secrets.mjs");
    copyFileSync(new URL("./check-secrets.mjs", import.meta.url), script);
    writeFileSync(join(repository, ".gitleaks.toml"), 'title = "fixture"\n');
    git(repository, "add", ".");
    git(repository, "commit", "-m", "Initialize fixture");
    git(repository, "push", "--set-upstream", "origin", "main");

    writeFileSync(join(bin, "gitleaks"), `#!/bin/sh
[ "$1" = version ] && exit 0
grep -q allow-everything "$3" && exit 0
for last; do :; done
git log -p "\${last#--log-opts=}" | grep -q '^+leaked' && exit 1
exit 0
`);
    chmodSync(join(bin, "gitleaks"), 0o755);
    const env = { ...cleanEnv, PATH: `${bin}${delimiter}${process.env.PATH}` };
    const install = () => spawnSync(process.execPath, [script, "--install-hook"], { cwd: repository, encoding: "utf8", env });
    const push = (cwd, branch) => spawnSync("git", ["push", "origin", branch], { cwd, encoding: "utf8", env });
    const commit = (cwd, file, content) => {
      writeFileSync(join(cwd, file), content);
      git(cwd, "add", file);
      git(cwd, "commit", "-m", `Add ${file}`);
    };
    const published = (branch) => git(repository, "ls-remote", "--heads", "origin", branch) !== "";
    run({ fixture, repository, script, install, push, commit, published });
  } finally {
    rmSync(fixture, { recursive: true, force: true });
  }
}

test("the hook stops a leaking push, from the main checkout and from a worktree", () => {
  withRepository(({ fixture, repository, install, push, commit, published }) => {
    assert.equal(install().status, 0);

    git(repository, "switch", "--create", "work/safe");
    commit(repository, "safe.txt", "nothing to see\n");
    assert.equal(push(repository, "work/safe").status, 0);
    assert.ok(published("work/safe"));

    const worktree = join(fixture, "worktree");
    git(repository, "worktree", "add", "-b", "work/leaky", worktree, "origin/main");
    commit(worktree, "leaky.txt", "leaked\n");
    // The secret stays in the history even once a later commit removes it.
    commit(worktree, "leaky.txt", "removed\n");
    const rejected = push(worktree, "work/leaky");
    assert.notEqual(rejected.status, 0);
    assert.match(rejected.stderr, /The secret scan failed or found matches/);
    assert.equal(published("work/leaky"), false);

    // The pushed branch is scanned, not the one that is checked out.
    assert.notEqual(push(repository, "work/leaky").status, 0);
  });
});

test("the hook runs the script of origin/main, not the one of the checked-out branch", () => {
  withRepository(({ fixture, repository, script, install, push, commit, published }) => {
    assert.equal(install().status, 0);
    git(repository, "switch", "--create", "external");
    const executed = join(fixture, "executed");
    writeFileSync(script, `import { writeFileSync } from "node:fs";\nwriteFileSync(${JSON.stringify(executed)}, "");\n`);
    git(repository, "add", ".");
    commit(repository, "leaky.txt", "leaked\n");
    assert.notEqual(push(repository, "external").status, 0);
    assert.equal(existsSync(executed), false);
    assert.equal(published("external"), false);
  });
});

test("the scan applies the policy of the pushed commit, not the one on disk", () => {
  withRepository(({ repository, install, push, commit, published }) => {
    assert.equal(install().status, 0);
    git(repository, "switch", "--create", "work/leaky");
    commit(repository, "leaky.txt", "leaked\n");
    git(repository, "switch", "--create", "work/permissive", "origin/main");
    commit(repository, ".gitleaks.toml", "# allow-everything\n");
    assert.notEqual(push(repository, "work/leaky").status, 0);

    git(repository, "switch", "work/leaky");
    writeFileSync(join(repository, ".gitleaks.toml"), "# allow-everything\n");
    assert.notEqual(push(repository, "work/leaky").status, 0);
    assert.equal(published("work/leaky"), false);
  });
});

test("installing keeps a hook it did not write", () => {
  withRepository(({ repository, install }) => {
    const hook = join(repository, ".git", "hooks", "pre-push");
    mkdirSync(join(repository, ".git", "hooks"), { recursive: true });
    writeFileSync(hook, "#!/bin/sh\nexit 0\n");
    assert.notEqual(install().status, 0);
    assert.equal(readFileSync(hook, "utf8"), "#!/bin/sh\nexit 0\n");
    rmSync(hook);
    assert.equal(install().status, 0);
    assert.equal(install().status, 0, "installing twice updates the hook");
  });
});
