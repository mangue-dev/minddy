/**
 * The AI an instance shares with every account (MIN-860), as the browser and
 * the server both name it. `cloud_plan`: Minddy Cloud's AI, included in each
 * account's plan, with its quota and billing. `instance`: a self-hosted
 * instance whose administrator set an OpenRouter key for every account, with
 * no plan and no per-account quota. Only `cloud_plan` is ever called
 * "minddy Cloud" in the interface.
 */
export type SharedAiSource = "cloud_plan" | "instance";

type CapabilityFlags = Record<string, { configured: boolean } | undefined>;

/** The shared AI the instance's capabilities announce, or `null` when there is none. */
export function sharedAiFromCapabilities(
  capabilities: CapabilityFlags | null | undefined,
): SharedAiSource | null {
  if (capabilities?.managedAi?.configured === true) return "cloud_plan";
  if (capabilities?.instanceAi?.configured === true) return "instance";
  return null;
}
