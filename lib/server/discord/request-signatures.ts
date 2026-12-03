import "server-only";

import crypto from "node:crypto";
import { hasStrongSecret, requireSecret } from "@/lib/server/env-secrets";

/**
 * The two proofs a Discord request carries before minddy reads it (MIN-948).
 *
 * - An interaction comes from Discord, signed with the application's Ed25519
 *   key over `timestamp + raw body`. Discord sends invalid signatures on
 *   purpose and removes an endpoint that accepts them.
 * - A mention comes from the Gateway listener, a separate process of the
 *   same instance, signed with HMAC-SHA256 over `timestamp.raw body` and the
 *   shared `DISCORD_GATEWAY_SECRET`.
 *
 * Both are checked on the raw body, before any JSON parsing.
 */

/** DER prefix of an Ed25519 public key (RFC 8410), before its 32 raw bytes. */
const ED25519_SPKI_PREFIX = Buffer.from("302a300506032b6570032100", "hex");
const HEX_64 = /^[0-9a-f]{64}$/i;
const HEX_128 = /^[0-9a-f]{128}$/i;

/** How old a listener request may be: its clock and ours, plus the trip. */
const GATEWAY_MAX_AGE_MS = 5 * 60 * 1000;

export function verifyDiscordInteractionSignature(params: {
  rawBody: string;
  signature: string | null;
  timestamp: string | null;
  publicKey?: string | null;
}): boolean {
  const publicKey = (params.publicKey ?? process.env.DISCORD_PUBLIC_KEY ?? "").trim();
  if (!HEX_64.test(publicKey)) return false;
  if (!params.timestamp || !params.signature || !HEX_128.test(params.signature)) {
    return false;
  }
  try {
    const key = crypto.createPublicKey({
      key: Buffer.concat([ED25519_SPKI_PREFIX, Buffer.from(publicKey, "hex")]),
      format: "der",
      type: "spki",
    });
    return crypto.verify(
      null,
      Buffer.from(params.timestamp + params.rawBody),
      key,
      Buffer.from(params.signature, "hex"),
    );
  } catch {
    return false;
  }
}

export function isDiscordGatewayConfigured(): boolean {
  return hasStrongSecret("DISCORD_GATEWAY_SECRET");
}

export function verifyDiscordGatewaySignature(params: {
  rawBody: string;
  signature: string | null;
  timestamp: string | null;
  now?: number;
}): boolean {
  if (!isDiscordGatewayConfigured()) return false;
  const sentAt = Number(params.timestamp);
  if (!params.timestamp || !Number.isFinite(sentAt)) return false;
  if (Math.abs((params.now ?? Date.now()) - sentAt) > GATEWAY_MAX_AGE_MS) return false;
  const expected = Buffer.from(
    crypto
      .createHmac("sha256", requireSecret("DISCORD_GATEWAY_SECRET"))
      .update(`${params.timestamp}.${params.rawBody}`)
      .digest("hex"),
  );
  const provided = Buffer.from(params.signature ?? "");
  return provided.length === expected.length && crypto.timingSafeEqual(provided, expected);
}
