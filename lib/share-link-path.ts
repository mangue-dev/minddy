/** What a share link opens: a board view, or a page (a database is a page). */
export type ShareLinkKind = "view" | "page";

/** The public address of a share link, the only place its two prefixes are written. */
export function shareLinkPath(kind: ShareLinkKind, token: string): string {
  return `/${kind === "view" ? "share" : "p"}/${token}`;
}
