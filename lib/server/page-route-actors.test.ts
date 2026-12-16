import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * MIN-1065: every page route decides WHO it serves through one of two doors.
 *
 * `resolvePageActor` (or `shareGuestOfRequest`, its form for the routes that
 * read through the session's RLS client) serves a member or a share guest;
 * `requireMember` serves members only. A route that calls `getAuthedUser`
 * directly would work, and would silently be closed to guests today and open
 * to a mistake tomorrow: the list below is the decision, written once.
 */

const ROOT = join(process.cwd(), "app/api/projects/[id]/pages");

/** Routes a share guest may reach, when their link grants the gesture. */
const GUEST_ROUTES = [
  "[pageId]/export/route.ts",
  "route.ts",
  "[pageId]/route.ts",
  "[pageId]/backlinks/route.ts",
  "[pageId]/collaboration/route.ts",
  "[pageId]/comments/route.ts",
  "[pageId]/comments/[commentId]/route.ts",
  "[pageId]/comments/[commentId]/resolve/route.ts",
  "[pageId]/database/route.ts",
  "[pageId]/database/views/route.ts",
  "[pageId]/database/views/[viewId]/route.ts",
  "[pageId]/events/route.ts",
  "[pageId]/files/route.ts",
  "[pageId]/icon/route.ts",
  "[pageId]/restore/route.ts",
  "files/[fileId]/route.ts",
];

/** Routes of the project as a whole: sharing, copying out, importing, searching, history. */
const MEMBER_ROUTES = [
  "[pageId]/duplicate/route.ts",
  "[pageId]/import/route.ts",
  "[pageId]/share/route.ts",
  "[pageId]/share-live/route.ts",
  "[pageId]/versions/route.ts",
  "[pageId]/versions/[versionId]/route.ts",
  "[pageId]/versions/[versionId]/restore/route.ts",
  "import-plan/route.ts",
  "search/route.ts",
];

function routeFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return routeFiles(path);
    return name === "route.ts" ? [relative(ROOT, path)] : [];
  });
}

const source = (route: string) => readFileSync(join(ROOT, route), "utf8");

describe("page route actors", () => {
  it("classifies every page route as guest-capable or member-only", () => {
    expect(routeFiles(ROOT).sort()).toEqual([...GUEST_ROUTES, ...MEMBER_ROUTES].sort());
  });

  it.each(GUEST_ROUTES)("%s resolves its actor through the share-aware boundary", (route) => {
    const code = source(route);
    expect(code).toMatch(/\b(resolvePageActor|shareGuestOfRequest)\(/);
    // The plain session check is only left where a member reads through RLS,
    // after the guest branch has answered.
    if (/\bgetAuthedUser(WithRlsReads)?\(/.test(code)) {
      expect(code).toMatch(/\bshareGuestOfRequest\(/);
    }
  });

  it.each(MEMBER_ROUTES)("%s refuses a share guest", (route) => {
    const code = source(route);
    expect(code).toMatch(/\brequireMember\(/);
    expect(code).not.toMatch(/\b(resolvePageActor|shareGuestOfRequest|getAuthedUser)\(/);
  });
});
