import { normalizeMimeType } from "@/lib/inline-safe";

export type AttachmentPreviewKind = "image" | "document" | "audio" | "video";

/** Add a presentation preference without changing signed attachment parameters. */
export function withAttachmentPreviewTheme(src: string, theme: "light" | "dark"): string {
  const hashIndex = src.indexOf("#");
  const hash = hashIndex === -1 ? "" : src.slice(hashIndex);
  const base = hashIndex === -1 ? src : src.slice(0, hashIndex);
  const queryIndex = base.indexOf("?");
  const path = queryIndex === -1 ? base : base.slice(0, queryIndex);
  const params = new URLSearchParams(queryIndex === -1 ? "" : base.slice(queryIndex + 1));
  params.set("theme", theme);
  return `${path}?${params}${hash}`;
}

const CSV_MIME_TYPES: ReadonlySet<string> = new Set([
  "text/csv",
  "text/x-csv",
  "application/csv",
  "application/x-csv",
]);

/** Tab-separated tables, whose delimiter is known rather than detected. */
export function isTsvAttachment(
  rawMimeType: string | null | undefined,
  fileName?: string | null,
): boolean {
  return normalizeMimeType(rawMimeType) === "text/tab-separated-values" ||
    (typeof fileName === "string" && /\.tsv$/i.test(fileName.trim()));
}

/**
 * Recognize CSV and TSV exports, shown as a table, even when storage reports a
 * generic or Excel MIME type.
 */
export function isCsvAttachment(
  rawMimeType: string | null | undefined,
  fileName?: string | null,
): boolean {
  return CSV_MIME_TYPES.has(normalizeMimeType(rawMimeType)) ||
    (typeof fileName === "string" && /\.csv$/i.test(fileName.trim())) ||
    isTsvAttachment(rawMimeType, fileName);
}

/** Identify Markdown attachments by their user-visible filename. */
export function isMarkdownFileName(
  fileName: string | null | undefined,
): boolean {
  return typeof fileName === "string" && /\.md$/i.test(fileName.trim());
}

const PLAIN_TEXT_MIME_TYPES: ReadonlySet<string> = new Set([
  "text/plain",
  "text/x-log",
  "text/calendar",
  "text/vcard",
  "text/x-vcard",
  "application/toml",
  "application/x-ndjson",
  "application/x-yaml",
  "application/yaml",
]);

/**
 * Text files that browsers upload without a type, or with one they download
 * instead of showing. The name decides, so a TypeScript file announced as an
 * MPEG transport stream (`video/mp2t`) still reads as text.
 */
const PLAIN_TEXT_EXTENSIONS: ReadonlySet<string> = new Set([
  "txt", "text", "log",
  // Data and configuration
  "conf", "env", "har", "ini", "jsonl", "lock", "ndjson", "properties", "toml", "yaml", "yml",
  // Code
  "bash", "c", "cpp", "cs", "go", "gradle", "h", "java", "jsx", "kt", "rs", "sql", "swift", "ts",
  "tsx", "vue", "zsh",
  // Documents and exchange formats
  "diff", "eml", "ics", "mdx", "patch", "rst", "srt", "tex", "vcf",
]);

/** Files the plain text reader shows as they are written. */
export function isPlainTextAttachment(rawMimeType: string | null | undefined, fileName?: string | null): boolean {
  return PLAIN_TEXT_MIME_TYPES.has(normalizeMimeType(rawMimeType)) ||
    PLAIN_TEXT_EXTENSIONS.has(/\.([a-z]+)$/i.exec(fileName?.trim() ?? "")?.[1].toLowerCase() ?? "");
}

const DOCUMENT_MIME_TYPES: ReadonlySet<string> = new Set([
  "application/javascript",
  "application/json",
  "application/pdf",
  "application/xml",
  "application/xhtml+xml",
]);

/**
 * Return the browser surface that can display an attachment, or null when the
 * file should remain download-only. Active documents are rendered by the
 * sandboxed preview endpoint and iframe, never by the app document itself.
 */
export function attachmentPreviewKind(
  rawMimeType: string | null | undefined,
  fileName?: string | null,
): AttachmentPreviewKind | null {
  const mimeType = normalizeMimeType(rawMimeType);
  if (isMarkdownFileName(fileName) || isCsvAttachment(mimeType, fileName) || isPlainTextAttachment(mimeType, fileName)) {
    return "document";
  }
  // Rich Text is markup no browser renders: showing its source helps nobody.
  if (!mimeType || mimeType === "text/rtf") return null;

  if (mimeType.startsWith("audio/")) return "audio";
  if (mimeType.startsWith("video/")) return "video";
  if (mimeType.startsWith("image/") && mimeType !== "image/svg+xml") {
    return "image";
  }
  if (
    mimeType.startsWith("text/") ||
    DOCUMENT_MIME_TYPES.has(mimeType) ||
    mimeType.endsWith("+json") ||
    mimeType.endsWith("+xml")
  ) {
    return "document";
  }
  return null;
}
