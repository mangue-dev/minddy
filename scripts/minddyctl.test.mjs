import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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
function sandbox(t, { mode = "full", configured = true } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "minddyctl-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const release = join(dir, "release");
  const config = join(dir, "etc");
  const state = join(dir, "state");
  const bin = join(dir, "bin");
  const supabase = join(state, "supabase");
  for (const path of [release, config, bin, join(supabase, "docker")]) mkdirSync(path, { recursive: true });
  copyFileSync(join(ROOT, "deploy/self-hosted/minddyctl"), join(release, "minddyctl"));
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
esac
exit 0
`);
  chmodSync(join(bin, "id"), 0o755);
  chmodSync(join(bin, "docker"), 0o755);
  const run = (...args) => spawnSync("sh", [join(release, "minddyctl"), ...args], {
    encoding: "utf8",
    env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, MINDDY_CONFIG_DIR: config, MINDDY_STATE_DIR: state },
  });
  const calls = () => readFileSync(log, "utf8").trim().split("\n");
  writeFileSync(log, "");
  return { run, calls, release, config, supabase };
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
