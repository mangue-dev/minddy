/**
 * Validates an attachment storage path that came from a client or from stored
 * metadata before it reaches an authorization check or the Storage API.
 *
 * Authorization reads the first segments (`projects/<id>` or `chat/<id>`), but
 * storage-js joins the raw path into the request URL without encoding it, and
 * the WHATWG URL parser collapses percent-encoded dot segments (`%2e%2e`). A
 * path that passes a literal `..` check could therefore address another
 * project's or user's object. This helper rejects every segment that is, or
 * decodes to, `.` or `..`, empty segments, backslashes and control characters.
 */
const MAX_STORAGE_PATH_LENGTH = 400;
// oxlint-disable-next-line no-control-regex -- control characters are exactly what this rejects
const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]/;

function fullyDecoded(segment: string): string | null {
  let current = segment;
  for (let round = 0; round < 4; round += 1) {
    if (!current.includes("%")) return current;
    let next: string;
    try {
      next = decodeURIComponent(current);
    } catch {
      return null;
    }
    if (next === current) return current;
    current = next;
  }
  return null;
}

export function isSafeStoragePath(path: string, minSegments = 3): boolean {
  if (!path || path.length > MAX_STORAGE_PATH_LENGTH) return false;
  if (path.includes("\\") || CONTROL_CHARACTERS.test(path)) return false;
  const segments = path.split("/");
  if (segments.length < minSegments) return false;
  for (const segment of segments) {
    if (!segment) return false;
    const decoded = fullyDecoded(segment);
    if (decoded === null) return false;
    if (decoded === "." || decoded === "..") return false;
    if (decoded.includes("/") || decoded.includes("\\") || CONTROL_CHARACTERS.test(decoded)) {
      return false;
    }
  }
  return true;
}
