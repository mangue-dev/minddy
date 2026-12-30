import type { AppTabMetadata } from "./app-tab-metadata";
import { objectiveBoardHref, pagePath, projectPath, refMatches } from "./app-urls";
import type { HomeSummaryPage, Project } from "./types";
import { placeOf, type Place, type PlaceSection } from "./visited-places";

/** Tiles of the Quick access section, at most. */
export const PLACES_SHOWN = 6;
/** Boards among them while anything else can take their place: a tour of the projects never hides the pages. */
const BOARDS_SHOWN = 3;
/** Edited pages offered before the boards, to complete the visited places. */
const PAGES_FIRST = 3;
/** Visited places whose names are read: more than shown, as some may be gone. */
const PLACES_READ = 20;

type PlacePage = Pick<HomeSummaryPage, "id" | "project_id" | "title" | "icon" | "database">;

/** A place with everything its tile shows. `project` is null across projects. */
export type HomePlace = { key: string; href: string } & (
  | { kind: "my_issues" | "library" | "code_review" | "agents"; project: null }
  | { kind: "board"; project: Project }
  | { kind: "section"; project: Project; section: PlaceSection }
  | { kind: "objective"; project: Project; objective: AppTabMetadata["objectives"][number] }
  | { kind: "page"; project: Project; page: PlacePage }
);

const projectOf = (place: Place, projects: readonly Project[]) =>
  "project" in place ? projects.find((project) => refMatches(project.id, place.project)) : undefined;

/** The addresses of the visited places whose names have to be read, among the projects listed. */
export function placesToName(visited: readonly Place[], projects: readonly Project[]): string[] {
  return visited
    .filter((place) => (place.kind === "page" || place.kind === "objective") && projectOf(place, projects))
    .slice(0, PLACES_READ)
    .map((place) => place.key);
}

/**
 * The places Home opens on: those the reader visits most on this device, then,
 * while there is room, the pages they edited last and their boards, so that a
 * new device starts with something useful.
 */
export function homePlaces({ visited, names, recentPages, projects }: {
  /** The most visited first. */
  visited: readonly Place[];
  /** The names read for `placesToName`. A place missing from them is gone, or out of reach. */
  names: Pick<AppTabMetadata, "pages" | "objectives">;
  /** The pages the reader edited last, the most recent first. */
  recentPages: readonly HomeSummaryPage[];
  /** The projects the reader lists, in their order: neither hidden nor trashed. */
  projects: readonly Project[];
}): HomePlace[] {
  const candidates: HomePlace[] = [];
  const add = (place: HomePlace) => {
    if (!candidates.some((candidate) => candidate.key === place.key)) candidates.push(place);
  };
  const addPage = (page: PlacePage) => {
    const project = projects.find((candidate) => candidate.id === page.project_id);
    const href = pagePath(project ?? page.project_id, page.id);
    const key = placeOf(href)?.key;
    if (project && key) add({ kind: "page", key, href, project, page });
  };
  const addBoard = (project: Project) => {
    const href = projectPath(project);
    add({ kind: "board", key: placeOf(href)?.key ?? href, href, project });
  };

  for (const place of visited) {
    if (!("project" in place)) {
      add({ kind: place.kind, key: place.key, href: place.key, project: null });
      continue;
    }
    const project = projectOf(place, projects);
    if (!project) continue;
    if (place.kind === "board") {
      addBoard(project);
    } else if (place.kind === "section") {
      add({ kind: "section", key: place.key, href: projectPath(project, place.section), project, section: place.section });
    } else if (place.kind === "page") {
      const page = names.pages.find((candidate) => refMatches(candidate.id, place.page));
      if (page) addPage({ ...page, database: page.database === true });
    } else {
      const objective = names.objectives.find((candidate) => refMatches(candidate.id, place.objective));
      if (objective) add({ kind: "objective", key: place.key, href: objectiveBoardHref(project, objective.id), project, objective });
    }
  }
  recentPages.slice(0, PAGES_FIRST).forEach(addPage);
  projects.forEach(addBoard);
  add({ kind: "my_issues", key: "/all", href: "/all", project: null });
  recentPages.slice(PAGES_FIRST).forEach(addPage);

  const isBoard = (place: HomePlace) => place.kind === "board" || place.kind === "my_issues";
  const boards = candidates.filter(isBoard);
  const others = candidates.filter((place) => !isBoard(place));
  const boardsKept = Math.max(BOARDS_SHOWN, PLACES_SHOWN - others.length);
  const kept = new Set([...boards.slice(0, boardsKept), ...others]);
  return candidates.filter((place) => kept.has(place)).slice(0, PLACES_SHOWN);
}
