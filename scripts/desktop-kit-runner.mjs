/**
 * MIN-1147 — the entry point the desktop app starts as an Electron utility
 * process to run one kit command against an instance folder.
 *
 * The app's executable cannot run as a plain Node (its `runAsNode` fuse is
 * off), so the bootstrap runs here instead of through `node`. The command and
 * its arguments come in the environment the app sets, never from a file of
 * the instance folder; the folder itself is `MINDDY_SELF_HOST_ROOT`.
 */

const COMMANDS = {
  bootstrap: async () => (await import("./bootstrap-supabase.mjs")).main,
  "stack-start": async () => (await import("./bootstrap-supabase.mjs")).startStack,
};

async function run() {
  const command = process.env.MINDDY_KIT_COMMAND ?? "";
  const load = Object.hasOwn(COMMANDS, command) ? COMMANDS[command] : null;
  if (!load) throw new Error(`Unknown kit command: ${command || "(none)"}.`);
  const args = JSON.parse(process.env.MINDDY_KIT_ARGS ?? "[]");
  if (!Array.isArray(args) || !args.every((arg) => typeof arg === "string")) {
    throw new Error("MINDDY_KIT_ARGS must be a JSON array of strings.");
  }
  const entry = await load();
  await entry(args);
}

run().then(
  () => process.exit(0),
  (error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  },
);
