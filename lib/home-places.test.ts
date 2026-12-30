import { describe, expect, it } from "vitest";
import { homePlaces, PLACES_SHOWN, placesToName } from "./home-places";
import type { HomeSummaryPage, Project } from "./types";
import { placeOf } from "./visited-places";

const id = (kind: number, n: number) => `${kind}000000${n}-0000-4000-8000-000000000000`;
const project = (n: number) => ({ id: id(1, n), key: `P${n}`, name: `Project ${n}` } as Project);
const page = (n: number, over: Partial<HomeSummaryPage> = {}): HomeSummaryPage =>
  ({ id: id(2, n), project_id: id(1, 1), title: `Page ${n}`, icon: null, database: false, updated_at: "2026-12-30T10:00:00Z", ...over });
const at = (...hrefs: string[]) => hrefs.map((href) => placeOf(href)!);
const board = (n: number) => `/projects/${id(1, n)}`;
const pageAt = (n: number, inProject = 1) => `${board(inProject)}/pages/${id(2, n)}`;

const places = (over: Partial<Parameters<typeof homePlaces>[0]>) =>
  homePlaces({ visited: [], names: { pages: [], objectives: [] }, recentPages: [], projects: [project(1), project(2)], ...over });
const labels = (over: Partial<Parameters<typeof homePlaces>[0]>) => places(over).map((place) =>
  place.kind === "page" ? place.page.title : place.kind === "board" ? place.project.name
    : place.kind === "objective" ? place.objective.name : place.kind === "section" ? place.section : place.kind);

describe("the places Home opens on", () => {
  it("follows the visits, then completes with edited pages and boards", () => {
    expect(labels({
      visited: at(`${board(2)}/triage`, pageAt(1), `${board(1)}?objective=${id(4, 1)}`),
      names: { pages: [page(1)], objectives: [{ id: id(4, 1), project_id: id(1, 1), name: "Goal", color: null, status: "in_progress" }] },
      recentPages: [page(1), page(2)],
    })).toEqual(["triage", "Page 1", "Goal", "Page 2", "Project 1", "Project 2"]);
  });

  it("gives a new device the last edited pages and the boards", () => {
    expect(labels({ recentPages: [1, 2, 3, 4, 5].map((n) => page(n)) }))
      .toEqual(["Page 1", "Page 2", "Page 3", "Project 1", "Project 2", "my_issues"]);
    expect(labels({ projects: [project(1)] })).toEqual(["Project 1", "my_issues"]);
  });

  it("keeps a tour of the boards from hiding the pages", () => {
    const projects = [1, 2, 3, 4, 5, 6].map(project);
    const visited = at(...projects.map((_, i) => board(i + 1)), pageAt(1));
    expect(labels({ projects, visited, names: { pages: [page(1)], objectives: [] } }))
      .toEqual(["Project 1", "Project 2", "Project 3", "Project 4", "Project 5", "Page 1"]);
    expect(labels({ projects, visited, names: { pages: [page(1)], objectives: [] }, recentPages: [page(2), page(3)] }))
      .toEqual(["Project 1", "Project 2", "Project 3", "Page 1", "Page 2", "Page 3"]);
    expect(places({ projects, visited })).toHaveLength(PLACES_SHOWN);
  });

  it("tells a database from a document", () => {
    const [database, document] = places({
      visited: at(pageAt(1), pageAt(2)),
      names: { pages: [page(1, { database: true }), page(2)], objectives: [] },
    });
    expect(database).toMatchObject({ kind: "page", page: { database: true } });
    expect(document).toMatchObject({ kind: "page", page: { database: false } });
  });

  it("leaves out a page that is gone and everything of a project not listed", () => {
    const visited = at(pageAt(9), board(3), pageAt(1, 3));
    expect(labels({ visited, recentPages: [page(4, { project_id: id(1, 3) })] })).toEqual(["Project 1", "Project 2", "my_issues"]);
    expect(placesToName(visited, [project(1)])).toEqual(["/projects/10000001/pages/20000009"]);
  });
});
