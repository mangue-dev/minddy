import crypto from "node:crypto";

/**
 * Checks an HMAC-SHA256 webhook signature (`sha256=<hex>` of the raw body) in
 * constant time. GitHub sends it as `X-Hub-Signature-256`; relayed GitLab
 * deliveries carry the same format in `X-Minddy-Relay-Signature`. Returns
 * false, never an exception, on a missing or malformed header or any
 * discrepancy (fail closed).
 */
export function verifyHmacSha256Signature(
  rawBody: string,
  signatureHeader: string | null | undefined,
  secret: string,
): boolean {
  if (!signatureHeader) return false;
  const expected =
    "sha256=" + crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  try {
    const provided = Buffer.from(signatureHeader);
    const computed = Buffer.from(expected);
    if (provided.length !== computed.length) return false;
    return crypto.timingSafeEqual(provided, computed);
  } catch {
    return false;
  }
}
