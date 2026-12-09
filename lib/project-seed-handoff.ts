"use client";

/**
 * What the creation wizard hands to the board he has just opened (MIN-171).
 *
 * The import is played AFTER creation: the wizard ends on
 * `/projects/{id}?setup=import`, and the import that opens there needs the
 * CSV chosen one step earlier.
 *
 * In memory, not in sessionStorage: a `File` is not serialized, and the
 * navigation is a client-side `router.push`, so the same JS context. A
 * complete restart (reload, link reopened later) loses the file and the
 * import opens on its empty drop zone.
 *
 * The handoff is for SINGLE USE: the board takes it, and it disappears.
 * Otherwise the same file would be offered again on the next visit.
 */

export type SeedHandoff = { kind: "import"; file: File };

let pending: SeedHandoff | null = null;

export function putSeedHandoff(handoff: SeedHandoff): void {
  pending = handoff;
}

/** The put back on hold, consumed: the next call returns `null`. */
export function takeSeedHandoff(): SeedHandoff | null {
  const handoff = pending;
  pending = null;
  return handoff;
}
