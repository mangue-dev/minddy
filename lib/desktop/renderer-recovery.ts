import { desktopServerUnavailableHtml } from "./server-unavailable";

export function desktopRendererRecoveryHtml(
  origin: string,
  url: string,
  font?: string,
  platform: NodeJS.Platform = process.platform,
): string {
  return desktopServerUnavailableHtml(origin, url, font, platform, {
    title: "Recover minddy",
    heading: "This window stopped working",
    explanation: "Reload this window to continue. Unsaved changes may be lost.",
    retryLabel: "Reload window",
  });
}

/** A window stopped from outside reloads by itself at most once in this time. */
export const EXTERNAL_KILL_RELOAD_INTERVAL_MS = 60_000;

/**
 * SIGKILL and SIGTERM, as Electron reports them for a `killed` process. The
 * reason alone is not enough: `forcefullyCrashRenderer`, which ends a hung
 * window, is `killed` too, with exit code 2.
 */
const EXTERNAL_KILL_EXIT_CODES: ReadonlySet<number> = new Set([9, 15]);

interface RendererRecoveryOptions {
  origin: () => string;
  unavailable: () => boolean;
  load: (origin: string, url: string) => Promise<unknown>;
  /** Opens the last page again, without the recovery document. */
  reload: (origin: string, url: string) => void;
  failed: () => void;
  defer: (work: () => void) => void;
  now?: () => number;
}

/**
 * One local recovery attempt per document. A crash never reloads the remote
 * page by itself, since that page may be what crashed. A window killed by a
 * signal does (MIN-1410): another program stopped it, typically a `pkill` whose
 * pattern also matched it. The system also kills a process that takes too much
 * memory, so a second kill within the interval shows the recovery document.
 */
export function createRendererRecovery(options: RendererRecoveryOptions) {
  const now = options.now ?? Date.now;
  let lastUrl = "";
  let showsApp = false;
  let reloadedAt = Number.NEGATIVE_INFINITY;
  let attempted = false;
  let navigation = 0;
  let episode = 0;
  let failureReported = false;
  const failed = () => {
    if (!failureReported && !options.unavailable()) {
      failureReported = true;
      options.failed();
    }
  };
  return {
    navigationStarted(url: string, sameDocument: boolean) {
      if (!sameDocument) {
        navigation++;
        showsApp = false;
      }
      try {
        if (new URL(url).origin !== new URL(options.origin()).origin) return;
        lastUrl = url;
        if (sameDocument) return;
        showsApp = true;
        episode++;
        attempted = false;
        failureReported = false;
      } catch { /* Local documents are not remote retry destinations. */ }
    },
    rendererGone(reason: string, exitCode?: number) {
      if (reason === "clean-exit" || options.unavailable()) return;
      const at = navigation;
      const crashEpisode = episode;
      const fromOutside = reason === "killed" && exitCode !== undefined && EXTERNAL_KILL_EXIT_CODES.has(exitCode);
      // Loading synchronously inside render-process-gone can crash Electron's
      // main process. Also let a newer navigation or quit cancel this work.
      options.defer(() => {
        if (at !== navigation || options.unavailable()) return;
        if (fromOutside && showsApp && now() - reloadedAt >= EXTERNAL_KILL_RELOAD_INTERVAL_MS) {
          reloadedAt = now();
          options.reload(options.origin(), lastUrl);
          return;
        }
        if (attempted) { failed(); return; }
        attempted = true;
        try {
          void options.load(options.origin(), lastUrl).catch((error) => {
            if (error?.name === "AbortError") return;
            // Our own local document starts a new navigation. Only a newer
            // remote episode or an explicit superseding load makes this stale.
            if (crashEpisode === episode) failed();
          });
        } catch { failed(); }
      });
    },
  };
}
