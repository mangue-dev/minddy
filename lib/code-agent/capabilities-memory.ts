import type { CodeAgentCapabilities, CodeAgentCli } from "./capabilities";

/**
 * What each CLI last declared on this machine, per project folder, kept for
 * the page's life (MIN-1132): a view opened again shows it at once and reads
 * it again behind. Apart from the hooks that read it, so that the runner
 * (MIN-1212), which starts CLIs with the same steps, loads no React.
 */

const lastCapabilities = new Map<string, CodeAgentCapabilities | null>();
const capabilityWatchers = new Set<() => void>();

export function codeCapabilitiesKey(cli: CodeAgentCli, projectId: string | null): string {
  return `${cli}\u0000${projectId ?? ""}`;
}

export function rememberedCodeCapabilities(): ReadonlyMap<string, CodeAgentCapabilities | null> {
  return lastCapabilities;
}

/** Keeps a declaration, or a failed read (null), and tells the views. */
export function storeCodeCapabilities(key: string, declared: CodeAgentCapabilities | null): void {
  lastCapabilities.set(key, declared);
  for (const watcher of capabilityWatchers) watcher();
}

export function subscribeCodeCapabilities(watcher: () => void): () => void {
  capabilityWatchers.add(watcher);
  return () => void capabilityWatchers.delete(watcher);
}

/** Records capabilities a start returned, so the views reading them follow. */
export function rememberCodeCapabilities(cli: CodeAgentCli, projectId: string | null,
  capabilities: CodeAgentCapabilities): void {
  storeCodeCapabilities(codeCapabilitiesKey(cli, projectId), capabilities);
}
