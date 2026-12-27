import type { AppIcon } from "@/components/icon";

import { foldSearchText } from "./search-fold";

export interface SlashSearchOption {
  label: string;
  description: string;
  keywords?: readonly string[];
}

export interface ComposerMenuTrigger {
  /** "/" alone: skills are also mentioned with "@" since MIN-872, and the
      former "$" menu is gone. */
  prefix: "/";
  query: string;
}

export interface ActiveComposerMenuQuery extends ComposerMenuTrigger {
  /** Offset of the triggering character in the text node. */
  start: number;
  /** Caret offset in the text node. */
  end: number;
}

const ACTIVE_COMPOSER_MENU = /(^|[\t \u00a0\r\n])(\/)([^/\r\n]*)$/;
/** The exit gestures of lib/mention-menu.ts: a space after the bare prefix,
    or two spaces (macOS: a period and a space) once a query is typed. */
const QUERY_EXIT = /^[ \u00a0]|[ \u00a0]{2}|\.[ \u00a0]$/;

/** Read a command or skill picker trigger from a single-line composer value. */
export function composerMenuTrigger(text: string): ComposerMenuTrigger | null {
  const prefix = text[0];
  if (prefix !== "/" || /[\r\n]/.test(text)) return null;
  return { prefix, query: text.slice(1) };
}

/** Read a command or skill query immediately before the composer caret. */
export function findActiveComposerMenuQuery(
  textBeforeCaret: string,
): ActiveComposerMenuQuery | null {
  const match = ACTIVE_COMPOSER_MENU.exec(textBeforeCaret);
  if (!match) return null;
  const query = match[3];
  const prefix = match[2];
  if (
    query === undefined ||
    prefix !== "/" ||
    QUERY_EXIT.test(query)
  ) {
    return null;
  }

  const start = (match.index ?? 0) + (match[1]?.length ?? 0);
  return {
    start,
    end: textBeforeCaret.length,
    prefix,
    query,
  };
}

/**
 * A command the "/" menu offers at the start of a message: a code agent's
 * CLI command, written as is into the message, or a workflow, attached to it.
 */
export interface ComposerCommand {
  name: string;
  /** Already in the reader's language when the host has a translation. */
  description: string;
  /** What the command takes after its name (`[instructions]`). */
  argumentHint?: string;
  /**
   * What choosing it does, for an entry that is no command of the CLI: the
   * typed query is removed from the message and nothing is written.
   */
  onSelect?: () => void;
  icon?: AppIcon;
}

/**
 * The commands that match what was typed after the "/", best first: names
 * that start with it, then names that contain it, then descriptions that do.
 */
export function filterComposerCommands<T extends ComposerCommand>(commands: readonly T[], query: string): T[] {
  const typed = foldSearchText(query.trim());
  if (!typed) return [...commands];
  const starts: T[] = [];
  const names: T[] = [];
  const descriptions: T[] = [];
  for (const command of commands) {
    const name = foldSearchText(command.name);
    if (name.startsWith(typed)) starts.push(command);
    else if (name.includes(typed)) names.push(command);
    else if (foldSearchText(command.description).includes(typed)) descriptions.push(command);
  }
  return [...starts, ...names, ...descriptions];
}

/** Match slash entries by visible copy and optional cross-locale aliases. */
export function filterSlashOptions<T extends SlashSearchOption>(
  options: readonly T[],
  query: string,
): T[] {
  const normalized = foldSearchText(query.trim());
  return options.filter((option) =>
    normalized
      ? [option.label, option.description, ...(option.keywords ?? [])].some((term) =>
          foldSearchText(term).includes(normalized),
        )
      : true,
  );
}
