"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";

import type { DesktopCodeBridge } from "@/lib/desktop/bridge";
import { codeRecordersFor, codeSessionQuery } from "@/lib/use-code-session";

/** Time before a session that could not be read is tried again. */
const RETRY_MS = 5_000;

/**
 * Keeps recording the code agent sessions this computer runs while no chat
 * shows them (MIN-1132): a conversation closed mid-turn, or every running one
 * after the page reloads. Renders nothing; mounted once, in the desktop app.
 */
export default function CodeSessionKeeper({ bridge, userId }: { bridge: DesktopCodeBridge; userId: string }) {
  const client = useQueryClient();

  useEffect(() => {
    const recorders = codeRecordersFor(bridge);
    const tried = new Map<string, number>();
    let stopped = false;

    const keep = async (sessionId: string) => {
      const last = tried.get(sessionId);
      if (recorders.has(sessionId) || (last !== undefined && Date.now() - last < RETRY_MS)) return;
      tried.set(sessionId, Date.now());
      try {
        const detail = await client.fetchQuery(codeSessionQuery(client, sessionId));
        if (stopped) return;
        // Left running by the account signed in before this one.
        if (detail.session.owner.id !== userId) await bridge.close(sessionId);
        else await recorders.adopt(detail);
      } catch {
        // Offline: its next event tries again, and the desktop replays the rest.
      }
    };

    const stopListening = recorders.onUnknown((sessionId) => void keep(sessionId));
    void bridge.live().then((running) => {
      for (const sessionId of running) void keep(sessionId);
    }, () => {});

    const saveHidden = () => {
      if (document.visibilityState === "hidden") recorders.flush();
    };
    const saveAll = () => recorders.flush();
    document.addEventListener("visibilitychange", saveHidden);
    window.addEventListener("pagehide", saveAll);
    return () => {
      stopped = true;
      stopListening();
      document.removeEventListener("visibilitychange", saveHidden);
      window.removeEventListener("pagehide", saveAll);
    };
  }, [bridge, client, userId]);

  return null;
}
