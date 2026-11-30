import { NextResponse, type NextRequest } from "next/server";

import {
  LIBRARY_MAX_SEARCH_LENGTH, isLibraryFileType, isLibrarySource,
} from "@/lib/library";
import { getAuthedUser } from "@/lib/server/api-auth";
import { listLibrary } from "@/lib/server/library";
import { rateLimitRefusal } from "@/lib/server/session-rate-limit";

const NO_STORE = { "Cache-Control": "private, no-store" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_CURSOR_LENGTH = 512;
/** A page reads and decodes several stores: well under what a person scrolls. */
const PAGES_PER_MINUTE = 120;

/**
 * GET /api/library — the files the signed-in reader may see, newest first
 * (MIN-1044). Query: `type` (image, pdf, document, other), `source`
 * (resource, page, inline, numo), `project` (a project id), `q` (part of a
 * file name), `cursor` and `limit`. Answer: `{ items, nextCursor, indexing }`;
 * see `LibraryPage` in lib/library.ts. Read-only: nothing here changes a file.
 */
export async function GET(request: NextRequest) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const limited = rateLimitRefusal(auth.user.id, "library", { limit: PAGES_PER_MINUTE });
  if (limited) return limited;

  const params = request.nextUrl.searchParams;
  const invalid = () => NextResponse.json({ error: "Invalid library query" }, { status: 400, headers: NO_STORE });
  const type = params.get("type");
  const source = params.get("source");
  const project = params.get("project");
  const search = params.get("q");
  const cursor = params.get("cursor");
  const rawLimit = params.get("limit");
  const limit = rawLimit === null ? undefined : Number(rawLimit);
  if ((type !== null && !isLibraryFileType(type)) || (source !== null && !isLibrarySource(source)) ||
      (project !== null && !UUID.test(project)) ||
      (search !== null && search.length > LIBRARY_MAX_SEARCH_LENGTH) ||
      (cursor !== null && cursor.length > MAX_CURSOR_LENGTH) ||
      (limit !== undefined && (!Number.isSafeInteger(limit) || limit < 1))) {
    return invalid();
  }

  try {
    const page = await listLibrary(auth.user.id, {
      type: type !== null && isLibraryFileType(type) ? type : null,
      source: source !== null && isLibrarySource(source) ? source : null,
      projectId: project, search, cursor, limit,
    });
    return NextResponse.json(page, { headers: NO_STORE });
  } catch (error) {
    console.error("[library] list_failed", (error as Error).message);
    return NextResponse.json({ error: "Unable to list the library" }, { status: 500, headers: NO_STORE });
  }
}
