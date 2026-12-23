"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { setLocaleCookie } from "@/lib/set-locale";
import { switchLocaleHref } from "@/lib/locale-href";
import type { Locale } from "@/i18n/config";
import { resolveDocumentationPath } from "@/lib/documentation-core.mjs";

/**
 * The public footer language switcher.
 *
 * Taken out of the footer to be loaded LAZILY (MIN-100). A `Select`
 * Radix pulls the floating positioner (`react-popper` + `floating-ui`): measured
 * on the landing, **46 KB gzipped in the initial bundle** — the second post
 * after the framework — for a list of two languages, in the footer of page,
 * which only opens on click. See `marketing-footer.tsx` for mounting.
 */
export function LanguageSwitcher() {
  const tLang = useTranslations("Language");
  const locale = useLocale() as Locale;
  const [selected, setSelected] = useState<Locale>(locale);
  const [, startTransition] = useTransition();
  const router = useRouter();
  const pathname = usePathname();

  // Change language CHANGE URL on the public site (MIN-88): `/pricing`
  // becomes `/fr/tarifs`. The cookie alone wasn't enough — it refreshed the
  // page in French leaving the URL announcing the English, what the canonical
  // and the hreflang immediately contradicted. On the internal app (no URL
  // localized), `switchLocaleHref` returns `null` and we just have the cookie.
  const handleLocaleChange = async (value: string) => {
    const next = value as Locale;
    setSelected(next);
    await setLocaleCookie(next);
    const target = switchLocaleHref(pathname, next);
    // A document navigation refreshes the shared root layout's locale provider.
    if (target && resolveDocumentationPath(pathname)) {
      window.location.assign(`${target}${window.location.hash}`);
      return;
    }
    startTransition(() => (target ? router.push(`${target}${window.location.hash}`) : router.refresh()));
  };

  return (
    <Select value={selected} onValueChange={handleLocaleChange}>
      {/* `aria-label`: the Select trigger only returns the chosen
 value ("French"), so a screen reader announced a
 drop-down list without knowing what it sets — and the
 `button-name` audit failed on all public pages. */}
      {/* The negative margin cancels the trigger's inner padding (`px-3.5`):
          the label and its chevron end on the footer's right edge. */}
      <SelectTrigger
        aria-label={tLang("title")}
        className="-mr-3.5 h-8 w-auto bg-transparent text-[15px] font-medium text-foreground md:text-sm"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="fr"><span lang="fr">Français</span></SelectItem>
        <SelectItem value="en"><span lang="en">English</span></SelectItem>
        <SelectItem value="de"><span lang="de">Deutsch</span></SelectItem>
        <SelectItem value="pt-BR"><span lang="pt-BR">Português (Brasil)</span></SelectItem>
        <SelectItem value="it"><span lang="it">Italiano</span></SelectItem>
        <SelectItem value="es"><span lang="es">Español</span></SelectItem>
      </SelectContent>
    </Select>
  );
}
