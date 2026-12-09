/**
 * The welcome card a person sees in a project they just joined (MIN-1105).
 * PURE: the card and its tests share these rules.
 */

/** Account metadata key: the projects whose welcome card was closed. */
export const WELCOMED_PROJECTS_META_KEY = "welcomed_projects";

/** A membership older than this gets no card: it is not news anymore. */
const WELCOME_WINDOW_MS = 14 * 24 * 60 * 60 * 1000;

/** Closed cards remembered at most: the oldest are dropped first. */
const WELCOMED_MAX = 50;

export function readWelcomedProjects(meta: Record<string, unknown> | null | undefined): string[] {
  const raw = meta?.[WELCOMED_PROJECTS_META_KEY];
  return Array.isArray(raw) ? raw.filter((id): id is string => typeof id === "string") : [];
}

export function shouldWelcome({
  projectId, joinedAt, isOwner, meta, now = Date.now(),
}: {
  projectId: string;
  joinedAt: string | null | undefined;
  isOwner: boolean;
  meta: Record<string, unknown> | null | undefined;
  now?: number;
}): boolean {
  if (isOwner || !joinedAt) return false;
  const joined = Date.parse(joinedAt);
  if (Number.isNaN(joined) || now - joined > WELCOME_WINDOW_MS) return false;
  return !readWelcomedProjects(meta).includes(projectId);
}

/** The metadata value once the card of `projectId` is closed. */
export function withWelcomedProject(
  meta: Record<string, unknown> | null | undefined,
  projectId: string,
): string[] {
  const rest = readWelcomedProjects(meta).filter((id) => id !== projectId);
  return [...rest, projectId].slice(-WELCOMED_MAX);
}
