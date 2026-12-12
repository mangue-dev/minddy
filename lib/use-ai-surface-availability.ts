"use client";

import type { AiSurface } from "@/lib/ai-surfaces";
import { useAiAvailability } from "@/lib/use-ai-availability";

/**
 * Whether the current account can use an AI surface on this deployment.
 *
 * A managed quota serves every surface. On an independent instance, the
 * account must instead have a BYOK provider enabled for the requested surface.
 */
export function useAiSurfaceAvailability(surface: AiSurface) {
  const { loading, serves } = useAiAvailability();
  return { available: serves(surface), loading };
}
