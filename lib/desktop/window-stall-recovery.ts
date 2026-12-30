export const DESKTOP_LOAD_DEADLINE_MS = 30_000;
export const DESKTOP_HANG_GRACE_MS = 5_000;
/**
 * The grace of a development build (MIN-1179). Under `next dev`, the page can
 * stop answering for several seconds while a route recompiles, typically when
 * the window comes back to the front; that is not a hang worth a dialog.
 */
export const DESKTOP_DEV_HANG_GRACE_MS = 30_000;
/**
 * How long the hang dialog stays away once the person chose to wait (MIN-1428).
 * Chromium reports the hang again after each further input the page leaves
 * unanswered; past this delay, that report brings the dialog back. Without it,
 * a window that never recovers could only be quit.
 */
export const DESKTOP_HANG_REPEAT_MS = 60_000;
export type WindowStall = "loading" | "unresponsive";

interface Options {
  origin: () => string;
  unavailable: () => boolean;
  prompt: (reason: WindowStall, signal: AbortSignal) => Promise<boolean>;
  recover: (reason: WindowStall) => void;
  /** How long an unresponsive window waits before the dialog; defaults to `DESKTOP_HANG_GRACE_MS`. */
  hangGraceMs?: number;
}

/**
 * Offer recovery when a window stalls: once per load, and again for a hang when
 * the person still tries to use the window. Never discard work automatically.
 */
export function createWindowStallRecovery(options: Options) {
  const schedule = (work: () => void, delay: number) => {
    const timer = setTimeout(work, delay);
    return () => clearTimeout(timer);
  };
  const hangGrace = options.hangGraceMs ?? DESKTOP_HANG_GRACE_MS;
  let generation = 0;
  let loading = false;
  let hung = false;
  let loadPrompted = false;
  /** When the hang dialog may show again after Wait; 0 until it has been answered. */
  let hangQuietUntil = 0;
  let cancelLoad: (() => void) | undefined;
  let cancelHang: (() => void) | undefined;
  let prompt: { reason: WindowStall; controller: AbortController } | undefined;
  const abortPrompt = () => { prompt?.controller.abort(); prompt = undefined; };
  const stillStalled = (reason: WindowStall) => reason === "loading" ? loading : hung;
  const scheduleHang = () => {
    if (cancelHang || prompt?.reason === "unresponsive") return;
    cancelHang = schedule(() => {
      cancelHang = undefined;
      offer("unresponsive");
    }, Math.max(hangGrace, hangQuietUntil - Date.now()));
  };
  const offer = (reason: WindowStall) => {
    if (options.unavailable() || prompt || !stillStalled(reason)) return;
    if (reason === "loading") loadPrompted = true;
    const at = generation;
    const controller = new AbortController();
    prompt = { reason, controller };
    void Promise.resolve().then(() => {
      if (controller.signal.aborted || options.unavailable()) return false;
      return options.prompt(reason, controller.signal);
    }).then(recover => {
      if (recover && !controller.signal.aborted && at === generation &&
          !options.unavailable() && stillStalled(reason)) {
        stop();
        options.recover(reason);
      }
    }).catch(() => {
      // A failed native dialog must not kill the main process or reload edits.
    }).finally(() => {
      if (prompt?.controller === controller) {
        prompt = undefined;
        if (reason === "unresponsive") hangQuietUntil = Date.now() + DESKTOP_HANG_REPEAT_MS;
      }
      // A hang that began while the load dialog was open still needs its own.
      if (reason === "loading" && hung) scheduleHang();
    });
  };
  function stop() {
    generation++;
    loading = false; hung = false;
    cancelLoad?.(); cancelHang?.();
    cancelLoad = cancelHang = undefined;
    abortPrompt();
  }
  return {
    navigationStarted(url: string, sameDocument: boolean) {
      if (sameDocument) return;
      stop();
      loadPrompted = false;
      hangQuietUntil = 0;
      try { loading = new URL(url).origin === new URL(options.origin()).origin; } catch { loading = false; }
      if (loading && !options.unavailable()) cancelLoad = schedule(() => {
        if (!loadPrompted && !hung) offer("loading");
      }, DESKTOP_LOAD_DEADLINE_MS);
    },
    loadingStopped() {
      loading = false;
      cancelLoad?.(); cancelLoad = undefined;
      if (prompt?.reason === "loading") abortPrompt();
    },
    unresponsive() {
      hung = true;
      scheduleHang();
    },
    responsive() {
      hung = false; hangQuietUntil = 0;
      cancelHang?.(); cancelHang = undefined;
      if (prompt?.reason === "unresponsive") abortPrompt();
      // A transient hang must not permanently suppress a pending load deadline.
      if (loading && !loadPrompted) {
        cancelLoad?.();
        cancelLoad = schedule(() => offer("loading"), DESKTOP_LOAD_DEADLINE_MS);
      }
    },
    stop,
  };
}
