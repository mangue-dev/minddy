import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";

const ROOT = resolve(import.meta.dirname, "..");
const OPS_IMAGE = `ghcr.io/mangue-dev/minddy-ops@sha256:${"a".repeat(64)}`;
const APP_IMAGE = `ghcr.io/mangue-dev/minddy@sha256:${"b".repeat(64)}`;

/**
 * A release folder, a configuration folder and stub `docker` and `id`
 * commands that record every call. The ops `install` call writes the
 * minddyctl settings, as the real image does.
 */
function sandbox(t, { mode = "full", configured = true, systemd = false, failOps } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "minddyctl-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const release = join(dir, "release");
  const config = join(dir, "etc");
  const state = join(dir, "state");
  const bin = join(dir, "bin");
  const supabase = join(state, "supabase");
  const systemdDir = join(dir, "systemd");
  const systemdRun = join(dir, "run-systemd");
  for (const path of [release, config, bin, join(supabase, "docker"), systemdDir]) mkdirSync(path, { recursive: true });
  if (systemd) mkdirSync(systemdRun);
  copyFileSync(join(ROOT, "deploy/self-hosted/minddyctl"), join(release, "minddyctl"));
  copyFileSync(join(ROOT, "deploy/self-hosted/compose.full.yml"), join(release, "compose.full.yml"));
  chmodSync(join(release, "minddyctl"), 0o755);
  writeFileSync(join(release, "release.env"), `MINDDY_RELEASE=0.51.0\nMINDDY_IMAGE=${APP_IMAGE}\nMINDDY_OPS_IMAGE=${OPS_IMAGE}\n`);
  writeFileSync(join(supabase, "docker/docker-compose.yml"), "services: {}\n");
  writeFileSync(join(config, "minddy.env"), "MINDDY_PUBLIC_APP_URL=https://tickets.example.com\nADMIN_EMAILS=ops@example.com\n");
  const settings = `MINDDY_MODE=${mode}\nMINDDY_ENV_FILE=${config}/minddy.env\nMINDDY_DEPLOY_DIR=${release}\n${mode === "full" ? `MINDDY_SUPABASE_DIR=${supabase}\n` : ""}`;
  writeFileSync(join(dir, "settings"), settings);
  if (configured) writeFileSync(join(config, "minddyctl.conf"), settings);
  const log = join(dir, "calls.log");
  writeFileSync(join(bin, "id"), "#!/bin/sh\n[ \"$1\" = -u ] && { echo 0; exit 0; }\nexec /usr/bin/id \"$@\"\n");
  writeFileSync(join(bin, "docker"), `#!/bin/sh
printf 'ops=%s deploy=%s :: %s\\n' "\${MINDDY_OPS_IMAGE:-}" "\${MINDDY_DEPLOY_DIR:-}" "$*" >> "${log}"
case "$*" in
  "version --format"*) echo 27.3.1 ;;
  "compose version --short") echo 2.30.0 ;;
  "info --format"*) echo "${dir}" ;;
  *" install --image "*) cp "${join(dir, "settings")}" "${join(config, "minddyctl.conf")}" ;;
  *" functions-stage "*) echo "image=supabase/edge-runtime:v1.77.9" ;;
  *"config --services"*) printf 'db\\nauth\\nstorage\\nimgproxy\\nminddy\\ncaddy\\nscheduler\\n' ;;
  *" backup-open "*) echo "✓ archive opened"; echo "scope=complete"; echo "mode=${mode}" ;;
${failOps ? `  *" ops ${failOps} "*) exit 3 ;;
` : ""}esac
exit 0
`);
  writeFileSync(join(bin, "systemctl"), `#!/bin/sh\nprintf 'systemctl :: %s\\n' "$*" >> "${log}"\n`);
  chmodSync(join(bin, "systemctl"), 0o755);
  chmodSync(join(bin, "id"), 0o755);
  chmodSync(join(bin, "docker"), 0o755);
  const run = (...args) => spawnSync("sh", [join(release, "minddyctl"), ...args], {
    encoding: "utf8",
    env: {
      ...process.env, PATH: `${bin}:${process.env.PATH}`, MINDDY_CONFIG_DIR: config, MINDDY_STATE_DIR: state,
      MINDDY_SYSTEMD_DIR: systemdDir, MINDDY_SYSTEMD_RUN: systemdRun,
    },
  });
  const calls = () => readFileSync(log, "utf8").trim().split("\n");
  writeFileSync(log, "");
  return { run, calls, release, config, supabase, state, systemdDir };
}

test("version reads the release file", (t) => {
  const { run } = sandbox(t);
  const result = run("version");
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^minddy 0\.51\.0$/m);
});

test("commands other than install and adopt need the minddyctl settings", (t) => {
  const { run } = sandbox(t, { configured: false });
  const result = run("status");
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /minddyctl\.conf is missing\. Run minddyctl install, or minddyctl adopt/);
});

test("settings with shell characters are refused, never evaluated", (t) => {
  const { run, config } = sandbox(t);
  writeFileSync(join(config, "minddyctl.conf"), "MINDDY_MODE=full\nMINDDY_ENV_FILE=/etc/minddy/minddy.env;touch /tmp/x\n");
  const result = run("status");
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /MINDDY_ENV_FILE .* unexpected characters/);
});

test("up renders the application file, compiles the functions offline, then starts the stack", (t) => {
  const { run, calls, release, supabase } = sandbox(t);
  const result = run("up");
  assert.equal(result.status, 0, result.stderr);
  const compose = calls().filter((line) => line.includes(":: compose --env-file"));
  for (const line of compose) {
    assert.ok(line.startsWith(`ops=${OPS_IMAGE} deploy=${release} ::`), "Compose gets this release's ops image and files");
    assert.ok(line.includes(`-f ${supabase}/docker/docker-compose.yml -f ${release}/compose.full.yml`));
  }
  const steps = calls().map((line) => line.split(" :: ")[1]);
  const index = (pattern) => steps.findIndex((step) => pattern.test(step));
  assert.ok(index(/run --rm --no-deps -T ops render-env|run --rm --no-deps ops render-env/) >= 0);
  assert.ok(index(/ops functions-stage /) > index(/render-env/));
  const compile = steps[index(/^run --rm --pull never --network none/)];
  assert.match(compile, /--read-only --cap-drop ALL/);
  assert.match(compile, /supabase\/edge-runtime:v1\.77\.9 bundle/);
  assert.ok(index(/ops functions-finish /) > index(/^run --rm --pull never/));
  assert.ok(index(/up -d --force-recreate .* functions$/) > index(/functions-finish/));
  assert.ok(index(/up -d --remove-orphans/) > index(/--force-recreate/));
  assert.ok(steps.every((step) => !step.includes("docker.sock")));
});

test("install asks its questions in the ops image without network or socket, then bootstraps", (t) => {
  const { run, calls, config } = sandbox(t, { mode: "managed", configured: false });
  const result = run("install", "--non-interactive");
  assert.equal(result.status, 0, result.stderr);
  const steps = calls().map((line) => line.split(" :: ")[1]);
  const wizard = steps.find((step) => step.includes(" install --image "));
  assert.match(wizard, /^run --rm -i --network none --read-only/);
  assert.match(wizard, /--cap-drop ALL --security-opt no-new-privileges:true/);
  assert.ok(wizard.includes(`--volume ${config}:${config}`));
  assert.ok(wizard.endsWith(`${OPS_IMAGE} install --image ${APP_IMAGE} --ops-image ${OPS_IMAGE} --non-interactive`));
  const order = ["pull --quiet " + OPS_IMAGE, " install --image ", "compose.managed.yml pull --quiet", "render-env", "up -d --remove-orphans", "ops bootstrap"];
  let position = -1;
  for (const marker of order) {
    const next = steps.findIndex((step, index) => index > position && step.includes(marker));
    assert.ok(next > position, `${marker} runs in order`);
    position = next;
  }
  assert.ok(!steps.some((step) => step.includes("functions-stage")), "the managed profile has no Edge Functions");
  assert.ok(steps.every((step) => !step.includes("docker.sock")));
  assert.match(result.stdout, /minddy is running at https:\/\/tickets\.example\.com/);
  assert.match(result.stdout, /Create your account with ops@example\.com/);
});

test("doctor hands the host's container and disk report to the ops image", (t) => {
  const { run, calls, config } = sandbox(t);
  const result = run("doctor", "--skip-network");
  assert.equal(result.status, 0, result.stderr);
  const doctor = calls().map((line) => line.split(" :: ")[1]).find((step) => step.includes(" ops doctor "));
  assert.ok(doctor.includes(`--compose-ps ${config}/.doctor-compose-ps.json`));
  assert.match(doctor, /--docker-root \S+ --docker-root-available \d+ --skip-network$/);
});

const steps = (calls) => calls().map((line) => line.split(" :: ")[1]);

test("install generates a backup passphrase and schedules a daily backup", (t) => {
  const { run, calls, config, systemdDir } = sandbox(t, { mode: "managed", configured: false, systemd: true });
  const result = run("install", "--non-interactive");
  assert.equal(result.status, 0, result.stderr);
  const passphrase = readFileSync(join(config, "backup.passphrase"), "utf8").trim();
  assert.match(passphrase, /^[0-9a-f]{8}(-[0-9a-f]{8}){4}$/);
  assert.equal(statSync(join(config, "backup.passphrase")).mode & 0o777, 0o600);
  assert.doesNotMatch(result.stdout, new RegExp(passphrase), "without a terminal, the passphrase stays out of the log");
  assert.match(result.stdout, /backup passphrase was generated in .*backup\.passphrase/);
  assert.match(readFileSync(join(systemdDir, "minddy-backup.timer"), "utf8"), /OnCalendar=\*-\*-\* 03:30:00/);
  assert.match(readFileSync(join(systemdDir, "minddy-backup.service"), "utf8"), /ExecStart=\S+minddyctl backup$/m);
  assert.ok(steps(calls).includes("enable --now minddy-backup.timer"));

  // A second install keeps the passphrase and the operator's schedule.
  writeFileSync(join(systemdDir, "minddy-backup.timer"), "kept");
  assert.equal(run("install", "--non-interactive").status, 0);
  assert.equal(readFileSync(join(config, "backup.passphrase"), "utf8").trim(), passphrase);
  assert.equal(readFileSync(join(systemdDir, "minddy-backup.timer"), "utf8"), "kept");
});

test("backup schedule sets, stops and validates the daily time", (t) => {
  const { run, calls, systemdDir } = sandbox(t, { systemd: true });
  assert.equal(run("backup", "schedule", "--at", "02:15").status, 0);
  assert.match(readFileSync(join(systemdDir, "minddy-backup.timer"), "utf8"), /OnCalendar=\*-\*-\* 02:15:00/);
  assert.equal(run("backup", "schedule", "--off").status, 0);
  assert.ok(steps(calls).includes("disable --now minddy-backup.timer"));
  const invalid = run("backup", "schedule", "--at", "25:00");
  assert.notEqual(invalid.status, 0);
  assert.match(invalid.stderr, /HH:MM/);
});

test("backup reads Storage read-only and writes the archive and its status from the ops image", (t) => {
  const { run, calls, config, supabase, state } = sandbox(t);
  const missing = run("backup");
  assert.notEqual(missing.status, 0);
  assert.match(missing.stderr, /backup\.passphrase is missing/);

  writeFileSync(join(config, "backup.passphrase"), "a long enough passphrase\n");
  mkdirSync(join(supabase, "docker/volumes/storage"), { recursive: true });
  const result = run("backup");
  assert.equal(result.status, 0, result.stderr);
  const backup = steps(calls).find((step) => step.includes(" ops backup "));
  assert.match(backup, /run --rm -T --cap-add DAC_READ_SEARCH/);
  assert.ok(backup.includes(`--volume ${supabase}/docker/volumes/storage:/srv/minddy-backup/storage:ro`));
  assert.ok(backup.includes(`ops backup --output ${state}/backups --status-file ${state}/status/backup.json --run-id `));
  assert.ok(backup.endsWith("--storage /srv/minddy-backup/storage"));
});

test("a backup that stops before reporting still leaves a failed status", (t) => {
  const { run, config, supabase, state } = sandbox(t, { failOps: "backup" });
  writeFileSync(join(config, "backup.passphrase"), "a long enough passphrase\n");
  mkdirSync(join(supabase, "docker/volumes/storage"), { recursive: true });
  const result = run("backup", "--output", join(state, "elsewhere"));
  assert.equal(result.status, 1);
  assert.match(result.stderr, /the backup failed \(exit 3\)/);
  const status = JSON.parse(readFileSync(join(state, "status/backup.json"), "utf8"));
  assert.equal(status.ok, false);
  assert.match(status.error, /exit 3/);
});

test("backup verify restores into a throwaway database on an internal network, then removes it", (t) => {
  const { run, calls, config, state } = sandbox(t);
  writeFileSync(join(config, "backup.passphrase"), "a long enough passphrase\n");
  const archive = join(state, "minddy-20261212T033000Z-v0.51.0.minddy-backup");
  writeFileSync(archive, 'MINDDYBK\x01\x00\x00\x00\x10{"scope":"complete"}');
  const result = run("backup", "verify", archive);
  assert.equal(result.status, 0, result.stderr);
  const log = steps(calls);
  const network = log.find((step) => step.startsWith("network create --internal minddy-verify-"));
  assert.ok(network);
  const database = log.find((step) => step.startsWith("run -d --name minddy-verify-db-"));
  assert.match(database, /--env POSTGRES_PASSWORD=[0-9a-f]{32} supabase\/postgres:17\.12\.0\.000@sha256:/);
  const verify = log.find((step) => step.includes(" backup-verify "));
  assert.match(verify, /--read-only --tmpfs \/tmp --cap-drop ALL/);
  assert.match(verify, /MINDDY_VERIFY_DB_URL=postgresql:\/\/supabase_admin:[0-9a-f]{32}@minddy-verify-db-\d+:5432\/postgres/);
  assert.ok(verify.includes(`--status-file ${state}/status/verify.json`));
  assert.ok(log.findIndex((step) => step.startsWith("rm -f minddy-verify-db-")) > log.indexOf(verify));
  assert.ok(log.some((step) => step.startsWith("network rm minddy-verify-")));
  assert.deepEqual(readdirSync(config).filter((name) => name.startsWith(".archive-passphrase")), [], "the copied passphrase is removed");
});

test("restore opens the archive, moves the current data aside and rebuilds the instance from it", (t) => {
  const { run, calls, config, supabase, state, systemdDir } = sandbox(t, { systemd: true });
  writeFileSync(join(config, "backup.passphrase"), "a long enough passphrase\n");
  mkdirSync(join(supabase, "docker/volumes/db/data"), { recursive: true });
  mkdirSync(join(supabase, "docker/volumes/storage"), { recursive: true });
  const archive = join(state, "minddy-20261212T033000Z-v0.51.0.minddy-backup");
  writeFileSync(archive, "archive");

  const unconfirmed = run("restore", archive);
  assert.notEqual(unconfirmed.status, 0);
  assert.match(unconfirmed.stderr, /add --yes/);

  const result = run("restore", archive, "--yes");
  assert.equal(result.status, 0, result.stderr);
  const log = steps(calls);
  const order = [
    / backup-open \/srv\/minddy-archive\/minddy-20261212T033000Z-v0\.51\.0\.minddy-backup --into .* --same-owner$/,
    / restore-config /,
    /compose\.full\.yml down$/,
    /render-env/,
    /up -d --wait --wait-timeout 300 db auth storage imgproxy$/,
    /ops restore-database /,
    /ops bootstrap$/,
    /stop storage imgproxy$/,
    /up -d --remove-orphans --wait/,
  ];
  let position = -1;
  for (const pattern of order) {
    const next = log.findIndex((step, index) => index > position && pattern.test(step));
    assert.ok(next > position, `${pattern} runs in order`);
    position = next;
  }
  const open = log.find((step) => step.includes(" backup-open "));
  assert.match(open, /--network none --read-only --tmpfs \/tmp --cap-drop ALL --cap-add CHOWN --cap-add FOWNER --cap-add DAC_OVERRIDE/);
  const volumes = readdirSync(join(supabase, "docker/volumes"));
  assert.ok(volumes.some((name) => /^storage\.before-restore-\d{8}T\d{6}Z$/.test(name)));
  assert.ok(readdirSync(join(supabase, "docker/volumes/db")).some((name) => name.startsWith("data.before-restore-")));
  assert.ok(volumes.includes("storage"));
  assert.deepEqual(readdirSync(state).filter((name) => name.startsWith("restore-")), [], "the opened archive is removed");
  assert.match(result.stdout, /Delete those folders once you have checked the instance/);
  assert.match(readFileSync(join(systemdDir, "minddy-backup.timer"), "utf8"), /OnCalendar=\*-\*-\* 03:30:00/,
    "a server restored from an archive backs up every day too");
});
