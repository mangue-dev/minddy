import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { bundleArchive } from "./build-self-hosted-bundle.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const INSTALLER = join(ROOT, "deploy/self-hosted/install.sh");

// The system commands install.sh may call. The sandbox PATH holds only these
// and the stubs, so a Docker or Podman on the machine running the tests
// cannot change what the script sees.
const SYSTEM_COMMANDS = ["awk", "basename", "cat", "chmod", "cp", "grep", "gzip", "head", "install", "ln", "mkdir", "mktemp", "mv", "rm", "sed", "sh", "tar", "tr"];
const DOCKER_KEY_FINGERPRINT = "9DC858229FC7DD38854AE2D88D81803C0EBFCD88";

function systemCommand(name) {
  for (const dir of ["/usr/bin", "/bin", "/usr/sbin", "/sbin"]) {
    if (existsSync(join(dir, name))) return join(dir, name);
  }
  throw new Error(`${name} is missing on this machine`);
}

/**
 * install.sh against stub id, uname, docker, cosign, curl, apt-get,
 * dpkg-query, gpg and systemctl. curl serves the release assets from a local
 * folder; apt-get only records its arguments and, when it installs docker-ce,
 * puts the docker stub in place; the bundle's minddyctl only records the
 * arguments it receives.
 */
function sandbox(t, { release = "0.51.0", docker = true, os = "ID=ubuntu\nVERSION_CODENAME=noble\nUBUNTU_CODENAME=noble\n", installed = [], keyFingerprint = DOCKER_KEY_FINGERPRINT } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "minddy-install-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const paths = {
    bin: join(dir, "bin"), assets: join(dir, "assets"), prefix: join(dir, "opt"),
    config: join(dir, "etc"), links: join(dir, "usr-bin"), log: join(dir, "calls.log"),
    system: join(dir, "system"), apt: join(dir, "apt"), osRelease: join(dir, "os-release"), tty: join(dir, "tty"),
  };
  for (const path of [paths.bin, paths.assets, paths.prefix, paths.config, paths.links, paths.system]) mkdirSync(path);
  for (const name of SYSTEM_COMMANDS) symlinkSync(systemCommand(name), join(paths.system, name));
  writeFileSync(paths.osRelease, os);
  writeFileSync(paths.log, "");
  const stub = (name, body) => {
    writeFileSync(join(paths.bin, name), `#!/bin/sh\n${body}\n`);
    chmodSync(join(paths.bin, name), 0o755);
  };
  stub("id", '[ "$1" = -u ] && { echo 0; exit 0; }\nexec /usr/bin/id "$@"');
  stub("uname", 'case "$1" in -s) echo Linux ;; -m) echo x86_64 ;; *) echo Linux ;; esac');
  const dockerStub = '#!/bin/sh\ncase "$*" in "version --format"*) echo 27.3.1 ;; "compose version --short") echo 2.30.0 ;; esac\n';
  if (docker) stub("docker", dockerStub.slice("#!/bin/sh\n".length));
  writeFileSync(join(dir, "docker.stub"), dockerStub);
  stub("apt-get", `echo "apt-get $*" >> "${paths.log}"
case " $* " in *" docker-ce "*) cp "${join(dir, "docker.stub")}" "${paths.bin}/docker"; chmod 755 "${paths.bin}/docker" ;; esac`);
  stub("dpkg-query", `case " ${installed.join(" ")} " in *" $3 "*) printf 'install ok installed' ;; *) exit 1 ;; esac`);
  stub("gpg", `printf 'pub:-:4096:1:8D81803C0EBFCD88:1487788586:::-:::scESA:::::::23::0:\\nfpr:::::::::${keyFingerprint}:\\nsub:-:4096:1:7EA0A9C3F273FCD8:1487792064:::::s::::::23:\\nfpr:::::::::D3306A018370199E527AE7997EA0A9C3F273FCD8:\\n'`);
  stub("systemctl", `echo "systemctl $*" >> "${paths.log}"`);
  stub("cosign", `case "$1" in
  version) echo "GitVersion:    v3.1.6" ;;
  verify-blob) echo "cosign $*" >> "${paths.log}"; exit "\${COSIGN_EXIT:-0}" ;;
esac`);
  stub("curl", `out=""; url=""
while [ $# -gt 0 ]; do case "$1" in -o) out=$2; shift 2 ;; https://*) url=$1; shift ;; *) shift ;; esac; done
echo "curl $url" >> "${paths.log}"
cp "${paths.assets}/$(basename "$url")" "$out"`);
  const minddyctl = Buffer.from(`#!/bin/sh\necho "minddyctl $*" >> "${paths.log}"\n`);
  writeFileSync(join(paths.assets, "minddy-self-hosted.tar.gz"), bundleArchive([
    { name: "release.env", data: Buffer.from(`MINDDY_RELEASE=${release}\n`), mode: 0o644 },
    { name: "minddyctl", data: minddyctl, mode: 0o755 },
  ]));
  writeFileSync(join(paths.assets, "minddy-self-hosted.tar.gz.sigstore.json"), "{}");
  writeFileSync(join(paths.assets, "gpg"), "-----BEGIN PGP PUBLIC KEY BLOCK-----\n");
  const run = (args = [], env = {}) => spawnSync("sh", [INSTALLER, ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    env: {
      PATH: `${paths.bin}:${paths.system}`, HOME: dir, TMPDIR: dir,
      MINDDY_PREFIX: paths.prefix, MINDDY_CONFIG_DIR: paths.config, MINDDY_BIN_DIR: paths.links,
      MINDDY_APT_DIR: paths.apt, MINDDY_OS_RELEASE: paths.osRelease, MINDDY_TTY: paths.tty, ...env,
    },
  });
  const calls = () => readFileSync(paths.log, "utf8").trim().split("\n").filter(Boolean);
  return { paths, run, calls };
}

test("verifies the bundle, places the release and hands the arguments to minddyctl install", (t) => {
  const { paths, run, calls } = sandbox(t);
  const result = run(["--mode", "full", "--admin-email", "ops@example.com"]);
  assert.equal(result.status, 0, result.stderr);
  const log = calls();
  assert.equal(log[0], "curl https://github.com/mangue-dev/minddy/releases/latest/download/minddy-self-hosted.tar.gz");
  assert.match(log[2], /^cosign verify-blob --bundle .*\.sigstore\.json --certificate-identity https:\/\/github\.com\/mangue-dev\/minddy\/\.github\/workflows\/release\.yml@refs\/heads\/production --certificate-oidc-issuer https:\/\/token\.actions\.githubusercontent\.com /);
  assert.equal(log.at(-1), "minddyctl install --mode full --admin-email ops@example.com");
  assert.equal(readlinkSync(join(paths.prefix, "current")), "releases/v0.51.0");
  assert.equal(readlinkSync(join(paths.links, "minddyctl")), join(paths.prefix, "current/minddyctl"));
});

test("a pinned version downloads that release's assets", (t) => {
  const { run, calls } = sandbox(t);
  assert.equal(run([], { MINDDY_VERSION: "v0.51.0" }).status, 0);
  assert.equal(calls()[0], "curl https://github.com/mangue-dev/minddy/releases/download/v0.51.0/minddy-self-hosted.tar.gz");
  const refused = run([], { MINDDY_VERSION: "main" });
  assert.notEqual(refused.status, 0);
  assert.match(refused.stderr, /MINDDY_VERSION must look like v0\.51\.0/);
});

test("a bundle whose signature does not verify installs nothing", (t) => {
  const { paths, run, calls } = sandbox(t);
  const result = run([], { COSIGN_EXIT: "1" });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /could not be verified .* Nothing was installed\./);
  assert.equal(existsSync(join(paths.prefix, "releases")), false);
  assert.equal(existsSync(join(paths.prefix, "current")), false);
  assert.ok(!calls().some((line) => line.startsWith("minddyctl")));
});

function installedServer(paths, release = "0.50.0") {
  mkdirSync(join(paths.prefix, `releases/v${release}`), { recursive: true });
  writeFileSync(join(paths.prefix, `releases/v${release}/release.env`), `MINDDY_RELEASE=${release}\n`);
  symlinkSync(`releases/v${release}`, join(paths.prefix, "current"));
  writeFileSync(join(paths.config, "minddyctl.conf"), "MINDDY_MODE=full\n");
}

test("an installed server keeps its release: another release goes through minddyctl update", (t) => {
  const { paths, run, calls } = sandbox(t);
  installedServer(paths);
  writeFileSync(join(paths.config, "backup.passphrase"), "a long enough passphrase\n");
  const result = run();
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /minddy v0\.50\.0 is installed on this server\. To move to v0\.51\.0, run sudo minddyctl update\./);
  assert.equal(readlinkSync(join(paths.prefix, "current")), "releases/v0.50.0");
  assert.equal(existsSync(join(paths.prefix, "releases/v0.51.0")), false);
  assert.ok(!calls().some((line) => line.startsWith("minddyctl")));
});

test("an installation that stopped before its backup passphrase is sent to --update", (t) => {
  const { paths, run, calls } = sandbox(t);
  installedServer(paths);
  const result = run();
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /may have stopped before the end\. To move to v0\.51\.0 and finish it, run this installer again with --update\./);
  assert.equal(readlinkSync(join(paths.prefix, "current")), "releases/v0.50.0");
  assert.ok(!calls().some((line) => line.startsWith("minddyctl")));
});

test("--update places the release without switching to it and runs its minddyctl update (MIN-853)", (t) => {
  const { paths, run, calls } = sandbox(t);
  installedServer(paths);
  const result = run(["--update", "--yes"]);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(calls().at(-1), "minddyctl update --to 0.51.0 --yes");
  assert.equal(readlinkSync(join(paths.prefix, "current")), "releases/v0.50.0");
  assert.ok(existsSync(join(paths.prefix, "releases/v0.51.0/release.env")));
});

test("--update needs an installed server and does nothing on the release it runs", (t) => {
  const fresh = sandbox(t);
  const refused = fresh.run(["--update"]);
  assert.notEqual(refused.status, 0);
  assert.match(refused.stderr, /minddy is not installed on this server/);
  assert.equal(existsSync(join(fresh.paths.prefix, "releases")), false);

  const { paths, run, calls } = sandbox(t);
  installedServer(paths, "0.51.0");
  const result = run(["--update"]);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /minddy v0\.51\.0 is already installed\./);
  assert.ok(!calls().some((line) => line.startsWith("minddyctl")));
});

test("--adopt places the release and hands the instance to minddyctl adopt", (t) => {
  const { paths, run, calls } = sandbox(t);
  const result = run(["--adopt", "--mode", "full", "--supabase-dir", "/srv/minddy/supabase"]);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(calls().at(-1), "minddyctl adopt --mode full --supabase-dir /srv/minddy/supabase");
  assert.equal(readlinkSync(join(paths.prefix, "current")), "releases/v0.51.0");
});

test("--restore places the release and hands the archive to minddyctl restore", (t) => {
  const { paths, run, calls } = sandbox(t);
  const result = run(["--restore", "/root/minddy-20261212T033000Z-v0.51.0.minddy-backup", "--passphrase-file", "/root/passphrase"]);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(calls().at(-1), "minddyctl restore /root/minddy-20261212T033000Z-v0.51.0.minddy-backup --passphrase-file /root/passphrase");
  assert.equal(readlinkSync(join(paths.prefix, "current")), "releases/v0.51.0");
});

test("--install-docker installs Docker Engine from Docker's repository, then installs minddy", (t) => {
  const { paths, run, calls } = sandbox(t, { docker: false });
  const result = run(["--install-docker", "--mode", "managed"]);
  assert.equal(result.status, 0, result.stderr);
  const log = calls();
  assert.ok(log.includes("curl https://download.docker.com/linux/ubuntu/gpg"));
  const engine = log.findIndex((line) => line.startsWith("apt-get install") && line.includes(" docker-ce "));
  assert.ok(engine > log.indexOf("curl https://download.docker.com/linux/ubuntu/gpg"), "the key is checked before the engine is installed");
  assert.match(log[engine], /docker-ce docker-ce-cli containerd\.io docker-buildx-plugin docker-compose-plugin$/);
  assert.ok(log.includes("systemctl enable --now docker"));
  assert.equal(readFileSync(join(paths.apt, "sources.list.d/docker.sources"), "utf8"), [
    "Types: deb", "URIs: https://download.docker.com/linux/ubuntu", "Suites: noble", "Components: stable",
    `Signed-By: ${paths.apt}/keyrings/docker.asc`, "",
  ].join("\n"));
  assert.ok(existsSync(join(paths.apt, "keyrings/docker.asc")));
  assert.equal(log.at(-1), "minddyctl install --mode managed");
});

test("without --install-docker, the installer asks on the terminal and installs on yes", (t) => {
  const { paths, run, calls } = sandbox(t, { docker: false, os: "ID=debian\nVERSION_CODENAME=trixie\n" });
  writeFileSync(paths.tty, "y\n");
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Docker is not installed\. Install Docker Engine from Docker's official repository\? \[y\/N\]/);
  assert.ok(calls().includes("curl https://download.docker.com/linux/debian/gpg"));
  assert.match(readFileSync(join(paths.apt, "sources.list.d/docker.sources"), "utf8"), /^Suites: trixie$/m);
});

test("a no, or no terminal to ask on, installs nothing", (t) => {
  const declined = sandbox(t, { docker: false });
  writeFileSync(declined.paths.tty, "n\n");
  const no = declined.run();
  assert.notEqual(no.status, 0);
  assert.match(no.stderr, /Docker is needed\./);
  assert.deepEqual(declined.calls(), []);

  const unattended = sandbox(t, { docker: false });
  const piped = unattended.run();
  assert.notEqual(piped.status, 0);
  assert.match(piped.stderr, /Run the installer again with --install-docker/);
  assert.deepEqual(unattended.calls(), []);
});

test("a Docker repository key with another fingerprint stops before apt trusts it", (t) => {
  const { paths, run, calls } = sandbox(t, { docker: false, keyFingerprint: "0000000000000000000000000000000000000000" });
  const result = run(["--install-docker"]);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /does not match Docker's published fingerprint\. Nothing was installed\./);
  assert.equal(existsSync(join(paths.apt, "sources.list.d/docker.sources")), false);
  assert.ok(!calls().some((line) => line.includes("docker-ce")));
});

test("conflicting packages and other distributions keep Docker to the operator", (t) => {
  const conflicting = sandbox(t, { docker: false, installed: ["docker.io", "runc"] });
  const conflict = conflicting.run(["--install-docker"]);
  assert.notEqual(conflict.status, 0);
  assert.match(conflict.stderr, /would conflict with Docker Engine: docker\.io runc\./);
  assert.deepEqual(conflicting.calls(), []);

  const fedora = sandbox(t, { docker: false, os: "ID=fedora\nVERSION_ID=41\n" });
  const other = fedora.run(["--install-docker"]);
  assert.notEqual(other.status, 0);
  assert.match(other.stderr, /installs it itself on Debian and Ubuntu only/);
  assert.deepEqual(fedora.calls(), []);
});
