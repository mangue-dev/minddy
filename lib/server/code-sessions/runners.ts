import "server-only";

import { createHash, randomBytes, randomInt, randomUUID } from "node:crypto";

import type { CodeMachineIcon, CodeMachinePlatform } from "@/lib/code-agent/remote";
import {
  RUNNER_PAIRING_ALPHABET, RUNNER_PAIRING_LENGTH, RUNNER_PAIRING_TTL_MS, RUNNER_TOKEN_PATTERN, RUNNER_TOKEN_PREFIX,
  normalizePairingCode, type RunnerPairing, type RunnerPairingCode,
} from "@/lib/code-agent/runner-protocol";
import { authDisplayName } from "@/lib/display-name";
import { getServiceClient } from "@/lib/supabase-service";
import { decodeCodeMachineName, encodeCodeMachineName } from "./code-session-content";

/**
 * Pairing runners and checking their machine tokens (MIN-1212), on the
 * service client.
 *
 * A signed-in person makes a pairing code in minddy; the runner exchanges it,
 * once and within 15 minutes, for a machine token. Codes and tokens are kept
 * as SHA-256 digests only. A token names one machine of one account and is
 * valid until that machine is removed or the runner signs out.
 */

const service = () => getServiceClient();

const digest = (value: string) => createHash("sha256").update(value).digest("hex");

/** Time between two `last_used_at` writes of one token: a heartbeat every minute need not write each time. */
const LAST_USED_STEP_MS = 10 * 60_000;

function pairingCode(): string {
  let code = "";
  for (let index = 0; index < RUNNER_PAIRING_LENGTH; index += 1) {
    code += RUNNER_PAIRING_ALPHABET[randomInt(RUNNER_PAIRING_ALPHABET.length)];
  }
  return code;
}

/** Ends the pairing codes of an account that no machine used yet. */
export async function expireRunnerPairings(userId: string): Promise<void> {
  const now = new Date().toISOString();
  const { error } = await service().from("code_runner_pairings").update({ expires_at: now })
    .eq("user_id", userId).is("consumed_at", null).gt("expires_at", now);
  if (error) throw new Error("Unable to expire the pairing codes");
}

/**
 * Makes a pairing code for the caller. The machine it will create gets its
 * id now, so the page can watch it come online, and the name and icon chosen
 * before the code was made. Only the last code made works: the ones before
 * it that no machine used yet expire (MIN-1275).
 */
export async function createRunnerPairing(userId: string, input: { name: string | null; icon: CodeMachineIcon | null }):
  Promise<RunnerPairingCode> {
  const code = pairingCode();
  const id = randomUUID();
  const deviceId = randomUUID();
  const expiresAt = new Date(Date.now() + RUNNER_PAIRING_TTL_MS).toISOString();
  await expireRunnerPairings(userId);
  const { error } = await service().from("code_runner_pairings").insert({
    id,
    user_id: userId,
    code_hash: digest(code),
    device_id: deviceId,
    name: await encodeCodeMachineName("code_runner_pairings", id, userId, input.name),
    icon: input.icon,
    expires_at: expiresAt,
  });
  if (error) throw new Error("Unable to create the pairing code");
  return { code, expiresAt, deviceId };
}

interface PairingRow {
  id: string;
  user_id: string;
  device_id: string;
  name: string | null;
  icon: string | null;
}

/**
 * Exchanges a pairing code for a machine token, once. The code is consumed by
 * a conditional write, so two runners racing with the same code cannot both
 * win. Null when the code is unknown, used or expired.
 */
export async function exchangeRunnerPairing(input: { code: string; platform: CodeMachinePlatform; version: string }):
  Promise<RunnerPairing | null> {
  const code = normalizePairingCode(input.code);
  if (!code) return null;
  const client = service();
  const now = new Date().toISOString();
  const { data, error } = await client.from("code_runner_pairings")
    .update({ consumed_at: now })
    .eq("code_hash", digest(code)).is("consumed_at", null).gt("expires_at", now)
    .select("id, user_id, device_id, name, icon");
  if (error) throw new Error("Unable to read the pairing code");
  const pairing = (data as PairingRow[] | null)?.[0];
  if (!pairing) return null;

  let name: string | null = null;
  try {
    name = await decodeCodeMachineName("code_runner_pairings", pairing.id, pairing.user_id, pairing.name, pairing.user_id);
  } catch {
    // The machine takes its default name.
  }
  const { error: deviceError } = await client.from("code_devices").upsert({
    id: pairing.device_id,
    user_id: pairing.user_id,
    kind: "runner",
    platform: input.platform,
    version: input.version,
    name: await encodeCodeMachineName("code_devices", pairing.device_id, pairing.user_id, name),
    icon: pairing.icon,
    clis: [],
    seen_at: now,
    // Paired, not yet running: its service starts next and says it is online.
    offline_at: now,
  }, { onConflict: "user_id,id" });
  if (deviceError) throw new Error("Unable to create the machine");

  const token = `${RUNNER_TOKEN_PREFIX}${randomBytes(32).toString("base64url")}`;
  const { error: tokenError } = await client.from("code_runner_credentials").insert({
    user_id: pairing.user_id,
    device_id: pairing.device_id,
    token_hash: digest(token),
  });
  if (tokenError) throw new Error("Unable to store the machine token");
  const account = await accountLabel(pairing.user_id);
  return { token, deviceId: pairing.device_id, ...(account ? { account } : {}) };
}

/**
 * The account a machine was just paired with, as its owner knows it. A code
 * someone else handed over pairs the machine with their account: the person
 * at the machine sees whose it is.
 */
async function accountLabel(userId: string): Promise<string | null> {
  const { data } = await service().auth.admin.getUserById(userId).catch(() => ({ data: null }));
  const user = data?.user;
  if (!user) return null;
  const name = authDisplayName(user.user_metadata, user.email, "");
  return (user.email ? name ? `${name} (${user.email})` : user.email : name) || null;
}

/** Whether an administrator suspended the account. An answer Auth could not give is not a refusal. */
async function suspended(userId: string): Promise<boolean | null> {
  const { data, error } = await service().auth.admin.getUserById(userId).catch(() => ({ data: null, error: true }));
  if (error || !data?.user) return null;
  return Date.parse(data.user.banned_until ?? "") > Date.now();
}

/** Whether one of the caller's pairing codes made its machine yet. */
export async function readRunnerPairing(userId: string, deviceId: string):
  Promise<{ status: "pending" | "paired" | "expired" } | null> {
  const { data, error } = await service().from("code_runner_pairings")
    .select("consumed_at, expires_at").eq("user_id", userId).eq("device_id", deviceId).maybeSingle();
  if (error) throw new Error("Unable to read the pairing code");
  if (!data) return null;
  const row = data as { consumed_at: string | null; expires_at: string };
  if (row.consumed_at) return { status: "paired" };
  return { status: Date.parse(row.expires_at) > Date.now() ? "pending" : "expired" };
}

export interface RunnerIdentity {
  userId: string;
  deviceId: string;
}

/**
 * The machine a token names, while it is not revoked. Every few minutes,
 * records its use and checks that the account is not suspended: while it is,
 * the use is not recorded, so every request checks again and is refused.
 */
export async function verifyRunnerToken(token: string): Promise<RunnerIdentity | null> {
  if (!RUNNER_TOKEN_PATTERN.test(token)) return null;
  const client = service();
  const { data, error } = await client.from("code_runner_credentials")
    .select("id, user_id, device_id, last_used_at")
    .eq("token_hash", digest(token)).is("revoked_at", null).maybeSingle();
  if (error) throw new Error("Unable to read the machine token");
  if (!data) return null;
  const row = data as { id: string; user_id: string; device_id: string; last_used_at: string | null };
  const last = row.last_used_at ? Date.parse(row.last_used_at) : 0;
  if (Date.now() - last > LAST_USED_STEP_MS) {
    const banned = await suspended(row.user_id);
    if (banned) return null;
    if (banned === false) await client.from("code_runner_credentials").update({ last_used_at: new Date().toISOString() }).eq("id", row.id);
  }
  return { userId: row.user_id, deviceId: row.device_id };
}

/** How many runners hold a machine token of the account. */
export async function countRunners(userId: string): Promise<number> {
  const { data, error } = await service().from("code_runner_credentials").select("device_id")
    .eq("user_id", userId).is("revoked_at", null);
  if (error) throw new Error("Unable to count the account's runners");
  return new Set((data as Array<{ device_id: string }>).map((row) => row.device_id)).size;
}

/**
 * Cuts every runner of an account at once and removes it from the list, as
 * `removeCodeDevice` does for one (MIN-1282). The access its CLIs hold is an
 * OAuth grant: the caller revokes those too. Desktop installations stay
 * listed: they act with their owner's session, not with a machine token.
 */
export async function removeAllRunners(userId: string): Promise<void> {
  const client = service();
  // A code not used yet would bring a machine back.
  await expireRunnerPairings(userId);
  const { error: revokeError } = await client.from("code_runner_credentials")
    .update({ revoked_at: new Date().toISOString() }).eq("user_id", userId).is("revoked_at", null);
  if (revokeError) throw new Error("Unable to revoke the machine tokens");
  const { error } = await client.from("code_devices").delete().eq("user_id", userId).eq("kind", "runner");
  if (error) throw new Error("Unable to remove the runners");
}

/** Drops pairing codes past their time, used or not: a code is worth nothing after it. */
export async function pruneRunnerPairings(): Promise<void> {
  await service().from("code_runner_pairings").delete().lt("expires_at", new Date(Date.now() - 24 * 3600_000).toISOString());
}
