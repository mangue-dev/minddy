import crypto from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The proofs read before a Discord request is parsed (MIN-948): Discord's
 * Ed25519 signature on an interaction, the listener's HMAC on a mention.
 */

vi.mock("server-only", () => ({}));

const GATEWAY_SECRET = "test-discord-gateway-secret-32-chars";

const { verifyDiscordGatewaySignature, verifyDiscordInteractionSignature } =
  await import("./request-signatures");
const { signEvent } = await import("../../../deploy/self-hosted/discord-gateway.mjs");

const { publicKey, privateKey } = crypto.generateKeyPairSync("ed25519");
// The last 32 bytes of the DER encoding are the raw key Discord shows as hex.
const publicKeyHex = publicKey
  .export({ format: "der", type: "spki" })
  .subarray(-32)
  .toString("hex");
const sign = (timestamp: string, body: string) =>
  crypto.sign(null, Buffer.from(timestamp + body), privateKey).toString("hex");

beforeEach(() => {
  process.env.DISCORD_GATEWAY_SECRET = GATEWAY_SECRET;
});

describe("Discord interaction signature", () => {
  const body = JSON.stringify({ type: 1 });
  const timestamp = "1764760000";

  it("accepts a body Discord signed", () => {
    expect(
      verifyDiscordInteractionSignature({
        rawBody: body,
        signature: sign(timestamp, body),
        timestamp,
        publicKey: publicKeyHex,
      }),
    ).toBe(true);
  });

  it("refuses a body or a timestamp changed after signing", () => {
    const signature = sign(timestamp, body);
    expect(
      verifyDiscordInteractionSignature({
        rawBody: `${body} `,
        signature,
        timestamp,
        publicKey: publicKeyHex,
      }),
    ).toBe(false);
    expect(
      verifyDiscordInteractionSignature({
        rawBody: body,
        signature,
        timestamp: "1764760001",
        publicKey: publicKeyHex,
      }),
    ).toBe(false);
  });

  it("refuses a missing or malformed signature, and an instance without a key", () => {
    for (const signature of [null, "", "zz", "00".repeat(64)]) {
      expect(
        verifyDiscordInteractionSignature({
          rawBody: body,
          signature,
          timestamp,
          publicKey: publicKeyHex,
        }),
      ).toBe(false);
    }
    expect(
      verifyDiscordInteractionSignature({
        rawBody: body,
        signature: sign(timestamp, body),
        timestamp,
        publicKey: "",
      }),
    ).toBe(false);
  });
});

describe("Gateway listener signature", () => {
  const body = JSON.stringify({ message_id: "1" });

  it("accepts what the listener signs with the shared secret", () => {
    const now = Date.now();
    const headers = signEvent(body, GATEWAY_SECRET, now);
    expect(
      verifyDiscordGatewaySignature({
        rawBody: body,
        signature: headers["X-Minddy-Signature"],
        timestamp: headers["X-Minddy-Timestamp"],
        now,
      }),
    ).toBe(true);
  });

  it("refuses another secret, a changed body and an old request", () => {
    const now = Date.now();
    const other = signEvent(body, "another-secret-of-thirty-two-chars!!", now);
    expect(
      verifyDiscordGatewaySignature({
        rawBody: body,
        signature: other["X-Minddy-Signature"],
        timestamp: other["X-Minddy-Timestamp"],
        now,
      }),
    ).toBe(false);
    const good = signEvent(body, GATEWAY_SECRET, now);
    expect(
      verifyDiscordGatewaySignature({
        rawBody: `${body}x`,
        signature: good["X-Minddy-Signature"],
        timestamp: good["X-Minddy-Timestamp"],
        now,
      }),
    ).toBe(false);
    expect(
      verifyDiscordGatewaySignature({
        rawBody: body,
        signature: good["X-Minddy-Signature"],
        timestamp: good["X-Minddy-Timestamp"],
        now: now + 6 * 60 * 1000,
      }),
    ).toBe(false);
  });

  it("refuses everything while the instance has no listener secret", () => {
    const now = Date.now();
    const headers = signEvent(body, GATEWAY_SECRET, now);
    delete process.env.DISCORD_GATEWAY_SECRET;
    expect(
      verifyDiscordGatewaySignature({
        rawBody: body,
        signature: headers["X-Minddy-Signature"],
        timestamp: headers["X-Minddy-Timestamp"],
        now,
      }),
    ).toBe(false);
  });
});
