import "server-only";

import { createHmac, hkdfSync, timingSafeEqual } from "node:crypto";

import { isValidDataRootKey } from "@/lib/server/encryption/root-key-crypto.mjs";
import { isProductEmailCategory, type ProductEmailCategory } from "@/lib/product-email-prefs";

/**
 * The token of a product email's unsubscribe link (MIN-1217): it names one
 * account and one email list, signed with a key derived from a server secret,
 * the same way as the page collaboration token.
 *
 * It does not expire. An unsubscribe link must keep working in an email read
 * months later, and all it can do is turn one list off for one account. It
 * opens nothing and reads nothing. Rotating the server secret retires every
 * link sent before; the page then points to the email settings instead.
 */

const FORMAT = "u1";

let cachedKey: { source: string; key: Buffer } | null = null;

function signingKey(): Buffer {
  const root = process.env.MINDDY_DATA_ROOT_KEY;
  const source = isValidDataRootKey(root) ? `root:${root}` : process.env.SUPABASE_SERVICE_ROLE_KEY
    ? `service:${process.env.SUPABASE_SERVICE_ROLE_KEY}` : "";
  if (!source) throw new Error("No server secret to sign unsubscribe links");
  if (cachedKey?.source === source) return cachedKey.key;
  const material = source.startsWith("root:")
    ? Buffer.from(source.slice(5), "hex") : Buffer.from(source.slice(8), "utf8");
  try {
    const key = Buffer.from(hkdfSync("sha256", material,
      Buffer.from("minddy:product-email-unsubscribe:v1"), Buffer.from("signing"), 32));
    cachedKey = { source, key };
    return key;
  } finally {
    material.fill(0);
  }
}

function sign(payload: string): string {
  return createHmac("sha256", signingKey()).update(`${FORMAT}.${payload}`).digest("base64url");
}

export interface UnsubscribeGrant {
  userId: string;
  category: ProductEmailCategory;
}

export function mintUnsubscribeToken(grant: UnsubscribeGrant): string {
  const payload = Buffer.from(JSON.stringify([grant.userId, grant.category])).toString("base64url");
  return `${FORMAT}.${payload}.${sign(payload)}`;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The account and list a token names, or null when it is malformed or forged. */
export function verifyUnsubscribeToken(token: string | null | undefined): UnsubscribeGrant | null {
  if (typeof token !== "string" || token.length > 512) return null;
  const [format, payload, signature, extra] = token.split(".");
  if (format !== FORMAT || !payload || extra !== undefined || !signature ||
    !/^[A-Za-z0-9_-]{43}$/.test(signature)) {
    return null;
  }
  if (!timingSafeEqual(Buffer.from(signature), Buffer.from(sign(payload)))) return null;
  let claims: unknown;
  try {
    claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (!Array.isArray(claims) || claims.length !== 2) return null;
  const [userId, category] = claims;
  if (typeof userId !== "string" || !UUID_RE.test(userId) || !isProductEmailCategory(category)) return null;
  return { userId, category };
}
