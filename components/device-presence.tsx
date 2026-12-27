"use client";

import { useEffect } from "react";

import { useAuthOptional } from "@/lib/auth-context";
import { getDesktopBridge } from "@/lib/desktop/bridge";
import {
  forgetNotificationDevice, noteDeviceInput, readDeviceIdle, reportDevice, reportDeviceClosed, setPushCapabilities,
} from "@/lib/push/presence";
import { DEVICE_AWAY_MS, DEVICE_REPORT_MS } from "@/lib/push/presence-report";
import { usePushDevicesQuery } from "@/lib/use-push-devices-query";

/** The device's use is looked at this often, and reported less often unless it changed. */
const CHECK_MS = 15_000;
const INPUT_EVENTS = ["pointerdown", "keydown", "wheel", "touchstart"] as const;

/**
 * Tells the server when this device is used, so that each notification goes
 * to the one the person has in front of them (MIN-1341, `lib/push/presence.ts`).
 * Renders nothing; mounted once in the app providers.
 */
export function DevicePresence() {
  const userId = useAuthOptional()?.user?.id ?? null;
  const { capabilities } = usePushDevicesQuery();

  useEffect(() => forgetNotificationDevice, [userId]);

  useEffect(() => {
    if (!userId) return;
    setPushCapabilities(capabilities);
    // Opening the page is a use of it.
    noteDeviceInput();
    let stopped = false;
    let reportedAt = -Infinity;
    let wasInUse: boolean | null = null;
    const check = async () => {
      const idleMs = await readDeviceIdle();
      if (stopped || idleMs === undefined) return;
      const inUse = idleMs !== null && idleMs < DEVICE_AWAY_MS;
      // A check may come a little early: the next one would be a whole round late.
      if (inUse === wasInUse && Date.now() - reportedAt < DEVICE_REPORT_MS - CHECK_MS / 2) return;
      reportedAt = Date.now();
      wasInUse = inUse;
      // Offline, or a server that is restarting: the next report says it all again.
      await reportDevice(idleMs).catch(() => {});
    };
    const checkNow = () => void check();

    checkNow();
    const timer = setInterval(checkNow, CHECK_MS);
    const desktop = getDesktopBridge();
    const stopWatching = desktop?.onComputerUseChange?.(checkNow);
    if (desktop) window.addEventListener("pagehide", reportDeviceClosed);
    window.addEventListener("focus", checkNow);
    document.addEventListener("visibilitychange", checkNow);
    for (const name of INPUT_EVENTS) window.addEventListener(name, noteDeviceInput, { passive: true, capture: true });
    return () => {
      stopped = true;
      clearInterval(timer);
      stopWatching?.();
      window.removeEventListener("pagehide", reportDeviceClosed);
      window.removeEventListener("focus", checkNow);
      document.removeEventListener("visibilitychange", checkNow);
      for (const name of INPUT_EVENTS) window.removeEventListener(name, noteDeviceInput, { capture: true });
    };
  }, [userId, capabilities]);

  return null;
}
