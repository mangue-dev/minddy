"use client";

// WHO IS IN WHICH CELL OF A DATABASE (MIN-1065).
//
// A database's page already has a caret channel for its title
// (lib/page-collaboration-presence.ts, opened by lib/use-page-collaboration.ts).
// The cell a collaborator is editing travels on it as one more kind of caret,
// so members and share guests see each other's cells through the channels and
// the trust rules that already carry their carets.
//
// The table and an entry's property list are far from the hook that owns the
// channel, and an entry opened beside its table is another page altogether.
// This module is the meeting point: the page's session registers how to
// publish and what it hears, keyed by the database's page ID; cells mark
// themselves with `databaseCellProps` and read `useDatabaseCellPeer`.
//
// Which cell this tab is in follows keyboard focus, read once for the whole
// document: a cell stays "being edited" while its picker, rendered in a
// floating layer outside the cell, has the focus.

import { useSyncExternalStore } from "react";

export interface DatabaseCell {
  /** The entry's page ID. */
  entry: string;
  /** The property's ID in the database's schema. */
  property: string;
}

export interface DatabaseCellPeer extends DatabaseCell {
  sessionId: string;
  /** Display name: a member's, or a guest's as the interface writes it. */
  name: string;
  color: string;
}

type Publish = (cell: DatabaseCell | null) => void;

const publishers = new Map<string, Publish>();
const peers = new Map<string, DatabaseCellPeer[]>();
const listeners = new Set<() => void>();
const NO_PEERS: DatabaseCellPeer[] = [];

let current: (DatabaseCell & { database: string }) | null = null;
let watching = false;

/**
 * What a cell opens to be edited: a picker in a floating layer, or the text
 * editor laid over it (components/pages/database-cell-editor.tsx). Outside
 * the cell in the document, part of it for the user.
 */
const FLOATING_LAYER = "[data-radix-popper-content-wrapper], [data-database-cell-editor]";

function setCurrent(next: typeof current) {
  if (current?.database === next?.database && current?.entry === next?.entry &&
      current?.property === next?.property) return;
  const previous = current;
  current = next;
  if (previous && previous.database !== next?.database) publishers.get(previous.database)?.(null);
  if (next) publishers.get(next.database)?.({ entry: next.entry, property: next.property });
}

function onFocusIn(event: FocusEvent) {
  const target = event.target instanceof Element ? event.target : null;
  const cell = target?.closest<HTMLElement>("[data-cell-database]");
  if (cell) {
    const { cellDatabase, cellEntry, cellProperty } = cell.dataset;
    if (cellDatabase && cellEntry && cellProperty) {
      setCurrent({ database: cellDatabase, entry: cellEntry, property: cellProperty });
    }
    return;
  }
  if (current && target?.closest(FLOATING_LAYER)) return;
  setCurrent(null);
}

function onFocusOut(event: FocusEvent) {
  if (event.relatedTarget || !current) return;
  // Focus went nowhere (a click on the page's background), or the window
  // lost it: only the first leaves the cell.
  window.setTimeout(() => {
    const active = document.activeElement;
    if (!active || active === document.body) setCurrent(null);
  }, 0);
}

function watchFocus() {
  if (watching || typeof document === "undefined") return;
  watching = true;
  document.addEventListener("focusin", onFocusIn);
  document.addEventListener("focusout", onFocusOut);
}

/**
 * The page session of a database offers its channel. Returns the function
 * that withdraws it, which also clears what was heard through it.
 */
export function registerDatabaseCellPublisher(databaseId: string, publish: Publish): () => void {
  watchFocus();
  publishers.set(databaseId, publish);
  if (current?.database === databaseId) publish({ entry: current.entry, property: current.property });
  return () => {
    if (publishers.get(databaseId) !== publish) return;
    publishers.delete(databaseId);
    setDatabaseCellPeers(databaseId, NO_PEERS);
  };
}

/** The cells the other sessions of a database are in, as its page session hears them. */
export function setDatabaseCellPeers(databaseId: string, next: DatabaseCellPeer[]) {
  if (next.length === 0) {
    if (!peers.has(databaseId)) return;
    peers.delete(databaseId);
  } else {
    peers.set(databaseId, next);
  }
  for (const listener of listeners) listener();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** The collaborator in a cell, if any; the first heard when several are. */
export function useDatabaseCellPeer(databaseId: string, entry: string, property: string) {
  const read = () => (peers.get(databaseId) ?? NO_PEERS)
    .find((peer) => peer.entry === entry && peer.property === property) ?? null;
  return useSyncExternalStore(subscribe, read, () => null);
}

/**
 * What a cell's element carries so that focus inside it is published. Only a
 * cell its viewer can edit carries them: reading a cell is not editing it.
 */
export function databaseCellProps(databaseId: string, entry: string, property: string, canWrite: boolean) {
  if (!canWrite) return {};
  return {
    "data-cell-database": databaseId,
    "data-cell-entry": entry,
    "data-cell-property": property,
  };
}

/** For tests: forget every registration and the focused cell. */
export function resetDatabaseCellPresence() {
  publishers.clear();
  peers.clear();
  current = null;
}
