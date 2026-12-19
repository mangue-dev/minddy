import "server-only";

import { capability } from "@/lib/server/capabilities";
import { oauthAppOrigin } from "@/lib/server/app-origin";
import { resolveProductEmailEnabled } from "@/lib/product-email-config";

export type ProductEmailTransport =
  | { kind: "resend"; apiKey: string; from: string }
  | { kind: "console" };

/**
 * How product email leaves, read at each send: instance variables change
 * `process.env` live. `null` when product email is off.
 */
export function productEmailTransport(): ProductEmailTransport | null {
  const provider = process.env.EMAIL_PROVIDER?.trim();
  if (provider === "console" && process.env.NODE_ENV !== "production") return { kind: "console" };
  if (!resolveProductEmailEnabled(process.env, capability("transactionalEmail").configured)) return null;
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.PRODUCT_EMAIL_FROM?.trim();
  if (provider !== "resend" || !apiKey || !from) return null;
  return { kind: "resend", apiKey, from };
}

export function productEmailEnabled(): boolean {
  return productEmailTransport() !== null;
}

/**
 * The origin every link of a product email points to. It must stay stable
 * after the email is sent, so a Vercel preview deployment does not put its
 * own address in it: production keeps the canonical domain and the main
 * preview its fixed alias (`oauthAppOrigin`).
 */
export function productEmailOrigin(): string {
  return oauthAppOrigin().replace(/\/$/, "");
}
