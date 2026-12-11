import type { Locale } from "@/i18n/config";
import { APP_STORE_URL } from "@/lib/desktop/install-prompt";
import { cn } from "@/lib/utils";

/**
 * Apple's official "Download on the App Store" badges, black, one per locale,
 * from Apple's marketing toolbox. Apple's guidelines forbid altering them, so
 * they are shown as files rather than redrawn. Widths are at a 40-unit height.
 */
const BADGE_WIDTHS: Record<Locale, number> = {
  en: 119.66407,
  fr: 126.50751,
  de: 119.66407,
  es: 119.66407,
  it: 119.66407,
  "pt-BR": 119.66407,
};

const BADGE_HEIGHT = 48;

/** The official App Store badge, linking to the minddy listing. */
export function AppStoreBadge({ locale, alt, className }: {
  locale: Locale;
  /** The badge's wording in the page's language, e.g. "Download on the App Store". */
  alt: string;
  className?: string;
}) {
  return (
    <a href={APP_STORE_URL}
      className={cn("inline-flex w-fit shrink-0 rounded-[0.6rem] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current", className)}>
      <img src={`/badges/app-store/${locale}.svg`} alt={alt}
        width={Math.round((BADGE_WIDTHS[locale] * BADGE_HEIGHT) / 40)} height={BADGE_HEIGHT} className="block" />
    </a>
  );
}
