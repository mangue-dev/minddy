import type { DocumentationArticle, DocumentationSearchEntry } from "./documentation";
import type { Locale } from "../i18n/config";
export const documentationLocales: Locale[];
export const documentationRoots: Record<Locale, string>;
export const manualLinkPaths: ReadonlySet<string>;
export type ShareHighlightTone = "neutral" | "lavender" | "sage" | "butter" | "sky" | "peach";
export type ShareHighlightIcon =
  | "agent" | "api" | "book" | "chart" | "chat" | "checklist" | "cloud" | "code" | "compass" | "computer" | "cycle"
  | "database" | "file" | "filter" | "folder" | "git" | "inbox" | "issue" | "lock" | "mail" | "model" | "note"
  | "notification" | "numo" | "objective" | "plug" | "rocket" | "routine" | "server" | "settings" | "share" | "shield"
  | "team" | "tool" | "trash" | "upload" | "user";
export interface ShareHighlight { text: string; tone: ShareHighlightTone; icon?: ShareHighlightIcon }
export const shareHighlightTones: ShareHighlightTone[];
export const shareHighlightIcons: ShareHighlightIcon[];
export function splitShareTitle(title: string, highlights: readonly ShareHighlight[]): { text: string; highlight?: ShareHighlight }[] | null;
export function documentationPath(id: string | null, locale: Locale | string): string;
export const OFFICIAL_DOCUMENTATION_ORIGIN: "https://www.minddy.app";
export function documentationHref(
  id: string | null,
  locale: Locale | string,
  options: { edition: "cloud" | "self-hosted"; section?: string },
): string;
export interface DocumentationLegacyRoute {
  article: string; section: string; sections: Record<string, string>;
}
export function migratedDocumentationHref(id: string, locale: Locale, route: DocumentationLegacyRoute | undefined, search?: string, hash?: string): string | null;
export function resolveDocumentationPath(pathname: string): { locale: Locale; id: string | null } | null;
export function localizeDocumentationLink(href: string | undefined, locale: Locale): string | undefined;
export function parseDocumentation(raw: string): DocumentationArticle;
export function documentationBlocks(content: string): { id: string | null; title: string | null; level: number; content: string }[];
export function normalizeDocumentationText(text: string): string;
export function isPublishedDocumentation(article: DocumentationArticle, variants: DocumentationArticle[]): boolean;
export interface DocumentationSearchResult {
  id: string; title: string; summary: string; href: string; excerpt: string; score: number;
}
export function searchDocumentation(articles: DocumentationSearchEntry[], query: string, limit?: number): DocumentationSearchResult[];
