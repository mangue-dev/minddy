import "server-only";

import type { RepoProviderId } from "@/lib/repo-providers";
import { assertDemoForgeEnabled } from "@/lib/server/git/demo-forge-flag";
import type { Forge } from "../forge";
import { createDemoForge } from "./engine";
import { databaseDemoStore } from "./state";

const forges: Partial<Record<RepoProviderId, Forge>> = {};

/**
 * The demo forge of a provider (MIN-1094), served for a repository whose
 * connection has `source = 'demo'`. Throws when the demo forge is disabled:
 * a demo connection is never served by a real forge.
 */
export function demoForgeFor(provider: RepoProviderId): Forge {
  assertDemoForgeEnabled();
  return (forges[provider] ??= createDemoForge(provider, databaseDemoStore));
}
