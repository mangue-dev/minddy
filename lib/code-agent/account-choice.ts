"use client";

import { useSyncExternalStore } from "react";

import { parseCodeAccountId } from "./accounts";
import type { CodeAgentCli } from "./capabilities";

/**
 * The account last picked for each CLI (MIN-1280), on this device: for a
 * project on a machine, and for that machine whatever the project, which a
 * project picked for the first time starts with. An account exists on one
 * machine only, so the machine is part of what is remembered and none of it
 * follows the person to another device.
 */

const STORAGE_KEY = "minddy:code-accounts";
/** A key's value for the CLI's own account, whose id is null. */
const MAIN = "main";

type Picks = Readonly<Record<string, string>>;
const NO_PICKS: Picks = {};

export interface CodeAccountPlace {
  deviceId: string | null;
  cli: CodeAgentCli;
  /** Null for a conversation without a project. */
  projectId: string | null;
}

const listeners = new Set<() => void>();
let cache: { raw: string | null; picks: Picks } = { raw: null, picks: NO_PICKS };

function readPicks(): Picks {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    // Storage refused (private mode): what this page picked.
    return cache.picks;
  }
  if (raw === cache.raw) return cache.picks;
  let picks: Picks = NO_PICKS;
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      picks = Object.fromEntries(Object.entries(parsed).filter((entry): entry is [string, string] =>
        entry[1] === MAIN || parseCodeAccountId(entry[1]) !== null));
    }
  } catch {
    // A damaged value is forgotten.
  }
  cache = { raw, picks };
  return picks;
}

const keysOf = ({ deviceId, cli, projectId }: CodeAccountPlace) =>
  [`${deviceId}:${cli}:${projectId ?? "none"}`, `${deviceId}:${cli}`] as const;

function pickedAt(picks: Picks, place: CodeAccountPlace): string | null | undefined {
  const [own, machine] = keysOf(place);
  const picked = picks[own] ?? picks[machine];
  return picked === undefined ? undefined : picked === MAIN ? null : picked;
}

export function writeCodeAccountPick(place: CodeAccountPlace, accountId: string | null): void {
  if (!place.deviceId) return;
  const value = accountId ?? MAIN;
  const picks = { ...readPicks(), ...Object.fromEntries(keysOf(place).map((key) => [key, value])) };
  try {
    const raw = JSON.stringify(picks);
    window.localStorage.setItem(STORAGE_KEY, raw);
    cache = { raw, picks };
  } catch {
    cache = { ...cache, picks };
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Reads the account last picked somewhere: null for the CLI's own, undefined when none was. */
export function useCodeAccountPicks(): (place: CodeAccountPlace) => string | null | undefined {
  const picks = useSyncExternalStore(subscribe, readPicks, () => NO_PICKS);
  return (place) => pickedAt(picks, place);
}
