/**
 * What the program that runs the code agent engine tells it about itself
 * (MIN-1212): the desktop app and the runner each set it once, when they
 * start. The engine reads it when it needs it, never at import, so either
 * program may set it after loading the engine.
 */

export interface CodeEngineHost {
  /** The version the CLIs are told they are driven by (Codex's `clientInfo`). */
  version(): string;
  /**
   * Folders to put first on the PATH of every tool and CLI the engine
   * starts, read on each start: the desktop app's own managed tools.
   */
  extraToolPaths(): string[];
  /** Where the program keeps its data, the accounts added to the CLIs among it (accounts.ts). Null: there are none. */
  dataFolder(): string | null;
}

let host: CodeEngineHost = { version: () => "0.0.0", extraToolPaths: () => [], dataFolder: () => null };

export function setCodeEngineHost(value: CodeEngineHost): void {
  host = value;
}

export function codeEngineHost(): CodeEngineHost {
  return host;
}
