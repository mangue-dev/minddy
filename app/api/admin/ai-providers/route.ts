import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";

import { getAuthedAdmin, hasFreshAdminFactor } from "@/lib/server/admin";
import { REAUTH_REQUIRED_CODE } from "@/lib/server/reauth";
import { getDeploymentEdition } from "@/lib/env";
import { isInstanceAiProvider } from "@/lib/instance-ai-providers";
import { byokCapabilitiesForProvider } from "@/lib/model-catalog-capability";
import {
  probeProviderCredential,
  readProviderCredentialInput,
} from "@/lib/server/ai-provider-credential-input";
import {
  listInstanceAiProviders,
  removeInstanceAiProvider,
  saveInstanceAiProvider,
  type InstanceAiProviderView,
} from "@/lib/server/instance-ai-credentials";
import { rolesOnMissingProviders, summarizeInstanceAiProvider } from "@/lib/server/instance-ai-key-check";
import { clearPlatformModelCatalog } from "@/lib/server/agent/models-catalog";
import { notifyInstanceConfigChange } from "@/lib/server/instance-variable-notify";
import { afterOrNow } from "@/lib/server/after-safe";

/**
 * The providers of the instance AI (MIN-852), managed from Administration →
 * AI on a self-hosted instance: the same providers, checks and endpoints as
 * an account's own keys in Settings → AI.
 *
 * GET                                  the providers added, by key prefix,
 *                                      and the roles set on a provider the
 *                                      instance no longer has.
 * POST   { provider, key, base_url? }  adds or replaces a provider. The key
 *                                      is presented to the provider first:
 *                                      a refused key is not stored.
 * DELETE ?provider=                    removes a provider.
 *
 * Every call re-runs the live admin check, and a write also needs a second
 * factor presented in the last minutes, as the Variables tab's secrets do. On
 * the desktop app's local instance an administrator without a second factor
 * presents a recent sign-in instead (MIN-857). Each change reaches every
 * administrator's inbox. Minddy Cloud has no instance AI: nothing here.
 */

export const runtime = "nodejs";

const PRIVATE_HEADERS = { "Cache-Control": "private, no-store" };

function cloudRefusal(): NextResponse | null {
  if (getDeploymentEdition() !== "cloud") return null;
  return NextResponse.json({ error: "Not available on minddy Cloud" }, { status: 404, headers: PRIVATE_HEADERS });
}

async function staleFactor(claims: Record<string, unknown>): Promise<NextResponse | null> {
  if (hasFreshAdminFactor(claims)) return null;
  const t = await getTranslations("ApiErrors");
  return NextResponse.json({ error: t("mfaReauthTooOld"), code: REAUTH_REQUIRED_CODE }, { status: 403, headers: PRIVATE_HEADERS });
}

function present(view: InstanceAiProviderView) {
  return { ...view, supported_capabilities: byokCapabilitiesForProvider(view.provider) };
}

async function listing(): Promise<NextResponse> {
  return NextResponse.json({
    providers: listInstanceAiProviders().map(present),
    missing: await rolesOnMissingProviders(),
  }, { headers: PRIVATE_HEADERS });
}

function announce(actorId: string): void {
  // The inbox fan-out is not part of the write: it must not fail it.
  afterOrNow(async () => {
    await notifyInstanceConfigChange(actorId);
  });
}

export async function GET(request: NextRequest) {
  const auth = await getAuthedAdmin(request);
  if (!auth.ok) return auth.response;
  const cloud = cloudRefusal();
  if (cloud) return cloud;
  return listing();
}

export async function POST(request: NextRequest) {
  const auth = await getAuthedAdmin(request);
  if (!auth.ok) return auth.response;
  const cloud = cloudRefusal();
  if (cloud) return cloud;
  const stale = await staleFactor(auth.claims);
  if (stale) return stale;

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("not an object");
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400, headers: PRIVATE_HEADERS });
  }
  const input = await readProviderCredentialInput(body);
  if (!input.ok) return input.response;
  const probe = await probeProviderCredential(input.value, `admin:${auth.user.id}`);
  if (!probe.ok) return probe.response;

  try {
    await saveInstanceAiProvider({
      provider: input.value.provider,
      key: input.value.key,
      baseUrl: input.value.baseUrl,
      validatedAt: probe.value === "valid" ? new Date().toISOString() : null,
      actorId: auth.user.id,
    });
  } catch (error) {
    console.error("[admin/ai-providers] save failed:", (error as Error).message);
    const t = await getTranslations("ApiErrors");
    return NextResponse.json({ error: t("aiKeySaveFailed") }, { status: 500, headers: PRIVATE_HEADERS });
  }
  announce(auth.user.id);
  const summary = await summarizeInstanceAiProvider(input.value.provider);
  return NextResponse.json({
    providers: listInstanceAiProviders().map(present),
    missing: summary.needsOtherKey,
    summary,
  }, { headers: PRIVATE_HEADERS });
}

export async function DELETE(request: NextRequest) {
  const auth = await getAuthedAdmin(request);
  if (!auth.ok) return auth.response;
  const cloud = cloudRefusal();
  if (cloud) return cloud;
  const provider = request.nextUrl.searchParams.get("provider") ?? "";
  if (!isInstanceAiProvider(provider)) {
    return NextResponse.json({ error: "Unsupported provider" }, { status: 400, headers: PRIVATE_HEADERS });
  }
  const stale = await staleFactor(auth.claims);
  if (stale) return stale;
  try {
    await removeInstanceAiProvider(provider);
  } catch (error) {
    console.error("[admin/ai-providers] removal failed:", (error as Error).message);
    return NextResponse.json({ error: "Removal failed" }, { status: 500, headers: PRIVATE_HEADERS });
  }
  clearPlatformModelCatalog(provider);
  announce(auth.user.id);
  return listing();
}
