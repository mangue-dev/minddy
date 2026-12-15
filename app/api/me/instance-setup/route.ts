import { NextResponse, type NextRequest } from "next/server";
import { getAuthedUser } from "@/lib/server/api-auth";
import { completeInstanceSetup, instanceSetupStepFor } from "@/lib/server/instance-setup";

/**
 * GET /api/me/instance-setup: whether the onboarding shows this account the
 * "Set up your instance" step (MIN-1167). `step` is `null` on minddy Cloud
 * and for anyone who is not an administrator of the instance.
 *
 * POST closes the step for the whole instance, whether the administrator
 * finished it or put it off. Only an administrator may close it.
 */
export async function GET(request: NextRequest) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  try {
    return NextResponse.json({ step: await instanceSetupStepFor(auth.user, auth.claims) });
  } catch (error) {
    console.error("[instance-setup] read failed:", (error as Error).message);
    return NextResponse.json({ error: "Unable to read the instance setup" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  try {
    const step = await instanceSetupStepFor(auth.user, auth.claims);
    if (step === null) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    if (step === "pending") await completeInstanceSetup();
    return NextResponse.json({ step: "done" });
  } catch (error) {
    console.error("[instance-setup] write failed:", (error as Error).message);
    return NextResponse.json({ error: "Unable to save the instance setup" }, { status: 500 });
  }
}
