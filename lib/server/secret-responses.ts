import "server-only";

import { NextResponse } from "next/server";
import { getTranslations } from "next-intl/server";

import { MAX_SECRET_BYTES } from "@/lib/project-secrets";
import { readBoundedRequestBody } from "@/lib/server/forge-relay/request-body";
import type { SecretErrorKey } from "@/lib/server/project-secrets";

/** A secrets request that failed, in the reader's language. */
export async function secretErrorResponse(failure: { status: number; errorKey: SecretErrorKey }) {
  const t = await getTranslations("ApiErrors");
  return NextResponse.json({ error: t(failure.errorKey), code: failure.errorKey }, { status: failure.status });
}

// A value in base64, with room for the name and the note around it.
const MAX_BODY = Math.ceil(MAX_SECRET_BYTES * 4 / 3) + 32 * 1024;

/** The request's JSON object, or the answer to send instead. */
export async function readSecretBody(request: Request):
  Promise<{ ok: true; body: Record<string, unknown> } | { ok: false; response: NextResponse }> {
  const read = await readBoundedRequestBody(request, MAX_BODY);
  if (!read.ok) return { ok: false, response: await secretErrorResponse({ status: 413, errorKey: "secretTooLarge" }) };
  try {
    const body: unknown = JSON.parse(read.body);
    if (body && typeof body === "object" && !Array.isArray(body)) return { ok: true, body: body as Record<string, unknown> };
  } catch {
    // The parser's message quotes the body, which holds the value.
  }
  const t = await getTranslations("ApiErrors");
  return { ok: false, response: NextResponse.json({ error: t("invalidJson") }, { status: 400 }) };
}

/** The bytes of a value sent in base64; empty when it is not one. */
export function secretBytes(value: unknown): Buffer {
  if (typeof value !== "string") return Buffer.alloc(0);
  const bytes = Buffer.from(value, "base64");
  return bytes.toString("base64") === value ? bytes : Buffer.alloc(0);
}
