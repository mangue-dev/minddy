import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import {
  LOCAL_INSTALL_STAGES,
  LOCAL_PREREQUISITES,
  LOCAL_PREREQUISITE_INFO,
  dockerPrerequisite,
  evaluatePrerequisite,
  installMessage,
  withAdminEmail,
  withConfigOverrides,
  withLocalOwnerAdmin,
  type InstallMessage,
  type LocalInstallProgress,
  type LocalInstallStep,
  type LocalPrerequisiteId,
  type LocalPrerequisiteResult,
} from "@/lib/desktop/local-installer";
import { writeFileAtomic } from "@/lib/code-agent/engine/atomic-file";
import { LOCAL_ACCOUNT_EMAIL } from "@/lib/desktop/local-account";
import { databaseContainer, databaseVolume, type LocalInstanceState } from "@/lib/desktop/local-instance";
import { DOCKER_ENGINE_MINIMUM } from "@/lib/desktop/local-docker";
import { toolchainPlan, toolchainSteps, type ToolchainAction } from "@/lib/desktop/local-toolchain";
import { BackendFailure, SERVER_RELEASE, dockerCliBackend } from "./local-backend";
import { ensureLocalAccount } from "./local-account";
import { writeLocalEncryption } from "./local-encryption";
import {
  DEFAULT_INSTANCE_ID,
  RUNTIME_LOG,
  appendLog,
  createInstance,
  instanceDir,
  instanceEnvFile,
  readInstance,
  rememberedProjects,
  restoreKeys,
  verifiedKit,
} from "./local-instance-store";
import { localRuntimeOpened, markManaged, startLocalRuntime, stopLocalRuntime, writeLocalRuntimeInstance } from "./local-runtime";
import { prepareLocalStackSecrets } from "./local-stack-secrets";
import { InstallFailure, dockerStatus, installToolchain, runTool } from "./local-toolchain";

/**
 * MIN-1147 — installs the instance the app manages: the Supabase CLI and
 * Docker when they are missing, the published server image, then a Supabase
 * stack and the server, started and signed in. Nothing to choose: the
 * instance lives in the app's data folder.
 */

/** The release the app installs, as the server-choice page names it. */
export const LOCAL_INSTALL_RELEASE = SERVER_RELEASE;

let current: { controller: AbortController; step: LocalInstallStep | null } | null = null;

/**
 * Probes the tools of the local instance, in parallel. Docker is read with
 * what the computer says of Docker Desktop (`dockerStatus`): installed but
 * silent is never "missing".
 */
export async function checkLocalPrerequisites(): Promise<LocalPrerequisiteResult[]> {
  return Promise.all(
    LOCAL_PREREQUISITES.map(async (id) => {
      if (id === "docker") return dockerPrerequisite(await dockerStatus());
      const probe = await runTool(LOCAL_PREREQUISITE_INFO[id].probe, { timeoutMs: 15_000 });
      return evaluatePrerequisite(id, probe);
    }),
  );
}

/** Whether an installation runs, so a reloaded page shows its progress. */
export function localInstallRunning(): boolean {
  return current !== null;
}

export function cancelLocalInstall(): void {
  if (!current) return;
  current.controller.abort();
  if (current.step === "server-start") void stopLocalRuntime();
}

/**
 * The instance to install into. One that exists is installed again in place,
 * keeping its project and so its data. Otherwise a project the app remembers
 * keys for, whose database volume Docker still has, is taken up again: an
 * uninstall that kept the data, then a reinstall, finds it with its keys.
 */
async function instanceToInstall(): Promise<LocalInstanceState> {
  const existing = readInstance(DEFAULT_INSTANCE_ID);
  if (existing) return existing;
  for (const projectId of rememberedProjects()) {
    const volume = await runTool(["docker", "volume", "inspect", databaseVolume(projectId)], { timeoutMs: 15_000 });
    if (volume.ok) return createInstance({ projectId });
  }
  return createInstance();
}

/** Calls `onReady` once the database container exists: the Supabase CLI has all its images by then. */
function watchDatabaseContainer(state: LocalInstanceState, signal: AbortSignal, onReady: () => void): () => void {
  let stopped = false;
  void (async () => {
    while (!stopped && !signal.aborted) {
      await new Promise((resolve) => setTimeout(resolve, 3_000));
      if (stopped || signal.aborted) return;
      const found = await runTool(["docker", "container", "inspect", "--format", "{{.Id}}", databaseContainer(state.projectId)], { timeoutMs: 15_000 });
      if (found.ok && !stopped) return onReady();
    }
  })();
  return () => { stopped = true; };
}

/**
 * Runs the installation and reports each step. Resolves with the instance's
 * folder, or an error the window shows as is. The caller owns what follows a
 * success: switching the window to the instance.
 */
export async function runLocalInstall(
  report: (progress: LocalInstallProgress) => void,
  options: { passwordPrompt?: string } = {},
): Promise<{ root?: string; error?: InstallMessage }> {
  if (current) return { error: installMessage("installBusy") };
  const attempt = { controller: new AbortController(), step: null as LocalInstallStep | null };
  current = attempt;
  const { signal } = attempt.controller;
  const begin = (step: LocalInstallStep) => {
    attempt.step = step;
    report({ step, state: "running" });
  };
  const done = () => {
    if (attempt.step) report({ step: attempt.step, state: "done" });
  };
  const install = (actions: ToolchainAction[]) =>
    installToolchain(
      actions,
      signal,
      (progress) => {
        attempt.step = progress.step;
        report(progress);
      },
      options,
    );
  // A command's lines stay in the instance's logs (`runKit` writes the kit's
  // to `backend.log`): the page shows catalog messages only (MIN-1162).
  const quiet = () => {};
  const canceled = () => {
    if (signal.aborted) throw new InstallFailure(installMessage("installCanceled"));
  };

  try {
    try {
      verifiedKit();
    } catch {
      throw new InstallFailure(installMessage("kitInvalid"));
    }
    // Docker first, then a second look, so one that installed but still does
    // not answer stops here with its name. The Supabase CLI comes with the
    // database it prepares.
    const plan = toolchainPlan(await checkLocalPrerequisites());
    for (const action of plan) {
      for (const step of toolchainSteps(action, process.platform)) report({ step, state: "pending" });
    }
    const docker = plan.filter((action) => action !== "supabase");
    const checkTool = async (id: LocalPrerequisiteId) => {
      const missing = (await checkLocalPrerequisites()).find((result) => result.id === id && result.state !== "ready");
      // A Docker that was only stopped can turn out too old once it answers:
      // updating it restarts it, which the page asks about first.
      if (missing?.id === "docker" && missing.state === "outdated" && !plan.includes("docker-upgrade")) {
        throw new InstallFailure(
          installMessage("dockerOutdatedVersion", { version: missing.version ?? "?", minimum: DOCKER_ENGINE_MINIMUM }),
        );
      }
      if (missing) {
        throw new InstallFailure(installMessage("toolStillMissing", { tool: LOCAL_PREREQUISITE_INFO[missing.id].name }));
      }
    };
    if (docker.length > 0) {
      await install(docker);
      await checkTool("docker");
    }
    canceled();

    begin("server-download");
    // A local instance the app already runs holds the ports and the images.
    await stopLocalRuntime();
    const state = await instanceToInstall();
    const root = instanceDir(state.id);
    markManaged(root);
    await dockerCliBackend.install(state, signal, quiet, (transfer) =>
      report({ step: "server-download", state: "running", ...(transfer ? { transfer } : {}) }),
    );
    canceled();
    done();

    if (plan.includes("supabase")) {
      await install(["supabase"]);
      await checkTool("supabase");
    }
    begin("database-download");
    // Keys first: a project taken up again opens its data with its own.
    await restoreKeys(state);
    const envFile = instanceEnvFile(state);
    const env = existsSync(envFile) ? readFileSync(envFile, "utf8") : "";
    writeFileAtomic(envFile, withLocalOwnerAdmin(withConfigOverrides(withAdminEmail(env, LOCAL_ACCOUNT_EMAIL))));
    // Encryption on, written rather than left to the bootstrap's default
    // (MIN-1141); its own Supabase keys and a loopback-only stack (MIN-1142).
    await writeLocalEncryption(root);
    await prepareLocalStackSecrets(root, { notify: false });
    const downloaded = () => {
      if (attempt.step !== "database-download") return;
      done();
      begin("database-configure");
    };
    const stopWatching = watchDatabaseContainer(state, signal, downloaded);
    try {
      await dockerCliBackend.migrate(state, signal, quiet);
    } finally {
      stopWatching();
    }
    canceled();
    downloaded();
    done();

    begin("server-start");
    writeLocalRuntimeInstance(state.id);
    // Installing again over an older instance is the consent to update it, and
    // the installation screen could not show the question (MIN-1368).
    await startLocalRuntime(root, { update: true });
    canceled();
    done();

    // The owner the app signs in with: no email, no password to type.
    begin("account");
    await ensureLocalAccount(root);
    canceled();
    done();
    return { root };
  } catch (error) {
    const detail: InstallMessage =
      error instanceof InstallFailure || error instanceof BackendFailure
        ? error.detail
        : signal.aborted
          ? installMessage("installCanceled")
          : error instanceof Error
            ? { text: error.message }
            : installMessage("localStartFailed");
    const failed = attempt.step ?? LOCAL_INSTALL_STAGES[0].steps[0];
    // What the page will not show, for the log it links to.
    appendLog(
      { id: DEFAULT_INSTANCE_ID },
      RUNTIME_LOG,
      `[${new Date().toISOString()}] install failed at ${failed}: ${error instanceof Error ? error.message : String(error)}`,
    );
    // The server may run while its account could not be made: the window does
    // not go to it, so its opening is over.
    localRuntimeOpened();
    report({ step: failed, state: "failed", detail });
    return { error: detail };
  } finally {
    if (current === attempt) current = null;
  }
}

/** The instance folder a reinstall would use, for the page's summary. */
export function localInstanceFolder(): string {
  return path.dirname(instanceDir(DEFAULT_INSTANCE_ID));
}
