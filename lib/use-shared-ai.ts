"use client";

import { useOptionalRuntimeConfig } from "@/lib/runtime-config-provider";
import { sharedAiFromCapabilities, type SharedAiSource } from "@/lib/shared-ai";

/**
 * The AI this instance shares with every account (MIN-860): Minddy Cloud's
 * plan AI, the instance AI an administrator set up, or `null`. It decides
 * which name the shared provider gets: only the plan AI is "minddy Cloud".
 */
export function useSharedAi(): SharedAiSource | null {
  return sharedAiFromCapabilities(useOptionalRuntimeConfig()?.capabilities);
}
