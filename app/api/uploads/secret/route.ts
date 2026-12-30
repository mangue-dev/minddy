import { NextResponse, type NextRequest } from "next/server";

import { MAX_SECRET_BYTES } from "@/lib/project-secrets";
import { readBoundedRequestBytes } from "@/lib/server/forge-relay/request-body";
import { withPrivateNoStore } from "@/lib/server/private-response";
import { writeSecretValue, type SecretErrorKey } from "@/lib/server/project-secrets";
import { verifySecretUpload } from "@/lib/server/secret-uploads";
import { rateLimitRefusal } from "@/lib/server/session-rate-limit";

export const runtime = "nodejs";

const refuse = (error: string, status: number) => NextResponse.json({ error }, { status });

/** What the agent's shell prints. The person's own requests get translated messages. */
const REASONS: Partial<Record<SecretErrorKey, string>> = {
  secretNotFound: "This secret no longer exists, or its creator lost access to it.",
  secretReadOnly: "Your role no longer allows this.",
  secretStale: "This secret already has a value: this address works once.",
  secretEmpty: "Empty body: send the secret's bytes as the request body.",
  secretTooLarge: `A secret holds at most ${MAX_SECRET_BYTES} bytes.`,
  secretUnavailable: "This minddy instance cannot store secrets: it has no encryption key.",
};

/**
 * PUT /api/uploads/secret?…: the value of a secret an agent created, sent from
 * its shell (MIN-1277). The address carries its own signed capability, since a
 * shell has no session: see lib/server/secret-uploads.ts. The body is the raw
 * value, and no answer repeats any of it.
 */
export const PUT = withPrivateNoStore(async (request: NextRequest) => {
  const upload = await verifySecretUpload(request.nextUrl.searchParams);
  if (!upload) return refuse("This address is invalid or expired: ask for a new one.", 403);
  const limited = rateLimitRefusal(upload.userId, "secret-upload", { limit: 30 });
  if (limited) return limited;
  const body = await readBoundedRequestBytes(request, MAX_SECRET_BYTES);
  if (!body.ok) return refuse(REASONS.secretTooLarge!, 413);
  const { projectId, secretId, userId, connectionId, revision } = upload;
  const written = await writeSecretValue({
    projectId, secretId, actorId: userId, revision, value: body.body, apiKeyId: connectionId,
  });
  if (!written.ok) return refuse(REASONS[written.errorKey] ?? "The secret could not be saved.", written.status);
  return NextResponse.json({ ok: true, bytes: body.body.byteLength });
});
