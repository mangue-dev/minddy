"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { useAuthOptional } from "@/lib/auth-context";
import { fetchCodeDevices } from "@/lib/code-sessions-api";
import { CODE_DEVICES_KEY } from "@/lib/query-keys";
import { declaredCodeCapabilities } from "./accounts";
import type { CodeAgentCapabilities, CodeAgentCli } from "./capabilities";
import { isCodeDeviceOnline, isCodeMachineAvailable, isCodeMachineUsableIn, type CodeDevice } from "./remote";

/** How often a conversation driven from here re-checks that the computer running it has not gone silent. */
const PRECISE_RECHECK_MS = 30_000;
/** How often the views that only decide what to show read the machines again. */
const LOOSE_RECHECK_MS = 5 * 60_000;

export interface CodeMachines {
  /** The account's machines online now: desktop installations and runners, and runners shared with it. */
  devices: CodeDevice[];
  /** Every machine of the account, online or not (MIN-1212), the online ones first, then those shared with it. */
  all: CodeDevice[];
  /** A computer of the account can run a code agent now: its app is open with a CLI ready. */
  available: boolean;
  loaded: boolean;
  /** The installation, when it is online now. */
  online(deviceId: string | null | undefined): CodeDevice | null;
}

/** Online machines first, then by name, so a list reads the same on every device. */
export function sortCodeMachines(devices: CodeDevice[], now: number): CodeDevice[] {
  return [...devices].sort((a, b) =>
    Number(isCodeDeviceOnline(b, now)) - Number(isCodeDeviceOnline(a, now))
    || (a.name ?? "").localeCompare(b.name ?? "")
    || a.id.localeCompare(b.id));
}

/**
 * The machines of the signed-in account that can run a code agent (MIN-1200),
 * on any device: the web, the phone and the desktop app alike. They come from
 * the heartbeat of each desktop installation and runner (MIN-1212), and are refetched when one comes
 * online or leaves (the user's realtime topic).
 *
 * Runners teammates shared with the account's projects (MIN-1215) come after
 * its own. With `projectId`, only the machines that may run conversations of
 * that project are kept: its own, and those shared with it.
 *
 * A machine that crashes says nothing. A conversation driven from here
 * (`precise`) reads them again every half minute and drops a machine silent
 * for `CODE_DEVICE_FRESH_MS`; the views that only decide what to show trust
 * the last read for a few minutes.
 */
export function useCodeMachines({ enabled = true, precise = false, projectId }: {
  enabled?: boolean;
  precise?: boolean;
  /** Keeps only the machines usable in this project; undefined keeps every machine. */
  projectId?: string | null;
} = {}): CodeMachines {
  const userId = useAuthOptional()?.user?.id ?? null;
  const active = enabled && userId !== null;
  const recheck = precise ? PRECISE_RECHECK_MS : LOOSE_RECHECK_MS;
  const query = useQuery({
    queryKey: CODE_DEVICES_KEY,
    queryFn: fetchCodeDevices,
    enabled: active,
    staleTime: recheck,
    refetchInterval: active ? recheck : false,
  });
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active || !precise) return;
    const timer = setInterval(() => setNow(Date.now()), PRECISE_RECHECK_MS);
    return () => clearInterval(timer);
  }, [active, precise]);

  const data = query.data;
  // Loose: online as of the last read.
  const at = precise ? now : query.dataUpdatedAt;
  return useMemo(() => {
    const usable = projectId === undefined ? data ?? []
      : (data ?? []).filter((device) => isCodeMachineUsableIn(device, projectId));
    // Its own machines first, then those shared with it.
    const all = [
      ...sortCodeMachines(usable.filter((device) => device.owner === null), at),
      ...sortCodeMachines(usable.filter((device) => device.owner !== null), at),
    ];
    const devices = all.filter((device) => isCodeDeviceOnline(device, at));
    return {
      devices,
      all,
      available: devices.some((device) => isCodeMachineAvailable(device, at)),
      loaded: !active || query.isFetched,
      online: (deviceId) => (deviceId ? devices.find((device) => device.id === deviceId) ?? null : null),
    };
  }, [data, at, active, query.isFetched, projectId]);
}

/**
 * What a CLI last declared on one of the account's machines, online or not
 * (MIN-1262): the server keeps it, so a conversation still names its model
 * once its computer is offline. Null for a machine the account does not see,
 * such as another member's own computer.
 */
export function useCodeMachineCapabilities(deviceId: string | null, cli: CodeAgentCli | null, accountId: string | null,
  enabled = true): CodeAgentCapabilities | null {
  const userId = useAuthOptional()?.user?.id ?? null;
  const { data } = useQuery({
    queryKey: CODE_DEVICES_KEY,
    queryFn: fetchCodeDevices,
    enabled: enabled && userId !== null && deviceId !== null && cli !== null,
    staleTime: LOOSE_RECHECK_MS,
    select: (devices) => (cli ? declaredCodeCapabilities(devices.find((device) => device.id === deviceId), cli, accountId) : null),
  });
  return data ?? null;
}
