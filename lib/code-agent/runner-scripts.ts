/**
 * The scripts that install the runner (MIN-1212), served by the instance
 * itself so that a self-hosted minddy installs runners that pair with it:
 * `GET /runner/install.sh` for macOS and Linux, `GET /runner/install.ps1`
 * for Windows PowerShell. Each one:
 *
 * 1. finds Node 24 or later. The shell script downloads the latest Node 24
 *    from nodejs.org into the runner's folder when it is missing, checked
 *    against its published SHA-256; the PowerShell one asks for it to be
 *    installed, since Microsoft Defender blocks a script that downloads and
 *    unpacks a program (VirTool:PowerShell/MaleficAms);
 * 2. installs `minddy-runner` at the instance's own version into a prefix of
 *    its own (no administrator rights);
 * 3. pairs it with the code its owner pasted, and installs its service;
 * 4. lists the CLIs it found and how to sign in to the others.
 *
 * Nothing here is secret: the pairing code comes on the command line, valid
 * once and for 15 minutes.
 */

const NODE_DIST = "https://nodejs.org/dist/latest-v24.x";

function shellString(value: string): string {
  return `'${value.replace(/'/g, `'"'"'`)}'`;
}

function powershellString(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

export function runnerInstallShell({ origin, version }: { origin: string; version: string }): string {
  return `#!/bin/sh
# Installs the minddy runner on this machine and pairs it with ${origin}.
# Usage: curl -fsSL ${origin}/runner/install.sh | sh -s -- --pair ABCD-2345
set -eu

SERVER=${shellString(origin)}
VERSION=${shellString(version)}
NODE_DIST=${shellString(NODE_DIST)}
PREFIX="\${XDG_DATA_HOME:-$HOME/.local/share}/minddy-runner"
PAIR=""

while [ "$#" -gt 0 ]; do
  case "$1" in
    --pair) PAIR="\${2:-}"; shift 2 ;;
    --pair=*) PAIR="\${1#*=}"; shift ;;
    *) echo "Unknown option: $1" >&2; exit 64 ;;
  esac
done
if [ -z "$PAIR" ]; then
  echo "Give the pairing code minddy shows: sh -s -- --pair ABCD-2345" >&2
  exit 64
fi

need() {
  command -v "$1" >/dev/null 2>&1 || { echo "minddy-runner needs $1. Install it, then run this command again." >&2; exit 1; }
}
need curl
need tar

node_ok() {
  [ -x "$1" ] || return 1
  major=$("$1" -p 'process.versions.node.split(".")[0]' 2>/dev/null) || return 1
  [ "$major" -ge 24 ] 2>/dev/null
}

NODE=""
if command -v node >/dev/null 2>&1 && node_ok "$(command -v node)"; then
  NODE=$(command -v node)
elif node_ok "$PREFIX/node/bin/node"; then
  NODE="$PREFIX/node/bin/node"
else
  case "$(uname -s)" in
    Linux) os=linux ;;
    Darwin) os=darwin ;;
    *) echo "This system is not supported: $(uname -s)." >&2; exit 1 ;;
  esac
  case "$(uname -m)" in
    x86_64|amd64) arch=x64 ;;
    arm64|aarch64) arch=arm64 ;;
    *) echo "This processor is not supported: $(uname -m)." >&2; exit 1 ;;
  esac
  echo "Downloading Node.js 24 into $PREFIX/node…"
  work=$(mktemp -d)
  trap 'rm -rf "$work"' EXIT
  curl -fsSL "$NODE_DIST/SHASUMS256.txt" -o "$work/SHASUMS256.txt"
  line=$(grep -E " node-v24\\.[0-9]+\\.[0-9]+-$os-$arch\\.tar\\.gz$" "$work/SHASUMS256.txt" | head -n 1)
  name=\${line##* }
  sum=\${line%% *}
  if [ -z "$name" ]; then echo "No Node.js 24 build for $os-$arch." >&2; exit 1; fi
  curl -fsSL "$NODE_DIST/$name" -o "$work/$name"
  if command -v sha256sum >/dev/null 2>&1; then
    actual=$(sha256sum "$work/$name" | cut -d ' ' -f 1)
  else
    actual=$(shasum -a 256 "$work/$name" | cut -d ' ' -f 1)
  fi
  if [ "$actual" != "$sum" ]; then echo "The Node.js download does not match its checksum." >&2; exit 1; fi
  mkdir -p "$PREFIX"
  tar -xzf "$work/$name" -C "$work"
  rm -rf "$PREFIX/node"
  mv "$work/\${name%.tar.gz}" "$PREFIX/node"
  NODE="$PREFIX/node/bin/node"
fi

NODE_BIN=$(dirname "$NODE")
PATH="$NODE_BIN:$PATH"
export PATH

echo "Installing minddy-runner $VERSION…"
"$NODE_BIN/npm" install --global --prefix "$PREFIX" --no-fund --no-audit "minddy-runner@$VERSION"
RUNNER="$PREFIX/bin/minddy-runner"

"$RUNNER" pair "$PAIR" --server "$SERVER"
"$RUNNER" service install

echo
echo "Done. To run minddy-runner yourself, add $PREFIX/bin to your PATH."
`;
}

export function runnerInstallPowerShell({ origin, version }: { origin: string; version: string }): string {
  return `# Installs the minddy runner on this PC and pairs it with ${origin}. No administrator rights needed.
# Usage: & ([scriptblock]::Create((irm ${origin}/runner/install.ps1))) -Pair ABCD-2345
param(
  [Parameter(Mandatory = $true)][string]$Pair
)
$ErrorActionPreference = 'Stop'

$Server = ${powershellString(origin)}
$Version = ${powershellString(version)}
$Prefix = Join-Path $env:LOCALAPPDATA 'minddy-runner'

# Node.js is not downloaded here: Microsoft Defender blocks scripts that
# download and unpack programs, so it is installed the usual way.
$Node = $null
$Found = Get-Command node -ErrorAction SilentlyContinue
if ($Found) {
  $Major = & $Found.Source -p "process.versions.node.split('.')[0]"
  if ([int]$Major -ge 24) { $Node = $Found.Source }
}
if (-not $Node) {
  Write-Host 'minddy-runner needs Node.js 24 or later. Install it from https://nodejs.org or with:'
  Write-Host '  winget install OpenJS.NodeJS.LTS'
  Write-Host 'then open a new PowerShell window and run this command again.'
  return
}

$NodeDir = Split-Path -Parent $Node
$env:Path = "$NodeDir;$env:Path"

Write-Host "Installing minddy-runner $Version..."
& (Join-Path $NodeDir 'npm.cmd') install --global --prefix $Prefix --no-fund --no-audit "minddy-runner@$Version"
if ($LASTEXITCODE -ne 0) { throw 'npm could not install minddy-runner.' }
$Runner = Join-Path $Prefix 'minddy-runner.cmd'

# return, not exit: the script runs in the person's own PowerShell window, which exit would close.
& $Runner pair $Pair --server $Server
if ($LASTEXITCODE -ne 0) { return }
& $Runner service install
if ($LASTEXITCODE -ne 0) { return }

Write-Host ''
Write-Host "Done. To run minddy-runner yourself, add $Prefix to your PATH."
`;
}
