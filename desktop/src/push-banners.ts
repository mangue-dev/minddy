import type { NativePushContent } from "@/lib/desktop/native-push";

/** The part of Electron's `Notification.getHistory()` entries used here. */
export interface DeliveredBanner {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  on(event: "click", listener: () => void): unknown;
  /** Releases the object. The banner itself stays in Notification Center. */
  close(): void;
}

interface PushBannerDependencies {
  /** Electron's `Notification.getHistory()`. */
  delivered: () => Promise<DeliveredBanner[]>;
  origin: () => string;
  /** Opens a route of the selected server, `null` for none, and shows the window. */
  revealTarget: (target: string | null) => void;
}

/** The push can reach the process before its banner is listed as delivered. */
const LOOKUP_DELAYS_MS = [0, 250, 1_000, 3_000];

/**
 * Makes the banners macOS shows for APNs pushes open their route (MIN-1303).
 *
 * macOS shows an alert push itself, whether the app is closed, in the
 * background or in front (Electron's notification center delegate asks for the
 * banner). Creating one more here showed every notification twice. Electron
 * drops the click of a banner it did not create, though, so the delivered one
 * is looked up and listened to.
 *
 * `getHistory()` returns a second object for each of the app's other banners,
 * under the same id. Electron gives a click to only one of them, so those are
 * closed at once: kept, they would take the clicks of the code agent's banners.
 */
export function createPushBanners(deps: PushBannerDependencies): (push: NativePushContent) => Promise<void> {
  const tracked = new Map<string, DeliveredBanner>();

  function attach(delivered: DeliveredBanner[], push: NativePushContent, pushOrigin: string): boolean {
    const present = new Set(delivered.map(({ id }) => id));
    for (const [id, banner] of tracked) {
      if (present.has(id)) continue;
      tracked.delete(id);
      banner.close();
    }
    let found = false;
    for (const banner of delivered) {
      const known = tracked.get(banner.id);
      const matches = banner.title === push.title && banner.body === push.body;
      if (!matches || (known && known.title === banner.title && known.body === banner.body)) {
        banner.close();
        continue;
      }
      // A later push about the same target replaces the banner under its id.
      known?.close();
      tracked.set(banner.id, banner);
      banner.on("click", () => {
        if (tracked.get(banner.id) === banner) tracked.delete(banner.id);
        // A route of the previous server means nothing on the current one.
        deps.revealTarget(pushOrigin === deps.origin() ? push.url : null);
      });
      found = true;
    }
    return found;
  }

  return async (push) => {
    const pushOrigin = deps.origin();
    try {
      for (const delay of LOOKUP_DELAYS_MS) {
        if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
        if (attach(await deps.delivered(), push, pushOrigin)) return;
      }
    } catch {
      // The banner is on screen either way; its click only brings the app forward.
      console.error("[push] delivered_banner_lookup_failed");
    }
  };
}
