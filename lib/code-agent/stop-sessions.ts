import { getDesktopBridge } from "@/lib/desktop/bridge";

/** Longest a sign-out waits for the CLIs. */
const STOP_TIMEOUT_MS = 5_000;
/** Time the page gets to save how each conversation ended. */
const SAVE_MS = 500;

/**
 * Stops the code agents of the account that signs out (MIN-1132): they act
 * in its name. Nothing to do on the web, or when none runs.
 */
export async function stopCodeSessionsForSignOut(): Promise<void> {
  const bridge = getDesktopBridge()?.code;
  if (!bridge) return;
  const stopped = (async () => {
    const running = await bridge.live();
    if (running.length === 0) return;
    await Promise.all(running.map((sessionId) => bridge.close(sessionId)));
    await new Promise((resolve) => setTimeout(resolve, SAVE_MS));
  })().catch(() => {});
  await Promise.race([stopped, new Promise((resolve) => setTimeout(resolve, STOP_TIMEOUT_MS))]);
}
