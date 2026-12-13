import "server-only";

import { NextResponse } from "next/server";
import { getTranslations } from "next-intl/server";

import {
  getAgentProvider,
  isKnownAgentProvider,
  normalizeBaseUrl,
  resolveProviderBaseUrl,
  type AgentProviderId,
} from "@/lib/agent-providers";
import { assertPublicHttpUrl } from "@/lib/server/safe-fetch";
import {
  BYOK_PROBE_RETRY_AFTER_SECONDS,
  probeByokKey,
  type ByokProbeVerdict,
} from "@/lib/server/agent/byok-validate";

/**
 * The checks an AI provider credential passes before it is stored, shared by
 * an account's own keys (`/api/account/ai-keys`) and the instance AI's
 * providers (`/api/admin/ai-providers`, MIN-852), so both accept exactly the
 * same providers and endpoints.
 */

// Wide bounds: an actual API key and base URL fit well below.
const MAX_KEY_LENGTH = 1024;
const MAX_BASE_URL_LENGTH = 2048;

export interface ProviderCredentialInput {
  provider: AgentProviderId;
  key: string;
  /** The endpoint of a provider that takes one (generic), normalized; else `null`. */
  baseUrl: string | null;
}

type Parsed<T> = { ok: true; value: T } | { ok: false; response: NextResponse };

function refuse(error: string, status = 400): { ok: false; response: NextResponse } {
  return { ok: false, response: NextResponse.json({ error }, { status }) };
}

function isHttpEndpointUrl(raw: string): boolean {
  try {
    const url = new URL(raw);
    return (url.protocol === "http:" || url.protocol === "https:") && !!url.hostname;
  } catch {
    return false;
  }
}

/**
 * Reads `{ provider, key, base_url }`: a provider of the registry, a key of a
 * sane length, and for the generic provider a public HTTP(S) base URL, held
 * to the anti-SSRF guard.
 */
export async function readProviderCredentialInput(
  body: { key?: unknown; provider?: unknown; base_url?: unknown },
): Promise<Parsed<ProviderCredentialInput>> {
  const key = typeof body.key === "string" ? body.key.trim() : "";
  const provider = typeof body.provider === "string" ? body.provider.trim() : "";
  if (!isKnownAgentProvider(provider)) return refuse("Unsupported provider");
  if (!key) return refuse("Missing key");
  if (key.length > MAX_KEY_LENGTH) return refuse("Invalid key");

  let baseUrl: string | null = null;
  if (getAgentProvider(provider)!.requiresBaseUrl) {
    const raw = typeof body.base_url === "string" ? body.base_url.trim() : "";
    if (raw.length > MAX_BASE_URL_LENGTH || !isHttpEndpointUrl(raw)) return refuse("Invalid base URL");
    try {
      await assertPublicHttpUrl(raw);
    } catch {
      return refuse("Invalid base URL");
    }
    baseUrl = normalizeBaseUrl(raw);
  }
  return { ok: true, value: { provider, key, baseUrl } };
}

/**
 * Presents the key to its provider before it is stored (MIN-344). A clear
 * refusal (401/403) goes back at once, since a dead key helps nobody; too
 * many checks answer 429. An `unknown` verdict (provider unreachable) lets
 * the caller store the key without a validation date.
 */
export async function probeProviderCredential(
  input: ProviderCredentialInput,
  rateLimitKey: string,
): Promise<Parsed<Exclude<ByokProbeVerdict, "invalid" | "rate_limited">>> {
  const baseUrl = resolveProviderBaseUrl(input.provider, input.baseUrl);
  const verdict = baseUrl
    ? await probeByokKey({ provider: input.provider, apiKey: input.key, baseUrl, rateLimitKey })
    : "unknown";
  if (verdict === "rate_limited") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Too many provider validation requests", retry_after: BYOK_PROBE_RETRY_AFTER_SECONDS },
        { status: 429, headers: { "Retry-After": String(BYOK_PROBE_RETRY_AFTER_SECONDS) } },
      ),
    };
  }
  if (verdict === "invalid") {
    const t = await getTranslations("ApiErrors");
    return refuse(t("aiKeyRejected"));
  }
  return { ok: true, value: verdict };
}
