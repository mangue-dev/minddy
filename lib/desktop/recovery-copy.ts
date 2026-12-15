/**
 * The words of the desktop shell's recovery dialogs, in the app's language
 * (MIN-1179).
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
