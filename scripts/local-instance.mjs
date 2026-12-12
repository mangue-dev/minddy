/**
 * MIN-858 — a named local instance beside the others.
 *
 * `pnpm self-host:local -- --instance <name>` runs a second minddy on this
 * computer without editing the repository: a test or staging copy next to the
 * everyday one, or a branch tried without touching its data. The instance
 * gets what the desktop app gives each of its own (MIN-1147):
 *
 * - a folder, `.minddy/instances/<name>/` in the clone (ignored by Git), that
 *   serves as the Supabase CLI's working directory and holds the instance's
 *   `.env.local`, its rendered `supabase/config.toml` and the migrations;
 * - its own Supabase project, `minddy-<name>`, which names its containers and
 *   volumes. The hyphen keeps it apart from a clone's own `minddy` stack and
 *   from the desktop app's `minddy_desktop_…` projects;
 * - its own ports, remembered in `instance.json` once chosen.
 *
 * Ports come in blocks of three (shadow, API, database), like the desktop
 * app's. The app fills blocks from 54320 upwards, so a named instance starts
 * its search in the upper blocks, at a place derived from its name, and keeps
 * the first block that is free.
 */
import { createHash } from "node:crypto";
import { resolve } from "node:path";

import { tomlValue, withProjectId, withTomlValue } from "./supabase-config-toml.mjs";

export { tomlValue, withProjectId, withTomlValue };

/** The repository's own Supabase ports (`supabase/config.toml`), block 0. */
export const DEFAULT_SUPABASE_PORTS = Object.freeze({ shadow: 54320, api: 54321, db: 54322 });
/** Every block is this many ports above the previous one. */
export const PORT_BLOCK_STEP = 100;
/** The first block a named instance may take: the ones below are the desktop app's first choices. */
export const FIRST_INSTANCE_BLOCK = 10;
/** One past the last block (59220): the desktop app tries the same fifty. */
export const PORT_BLOCK_LIMIT = 50;
/** The app port of the desktop instance and of an unnamed `self-host:local`. */
export const DEFAULT_APP_PORT = 6463;

const NAME_PATTERN = /^[a-z][a-z0-9-]{0,29}$/;

/** Checks an instance name and returns it, or throws with what a valid one looks like. */
export function instanceName(value) {
  if (typeof value !== "string" || !NAME_PATTERN.test(value) || value.endsWith("-")) {
    throw new Error(
      "--instance expects a name of 1 to 30 lowercase letters, digits or hyphens, starting with a letter (for example: test).",
    );
  }
  return value;
}

/** The Supabase project of a named instance: it names the containers and, above all, the volumes. */
export function instanceProjectId(name) {
  return `minddy-${instanceName(name)}`;
}

/** The folder of a named instance inside a clone. */
export function instanceDir(repoRoot, name) {
  return resolve(repoRoot, ".minddy", "instances", instanceName(name));
}

/** The Supabase ports of the `index`-th block. */
export function supabasePortBlock(index) {
  const shadow = DEFAULT_SUPABASE_PORTS.shadow + index * PORT_BLOCK_STEP;
  return { shadow, api: shadow + 1, db: shadow + 2 };
}

/** The block a name starts its search at, always the same for the same name. */
export function preferredBlock(name) {
  const span = PORT_BLOCK_LIMIT - FIRST_INSTANCE_BLOCK;
  return FIRST_INSTANCE_BLOCK + (createHash("sha256").update(instanceName(name)).digest().readUInt32BE(0) % span);
}

/**
 * The ports of a new instance: the first block, from the name's own, whose
 * three Supabase ports are free, with an app port of its own (6463 plus the
 * block's index) unless one was given. `isFree` probes one loopback port.
 * Null when every block is taken.
 */
export async function chooseInstancePorts(name, isFree, { appPort = null } = {}) {
  const span = PORT_BLOCK_LIMIT - FIRST_INSTANCE_BLOCK;
  const start = preferredBlock(name) - FIRST_INSTANCE_BLOCK;
  for (let step = 0; step < span; step += 1) {
    const index = FIRST_INSTANCE_BLOCK + ((start + step) % span);
    const block = supabasePortBlock(index);
    const app = appPort ?? DEFAULT_APP_PORT + index;
    let free = true;
    for (const port of appPort === null ? [block.api, block.db, block.shadow, app] : [block.api, block.db, block.shadow]) {
      if (!(await isFree(port))) {
        free = false;
        break;
      }
    }
    if (free) return { app, ...block };
  }
  return null;
}

function validPort(value) {
  return Number.isInteger(value) && value >= 1024 && value <= 65535;
}

/** Reads `instance.json`, or null when it is not one this module wrote for `name`. */
export function parseInstanceFile(text, name) {
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  if (!value || value.format !== 1 || value.name !== name || value.projectId !== instanceProjectId(name)) return null;
  const ports = value.ports ?? {};
  if (![ports.app, ports.api, ports.db, ports.shadow].every(validPort)) return null;
  return { format: 1, name, projectId: value.projectId, ports: { app: ports.app, api: ports.api, db: ports.db, shadow: ports.shadow } };
}

export function renderInstanceFile(state) {
  return `${JSON.stringify(state, null, 2)}\n`;
}

// ---------------------------------------------------------------------------
// supabase/config.toml
// ---------------------------------------------------------------------------

/**
 * The repository's `supabase/config.toml`, rendered for a named instance:
 * its project, its ports, and the address Auth sends people back to.
 */
export function renderInstanceConfig(template, state) {
  let text = withProjectId(template, state.projectId);
  text = withTomlValue(text, "api", "port", String(state.ports.api));
  text = withTomlValue(text, "db", "port", String(state.ports.db));
  text = withTomlValue(text, "db", "shadow_port", String(state.ports.shadow));
  text = withTomlValue(text, "auth", "site_url", JSON.stringify(`http://localhost:${state.ports.app}`));
  return text;
}
