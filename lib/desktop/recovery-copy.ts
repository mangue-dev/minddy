/**
 * The words of the desktop shell's dialogs, in the app's language: recovery
 * (MIN-1179), the trust a repository's own agent settings need (MIN-1275), the
 * removal of the local instance and the reason macOS gives with its password
 * window (MIN-1297).
 *
 * These dialogs belong to the main process, which has no next-intl: it reads
 * the `DesktopRecovery` namespace of each catalog directly. The named JSON
 * imports let esbuild keep only that namespace in `desktop/dist/main.js`,
 * whose size `scripts/build-desktop.mjs` caps.
 */
import { DesktopRecovery as de } from "@/messages/de.json";
import { DesktopRecovery as en } from "@/messages/en.json";
import { DesktopRecovery as es } from "@/messages/es.json";
import { DesktopRecovery as fr } from "@/messages/fr.json";
import { DesktopRecovery as it } from "@/messages/it.json";
import { DesktopRecovery as ptBR } from "@/messages/pt-BR.json";
import { supportedLocaleForTag, type Locale } from "@/i18n/config";
import { resolveServerChoiceLocale } from "./server-choice";
import type { WindowStall } from "./window-stall-recovery";

export type DesktopRecoveryMessages = typeof en;

const CATALOG: Record<Locale, DesktopRecoveryMessages> = { en, fr, de, es, it, "pt-BR": ptBR };

/**
 * The language of the window: the interface language the page saved in its
 * `NEXT_LOCALE` cookie, else the first system language minddy supports.
 */
export function desktopRecoveryLocale(
  cookieLocale: string | null | undefined,
  systemLanguages: readonly string[],
): Locale {
  return supportedLocaleForTag(cookieLocale) ?? resolveServerChoiceLocale(systemLanguages);
}

export function desktopRecoveryMessages(locale: Locale): DesktopRecoveryMessages {
  return CATALOG[locale];
}

/** What `dialog.showMessageBox` shows when a window stalls. */
export function stallPromptCopy(reason: WindowStall, messages: DesktopRecoveryMessages) {
  return {
    title: messages.title,
    message: reason === "loading" ? messages.loading : messages.unresponsive,
    detail: messages.detail,
    buttons: [messages.wait, messages.recover],
  };
}

/** What `dialog.showMessageBox` shows when the window could not restart. */
export function restartFailedCopy(messages: DesktopRecoveryMessages) {
  return {
    message: messages.failedMessage,
    detail: messages.failedDetail,
    buttons: [messages.close],
  };
}

/** Why macOS asks for the password, in the system's own window. */
export function dockerPasswordCopy(messages: DesktopRecoveryMessages): string {
  return messages.dockerPasswordPrompt;
}

/** What `dialog.showMessageBox` asks before the local instance is removed: cancel, keep the data, delete it. */
export function uninstallCopy(messages: DesktopRecoveryMessages) {
  return {
    message: messages.uninstallMessage,
    detail: messages.uninstallDetail,
    buttons: [messages.uninstallCancel, messages.uninstallKeep, messages.uninstallDelete],
  };
}

/** Settings files named in the trust question; the rest are counted. */
const TRUST_FILES_SHOWN = 6;

/** A file's name as the repository wrote it, which must not add lines of its own to the question. */
function oneLine(name: string): string {
  return name.replace(/[\p{C}\p{Zl}\p{Zp}]/gu, " ");
}

/** What `dialog.showMessageBox` asks before a repository's own agent settings load. */
export function repositoryTrustCopy(question: { repository: string; files: readonly string[] }, messages: DesktopRecoveryMessages) {
  const shown = question.files.slice(0, TRUST_FILES_SHOWN);
  const more = question.files.length - shown.length;
  return {
    message: messages.trustMessage.replace("{folder}", () => question.repository.split(/[\\/]/).pop() || question.repository),
    detail: [messages.trustDetail, [question.repository, ...shown.map(oneLine), ...(more > 0 ? [`+ ${more}`] : [])].join("\n")]
      .join("\n\n"),
    buttons: [messages.trustWithout, messages.trustAccept],
  };
}
