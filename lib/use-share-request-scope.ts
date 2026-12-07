"use client";

import { useEffect, useRef } from "react";

import { onShareLocked, setShareRequestToken, shareRequestToken } from "./share-request";

/**
 * Names the share on every request of a guest's tab (lib/share-request.ts),
 * for as long as a guest shell is mounted, and reloads the tab when the
 * server says the link must be unlocked again.
 *
 * The token is set during render, before any child asks the API: effects of
 * children run before their parent's own.
 */
export function useShareRequestScope(token: string): void {
  if (shareRequestToken() !== token) setShareRequestToken(token);
  const mounts = useRef(0);
  useEffect(() => {
    const live = mounts;
    live.current += 1;
    setShareRequestToken(token);
    // The link changed under an open tab: back to the server, which shows
    // the password form or the content as it now stands.
    let reloading = false;
    const reload = () => {
      if (reloading) return;
      reloading = true;
      window.location.reload();
    };
    onShareLocked(reload);
    return () => {
      live.current -= 1;
      // Not during the teardown itself: the children of a shell that is
      // mounted again at once (a remount) would ask without their share.
      window.setTimeout(() => {
        if (live.current > 0 || shareRequestToken() !== token) return;
        setShareRequestToken(null);
        onShareLocked(null);
      }, 0);
    };
  }, [token]);
}
