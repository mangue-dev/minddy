import { resolve } from "node:path";

/**
 * The folder the local bootstrap works in: the repository for a clone, or the
 * instance folder of the desktop app (MIN-1147), which ships these scripts
 * inside the app and points them at `userData/instances/<id>/` through
 * `MINDDY_SELF_HOST_ROOT`. `.env.local` and `supabase/` live there.
 */
export function selfHostRoot(scriptDir, env = process.env) {
  const override = env.MINDDY_SELF_HOST_ROOT?.trim();
  return override ? resolve(override) : resolve(scriptDir, "..");
}
