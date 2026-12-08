import { getLocale, getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/config";
import { FilmPlayer } from "./film-player";
import { Reveal, RevealHeading } from "./reveal";

/**
 * The narrated versions of the landing film, rendered from `video/landing/`
 * and published to `public/videos/landing/` by `video/tools/publish.mjs`
 * (docs/marketing-video.md). A page in another language plays the English
 * one, with its captions on. `seconds` is the length cut to whole seconds,
 * as a player shows it.
 */
const FILMS: Partial<Record<Locale, { seconds: number }>> = {
  en: { seconds: 78 },
  fr: { seconds: 79 },
  de: { seconds: 79 },
  es: { seconds: 79 },
  it: { seconds: 78 },
  "pt-BR": { seconds: 78 },
};

/** The film, right under the hero: the whole product in one go, for those who would rather watch than read. */
export async function SectionFilm() {
  const [t, locale] = await Promise.all([getTranslations("Landing"), getLocale() as Promise<Locale>]);
  const language: Locale = FILMS[locale] ? locale : "en";
  const { seconds } = FILMS[language]!;
  const base = `/videos/landing/${language}`;
  const name = new Intl.DisplayNames([language], { type: "language" }).of(language) ?? language;

  return (
    <section id="film" aria-labelledby="film-title" className="scroll-mt-24 px-4 py-16 sm:px-6 sm:py-20">
      <div className="mx-auto max-w-5xl">
        <span id="film-title" className="contents">
          <RevealHeading
            text={t("filmTitle")}
            className="text-center text-3xl leading-tight font-medium tracking-[-0.035em] text-balance sm:text-4xl"
          />
        </span>
        <Reveal delay={0.1} className="mt-8 sm:mt-10">
          <FilmPlayer
            src={`${base}.mp4`}
            poster={`${base}-poster.webp`}
            captions={`${base}.vtt`}
            language={language}
            captionsLabel={name.charAt(0).toLocaleUpperCase(language) + name.slice(1)}
            captionsOn={language !== locale}
            seconds={seconds}
            labels={{
              start: t("filmPlay"),
              play: t("filmResume"),
              pause: t("filmPause"),
              mute: t("filmMute"),
              unmute: t("filmUnmute"),
              showCaptions: t("filmShowCaptions"),
              hideCaptions: t("filmHideCaptions"),
              fullscreen: t("filmFullscreen"),
              exitFullscreen: t("filmExitFullscreen"),
              seek: t("filmSeek"),
              // The player fills the two times in as the film plays.
              time: t("filmTime", { current: "{current}", total: "{total}" }),
            }}
          />
        </Reveal>
        {language !== locale && (
          <p className="mt-4 text-center text-sm text-muted-foreground">{t("filmInEnglish")}</p>
        )}
      </div>
    </section>
  );
}
