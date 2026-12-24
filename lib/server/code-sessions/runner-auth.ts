import "server-only";

import { NextResponse, type NextRequest } from "next/server";

import { RUNNER_OUTDATED, RUNNER_TOKEN_PREFIX, RUNNER_VERSION_HEADER } from "@/lib/code-agent/runner-protocol";
import { RUNNER_MINIMUM_VERSION, isRunnerTooOld, latestRunnerVersion } from "@/lib/code-agent/runner-version";
import { getAuthedUser } from "@/lib/server/api-auth";
import { openRequestActorSlot, setRequestActor } from "@/lib/server/supabase-fetch";
import { verifyRunnerToken } from "./runners";

/**
 * Who calls a code agent route (MIN-1212): a person signed in to a page (the
 * web, the phone, the desktop app), or a runner with its machine token.
 *
 * Only the routes a runner needs call `getCodeActor`; every other route keeps
 * `getAuthedUser`, which never reads a machine token. Each of these routes
 * then holds a runner to its own machine: its heartbeat, its commands, the
 * conversations it runs.
 */

export type CodeActor =
  | { kind: "person"; userId: string }
  | { kind: "runner"; userId: string; deviceId: string };

export type CodeActorResult = { ok: true; actor: CodeActor } | { ok: false; response: NextResponse };

function bearer(request: NextRequest): string | null {
  const header = request.headers.get("authorization");
  const match = header ? /^Bearer\s+(\S+)$/i.exec(header) : null;
  return match?.[1] ?? null;
}

/** The runner a request carries the token of, with its version checked. Null without a machine token. */
export async function getRunnerActor(request: NextRequest): Promise<CodeActorResult | null> {
  const token = bearer(request);
  if (!token?.startsWith(RUNNER_TOKEN_PREFIX)) return null;
  // Synchronously, before any await, like `getAuthedUser`: later writes are attributed to the machine's owner.
  openRequestActorSlot();
  const version = request.headers.get(RUNNER_VERSION_HEADER);
  if (isRunnerTooOld(version)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: RUNNER_OUTDATED, minimum: RUNNER_MINIMUM_VERSION, latest: latestRunnerVersion() },
        { status: 426 },
      ),
    };
  }
  const identity = await verifyRunnerToken(token);
  if (!identity) return { ok: false, response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  setRequestActor(identity.userId);
  return { ok: true, actor: { kind: "runner", userId: identity.userId, deviceId: identity.deviceId } };
}

/** A runner's machine token, or else the person's session. */
export async function getCodeActor(request: NextRequest): Promise<CodeActorResult> {
  const runner = await getRunnerActor(request);
  if (runner) return runner;
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth;
  return { ok: true, actor: { kind: "person", userId: auth.user.id } };
}

/**
 * What the caller needs to record a session (its status, events, live text):
 * a person is its owner, a runner the machine that runs it, which may be a
 * runner shared with the session's project (MIN-1215).
 */
export function recordingAccess(actor: CodeActor): "write" | "machine" {
  return actor.kind === "runner" ? "machine" : "write";
}

/**
 * Whether the caller speaks for the machine that runs the session: its
 * runner, or its owner's desktop app. The person who started a session on
 * someone else's runner drives it, and records nothing in its place (MIN-1275).
 */
export function recordsOnMachine(actor: CodeActor, row: { user_id: string; device_user_id: string | null }): boolean {
  return actor.kind === "runner" || (row.device_user_id ?? row.user_id) === actor.userId;
}

/** A runner acts on its own machine only; a person on any of theirs. */
export function actsOnDevice(actor: CodeActor, deviceId: string): boolean {
  return actor.kind === "person" || actor.deviceId === deviceId.toLowerCase();
}

/** What a caller's requests are counted under: a machine apart from its owner, so that neither uses up the other's. */
export function rateLimitKey(actor: CodeActor): string {
  return actor.kind === "runner" ? `runner:${actor.deviceId}` : actor.userId;
}

export function forbiddenForRunner(): NextResponse {
  return NextResponse.json({ error: "forbidden" }, { status: 403 });
}
