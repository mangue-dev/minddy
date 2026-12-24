/**
 * The entry of the server-choice page shipped inside the desktop app
 * (MIN-781). `scripts/build-desktop.mjs` bundles it, without Next.js, into
 * `desktop/dist/welcome/`, which the shell serves from `minddy-app://welcome/`.
 *
 * Only the `DesktopWelcome` namespace of each catalog is imported, by name, and
 * `Common`, which names the primitives' own controls (a spinner's "Loading…"),
 * so the bundle carries a few kilobytes of copy rather than six full catalogs.
 */
import { createRoot } from "react-dom/client";
import { IntlProvider } from "next-intl";
import { Common as deCommon, DesktopWelcome as de } from "@/messages/de.json";
import { Common as enCommon, DesktopWelcome as en } from "@/messages/en.json";
import { Common as esCommon, DesktopWelcome as es } from "@/messages/es.json";
import { Common as frCommon, DesktopWelcome as fr } from "@/messages/fr.json";
import { Common as itCommon, DesktopWelcome as it } from "@/messages/it.json";
import { Common as ptBRCommon, DesktopWelcome as ptBR } from "@/messages/pt-BR.json";
import { resolveServerChoiceLocale, serverChoiceEnvironmentFromSearch, serverChoiceViewFromSearch } from "@/lib/desktop/server-choice";
import type { Locale } from "@/i18n/config";
import { DesktopServerChoice } from "./server-choice";

const CATALOGS: Record<Locale, { Common: typeof enCommon; DesktopWelcome: typeof en }> = {
  en: { Common: enCommon, DesktopWelcome: en },
  fr: { Common: frCommon, DesktopWelcome: fr },
  de: { Common: deCommon, DesktopWelcome: de },
  es: { Common: esCommon, DesktopWelcome: es },
  it: { Common: itCommon, DesktopWelcome: it },
  "pt-BR": { Common: ptBRCommon, DesktopWelcome: ptBR },
};

// No account, so no saved theme: follow the system, live.
const dark = window.matchMedia("(prefers-color-scheme: dark)");
const applyTheme = () => document.documentElement.classList.toggle("dark", dark.matches);
applyTheme();
dark.addEventListener("change", applyTheme);

// The window buttons' corner, as the server pages' pre-paint script marks it
// (`lib/theme-script.ts`): the logo clears the macOS buttons from frame one.
const platform = (window as { minddy?: { platform?: string } }).minddy?.platform;
if (platform === "darwin" || platform === "win32" || platform === "linux") {
  document.documentElement.setAttribute("data-desktop-platform", platform);
}

const locale = resolveServerChoiceLocale(navigator.languages);
document.documentElement.lang = locale;
document.title = CATALOGS[locale].DesktopWelcome.selfHostHeading;

createRoot(document.getElementById("root")!).render(
  <IntlProvider locale={locale} messages={CATALOGS[locale]}>
    <DesktopServerChoice env={serverChoiceEnvironmentFromSearch(location.search)} view={serverChoiceViewFromSearch(location.search)} />
  </IntlProvider>,
);
