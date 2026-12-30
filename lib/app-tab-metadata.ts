import { normalizeAppTabLocation, rawAppTabRoute, type AppTabRoute } from "./app-tab-location";
import type { ObjectiveStatus } from "./objective-validation";

export const APP_TAB_METADATA_BATCH_SIZE = 100;
export interface AppTabMetadata {
  /** `database` is only told by the server: labels taken from a loaded page list leave it out. */
  pages: { id: string; project_id: string; title: string; icon: string | null; database?: boolean }[];
  objectives: { id: string; project_id: string; name: string; color: string | null; status: ObjectiveStatus }[];
  pullRequests: { id: string; number: number; title: string | null }[];
  routines: { id: string; title: string }[];
  /** Family boards name their tab after the parent issue. */
  issues: { id: string; project_id: string; number: number; title: string }[];
  /** Code conversations; null until one has a title. */
  sessions: { id: string; title: string | null }[];
}

function locationsNaming(hrefs: string[], names: (route: AppTabRoute) => unknown): string[] {
  return [...new Set(hrefs.map(normalizeAppTabLocation).filter((href): href is string =>
    // As written: a short code the client has not loaded yet still names a record.
    !!href && !!names(rawAppTabRoute(href))))].sort();
}

export function appTabMetadataLocations(hrefs: string[]): string[] {
  return locationsNaming(hrefs, (route) => route.pageId || route.objectiveId || route.prId || route.routineId || route.familyId);
}

/** Tabs open on a code conversation. They are read apart: their sealed titles stay out of the persisted cache. */
export function appTabSessionLocations(hrefs: string[]): string[] {
  return locationsNaming(hrefs, (route) => route.sessionId);
}
