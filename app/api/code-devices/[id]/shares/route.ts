import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { getAuthedUser } from "@/lib/server/api-auth";
import { readCodeDevice } from "@/lib/server/code-sessions/remote";
import { CODE_DEVICE_SHARES_MAX, setCodeDeviceShares } from "@/lib/server/code-sessions/sharing";

/**
 * The projects one of the caller's runners is shared with (MIN-1215). PUT
 * replaces them: an empty list shares it with nobody. Only its owner, from a
 * page; every project must be one they can write in. 409 `unsupported` for a
 * desktop installation, or a runner too old to keep minddy's tools from its
 * teammates' conversations.
 */

type RouteContext = { params: Promise<{ id: string }> };

export const runtime = "nodejs";

const bodySchema = z.object({
  projectIds: z.array(z.uuid()).max(CODE_DEVICE_SHARES_MAX),
});

export async function PUT(request: NextRequest, { params }: RouteContext) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const deviceId = id.data.toLowerCase();
  const result = await setCodeDeviceShares(auth.user.id, deviceId, parsed.data.projectIds);
  if (!result.ok) return NextResponse.json({ error: result.reason }, { status: result.status });
  const device = await readCodeDevice(auth.user.id, deviceId);
  if (!device) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({ device });
}
