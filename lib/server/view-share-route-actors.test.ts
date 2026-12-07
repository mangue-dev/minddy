import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * MIN-1060: every route of the board decides whether the guest of a shared
 * view may read it.
 *
 * `viewShareGuestOfRequest` is the only door for such a guest. A route that
 * does not call it answers a guest like anyone without a session (401), so
 * the routes are closed by default; this list is the decision written once,
 * and a new route under these folders fails the test until it is classified.
 */

const API = join(process.cwd(), "app/api");

/** The folders that serve a board: its issues and what their cards and panel read. */
const ROOTS = [
  "issues",
  "comments",
  "views",
  "projects/[id]/issues",
  "projects/[id]/issue-relations",
  "projects/[id]/issue-pull-requests",
  "projects/[id]/categories",
  "projects/[id]/objectives",
  "projects/[id]/views",
];

/** Routes whose GET serves the guest of a shared view what the view shows. */
const GUEST_READ_ROUTES = [
  "issues/[id]/route.ts",
  "issues/[id]/comments/route.ts",
  "issues/[id]/events/route.ts",
  "projects/[id]/categories/route.ts",
  "projects/[id]/issue-relations/route.ts",
  "projects/[id]/issues/route.ts",
  "projects/[id]/objectives/route.ts",
];

/** Routes of the project's members only. */
const MEMBER_ROUTES = [
  "comments/[id]/route.ts",
  "issues/[id]/categories/route.ts",
  "issues/[id]/code-work/route.ts",
  "issues/[id]/comments/[commentId]/forge-reply/route.ts",
  "issues/[id]/commits/route.ts",
  "issues/[id]/feedback/route.ts",
  "issues/[id]/pull-request/route.ts",
  "issues/[id]/resources/route.ts",
  "issues/prompt-context/route.ts",
  "issues/semantic-search/route.ts",
  "projects/[id]/categories/order/route.ts",
  "projects/[id]/issue-pull-requests/route.ts",
  "projects/[id]/views/route.ts",
  "views/[id]/route.ts",
  "views/[id]/share/route.ts",
];

function routeFiles(folder: string): string[] {
  return readdirSync(join(API, folder)).flatMap((name) => {
    const path = `${folder}/${name}`;
    if (statSync(join(API, path)).isDirectory()) return routeFiles(path);
    return name === "route.ts" ? [path] : [];
  });
}

const source = (route: string) => readFileSync(join(API, route), "utf8");

/** The source of one exported handler, up to the next one. */
function handler(code: string, method: string): string {
  const start = code.indexOf(`export async function ${method}(`);
  if (start < 0) return "";
  const next = code.indexOf("export async function ", start + 1);
  return code.slice(start, next < 0 ? undefined : next);
}

describe("view share route actors", () => {
  it("classifies every board route as readable by a view guest or member-only", () => {
    expect(ROOTS.flatMap(routeFiles).sort()).toEqual([...GUEST_READ_ROUTES, ...MEMBER_ROUTES].sort());
  });

  it.each(GUEST_READ_ROUTES)("%s resolves the view guest before its session check, in GET only", (route) => {
    const code = source(route);
    const get = handler(code, "GET");
    expect(get).toMatch(/\bviewShareGuestOfRequest\(/);
    // The guest branch answers before the member path reads anything.
    expect(get.indexOf("viewShareGuestOfRequest(")).toBeLessThan(get.search(/\bgetAuthedUser(WithRlsReads)?\(/));
    for (const method of ["POST", "PUT", "PATCH", "DELETE"]) {
      expect(handler(code, method)).not.toMatch(/\bviewShareGuestOfRequest\(/);
    }
  });

  it.each(MEMBER_ROUTES)("%s never resolves a view guest", (route) => {
    const code = source(route);
    expect(code).not.toMatch(/\bviewShareGuestOfRequest\(/);
    expect(code).toMatch(/\bgetAuthedUser(WithRlsReads|Alongside)?\(/);
  });
});
