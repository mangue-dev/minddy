// The attachment library (MIN-1044): what the server lists and the page
// shows. Pure and shared by lib/server/library.ts, the route and the view.

/** Where a file comes from: a ticket or objective resource, a page file, an
    image written into a text, or a file of a Numo conversation. */
export const LIBRARY_SOURCES = ["resource", "page", "inline", "numo"] as const;
export type LibrarySource = (typeof LIBRARY_SOURCES)[number];

export const LIBRARY_FILE_TYPES = ["image", "pdf", "document", "other"] as const;
export type LibraryFileType = (typeof LIBRARY_FILE_TYPES)[number];

/** What a file can be in. The first five are mention targets and draw the
    usual pill; a Numo conversation and a feedback post have none. */
export type LibraryLocationKind =
  | "issue" | "objective" | "page" | "routine" | "scratchpad"
  | "conversation" | "feedback";

export interface LibraryLocation {
  kind: LibraryLocationKind;
  id: string;
  projectId: string | null;
  /** The target's label as the reader may see it; null where the page names
      it itself (the notebook, a conversation, a feedback post). */
  label: string | null;
  /** The file is in a comment of this element, not in the element itself. */
  inComment: boolean;
  /** Figures of the target's pill, as `/api/mentions/resolve` gives them. */
  issueStatus?: string;
  objectiveStatus?: string;
  icon?: string | null;
  database?: boolean;
}

export interface LibraryItem {
  /** Unique in the library: the row id of a resource or page file, the
      object path of an indexed file. */
  id: string;
  source: LibrarySource;
  /** Null for an image written into a text: it has no file name. */
  name: string | null;
  type: LibraryFileType;
  mimeType: string | null;
  sizeBytes: number | null;
  createdAt: string;
  createdBy: string | null;
  /** The project whose members may open the file; null for a personal one. */
  projectId: string | null;
  /** The same-origin address that serves the bytes. */
  url: string;
  /** The object's path in the private bucket, which the shared file reader
      opens by; the read route checks access to it again. */
  storagePath: string;
  /** At least one: a file whose every location is gone is not listed. */
  locations: LibraryLocation[];
}

export interface LibraryFilters {
  type?: LibraryFileType | null;
  projectId?: string | null;
  source?: LibrarySource | null;
  /** Matched against file names, case-insensitively. */
  search?: string | null;
  cursor?: string | null;
  limit?: number;
}

export interface LibraryPage {
  items: LibraryItem[];
  /** Null once everything has been listed. A page can be short, or empty,
      and still have one: filters apply after the files are read. */
  nextCursor: string | null;
  /** The index of images and Numo files is still catching up on history, so
      some are missing for now. */
  indexing: boolean;
}

export const LIBRARY_PAGE_SIZE = 60;
export const LIBRARY_MAX_PAGE_SIZE = 120;
export const LIBRARY_MAX_SEARCH_LENGTH = 120;

const DOCUMENT_TYPES: ReadonlySet<string> = new Set([
  "application/json", "application/xml", "application/rtf", "application/msword",
  "application/vnd.ms-excel", "application/vnd.ms-powerpoint",
  "application/vnd.oasis.opendocument.text", "application/vnd.oasis.opendocument.spreadsheet",
  "application/vnd.oasis.opendocument.presentation",
]);

/** The family a file is filtered by. An image written into a text has no
    recorded type: it is an image by construction. */
export function libraryFileType(mimeType: string | null, source: LibrarySource): LibraryFileType {
  const type = (mimeType ?? "").toLowerCase().split(";", 1)[0].trim();
  if (!type) return source === "inline" ? "image" : "other";
  if (type.startsWith("image/")) return "image";
  if (type === "application/pdf") return "pdf";
  if (type.startsWith("text/") || DOCUMENT_TYPES.has(type) ||
      type.startsWith("application/vnd.openxmlformats-officedocument.")) return "document";
  return "other";
}

export function isLibrarySource(value: unknown): value is LibrarySource {
  return (LIBRARY_SOURCES as readonly unknown[]).includes(value);
}

export function isLibraryFileType(value: unknown): value is LibraryFileType {
  return (LIBRARY_FILE_TYPES as readonly unknown[]).includes(value);
}
