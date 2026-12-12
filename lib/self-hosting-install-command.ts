/**
 * The one-command server installation (MIN-1144): the commands the install
 * wizard shows. The signer, issuer and Cosign image match
 * deploy/self-hosted/install.sh, which verifies the release bundle the same
 * way; lib/self-hosting-install-command.test.ts keeps them in step.
 */

/** Short address on the site; it redirects to the latest release's install.sh. */
export const INSTALL_SCRIPT_PATH = "/install.sh";
export const RELEASE_SIGNER = "https://github.com/mangue-dev/minddy/.github/workflows/release.yml@refs/heads/production";
export const RELEASE_SIGNER_ISSUER = "https://token.actions.githubusercontent.com";
export const COSIGN_IMAGE = "ghcr.io/sigstore/cosign/cosign:v3.1.6@sha256:7d08ec40d6f6fd9ced81a498c367ee6d4dd90d73218f58a791f78661bdbef769";

export interface InstallChoices {
  mode: "managed" | "full";
  appOrigin: string;
  adminEmail: string;
  /** Public access with Supabase on the server: the Supabase API hostname. */
  supabaseHost?: string;
  features?: readonly string[];
}

function installerArguments({ mode, appOrigin, adminEmail, supabaseHost, features = [] }: InstallChoices) {
  return [
    `--mode ${mode}`,
    `--app-url ${appOrigin}`,
    `--admin-email ${adminEmail}`,
    ...(mode === "full" && supabaseHost ? [`--supabase-host ${supabaseHost}`] : []),
    ...features.map((feature) => `--enable ${feature}`),
  ];
}

const continued = (lines: string[]) => lines.join(" \\\n  ");

/** Downloads the latest installer and runs it; the installer verifies the bundle. */
export function quickInstallCommand(siteUrl: string, choices: InstallChoices) {
  return continued([`curl -fsSL ${siteUrl}${INSTALL_SCRIPT_PATH} | sudo sh -s --`, ...installerArguments(choices)]);
}

/** Pins the release, checks the installer's own signature with Cosign in Docker, then runs it. */
export function verifiedInstallCommand(repositoryUrl: string, releaseTag: string, choices: InstallChoices) {
  const base = `${repositoryUrl}/releases/download/${releaseTag}`;
  return [
    `curl -fsSLO ${base}/install.sh`,
    `curl -fsSLO ${base}/install.sh.sigstore.json`,
    continued([
      `sudo docker run --rm --user "$(id -u):$(id -g)" --tmpfs /tmp --env HOME=/tmp -v "$PWD:/work:ro" ${COSIGN_IMAGE}`,
      "verify-blob --bundle /work/install.sh.sigstore.json",
      `--certificate-identity ${RELEASE_SIGNER}`,
      `--certificate-oidc-issuer ${RELEASE_SIGNER_ISSUER}`,
      "/work/install.sh",
    ]),
    continued([`sudo MINDDY_VERSION=${releaseTag} sh install.sh`, ...installerArguments(choices)]),
  ].join("\n");
}

export const DOCTOR_COMMAND = "sudo minddyctl doctor";
/** Applies an edited /etc/minddy/minddy.env: recreates the containers whose settings changed. */
export const APPLY_ENVIRONMENT_COMMAND = "sudo minddyctl up";
