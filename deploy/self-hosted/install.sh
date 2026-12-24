#!/bin/sh
# Installs a self-hosted minddy server with Docker as the only prerequisite
# (MIN-1144).
#
#   curl -fsSL https://www.minddy.app/install.sh | sudo sh
#
# It downloads the release bundle, verifies its Sigstore signature against the
# minddy release workflow, unpacks it in /opt/minddy and runs minddyctl
# install. Set MINDDY_VERSION=vX.Y.Z to install a given release instead of the
# latest one. Options after `sh -s --` go to minddyctl install, except the
# installer's own options:
#   --install-docker  installs Docker Engine without asking when it is missing
#                     (Debian and Ubuntu only);
#   --adopt           takes over an instance installed from the sources;
#   --restore         runs minddyctl restore <archive> instead of install, to
#                     move an instance to a new server (MIN-1145);
#   --update          updates an installed server with the minddyctl of the
#                     downloaded release, for a server whose minddyctl has no
#                     update command yet (MIN-853) or whose installation
#                     stopped before the end.
#
# To read before running: download this file and its signature from the
# GitHub release, verify them as the self-hosting guide shows, then run
# `sudo sh install.sh`.

set -eu

REPOSITORY=mangue-dev/minddy
BUNDLE=minddy-self-hosted.tar.gz
SIGNER="https://github.com/mangue-dev/minddy/.github/workflows/release.yml@refs/heads/production"
ISSUER="https://token.actions.githubusercontent.com"
COSIGN_IMAGE="ghcr.io/sigstore/cosign/cosign:v3.1.6@sha256:7d08ec40d6f6fd9ced81a498c367ee6d4dd90d73218f58a791f78661bdbef769"
DOCKER_MINIMUM=27.0.0
COMPOSE_MINIMUM=2.29.0
# Docker's release signing key, as Docker's installation guide publishes it.
DOCKER_KEY_FINGERPRINT=9DC858229FC7DD38854AE2D88D81803C0EBFCD88
# Locations; the overrides exist for scripts/install-script.test.mjs.
PREFIX=${MINDDY_PREFIX:-/opt/minddy}
CONFIG_DIR=${MINDDY_CONFIG_DIR:-/etc/minddy}
BIN_DIR=${MINDDY_BIN_DIR:-/usr/local/bin}
APT_DIR=${MINDDY_APT_DIR:-/etc/apt}
OS_RELEASE=${MINDDY_OS_RELEASE:-/etc/os-release}
TTY=${MINDDY_TTY:-/dev/tty}

say() { printf '%s\n' "$*"; }
fail() { printf 'minddy install: %s\n' "$*" >&2; exit 1; }

version_at_least() {
  awk -v found="$1" -v minimum="$2" 'BEGIN {
    n = split(found, f, "."); split(minimum, m, ".");
    for (i = 1; i <= 3; i++) { a = f[i] + 0; b = m[i] + 0; if (a > b) exit 0; if (a < b) exit 1 }
    exit 0 }'
}

download() {
  if command -v curl > /dev/null 2>&1; then
    curl -fsSL --proto '=https' --tlsv1.2 -o "$2" "$1"
  elif command -v wget > /dev/null 2>&1; then
    wget -q --https-only -O "$2" "$1"
  else
    fail "curl or wget is needed to download the release."
  fi
}

# The installer's own options; every other argument goes to minddyctl.
action=install
install_docker=ask
for arg do
  shift
  case $arg in
    --adopt) action=adopt ;;
    --restore) action=restore ;;
    --update) action=update ;;
    --install-docker) install_docker=yes ;;
    *) set -- "$@" "$arg" ;;
  esac
done

has_terminal() { [ -r "$TTY" ] && (exec < "$TTY") 2> /dev/null; }

os_value() { sed -n "s/^$1=//p" "$OS_RELEASE" | head -n 1 | tr -d "\"'"; }

package_installed() {
  dpkg-query -W -f='${Status}' "$1" 2> /dev/null | grep -q 'install ok installed'
}

# Docker Engine from Docker's own apt repository, as its installation guide for
# Debian and Ubuntu describes: no convenience script, and the repository key is
# checked against its published fingerprint before apt trusts it.
install_docker_engine() {
  unsupported="Docker is not installed. Install Docker Engine $DOCKER_MINIMUM or later first: https://docs.docker.com/engine/install/ (the installer installs it itself on Debian and Ubuntu only)."
  distribution=$(os_value ID)
  case $distribution in
    debian) codename=$(os_value VERSION_CODENAME) ;;
    ubuntu) codename=$(os_value UBUNTU_CODENAME); [ -n "$codename" ] || codename=$(os_value VERSION_CODENAME) ;;
    *) fail "$unsupported" ;;
  esac
  case $codename in
    ''|*[!a-z]*) fail "$unsupported" ;;
  esac
  command -v apt-get > /dev/null 2>&1 || fail "$unsupported"

  conflicts=""
  for package in docker.io docker-doc docker-compose docker-compose-v2 podman-docker containerd runc; do
    if package_installed "$package"; then conflicts="$conflicts $package"; fi
  done
  if command -v podman > /dev/null 2>&1; then conflicts="$conflicts podman"; fi
  if command -v snap > /dev/null 2>&1 && snap list docker > /dev/null 2>&1; then conflicts="$conflicts docker(snap)"; fi
  [ -z "$conflicts" ] || fail "Docker is not available, but these packages would conflict with Docker Engine:$conflicts. Remove them or install Docker yourself: https://docs.docker.com/engine/install/"

  if [ "$install_docker" = ask ]; then
    has_terminal || fail "Docker is not installed. Run the installer again with --install-docker to install Docker Engine from Docker's repository, or install it yourself first: https://docs.docker.com/engine/install/"
    printf '%s' "Docker is not installed. Install Docker Engine from Docker's official repository? [y/N] "
    answer=""
    read -r answer < "$TTY" || answer=""
    case $answer in
      y|Y|yes|YES|Yes) ;;
      *) fail "Docker is needed. Install Docker Engine $DOCKER_MINIMUM or later, then run the installer again: https://docs.docker.com/engine/install/" ;;
    esac
  fi

  say "→ install Docker Engine from download.docker.com ($distribution $codename)."
  export DEBIAN_FRONTEND=noninteractive
  apt-get update -qq
  apt-get install -y -qq ca-certificates curl gnupg > /dev/null
  key=$(mktemp)
  download "https://download.docker.com/linux/$distribution/gpg" "$key"
  fingerprints=$(gpg --batch --show-keys --with-colons "$key" 2> /dev/null | awk -F: '$1 == "pub" { primary = 1; next } $1 == "fpr" && primary { print $10; primary = 0 }')
  if [ "$fingerprints" != "$DOCKER_KEY_FINGERPRINT" ]; then
    rm -f "$key"
    fail "the Docker repository key does not match Docker's published fingerprint. Nothing was installed."
  fi
  install -d -m 0755 "$APT_DIR/keyrings" "$APT_DIR/sources.list.d"
  install -m 0644 "$key" "$APT_DIR/keyrings/docker.asc"
  rm -f "$key"
  cat > "$APT_DIR/sources.list.d/docker.sources" << SOURCES
Types: deb
URIs: https://download.docker.com/linux/$distribution
Suites: $codename
Components: stable
Signed-By: $APT_DIR/keyrings/docker.asc
SOURCES
  apt-get update -qq
  apt-get install -y -qq docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin > /dev/null
  if command -v systemctl > /dev/null 2>&1; then systemctl enable --now docker > /dev/null 2>&1 || true; fi
  command -v docker > /dev/null 2>&1 || fail "Docker Engine did not install. Check the apt output above."
  say "✓ Docker Engine installed"
}

[ "$(id -u)" = 0 ] || fail "run the installer as root: curl -fsSL https://www.minddy.app/install.sh | sudo sh"
[ "$(uname -s)" = Linux ] || fail "the server installation runs on Linux. On a Mac or a Windows PC, use the minddy desktop app instead."
case $(uname -m) in
  x86_64|amd64|aarch64|arm64) ;;
  *) fail "minddy server images exist for x86-64 and arm64 only." ;;
esac

# Not with ||: set -e would no longer stop the function at a failed apt-get.
if ! command -v docker > /dev/null 2>&1; then
  install_docker_engine
fi
engine=$(docker version --format '{{.Server.Version}}' 2> /dev/null) || fail "Docker is installed but its daemon does not answer. Start it (systemctl start docker) and try again."
engine=${engine%%[-+]*}
version_at_least "$engine" "$DOCKER_MINIMUM" || fail "Docker Engine $engine is older than $DOCKER_MINIMUM. Update Docker and try again."
compose=$(docker compose version --short 2> /dev/null) || fail "the Docker Compose plugin is missing. Install docker-compose-plugin $COMPOSE_MINIMUM or later."
compose=${compose#v}
compose=${compose%%[-+]*}
version_at_least "$compose" "$COMPOSE_MINIMUM" || fail "Docker Compose $compose is older than $COMPOSE_MINIMUM. Update it and try again."
say "✓ Docker $engine and Compose $compose"

version=${MINDDY_VERSION:-latest}
case $version in
  latest) base="https://github.com/$REPOSITORY/releases/latest/download" ;;
  v[0-9]*.[0-9]*.[0-9]*) base="https://github.com/$REPOSITORY/releases/download/$version" ;;
  *) fail "MINDDY_VERSION must look like v0.51.0." ;;
esac

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT INT TERM
say "→ download the release bundle ($version)."
download "$base/$BUNDLE" "$work/$BUNDLE"
download "$base/$BUNDLE.sigstore.json" "$work/$BUNDLE.sigstore.json"

say "→ verify its signature."
# Cosign fetches the Sigstore trust root, so it needs the network and a
# writable cache; the container gets a tmpfs for it and nothing else.
if command -v cosign > /dev/null 2>&1 && cosign version 2> /dev/null | grep -Eq 'GitVersion: +v[3-9]'; then
  cosign verify-blob --bundle "$work/$BUNDLE.sigstore.json" \
    --certificate-identity "$SIGNER" --certificate-oidc-issuer "$ISSUER" "$work/$BUNDLE" > "$work/verify.log" 2>&1 \
    || { cat "$work/verify.log" >&2; fail "the release bundle signature could not be verified against the minddy release workflow. Nothing was installed."; }
else
  docker run --rm --network bridge --read-only --user 0:0 --tmpfs /tmp --env HOME=/tmp --env TUF_ROOT=/tmp/sigstore \
    --cap-drop ALL --security-opt no-new-privileges:true \
    --volume "$work:/work:ro" "$COSIGN_IMAGE" verify-blob --bundle "/work/$BUNDLE.sigstore.json" \
    --certificate-identity "$SIGNER" --certificate-oidc-issuer "$ISSUER" "/work/$BUNDLE" > "$work/verify.log" 2>&1 \
    || { cat "$work/verify.log" >&2; fail "the release bundle signature could not be verified against the minddy release workflow. Nothing was installed."; }
fi
say "✓ signed by the minddy release workflow"

mkdir -p "$work/unpacked"
tar -xzf "$work/$BUNDLE" -C "$work/unpacked"
tag=$(sed -n 's/^MINDDY_RELEASE=//p' "$work/unpacked/minddy/release.env" | head -n 1)
case $tag in
  [0-9]*.[0-9]*.[0-9]*) ;;
  *) fail "the bundle does not name its release." ;;
esac
# An installed server keeps its release: installing again does not update it.
# Moving to another release backs up, migrates the database and can go back,
# which minddyctl update does. --update hands the server to the update of the
# downloaded release, whose files are placed without switching to them.
running=""
if [ -f "$CONFIG_DIR/minddyctl.conf" ] && [ -f "$PREFIX/current/release.env" ]; then
  running=$(sed -n 's/^MINDDY_RELEASE=//p' "$PREFIX/current/release.env" | head -n 1)
fi
if [ "$action" = update ]; then
  [ -n "$running" ] || fail "minddy is not installed on this server: run the installer without --update. Nothing was changed."
  if [ "$running" = "$tag" ]; then
    say "✓ minddy v$tag is already installed."
    exit 0
  fi
elif [ -n "$running" ] && [ "$running" != "$tag" ]; then
  # minddyctl install writes the passphrase after its last risky step, and the
  # update command of 0.60.0 cannot run without it.
  if [ ! -s "$CONFIG_DIR/backup.passphrase" ]; then
    fail "minddy v$running is installed on this server without a backup passphrase: its installation may have stopped before the end. To move to v$tag and finish it, run this installer again with --update. Nothing was changed."
  fi
  fail "minddy v$running is installed on this server. To move to v$tag, run sudo minddyctl update. If minddyctl has no update command, run this installer again with --update. Nothing was changed."
fi
target="$PREFIX/releases/v$tag"
if [ -d "$target" ]; then
  say "→ release v$tag is already in $target."
else
  install -d -m 0755 "$PREFIX/releases"
  mv "$work/unpacked/minddy" "$target"
  chmod -R go-w "$target"
fi
ctl="$PREFIX/current/minddyctl"
if [ "$action" = update ]; then
  ctl="$target/minddyctl"
  set -- --to "$tag" "$@"
else
  ln -sfn "releases/v$tag" "$PREFIX/current"
  ln -sfn "$PREFIX/current/minddyctl" "$BIN_DIR/minddyctl"
  say "✓ minddy v$tag in $target"
  say ""
fi
rm -rf "$work"
trap - EXIT INT TERM

# The questions need the terminal even when this script comes from a pipe.
if [ ! -t 0 ] && has_terminal; then
  exec "$ctl" "$action" "$@" < "$TTY"
fi
exec "$ctl" "$action" "$@"
