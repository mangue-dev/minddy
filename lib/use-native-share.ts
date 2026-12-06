"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * The system's share sheet (`navigator.share`), where there is one.
 *
 * Most desktop browsers have none: `canShare` stays false there and the
 * caller hides its button. It is resolved after mounting, since the server
 * has no `navigator` and a first render that depended on it could not hydrate.
 */
export function useNativeShare(): {
  canShare: boolean;
  share: (data: ShareData) => Promise<void>;
} {
  const [canShare, setCanShare] = useState(false);
  useEffect(() => {
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
  }, []);
  const share = useCallback(async (data: ShareData) => {
    try {
      await navigator.share(data);
    } catch {
      // Closing the sheet without choosing rejects: that is not an error.
    }
  }, []);
  return { canShare, share };
}
