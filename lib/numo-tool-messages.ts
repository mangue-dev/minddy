/**
 * The metadata a stored Numo tool message carries (MIN-1118). The loop writes
 * it; the client, the history loader, the conversation search and the tool
 * loader read it back. Rows come from the database and from older releases,
 * so every reader parses instead of casting.
 *
 * Client-safe: no server imports. The keys are persisted; do not rename them.
 */

/** What a tool-result row stores in `metadata`. */
export interface NumoToolResultMetadata {
  success: boolean;
  /**
   * The complete result, stored when `content` carries a shorter version for
   * the model (a seed proposal with forty titles, MIN-173).
   */
  result?: unknown;
  /** The tool names a `search_tools` call loaded, reloaded by later turns. */
  loaded?: unknown;
  /** Marks a compaction step: shown in the thread, never sent to the model. */
  context_compaction?: true;
}

function metadataRecord(metadata: unknown): Record<string, unknown> | null {
  return metadata && typeof metadata === "object" && !Array.isArray(metadata)
    ? metadata as Record<string, unknown>
    : null;
}

/** The metadata of a tool-result row the loop persists. */
export function toolResultMetadata(input: {
  success: boolean;
  /** Present when `content` is not the full result. */
  fullResult?: { value: unknown };
  /** The names a successful `search_tools` call loaded. */
  loaded?: { value: unknown };
}): NumoToolResultMetadata {
  return {
    success: input.success,
    ...(input.fullResult ? { result: input.fullResult.value } : {}),
    ...(input.loaded ? { loaded: input.loaded.value } : {}),
  };
}

/** A row written before `success` was recorded reads as a success. */
export function storedToolSuccess(metadata: unknown): boolean {
  const success = metadataRecord(metadata)?.success;
  return typeof success === "boolean" ? success : true;
}

/** The full result kept beside a shortened `content`, if any. */
export function storedToolResult(metadata: unknown): { value: unknown } | null {
  const record = metadataRecord(metadata);
  return record && record.result !== undefined ? { value: record.result } : null;
}

/** The tool names a stored `search_tools` row loaded. */
export function storedLoadedToolNames(metadata: unknown): unknown[] {
  const loaded = metadataRecord(metadata)?.loaded;
  return Array.isArray(loaded) ? loaded : [];
}

export function isCompactionMetadata(metadata: unknown): boolean {
  return metadataRecord(metadata)?.context_compaction === true;
}
