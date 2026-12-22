#!/usr/bin/env node

// Runs the CI's secret and publication-marker scan locally:
//
//   npm run check:secrets   scan the current branch
//   npm run hooks:install   scan every branch before `git push` sends it
//
// The repository is public, so a leaked value is exposed as soon as it is
// pushed, before CI can reject it.

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// The image the CI "Publication & secret guards" job scans with; a test keeps
// it equal to .github/workflows/ci.yml.
export const GITLEAKS_IMAGE =
  "ghcr.io/gitleaks/gitleaks:v8.30.1@sha256:c00b6bd0aeb3071cbcb79009cb16a60dd9e0a7c60e2be9ab65d25e6bc8abbb7f";
// Changing one of these makes the CI guard rescan every published commit.
const SECRET_POLICY_FILES = [".gitleaks.toml", "scripts/check-public-repo.mjs"];
const HOOK_MARKER = "Installed by `npm run hooks:install`";

// The hook runs the script of `origin/main`, never the one of the checkout:
// checking out an external pull request must not give its author code that runs
// on this computer at the next push. This is also why the hook is a file in
// `.git/hooks` (shared by every worktree) and not a versioned `core.hooksPath`.
export const PRE_PUSH_HOOK = `#!/bin/sh
# ${HOOK_MARKER}. Scans the pushed commits for secrets.
set -eu
script_dir="$(mktemp -d)"
trap 'rm -rf "$script_dir"' EXIT
if ! git show refs/remotes/origin/main:scripts/check-secrets.mjs > "$script_dir/check-secrets.mjs"; then
  echo "Push stopped: scripts/check-secrets.mjs is missing from origin/main. Run git fetch origin." >&2
  exit 1
fi
node "$script_dir/check-secrets.mjs" --pre-push
`;

// Git gives its hooks a GIT_DIR that may be relative. The scan runs in another
// directory, where it would name nothing.
const SCAN_ENV = Object.fromEntries(
  Object.entries(process.env).filter(([name]) =>
    !["GIT_DIR", "GIT_WORK_TREE", "GIT_COMMON_DIR", "GIT_INDEX_FILE", "GIT_PREFIX"].includes(name)),
);

function git(args, { allowFailure = false } = {}) {
  const result = spawnSync("git", args, { encoding: "utf8" });
  if (result.error) throw new Error(`Could not run git: ${result.error.message}`);
  if (result.status !== 0) {
    if (allowFailure) return null;
    throw new Error(`Command failed: git ${args.join(" ")}\n${result.stderr.trim()}`);
  }
  return result.stdout.trim();
}

function commandAvailable(command, args) {
  const result = spawnSync(command, args, { stdio: "ignore" });
  return !result.error && result.status === 0;
}

/**
 * The commits the CI secret scan reads: the branch's own commits, or every
 * published commit when the branch changes the scan policy. Local-only refs
 * such as stashes stay out, as they never reach the CI checkout.
 */
export function secretScanLogOptions(base, head, policyChanged) {
  return policyChanged ? `--remotes ${head}` : `${base}..${head}`;
}

/**
 * The local gitleaks binary when there is one, otherwise the CI's image. It
 * runs in the Git directory: every worktree shares it, and gitleaks would
 * otherwise also read the `.gitleaksignore` of whatever is checked out.
 */
export function secretScanCommand({ gitleaks, docker, logOptions, policy, gitDirectory }) {
  const scan = [
    "git", "--config", join(policy, ".gitleaks.toml"),
    "--gitleaks-ignore-path", join(policy, ".gitleaksignore"),
    "--no-banner", "--verbose", "--redact=100", `--log-opts=${logOptions}`,
  ];
  if (gitleaks) return ["gitleaks", scan];
  if (docker) {
    return ["docker", [
      "run", "--rm", "--volume", `${policy}:${policy}:ro`,
      "--volume", `${gitDirectory}:${gitDirectory}:ro`,
      "--workdir", gitDirectory, GITLEAKS_IMAGE, ...scan,
    ]];
  }
  return null;
}

/**
 * The commits a `git push` is about to send, read from the lines Git writes to
 * the pre-push hook: `<local ref> <local sha> <remote ref> <remote sha>`. A
 * deletion has an all-zero local sha and sends nothing.
 */
export function pushedCommits(input) {
  const commits = input
    .split("\n")
    .map((line) => line.trim().split(/\s+/u)[1])
    .filter((sha) => sha && !/^0+$/u.test(sha));
  return [...new Set(commits)];
}

/**
 * Writes the scan policy of the scanned commit, the one CI will apply. The
 * files on disk may belong to another branch or hold uncommitted edits.
 */
function extractPolicy(head, directory) {
  const config = git(["show", `${head}:.gitleaks.toml`]);
  writeFileSync(join(directory, ".gitleaks.toml"), `${config}\n`);
  const ignored = git(["show", `${head}:.gitleaksignore`], { allowFailure: true });
  writeFileSync(join(directory, ".gitleaksignore"), ignored ? `${ignored}\n` : "");
}

function scan(head) {
  const base = git(["merge-base", head, "refs/remotes/origin/main"]);
  const policyChanged = Boolean(
    git(["diff", "--name-only", base, head, "--", ...SECRET_POLICY_FILES]),
  );
  if (!policyChanged && !git(["rev-list", "--max-count=1", `${base}..${head}`])) return;

  const gitDirectory = git(["rev-parse", "--path-format=absolute", "--git-common-dir"]);
  const logOptions = secretScanLogOptions(base, head, policyChanged);
  // gitleaks exits 0 when its own `git log` fails, which looks like a clean
  // scan. The same command has to succeed first.
  const readable = spawnSync("git", ["log", "-p", ...logOptions.split(" ")], {
    cwd: gitDirectory, env: SCAN_ENV, stdio: ["ignore", "ignore", "inherit"],
  });
  if (readable.error || readable.status !== 0) {
    throw new Error("Git could not read the commits to scan.");
  }

  const policy = mkdtempSync(join(realpathSync(tmpdir()), "minddy-gitleaks-"));
  try {
    extractPolicy(head, policy);
    runScan({ logOptions, policy, gitDirectory, policyChanged });
  } finally {
    rmSync(policy, { recursive: true, force: true });
  }
}

function runScan({ policyChanged, ...options }) {
  const command = secretScanCommand({
    ...options,
    gitleaks: commandAvailable("gitleaks", ["version"]),
    docker: commandAvailable("docker", ["version", "--format", "{{.Server.Version}}"]),
  });
  if (!command) {
    throw new Error("Install gitleaks (brew install gitleaks) or start Docker to scan for secrets.");
  }
  console.log(policyChanged
    ? "Scanning every published commit for secrets (the scan policy changed)..."
    : "Scanning the branch's commits for secrets and publication markers...");
  const result = spawnSync(command[0], command[1], {
    cwd: options.gitDirectory, env: SCAN_ENV, stdio: "inherit",
  });
  if (result.error || result.status !== 0) {
    throw new Error(
      "The secret scan failed or found matches; the CI \"Publication & secret guards\" job would fail. " +
      "For a synthetic value, use an address at a .test, .example or .invalid domain or at " +
      "example.com, and 192.168.1.50 for a private-network address. Otherwise remove the value, " +
      "or add a reviewed entry to .gitleaks.toml.",
    );
  }
}

function installHook() {
  const hooks = resolve(git(["rev-parse", "--path-format=absolute", "--git-common-dir"]), "hooks");
  if (git(["config", "--get", "core.hooksPath"], { allowFailure: true })) {
    throw new Error("core.hooksPath is set, so Git ignores .git/hooks. Unset it, then run this command again.");
  }
  const path = join(hooks, "pre-push");
  if (existsSync(path) && !readFileSync(path, "utf8").includes(HOOK_MARKER)) {
    throw new Error(`${path} already exists. Move it, then run this command again.`);
  }
  mkdirSync(hooks, { recursive: true });
  writeFileSync(path, PRE_PUSH_HOOK, { mode: 0o755 });
  console.log(`Installed ${path}. Every push from this clone and its worktrees is now scanned.`);
}

export function main([mode, ...rest] = process.argv.slice(2)) {
  if (rest.length > 0) throw new Error(`Unexpected argument: ${rest[0]}`);
  if (mode === "--install-hook") return installHook();
  if (mode === "--pre-push") {
    for (const commit of pushedCommits(readFileSync(0, "utf8"))) scan(commit);
    return;
  }
  if (mode !== undefined) throw new Error(`Unknown option: ${mode}`);
  git(["fetch", "origin", "main", "--prune"]);
  scan(git(["rev-parse", "HEAD"]));
}

const entryPoint = process.argv[1] ? realpathSync(process.argv[1]) : "";
if (entryPoint === realpathSync(fileURLToPath(import.meta.url))) {
  try {
    main();
  } catch (error) {
    console.error(`\nError: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}
