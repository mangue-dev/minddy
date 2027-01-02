import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, readlinkSync, rmSync, statSync, symlinkSync, utimesSync, writeFileSync } from "node:fs";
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
function sandbox(t, { mode = "full", configured = true, systemd = false, failOps, prefixed = false } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "minddyctl-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  // `prefixed`: the layout install.sh makes, /opt/minddy/releases/v<tag> behind /opt/minddy/current.
  const prefix = join(dir, "opt");
  const release = prefixed ? join(prefix, "releases/v0.51.0") : join(dir, "release");
  const deployDir = prefixed ? join(prefix, "current") : release;
  const config = join(dir, "etc");
  const state = join(dir, "state");
  const bin = join(dir, "bin");
  const supabase = join(state, "supabase");
  const systemdDir = join(dir, "systemd");
  const systemdRun = join(dir, "run-systemd");
  for (const path of [release, config, bin, join(supabase, "docker"), systemdDir]) mkdirSync(path, { recursive: true });
  if (prefixed) symlinkSync("releases/v0.51.0", deployDir);
  if (systemd) mkdirSync(systemdRun);
  copyFileSync(join(ROOT, "deploy/self-hosted/minddyctl"), join(release, "minddyctl"));
  copyFileSync(join(ROOT, "deploy/self-hosted/compose.full.yml"), join(release, "compose.full.yml"));
  chmodSync(join(release, "minddyctl"), 0o755);
  writeFileSync(join(release, "release.env"), `MINDDY_RELEASE=0.51.0\nMINDDY_IMAGE=${APP_IMAGE}\nMINDDY_OPS_IMAGE=${OPS_IMAGE}\n`);
  writeFileSync(join(supabase, "docker/docker-compose.yml"), "services: {}\n");
  writeFileSync(join(config, "minddy.env"), "MINDDY_PUBLIC_APP_URL=https://tickets.example.com\nADMIN_EMAILS=ops@example.com\n");
  const settings = `MINDDY_MODE=${mode}\nMINDDY_ENV_FILE=${config}/minddy.env\nMINDDY_DEPLOY_DIR=${deployDir}\n${mode === "full" ? `MINDDY_SUPABASE_DIR=${supabase}\n` : ""}`;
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
  *"config --services"*) printf 'db\\nauth\\nstorage\\nminddy\\ncaddy\\nscheduler\\n' ;;
  *"ps --all --format json"*) printf '%s\\n' '{"Service":"minddy","State":"running","Health":"healthy"}' '{"Service":"db","State":"exited","Health":""}' ;;
  *" ops doctor "*"--json"*) printf '{\\n  "findings": [{ "name": "Container health", "state": "pass", "detail": "all running" }]\\n}\\n' ;;
  *" backup-open "*) echo "✓ archive opened"; echo "scope=complete"; echo "mode=${mode}" ;;
  *"exec -T minddy node"*) echo "\${SERVED_RELEASE:-}" ;;
  *" update-check "*) [ -z "\${REFUSE_UPDATE:-}" ] || { echo "minddy-ops: $REFUSE_UPDATE" >&2; exit 1; } ;;
  *" verify-blob "*) [ -z "\${BAD_SIGNATURE:-}" ] || exit 1 ;;
${failOps ? `  *" ops ${failOps} "*) exit 3 ;;
` : ""}esac
exit 0
`);
  // GitHub answers the latest release with a redirect to its tag, the
  // production branch with the compatibility table (0.53.0 is not published
  // yet), and the release downloads with the bundle of UPDATE_BUNDLE.
  writeFileSync(join(bin, "curl"), `#!/bin/sh
printf 'curl :: %s\\n' "$*" >> "${log}"
output=""
previous=""
for arg do
  [ "$previous" = -o ] && output=$arg
  previous=$arg
done
case "$*" in
  *-fsSI*) printf 'HTTP/2 302\\r\\nlocation: https://github.com/mangue-dev/minddy/releases/tag/v0.52.1\\r\\n\\r\\n' ;;
  *raw.githubusercontent.com*) printf '{\\n  "entries": [\\n' ; for v in 0.50.0 0.51.0 0.52.0 0.52.1 0.53.0; do printf '    {\\n      "minddyRelease": "%s",\\n      "tag": "v%s"\\n    },\\n' "$v" "$v"; done; printf '  ]\\n}\\n' ;;
  *.sigstore.json) printf '{}' > "$output" ;;
  *minddy-self-hosted.tar.gz) [ -n "\${UPDATE_BUNDLE:-}" ] || exit 22; cp "$UPDATE_BUNDLE" "$output" ;;
esac
`);
  chmodSync(join(bin, "curl"), 0o755);
  // A Cosign older than 3 on the host: minddyctl verifies with the pinned image instead.
  writeFileSync(join(bin, "cosign"), "#!/bin/sh\necho 'GitVersion:    v2.4.0'\n");
  chmodSync(join(bin, "cosign"), 0o755);
  writeFileSync(join(bin, "systemctl"), `#!/bin/sh\nprintf 'systemctl :: %s\\n' "$*" >> "${log}"\n`);
  chmodSync(join(bin, "systemctl"), 0o755);
  chmodSync(join(bin, "id"), 0o755);
  chmodSync(join(bin, "docker"), 0o755);
  const runWith = (extra, ...args) => spawnSync("sh", [join(deployDir, "minddyctl"), ...args], {
    encoding: "utf8",
    env: {
      ...process.env, PATH: `${bin}:${process.env.PATH}`, MINDDY_CONFIG_DIR: config, MINDDY_STATE_DIR: state,
      MINDDY_SYSTEMD_DIR: systemdDir, MINDDY_SYSTEMD_RUN: systemdRun, MINDDY_APP_UID: String(process.getuid()),
      MINDDY_PREFIX: prefix, ...extra,
    },
  });
  const run = (...args) => runWith({}, ...args);
  const calls = () => readFileSync(log, "utf8").trim().split("\n");
  writeFileSync(log, "");
  return { run, runWith, calls, dir, prefix, release, config, supabase, state, systemdDir };
}

/** A disk of 97 GiB with 51 GiB free, past what Debian 12's mawk prints with %d. */
function stubDisk(dir) {
  const df = join(dir, "bin/df");
  writeFileSync(df, `#!/bin/sh
echo 'Filesystem     1024-blocks     Used Available Capacity Mounted on'
echo '/dev/sda1        101583780 48388960  53178320      48% /'
`);
  chmodSync(df, 0o755);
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

test("up renders the application file, starts the stack, then retires the on-demand services", (t) => {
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
  assert.ok(index(/up -d --remove-orphans/) > index(/render-env/));
  // MIN-1222: no Edge Functions bundle any more, and the containers an older
  // release or an open Studio left behind go once the stack is up.
  assert.ok(!steps.some((step) => /functions-stage|edge-runtime|bundle --entrypoint/.test(step)));
  assert.ok(index(/--profile studio --profile supabase-unused rm --stop --force studio meta supavisor imgproxy functions$/) > index(/up -d --remove-orphans/));
  assert.ok(steps.every((step) => !step.includes("docker.sock")));
});

test("studio starts and stops Studio and postgres-meta on request, on the complete profile only", (t) => {
  const { run, calls } = sandbox(t);
  const started = run("studio");
  assert.equal(started.status, 0, started.stderr);
  assert.match(started.stdout, /ssh -L 8001:127\.0\.0\.1:8001 <server>/);
  const stopped = run("studio", "stop");
  assert.equal(stopped.status, 0, stopped.stderr);
  const steps = calls().map((line) => line.split(" :: ")[1]);
  assert.ok(steps.some((step) => step.endsWith("compose.full.yml --profile studio up -d --no-deps --wait --wait-timeout 180 studio meta")));
  assert.ok(steps.some((step) => step.endsWith("compose.full.yml --profile studio rm --stop --force studio meta")));
  assert.notEqual(run("studio", "open").status, 0);

  const managed = sandbox(t, { mode: "managed" }).run("studio");
  assert.notEqual(managed.status, 0);
  assert.match(managed.stderr, /Studio belongs to the complete profile/);
});

test("signing-key restarts the services that verify sessions before Auth signs with the new key", (t) => {
  const { run, calls } = sandbox(t);
  const rotated = run("signing-key", "rotate");
  assert.equal(rotated.status, 0, rotated.stderr);
  assert.match(rotated.stdout, /minddyctl signing-key retire/);
  const steps = calls().map((line) => line.split(" :: ")[1]).filter((step) => step.startsWith("compose --env-file"));
  assert.match(steps[0], /ops signing-key rotate$/);
  assert.deepEqual(steps.slice(1).map((step) => step.split(" up -d --no-deps --wait --wait-timeout 180 ")[1]), ["realtime", "rest", "auth"]);
  assert.equal(run("signing-key", "retire").status, 0);
  assert.notEqual(run("signing-key").status, 0);

  const failed = sandbox(t, { failOps: "signing-key" });
  assert.notEqual(failed.run("signing-key", "rotate").status, 0);
  assert.ok(!failed.calls().some((line) => line.includes(" up -d ")), "nothing restarts when the keys were not written");

  const managed = sandbox(t, { mode: "managed" }).run("signing-key", "rotate");
  assert.notEqual(managed.status, 0);
  assert.match(managed.stderr, /belongs to the complete profile/);
});

test("down also stops the on-demand services, so no container keeps the networks", (t) => {
  const { run, calls } = sandbox(t);
  const result = run("down");
  assert.equal(result.status, 0, result.stderr);
  assert.ok(calls().some((line) => line.endsWith("compose.full.yml --profile studio --profile supabase-unused down")));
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
  const { run, calls, config, dir } = sandbox(t);
  stubDisk(dir);
  const result = run("doctor", "--skip-network");
  assert.equal(result.status, 0, result.stderr);
  const doctor = calls().map((line) => line.split(" :: ")[1]).find((step) => step.includes(" ops doctor "));
  assert.ok(doctor.includes(`--compose-ps ${config}/.doctor-compose-ps.json`));
  assert.match(doctor, /--docker-root \S+ --docker-root-available 54454599680 --skip-network$/);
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
    /compose\.full\.yml --profile studio --profile supabase-unused down$/,
    /render-env/,
    /up -d --wait --wait-timeout 300 db auth storage$/,
    /ops restore-database /,
    /ops bootstrap$/,
    /stop storage$/,
    /up -d --remove-orphans --wait/,
    / rm --stop --force studio meta supavisor imgproxy functions$/,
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

// --- Continuous backups (MIN-654) --------------------------------------------

const S3_SETTINGS = [
  "MINDDY_BACKUP_S3_ENDPOINT=https://s3.example.com", "MINDDY_BACKUP_S3_BUCKET=backups",
  "MINDDY_BACKUP_S3_ACCESS_KEY_ID=id", "MINDDY_BACKUP_S3_SECRET_ACCESS_KEY=secret", "",
].join("\n");

/** A complete-profile sandbox whose release knows continuous backups, with a WAL-G the release accepts. */
function continuousSandbox(t, { on = true, ...options } = {}) {
  const box = sandbox(t, options);
  for (const name of ["compose.continuous.yml", "continuous-backup.mjs"]) copyFileSync(join(ROOT, "deploy/self-hosted", name), join(box.release, name));
  const program = "#!/bin/sh\n";
  const sum = createHash("sha256").update(program).digest("hex");
  const script = join(box.release, "minddyctl");
  writeFileSync(script, readFileSync(script, "utf8").replace(/^(WALG_SHA256_A\w+)=.*$/gm, `$1=${sum}`));
  mkdirSync(join(box.state, "continuous/bin"), { recursive: true });
  writeFileSync(join(box.state, "continuous/bin/wal-g"), program, { mode: 0o755 });
  mkdirSync(join(box.supabase, "docker/volumes/db/data"), { recursive: true });
  writeFileSync(join(box.supabase, "docker/volumes/db/data/current"), "");
  mkdirSync(join(box.supabase, "docker/volumes/storage"), { recursive: true });
  const envFile = join(box.config, "backup.env");
  writeFileSync(envFile, `${S3_SETTINGS}${on ? `MINDDY_BACKUP_CONTINUOUS=on\nMINDDY_BACKUP_CONTINUOUS_ID=20261224T160000Z-1a2b\nMINDDY_BACKUP_CONTINUOUS_KEY=${"ab".repeat(32)}\n` : ""}`);
  const owner = `${process.getuid()}:${process.getgid()}`;
  const runWith = (extra, ...args) => box.runWith({ MINDDY_DB_OWNER: owner, ...extra }, ...args);
  const setting = (key) => new RegExp(`^${key}=(.*)$`, "m").exec(readFileSync(envFile, "utf8"))?.[1];
  return { ...box, envFile, runWith, run: (...args) => runWith({}, ...args), setting };
}

test("backup continuous --on checks the bucket before it restarts the database", (t) => {
  const { run, calls, setting, state, release } = continuousSandbox(t, { on: false });
  assert.match(run("backup", "continuous").stdout, /are off/);
  const result = run("backup", "continuous", "--on");
  assert.equal(result.status, 0, result.stderr);
  assert.equal(setting("MINDDY_BACKUP_CONTINUOUS"), "on");
  assert.match(setting("MINDDY_BACKUP_CONTINUOUS_ID"), /^\d{8}T\d{6}Z-[0-9a-f]{4}$/);
  assert.match(setting("MINDDY_BACKUP_CONTINUOUS_KEY"), /^[0-9a-f]{64}$/);
  const log = calls();
  const check = log.findIndex((line) => line.endsWith("/opt/continuous-backup.mjs check"));
  const start = log.findIndex((line) => line.includes(`-f ${release}/compose.continuous.yml`) && line.endsWith(" db continuous-backup"));
  assert.ok(check >= 0 && start > check, "the bucket is checked first");
  assert.match(log[check], /--read-only --tmpfs \/tmp --cap-drop ALL --security-opt no-new-privileges:true --user \d+:\d+/);
  assert.ok(!log.some((line) => line.includes(setting("MINDDY_BACKUP_CONTINUOUS_KEY"))), "the key stays off every command line");
  assert.equal(statSync(join(state, "continuous/wal-spool")).mode & 0o777, 0o700);
  assert.match(run("backup", "continuous", "--on").stderr, /on already/);
});

test("continuous backups refuse a missing bucket, the managed profile and a WAL-G that is not the pinned one", (t) => {
  const missing = continuousSandbox(t, { on: false });
  writeFileSync(missing.envFile, "MINDDY_BACKUP_S3_ENDPOINT=https://s3.example.com\n");
  assert.match(missing.run("backup", "continuous", "--on").stderr, /set MINDDY_BACKUP_S3_BUCKET/);

  const managed = continuousSandbox(t, { on: false, mode: "managed" });
  assert.match(managed.run("backup", "continuous", "--on").stderr, /complete profile/);
  assert.match(managed.run("restore", "--to", "latest", "--yes").stderr, /complete profile/);

  const tampered = continuousSandbox(t, { on: false });
  rmSync(join(tampered.state, "continuous/bin/wal-g"));
  assert.match(tampered.run("backup", "continuous", "--on").stderr, /not the expected file/);
  assert.equal(tampered.setting("MINDDY_BACKUP_CONTINUOUS"), undefined);
});

test("every Compose command carries the continuous file while they are on, and --off removes it", (t) => {
  const { run, calls, setting } = continuousSandbox(t);
  run("status");
  assert.ok(calls().filter((line) => line.includes(" ps")).every((line) => line.includes("compose.continuous.yml")));
  const result = run("backup", "continuous", "--off");
  assert.equal(result.status, 0, result.stderr);
  assert.equal(setting("MINDDY_BACKUP_CONTINUOUS"), "off");
  const last = calls().filter((line) => line.endsWith("up -d --wait --wait-timeout 300 db")).at(-1);
  assert.ok(last && !last.includes("compose.continuous.yml"));
  assert.match(result.stdout, /continuous\/20261224T160000Z-1a2b\//);
});

test("a link the database plants in the spool is never followed as root", (t) => {
  const { run, dir, state } = continuousSandbox(t);
  const target = join(dir, "host-folder");
  mkdirSync(target, { mode: 0o755 });
  mkdirSync(join(state, "continuous/wal-spool"), { recursive: true });
  symlinkSync(target, join(state, "continuous/wal-spool/archive_status"));
  assert.equal(run("up").status, 0);
  assert.equal(statSync(target).mode & 0o777, 0o755);
});

test("the state says since when a change waits, and ignores what is not a date", (t) => {
  const { run, state } = continuousSandbox(t);
  const folder = join(state, "continuous");
  mkdirSync(join(folder, "wal-spool"), { recursive: true });
  mkdirSync(join(folder, "state"), { recursive: true });
  writeFileSync(join(folder, "state/last-sent"), "2026-12-24T16:00:00.000Z\n");
  writeFileSync(join(folder, "state/unsaved-since"), '","injected":"\n');
  run("agent");
  assert.deepEqual(readState(state).archive, { lastSentAt: "2026-12-24T16:00:00.000Z", pendingSince: null });
  const segment = join(folder, "wal-spool/000000010000000000000004");
  writeFileSync(segment, "");
  utimesSync(segment, new Date("2026-12-24T16:05:00Z"), new Date("2026-12-24T16:05:00Z"));
  run("agent");
  assert.equal(readState(state).archive.pendingSince, "2026-12-24T16:05:00Z");
});

/** Answers for the download and the recovery container: `replay` ends well or not, or `interrupt` names the signal that arrives. */
function recoveryDocker(box, { replay = true, interrupt = "" } = {}) {
  const docker = join(box.dir, "bin/docker");
  writeFileSync(docker, readFileSync(docker, "utf8").replace('case "$*" in\n', `case "$*" in
  *"continuous-backup.mjs fetch --to"*)
    for arg do case $arg in *:/restore) into=\${arg%:/restore} ;; esac; done
    mkdir -p "$into/data" "$into/wal"; : > "$into/data/restored"
    printf 'TARGET=2026-12-24T15:00:00+00\\nBOUNDED=yes\\n' > "$into/restore.env" ;;
  *"--name minddy-recovery-"*) ${interrupt ? `kill -${interrupt} "$(ps -o ppid= -p $PPID | tr -d ' ')" $PPID; sleep 1; exit 130` : replay ? ":" : "exit 1"} ;;
  *"pg_is_in_recovery"*) echo f ;;
`));
}

test("restore --to downloads while minddy runs, replays, then starts a new series of backups", (t) => {
  const box = continuousSandbox(t);
  recoveryDocker(box);
  assert.match(box.run("restore", "--to", "2026-12-24T15:00:00Z").stderr, /add --yes/);
  assert.match(box.run("restore", "--to", "latest", "--from", "../other", "--yes").stderr, /name of a folder/);
  const result = box.run("restore", "--to", "2026-12-24T15:00:00Z", "--yes");
  assert.equal(result.status, 0, result.stderr);
  const log = box.calls();
  let position = -1;
  for (const pattern of [
    /continuous-backup\.mjs fetch --to 2026-12-24T15:00:00Z/, / down$/, /archive_mode=off.*recovery_target_time=2026-12-24T15:00:00\+00/,
    /--network none .*place-files/, /up -d --wait --wait-timeout 300 db auth storage$/, /ops bootstrap$/, /up -d --remove-orphans --wait/,
  ]) {
    const next = log.findIndex((line, index) => index > position && pattern.test(line));
    assert.ok(next > position, `${pattern} runs in order`);
    position = next;
  }
  const volumes = join(box.supabase, "docker/volumes/db");
  assert.ok(existsSync(join(volumes, "data/restored")));
  const aside = readdirSync(volumes).find((name) => name.startsWith("data.before-restore-"));
  assert.ok(existsSync(join(volumes, aside, "current")));
  assert.notEqual(box.setting("MINDDY_BACKUP_CONTINUOUS_ID"), "20261224T160000Z-1a2b");
  assert.match(result.stdout, /--from 20261224T160000Z-1a2b/);
  assert.deepEqual(readdirSync(box.state).filter((name) => name.startsWith("restore-")), [], "the download is removed");
});

test("a replay that fails puts the current database back and starts minddy", (t) => {
  const box = continuousSandbox(t);
  recoveryDocker(box, { replay: false });
  const result = box.run("restore", "--to", "latest", "--yes");
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /runs again on the database it had/);
  assert.deepEqual(readdirSync(join(box.supabase, "docker/volumes/db")), ["data"]);
  assert.ok(existsSync(join(box.supabase, "docker/volumes/db/data/current")));
  assert.equal(box.setting("MINDDY_BACKUP_CONTINUOUS_ID"), "20261224T160000Z-1a2b", "the series goes on");
  assert.ok(box.calls().some((line) => /up -d --remove-orphans/.test(line)));
});

for (const signal of ["INT", "TERM", "HUP"]) {
  test(`a replay interrupted by ${signal} puts the current database back and starts minddy`, (t) => {
    const box = continuousSandbox(t);
    recoveryDocker(box, { interrupt: signal });
    const result = box.run("restore", "--to", "latest", "--yes");
    assert.notEqual(result.status, 0);
    assert.deepEqual(readdirSync(join(box.supabase, "docker/volumes/db")), ["data"]);
    assert.ok(existsSync(join(box.supabase, "docker/volumes/db/data/current")));
    assert.ok(box.calls().some((line) => /up -d --remove-orphans/.test(line)));
    assert.deepEqual(readdirSync(box.state).filter((name) => name.startsWith("restore-")), [], "the download is removed");
  });
}

// --- Host agent (MIN-1146) ---------------------------------------------------

const REQUEST_ID = "0f8b7a52-6c1c-4e7e-9a34-2e1f0d9c8b7a";
/** The line lib/server/instance-ops/requests.ts writes. */
const requestLine = (operation, id = REQUEST_ID) =>
  `{"id":"${id}","operation":"${operation}","requestedAt":"2026-12-12T10:00:00.000Z"}\n`;

function readState(state) {
  return JSON.parse(readFileSync(join(state, "ops/state/status.json"), "utf8"));
}

test("status --json prints the state the admin dashboard reads", (t) => {
  const { run, state, dir } = sandbox(t);
  stubDisk(dir);
  mkdirSync(join(state, "status"), { recursive: true });
  writeFileSync(join(state, "status/backup.json"), '{\n  "operation": "backup",\n  "ok": true,\n  "finishedAt": "2026-12-12T03:31:00.000Z"\n}\n');
  writeFileSync(join(state, "status/verify.json"), "not json");
  const result = run("status", "--json");
  assert.equal(result.status, 0, result.stderr);
  const status = JSON.parse(result.stdout);
  assert.equal(status.schema, 1);
  assert.equal(status.release, "0.51.0");
  assert.equal(status.image, APP_IMAGE);
  assert.equal(status.mode, "full");
  assert.deepEqual(status.services.map((service) => `${service.Service}:${service.State}`), ["minddy:running", "db:exited"]);
  assert.deepEqual(status.disk, { path: dir, availableBytes: 54_454_599_680, totalBytes: 104_021_790_720 });
  assert.equal(status.backup.ok, true);
  assert.equal(status.verify, null, "a file that is not a JSON object is left out");
  // The scheduler reports its runs to the app, not through the agent (MIN-865).
  assert.equal("scheduler" in status, false);
  assert.deepEqual(status.operations, []);
  assert.ok(!Number.isNaN(Date.parse(status.generatedAt)));
});

test("the state carries the memory, and the processor share since the previous reading", (t) => {
  const { runWith, dir, state } = sandbox(t);
  const proc = join(dir, "proc");
  mkdirSync(proc);
  mkdirSync(join(state, "status"), { recursive: true });
  const read = () => JSON.parse(runWith({ MINDDY_PROC_DIR: proc }, "status", "--json").stdout);
  assert.deepEqual([read().memory, read().cpu], [null, null], "a host without /proc");
  writeFileSync(join(proc, "meminfo"), "MemTotal:       12000000 kB\nMemFree:          900000 kB\nMemAvailable:    7000000 kB\n");
  // user nice system idle iowait irq softirq steal guest guest_nice
  writeFileSync(join(proc, "stat"), "cpu  100 0 100 700 100 0 0 0 50 0\ncpu0 1 1 1 1 1 1 1 1 1 1\n");
  const first = read();
  assert.deepEqual(first.memory, { availableBytes: 7_168_000_000, totalBytes: 12_288_000_000 });
  assert.equal(first.cpu, null, "one reading says nothing");
  writeFileSync(join(proc, "stat"), "cpu  300 0 150 1400 150 0 0 0 90 0\n");
  const second = read();
  assert.equal(second.cpu.usedPercent, 25, "250 of 1000 ticks were neither idle nor waiting");
  assert.ok(second.cpu.cores >= 1);
  writeFileSync(join(proc, "stat"), "cpu  10 0 10 100 0 0 0 0 0 0\n");
  assert.equal(read().cpu, null, "the counters start again after a reboot");
});

test("the agent keeps a line of measures every five minutes, for thirty days", (t) => {
  const { runWith, dir, state } = sandbox(t);
  const proc = join(dir, "proc");
  const file = join(state, "ops/state/measures");
  const pass = () => assert.equal(runWith({ MINDDY_PROC_DIR: proc }, "agent").status, 0);
  const lines = () => readFileSync(file, "utf8").trimEnd().split("\n");
  mkdirSync(proc);
  pass();
  assert.match(lines()[0], /^\d+ - - - - \d+ \d+$/, "a host without /proc still gives its disk");
  pass();
  assert.equal(lines().length, 1, "the next pass comes a minute later");
  writeFileSync(join(proc, "meminfo"), "MemTotal:       12000000 kB\nMemAvailable:    7000000 kB\n");
  writeFileSync(join(proc, "stat"), "cpu  100 0 100 700 100 0 0 0 50 0\n");
  const ago = (seconds) => Math.floor(Date.now() / 1000) - seconds;
  writeFileSync(file, `${ago(300)} 1 1 1 1 1 1\n`.repeat(8928));
  pass();
  assert.equal(lines().length, 8640, "the oldest lines go");
  assert.match(lines().at(-1), /^\d+ 1000 800 7000000 12000000 \d+ \d+$/);
  assert.equal(statSync(file).mode & 0o777, 0o644);
  writeFileSync(file, `${ago(-3600)} 1 1 1 1 1 1\n`);
  pass();
  assert.equal(lines().length, 2, "a clock set back does not stop the history");
});

test("the agent writes its state and checks the published releases at most every six hours", (t) => {
  const { run, calls, state } = sandbox(t);
  assert.equal(run("agent").status, 0);
  const status = readState(state);
  // 0.53.0 has a row but no published release yet.
  assert.equal(status.latestRelease, "0.52.1");
  assert.equal(status.nextRelease, "0.52.0", "one release at a time");
  assert.equal(run("agent").status, 0);
  const checks = calls().filter((line) => line.startsWith("curl ::"));
  assert.equal(checks.length, 2, "the release check is cached");
  assert.match(checks[0], /--proto =https https:\/\/github\.com\/mangue-dev\/minddy\/releases\/latest/);
  assert.match(checks[1], /--proto =https https:\/\/raw\.githubusercontent\.com\/mangue-dev\/minddy\/production\/deploy\/self-hosted\/compatibility\.json/);
  assert.equal(statSync(join(state, "ops/requests")).mode & 0o777, 0o700, "only the application user writes requests");
});

test("the agent runs a valid request once, then reports its result", (t) => {
  const { run, calls, config, supabase, state } = sandbox(t);
  writeFileSync(join(config, "backup.passphrase"), "a long enough passphrase\n");
  mkdirSync(join(supabase, "docker/volumes/storage"), { recursive: true });
  assert.equal(run("agent").status, 0);
  writeFileSync(join(state, `ops/requests/${REQUEST_ID}.json`), requestLine("backup"));
  const result = run("agent");
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stderr, new RegExp(`minddy-agent: run backup \\(${REQUEST_ID}\\)`));
  assert.ok(steps(calls).some((step) => step.includes(" ops backup --output ")));
  assert.deepEqual(readdirSync(join(state, "ops/requests")), [], "the request is consumed");
  const [operation] = readState(state).operations;
  assert.equal(operation.id, REQUEST_ID);
  assert.equal(operation.operation, "backup");
  assert.equal(operation.state, "succeeded");
  assert.ok(Date.parse(operation.finishedAt) >= Date.parse(operation.startedAt));
});

test("restart recreates the application alone and waits for its health check", (t) => {
  const { run, calls, state } = sandbox(t);
  mkdirSync(join(state, "ops/requests"), { recursive: true });
  writeFileSync(join(state, `ops/requests/${REQUEST_ID}.json`), requestLine("restart"));
  assert.equal(run("agent").status, 0);
  const log = steps(calls);
  const restart = log.find((step) => step.includes("up -d --no-deps --force-recreate"));
  assert.match(restart, /--wait --wait-timeout 180 minddy$/);
  assert.ok(log.findIndex((step) => step.includes("render-env")) < log.indexOf(restart), "the application file is rendered first");
  assert.equal(readState(state).operations[0].state, "succeeded");
});

test("doctor keeps its report for the dashboard", (t) => {
  const { run, state } = sandbox(t);
  mkdirSync(join(state, "ops/requests"), { recursive: true });
  writeFileSync(join(state, `ops/requests/${REQUEST_ID}.json`), requestLine("doctor"));
  assert.equal(run("agent").status, 0);
  const status = readState(state);
  assert.equal(status.doctor.report.findings[0].name, "Container health");
  assert.ok(!Number.isNaN(Date.parse(status.doctor.finishedAt)));
  assert.equal(status.operations[0].state, "succeeded");
});

test("a failed operation is reported as failed", (t) => {
  const { run, state } = sandbox(t, { failOps: "backup" });
  mkdirSync(join(state, "ops/requests"), { recursive: true });
  writeFileSync(join(state, `ops/requests/${REQUEST_ID}.json`), requestLine("backup"));
  assert.equal(run("agent").status, 0, "the agent itself keeps running");
  const [operation] = readState(state).operations;
  assert.equal(operation.state, "failed");
  assert.match(operation.message, /journalctl -u minddy-agent/);
});

test("the agent refuses and logs anything but a request of the list, and runs none of it", (t) => {
  const { run, calls, state } = sandbox(t);
  const requests = join(state, "ops/requests");
  mkdirSync(requests, { recursive: true });
  const ids = Array.from({ length: 6 }, (_, index) => `0f8b7a52-6c1c-4e7e-9a34-2e1f0d9c8b7${index}`);
  writeFileSync(join(requests, `${ids[0]}.json`), requestLine("restore", ids[0]));
  // The id inside must be the file's.
  writeFileSync(join(requests, `${ids[1]}.json`), requestLine("backup", ids[5]));
  writeFileSync(join(requests, `${ids[2]}.json`), `${requestLine("backup", ids[2])}x\n`);
  writeFileSync(join(requests, `${ids[3]}.json`), `{"id":"${ids[3]}","operation":"backup","requestedAt":"2026-12-12T10:00:00.000Z","args":"--output /"}\n`);
  writeFileSync(join(requests, "backup; reboot.json"), requestLine("backup"));
  const result = run("agent");
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr.match(/minddy-agent: refused /g)?.length, 5, result.stderr);
  assert.match(result.stderr, /refused backupreboot\.json: the name is not a request id/);
  for (const id of ids.slice(0, 4)) assert.match(result.stderr, new RegExp(`refused ${id}: not an operation of the list`));
  assert.deepEqual(readdirSync(requests), []);
  assert.ok(!steps(calls).some((step) => / ops (backup|doctor) |--force-recreate/.test(step)), "nothing ran");
  assert.deepEqual(readState(state).operations, []);
});

test("the agent removes a link left in the requests folder without following it, and caps a burst", (t) => {
  const { run, calls, state } = sandbox(t);
  const requests = join(state, "ops/requests");
  mkdirSync(requests, { recursive: true });
  const target = join(state, "kept.json");
  writeFileSync(target, requestLine("backup"));
  symlinkSync(target, join(requests, `${REQUEST_ID}.json`));
  for (let index = 0; index < 6; index += 1) writeFileSync(join(requests, `${index}.json`), "{}");
  const result = run("agent");
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stderr, new RegExp(`refused ${REQUEST_ID}\\.json: not a regular file`));
  assert.match(result.stderr, /more than five requests at once/);
  assert.deepEqual(readdirSync(requests), []);
  assert.equal(readFileSync(target, "utf8"), requestLine("backup"), "the link target is untouched");
  assert.ok(!steps(calls).some((step) => step.includes(" ops backup ")));
});

test("the agent removes a request whose name ends in a newline instead of running it on every pass", (t) => {
  const { run, calls, state } = sandbox(t);
  const requests = join(state, "ops/requests");
  mkdirSync(requests, { recursive: true });
  writeFileSync(join(requests, `${REQUEST_ID}.json\n`), requestLine("restart"));
  const result = run("agent");
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stderr, /the name is not a request id/);
  assert.deepEqual(readdirSync(requests), [], "the entry itself is gone");
  assert.ok(!steps(calls).some((step) => step.includes("--force-recreate")), "nothing ran");
});

test("the agent settles an operation its previous pass left running", (t) => {
  const { run, state } = sandbox(t);
  mkdirSync(join(state, "status/operations"), { recursive: true });
  writeFileSync(join(state, `status/operations/${REQUEST_ID}.json`),
    `{"id":"${REQUEST_ID}","operation":"backup","state":"running","startedAt":"2026-12-12T03:30:00Z","finishedAt":null,"message":null}\n`);
  const result = run("agent");
  assert.equal(result.status, 0, result.stderr);
  const [operation] = readState(state).operations;
  assert.equal(operation.state, "failed");
  assert.equal(operation.startedAt, "2026-12-12T03:30:00Z");
  assert.match(operation.message, /Interrupted before it finished/);
});

test("the agent refuses an operation while an update started on the server runs", (t) => {
  const { run, calls, state } = sandbox(t);
  mkdirSync(join(state, "ops/requests"), { recursive: true });
  mkdirSync(join(state, "update.lock"));
  writeFileSync(join(state, "update.lock/pid"), `${process.pid}\n`);
  writeFileSync(join(state, `ops/requests/${REQUEST_ID}.json`), requestLine("restart"));
  assert.equal(run("agent").status, 0);
  assert.ok(!steps(calls).some((step) => step.includes("--force-recreate")), "no restart during the update");
  const [operation] = readState(state).operations;
  assert.equal(operation.state, "refused");
  assert.match(operation.message, /An update runs/);
});

test("the agent settles an update that died with its host, and frees its lock", (t) => {
  const { run, state } = sandbox(t);
  mkdirSync(join(state, "status"), { recursive: true });
  writeFileSync(join(state, "status/update.json"),
    '{"operation":"update","from":"0.51.0","to":"0.52.0","state":"running","step":"migrate","startedAt":"2026-12-12T03:00:00Z","finishedAt":null,"error":null,"archive":"/var/lib/minddy/backups/a.minddy-backup"}\n');
  // A lock whose process is gone (a reboot).
  mkdirSync(join(state, "update.lock"));
  writeFileSync(join(state, "update.lock/pid"), "999999\n");
  assert.equal(run("agent").status, 0);
  const update = readState(state).update;
  assert.deepEqual([update.from, update.to, update.state, update.step], ["0.51.0", "0.52.0", "failed", "stopped"]);
  assert.equal(update.startedAt, "2026-12-12T03:00:00Z");
  assert.equal(update.archive, "/var/lib/minddy/backups/a.minddy-backup");
  assert.match(update.error, /stopped before it finished/);
});

test("agent install turns on the timer and the request watcher", (t) => {
  const { run, calls, systemdDir, state } = sandbox(t, { systemd: true });
  const result = run("agent", "install");
  assert.equal(result.status, 0, result.stderr);
  assert.match(readFileSync(join(systemdDir, "minddy-agent.service"), "utf8"), /ExecStart=\S+minddyctl agent$/m);
  assert.match(readFileSync(join(systemdDir, "minddy-agent.timer"), "utf8"), /OnCalendar=minutely/);
  assert.ok(readFileSync(join(systemdDir, "minddy-agent.path"), "utf8").includes(`DirectoryNotEmpty=${state}/ops/requests`));
  assert.ok(steps(calls).includes("enable --now minddy-agent.timer minddy-agent.path"));
  assert.equal(run("agent", "remove").status, 0);
  assert.ok(!readdirSync(systemdDir).some((name) => name.startsWith("minddy-agent.")));
});

const NEXT_APP_IMAGE = `ghcr.io/mangue-dev/minddy@sha256:${"c".repeat(64)}`;
const NEXT_OPS_IMAGE = `ghcr.io/mangue-dev/minddy-ops@sha256:${"d".repeat(64)}`;

/** The 0.52.0 bundle the release workflow would publish, unsigned: the stub cosign accepts it. */
function nextBundle(dir, version = "0.52.0") {
  const root = join(dir, `bundle-${version}`);
  mkdirSync(join(root, "minddy"), { recursive: true });
  writeFileSync(join(root, "minddy/release.env"), `MINDDY_RELEASE=${version}\nMINDDY_IMAGE=${NEXT_APP_IMAGE}\nMINDDY_OPS_IMAGE=${NEXT_OPS_IMAGE}\nCADDY_IMAGE=caddy:2.11\nSCHEDULER_IMAGE=node:24\n`);
  copyFileSync(join(ROOT, "deploy/self-hosted/minddyctl"), join(root, "minddy/minddyctl"));
  const archive = join(dir, `bundle-${version}.tar.gz`);
  const tar = spawnSync("tar", ["-czf", archive, "-C", root, "minddy"]);
  assert.equal(tar.status, 0, String(tar.stderr));
  return archive;
}

function updateSandbox(t, options = {}) {
  const box = sandbox(t, { mode: "managed", prefixed: true, ...options });
  writeFileSync(join(box.config, "backup.passphrase"), "a long enough passphrase\n");
  writeFileSync(join(box.config, "minddy.env"), `MINDDY_RELEASE=0.51.0\nMINDDY_IMAGE=${APP_IMAGE}\nMINDDY_PUBLIC_APP_URL=https://tickets.example.com\n`);
  const bundle = nextBundle(box.dir);
  const update = (extra, ...args) => box.runWith({ UPDATE_BUNDLE: bundle, SERVED_RELEASE: "0.52.0", ...extra }, "update", ...args);
  const readUpdate = () => JSON.parse(readFileSync(join(box.state, "status/update.json"), "utf8"));
  const env = () => readFileSync(join(box.config, "minddy.env"), "utf8");
  return { ...box, update, readUpdate, env };
}

test("the bundle signer is the one install.sh checks", () => {
  const values = (file) => Object.fromEntries(
    ["SIGNER", "ISSUER", "COSIGN_IMAGE", "BUNDLE", "REPOSITORY"].map((key) => [key, readFileSync(join(ROOT, file), "utf8").match(new RegExp(`^${key}=(.+)$`, "m"))?.[1]]),
  );
  assert.deepEqual(values("deploy/self-hosted/minddyctl"), values("deploy/self-hosted/install.sh"));
});

test("update --check names the next release without changing anything", (t) => {
  const { update, calls, state } = updateSandbox(t);
  const result = update({}, "--check");
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /minddy 0\.51\.0 runs; 0\.52\.0 is the next release, 0\.52\.1 the newest\./);
  assert.match(result.stdout, /releases\/tag\/v0\.52\.0/);
  assert.ok(!steps(calls).some((step) => step && /backup|pull|up -d/.test(step)));
  assert.equal(existsSync(join(state, "status/update.json")), false);
});

test("update backs up, pins the new release, migrates, starts and checks the served version", (t) => {
  const { update, calls, readUpdate, env, prefix, config, state } = updateSandbox(t);
  mkdirSync(join(state, "status"), { recursive: true });
  writeFileSync(join(state, "status/backup.json"), '{\n  "ok": true,\n  "archive": "20261212T030000Z-0.51.0.minddy-backup"\n}\n');
  const result = update({}, "--yes");
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /✓ minddy 0\.52\.0 runs and answers/);
  const log = calls();
  const order = [
    /^curl :: .*releases\/download\/v0\.52\.0\/minddy-self-hosted\.tar\.gz$/,
    / verify-blob .*--certificate-identity https:\/\/github\.com\/mangue-dev\/minddy\/\.github\/workflows\/release\.yml@refs\/heads\/production/,
    new RegExp(`--network none .*${NEXT_OPS_IMAGE} update-check --from 0\\.51\\.0$`),
    new RegExp(`^ops=${OPS_IMAGE} .* ops backup --output `),
    new RegExp(`^ops=${NEXT_OPS_IMAGE} .* pull --quiet$`),
    new RegExp(`^ops=${NEXT_OPS_IMAGE} .* ops bootstrap$`),
    / up -d --remove-orphans --wait/,
    // Their Compose files did not change, but the files they mount did.
    / up -d --no-deps --force-recreate --wait --wait-timeout 180 caddy scheduler$/,
    / exec -T minddy node /,
  ];
  let position = -1;
  for (const pattern of order) {
    const next = log.findIndex((line, index) => index > position && pattern.test(line));
    assert.ok(next > position, `${pattern} runs in order`);
    position = next;
  }
  assert.equal(readlinkSync(join(prefix, "current")), "releases/v0.52.0");
  assert.ok(existsSync(join(prefix, "releases/v0.51.0/minddyctl")), "the previous release stays for rollback");
  assert.match(env(), new RegExp(`^MINDDY_RELEASE=0\\.52\\.0$`, "m"));
  assert.ok(env().split("\n").includes(`MINDDY_IMAGE=${NEXT_APP_IMAGE}`), "the new application image is pinned");
  assert.match(env(), /^CADDY_IMAGE=caddy:2\.11$/m);
  assert.match(env(), /^MINDDY_PUBLIC_APP_URL=https:\/\/tickets\.example\.com$/m, "the rest of the file is kept");
  assert.equal(statSync(join(config, "minddy.env")).mode & 0o777, 0o600);
  assert.match(readFileSync(join(config, "minddy.env.before-update"), "utf8"), /^MINDDY_RELEASE=0\.51\.0$/m);
  const status = readUpdate();
  assert.deepEqual([status.from, status.to, status.state], ["0.51.0", "0.52.0", "succeeded"]);
  assert.equal(status.archive, "20261212T030000Z-0.51.0.minddy-backup", "the backup taken before is named");
  assert.ok(Date.parse(status.finishedAt) >= Date.parse(status.startedAt));
  assert.deepEqual(readdirSync(state).filter((name) => name.startsWith("update")), [], "the work folder and the lock are removed");
});

test("update finishes an installation that stopped before its passphrase, daily backup and agent", (t) => {
  const { update, config, systemdDir } = updateSandbox(t, { systemd: true });
  rmSync(join(config, "backup.passphrase"));
  const result = update({}, "--yes");
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /✓ minddy 0\.52\.0 runs and answers/);
  assert.ok(readFileSync(join(config, "backup.passphrase"), "utf8").trim().length >= 12);
  assert.ok(existsSync(join(systemdDir, "minddy-backup.timer")));
  assert.ok(existsSync(join(systemdDir, "minddy-agent.timer")));
});

test("update leaves the daily backup of a finished installation as it is", (t) => {
  const { update, systemdDir } = updateSandbox(t, { systemd: true });
  assert.equal(update({}, "--yes").status, 0);
  assert.equal(existsSync(join(systemdDir, "minddy-backup.timer")), false, "a schedule turned off stays off");
});

test("an update whose new release does not answer as itself goes back to the previous one", (t) => {
  const { update, calls, readUpdate, env, prefix } = updateSandbox(t);
  const result = update({ SERVED_RELEASE: "0.51.0" }, "--yes");
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /the update to 0\.52\.0 failed and minddy 0\.51\.0 runs again/);
  assert.equal(readlinkSync(join(prefix, "current")), "releases/v0.51.0");
  assert.match(env(), /^MINDDY_RELEASE=0\.51\.0$/m);
  assert.ok(env().includes(`MINDDY_IMAGE=${APP_IMAGE}`));
  const status = readUpdate();
  assert.equal(status.state, "rolled-back");
  assert.match(status.error, /answers as 0\.51\.0 instead of minddy 0\.52\.0/);
  const starts = calls().filter((line) => / up -d --remove-orphans --wait/.test(line));
  assert.equal(starts.length, 2, "started on the new release, then on the previous one");
  assert.ok(starts[1].startsWith(`ops=${OPS_IMAGE} `), "the previous release's tooling starts it again");
});

test("an update refused by the new release's compatibility table or its signature changes nothing", (t) => {
  for (const [extra, reason] of [
    [{ REFUSE_UPDATE: "minddy moves one release at a time: update to 0.51.5 first." }, /update to 0\.51\.5 first/],
    [{ BAD_SIGNATURE: "1" }, /not signed by the minddy release workflow/],
  ]) {
    const { update, calls, readUpdate, env, prefix } = updateSandbox(t);
    const result = update(extra, "--yes");
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, reason);
    assert.equal(readlinkSync(join(prefix, "current")), "releases/v0.51.0");
    assert.match(env(), /^MINDDY_RELEASE=0\.51\.0$/m);
    assert.ok(!steps(calls).some((step) => step && / ops backup | up -d /.test(step)), "no backup, no restart");
    assert.equal(readUpdate().state, "failed");
    assert.match(readUpdate().error, reason);
  }
});

test("update moves one release at a time and only forward", (t) => {
  const { update } = updateSandbox(t);
  assert.match(update({}, "--to", "0.52.1", "--yes").stderr, /update to 0\.52\.0 first \(sudo minddyctl update --to 0\.52\.0\), then to 0\.52\.1/);
  assert.match(update({}, "--to", "v0.50.0", "--yes").stderr, /update only moves forward/);
  assert.match(update({}, "--to", "latest").stderr, /--to needs a release/);
  assert.match(update({}).stderr, /add --yes to run it without a terminal/);
});

test("rollback puts the release before the last update back, once", (t) => {
  const { update, runWith, env, prefix } = updateSandbox(t);
  assert.equal(update({}, "--yes").status, 0);
  const result = runWith({}, "rollback", "--yes");
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /✓ minddy 0\.51\.0 runs again/);
  assert.equal(readlinkSync(join(prefix, "current")), "releases/v0.51.0");
  assert.match(env(), /^MINDDY_RELEASE=0\.51\.0$/m);
  assert.match(runWith({}, "rollback", "--yes").stderr, /there is no update to undo/);
});

test("the agent runs an update request with the release it chose itself", (t) => {
  const { runWith, state, config, prefix } = updateSandbox(t);
  writeFileSync(join(config, "backup.passphrase"), "a long enough passphrase\n");
  mkdirSync(join(state, "ops/requests"), { recursive: true });
  writeFileSync(join(state, `ops/requests/${REQUEST_ID}.json`), requestLine("update"));
  const bundle = nextBundle(join(state, ".."), "0.52.0");
  const result = runWith({ UPDATE_BUNDLE: bundle, SERVED_RELEASE: "0.52.0" }, "agent");
  assert.equal(result.status, 0, result.stderr);
  assert.equal(readlinkSync(join(prefix, "current")), "releases/v0.52.0");
  const status = readState(state);
  assert.equal(status.operations[0].operation, "update");
  assert.equal(status.operations[0].state, "succeeded");
  assert.equal(status.update.state, "succeeded");
  assert.equal(status.release, "0.52.0", "the state names the release the deployment file pins");
});
