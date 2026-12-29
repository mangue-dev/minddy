import { createDecipheriv, createECDH, createPublicKey, hkdfSync, randomBytes, verify } from "node:crypto";
import { Readable } from "node:stream";

import { generateVAPIDKeys } from "web-push";
import { afterEach, expect, it, vi } from "vitest";

/**
 * The neighboring suites mock `web-push`, so they cannot see an upgrade that
 * moves an export or changes the request it builds. This one keeps the real
 * library: only the network is replaced.
 */

const H = vi.hoisted(() => ({ lookup: vi.fn(), pinnedRequest: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("node:dns/promises", () => ({ lookup: H.lookup }));
vi.mock("@/lib/server/pinned-request", () => ({ pinnedRequest: H.pinnedRequest }));

const { configureWebPush } = await import("./vapid");
const { sendPinnedWebPushNotification } = await import("./web");

afterEach(() => vi.unstubAllEnvs());

/** Decrypts a single-record `aes128gcm` body as the browser does (RFC 8291). */
function decrypt(body: Buffer, browser: ReturnType<typeof createECDH>, auth: Buffer): string {
  const salt = body.subarray(0, 16);
  const senderKey = body.subarray(21, 21 + body[20]!);
  const record = body.subarray(21 + body[20]!);
  const info = Buffer.concat([Buffer.from("WebPush: info\0"), browser.getPublicKey(), senderKey]);
  const ikm = Buffer.from(hkdfSync("sha256", browser.computeSecret(senderKey), auth, info, 32));
  const key = Buffer.from(hkdfSync("sha256", ikm, salt, "Content-Encoding: aes128gcm\0", 16));
  const nonce = Buffer.from(hkdfSync("sha256", ikm, salt, "Content-Encoding: nonce\0", 12));
  const decipher = createDecipheriv("aes-128-gcm", key, nonce);
  decipher.setAuthTag(record.subarray(-16));
  const padded = Buffer.concat([decipher.update(record.subarray(0, -16)), decipher.final()]);
  return padded.subarray(0, padded.lastIndexOf(2)).toString("utf8");
}

it("signs for the push service's origin and encrypts for the browser", async () => {
  const vapid = generateVAPIDKeys();
  vi.stubEnv("MINDDY_PUBLIC_VAPID_PUBLIC_KEY", vapid.publicKey);
  vi.stubEnv("VAPID_PRIVATE_KEY", vapid.privateKey);
  vi.stubEnv("VAPID_SUBJECT", "mailto:push@example.test");
  H.lookup.mockResolvedValue([{ address: "93.184.216.34" }]);
  H.pinnedRequest.mockResolvedValue({
    status: 201,
    headers: new Headers(),
    stream: Readable.from([]),
    destroy: vi.fn(),
  });
  const browser = createECDH("prime256v1");
  browser.generateKeys();
  const auth = randomBytes(16);

  expect(configureWebPush()).toBe(true);
  const result = await sendPinnedWebPushNotification(
    {
      endpoint: "https://push.example:8443/subscription/1?token=a",
      keys: { p256dh: browser.getPublicKey("base64url"), auth: auth.toString("base64url") },
    },
    "Alice commented",
    { TTL: 60, urgency: "high" },
  );

  expect(result.statusCode).toBe(201);
  const call = H.pinnedRequest.mock.calls[0]!;
  const request = call.find((arg) => arg && typeof arg === "object" && "headers" in arg);
  const headers = new Headers(request.headers);
  expect(headers.get("content-encoding")).toBe("aes128gcm");
  expect(headers.get("ttl")).toBe("60");
  expect(headers.get("urgency")).toBe("high");

  const [, token, publicKey] = headers.get("authorization")!.match(/^vapid t=([^,]+), ?k=(.+)$/)!;
  expect(publicKey).toBe(vapid.publicKey);
  const [header, claims, signature] = token!.split(".");
  expect(JSON.parse(Buffer.from(claims!, "base64url").toString())).toMatchObject({
    aud: "https://push.example:8443",
    sub: "mailto:push@example.test",
  });
  const point = Buffer.from(vapid.publicKey, "base64url");
  const key = createPublicKey({
    format: "jwk",
    key: {
      kty: "EC",
      crv: "P-256",
      x: point.subarray(1, 33).toString("base64url"),
      y: point.subarray(33).toString("base64url"),
    },
  });
  expect(
    verify(
      "sha256",
      Buffer.from(`${header}.${claims}`),
      { key, dsaEncoding: "ieee-p1363" },
      Buffer.from(signature!, "base64url"),
    ),
  ).toBe(true);

  expect(decrypt(Buffer.from(request.body), browser, auth)).toBe("Alice commented");
});
