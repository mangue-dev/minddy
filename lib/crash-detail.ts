import { redactCapabilityPath } from "@/lib/analytics-consent";

/** Longest message kept in the report; a stack never fits a screenshot. */
const MAX_MESSAGE_LENGTH = 400;

/**
 * The error line of the crash report (MIN-945): the error's kind and message,
 * plus the server digest that matches a production log. A client component can
 * throw anything, so the value may not be an `Error`.
 */
export function crashDetail(thrown: unknown): string {
  const error: { name?: unknown; message?: unknown; digest?: unknown } =
    typeof thrown === "object" && thrown !== null ? thrown : { message: thrown };
  const name = typeof error.name === "string" && error.name ? error.name : "Error";
  const raw = typeof error.message === "string" ? error.message.replace(/\s+/g, " ").trim() : "";
  const message = raw.length > MAX_MESSAGE_LENGTH ? `${raw.slice(0, MAX_MESSAGE_LENGTH - 1)}…` : raw;
  const digest = typeof error.digest === "string" && error.digest ? ` (${error.digest})` : "";
  return `${message ? `${name}: ${message}` : name}${digest}`;
}

/**
 * The page named in the report: its path alone, since a query can hold what
 * the reader typed, and without the token of an invitation or share link.
 */
export function crashPage(pathname: string): string {
  return redactCapabilityPath(pathname);
}

/** The report as copied and sent: the rows on the screen, as a Markdown list. */
export function crashReportText(rows: readonly { label: string; value: string }[]): string {
  return rows.map(({ label, value }) => `- ${label}: ${value}`).join("\n");
}
