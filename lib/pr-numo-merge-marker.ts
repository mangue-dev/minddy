/**
 * "Generate then merge" (MIN-548) runs as a server job: the merge fires once
 * Numo has written the commit. The pull request page shows the wait while it
 * runs, and this marker lets it show a job started elsewhere in the session
 * (from that page or from a board card) when the page opens later.
 */

/** The longest wait for a "generate then merge" job. The job lands in well
    under a minute; the ceiling only exists so a lost background job does not
    pin the card forever. */
export const NUMO_MERGE_WAIT_MS = 5 * 60_000;

/** Kept in sessionStorage: the job runs server-side and survives navigation,
    the marker must too. Session scope (not local): a job is a gesture of THIS
    tab, and a stale marker across days would claim a merge that no longer
    runs. */
const NUMO_MERGE_MARKER_KEY = "minddy:numo-merge-pending";

export interface NumoMergeMarker {
  prId: string;
  /** Epoch ms of the launch: both the card's ticking clock and the expiry.
      Past the wait ceiling, the marker is dropped, not restored. */
  startedAt: number;
}

export function writeNumoMergeMarker(marker: NumoMergeMarker | null): void {
  try {
    if (marker) {
      sessionStorage.setItem(NUMO_MERGE_MARKER_KEY, JSON.stringify(marker));
    } else {
      sessionStorage.removeItem(NUMO_MERGE_MARKER_KEY);
    }
  } catch {
    // Storage unavailable (private mode, quota): the marker is an
    // affordance, not data. The flow works without it.
  }
}

export function readNumoMergeMarker(): NumoMergeMarker | null {
  try {
    const raw = sessionStorage.getItem(NUMO_MERGE_MARKER_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (
      parsed &&
      typeof parsed === "object" &&
      typeof (parsed as NumoMergeMarker).prId === "string" &&
      typeof (parsed as NumoMergeMarker).startedAt === "number"
    ) {
      return parsed as NumoMergeMarker;
    }
  } catch {
    // Unreadable marker = no marker.
  }
  return null;
}
