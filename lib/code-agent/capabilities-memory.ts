import type { CodeAgentCapabilities, CodeAgentCli } from "./capabilities";

/**
 * What each CLI last declared on this machine, per account and project
 * folder, kept for the page's life (MIN-1132): a view opened again shows it at
 * once and reads it again behind. Apart from the hooks that read it, so that
 * the runner (MIN-1212), which starts CLIs with the same steps, loads no React.
 */

const lastCapabilities = new Map<string, CodeAgentCapabilities | null>();
const capabilityWatchers = new Set<() => void>();

export function codeCapabilitiesKey(cli: CodeAgentCli, projectId: string | null, accountId: string | null = null): string {
  return `${codeCapabilitiesPrefix(cli, accountId)}${projectId ?? ""}`;
}

/** What the keys of one account of a CLI start with, whatever the folder. */
export function codeCapabilitiesPrefix(cli: CodeAgentCli, accountId: string | null): string {
  return `${cli}\u0000${accountId ?? ""}\u0000`;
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
  capabilities: CodeAgentCapabilities, accountId: string | null = null): void {
  storeCodeCapabilities(codeCapabilitiesKey(cli, projectId, accountId), capabilities);
}
