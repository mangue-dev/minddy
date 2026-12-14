import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { Notification } from "electron";

import { MANAGED_INSTALL_MARKER } from "@/lib/desktop/local-installer";
import {
  LOCAL_NETWORK_ID,
  NETWORK_ID_KEY,
  loopbackNetworkCreateArgs,
  withLocalSupabaseSecrets,
} from "@/scripts/local-supabase-secrets.mjs";
import { runTool } from "./local-toolchain";

/**
 * MIN-1142 — an instance the app installed gets its own Supabase keys and a
 * stack that answers this computer only, whatever release its folder holds.
 *
 * The bootstrap of a current release does all of it itself. A folder cloned
 * from an earlier release keeps that release's bootstrap, which starts the
 * stack with the Supabase CLI's public keys and on every network interface.
 * The CLI reads the keys and the network name from `.env.local`, so the app
 * writes them there, creates the network, and stops a stack still running
 * with the old keys so the launcher starts it again with the new ones. The
 * data stays in its Docker volumes.
 *
 * A folder the person installed themselves is theirs: its next bootstrap,
 * once they update it, does the same.
 */
export async function prepareLocalStackSecrets(root: string, { notify = true } = {}): Promise<void> {
  if (!existsSync(path.join(root, MANAGED_INSTALL_MARKER))) return;
  const envFile = path.join(root, ".env.local");
  if (!existsSync(envFile)) return;
  const before = readFileSync(envFile, "utf8");
  const update = withLocalSupabaseSecrets(before);
  if (update.rotated) {
    // `supabase start` keeps a running stack as it is. When it cannot be
    // stopped, the keys stay as they are until the next start: new keys over
    // a stack that still uses the old ones would lock the app out.
    const stopped = await runTool(["supabase", "stop"], { cwd: root, timeoutMs: 120_000 });
    if (!stopped.ok) {
      console.warn("[local-stack] the local Supabase stack could not be stopped; its keys are replaced at the next start.");
      return;
    }
  }
  if (update.text !== before) writeFileSync(envFile, update.text, { encoding: "utf8", mode: 0o600 });
  if (update.secrets[NETWORK_ID_KEY] === LOCAL_NETWORK_ID) await ensureLoopbackNetwork(root);
  if (update.rotated) {
    console.info("[local-stack] the local instance now has its own Supabase keys.");
    if (notify && Notification.isSupported()) {
      new Notification({
        title: "Your local instance has its own keys",
        body: "minddy replaced the shared Supabase keys of the instance on this computer. Accounts other than the app's own must sign in again.",
      }).show();
    }
  }
}

/**
 * Creates the network whose published ports default to this computer. Docker
 * Desktop ignores that default (MIN-1162): the bootstrap's `docker` wrapper
 * (its Docker API proxy on Windows, MIN-1174) gives each port 127.0.0.1
 * itself, and the network still covers an engine that honors it.
 */
async function ensureLoopbackNetwork(root: string): Promise<void> {
  const existing = await runTool(["docker", "network", "inspect", LOCAL_NETWORK_ID], { cwd: root, timeoutMs: 30_000 });
  if (existing.ok) return;
  const created = await runTool(["docker", ...loopbackNetworkCreateArgs()], { cwd: root, timeoutMs: 30_000 });
  if (!created.ok) console.warn("[local-stack] the loopback Docker network could not be created.");
}
