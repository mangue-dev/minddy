import type { CSSProperties } from "react";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import ClaudeCode from "@lobehub/icons/es/ClaudeCode/components/Mono";
import Codex from "@lobehub/icons/es/Codex/components/Mono";
import Cursor from "@lobehub/icons/es/Cursor/components/Mono";
import GeminiCli from "@lobehub/icons/es/GeminiCLI/components/Mono";
import OpenCode from "@lobehub/icons/es/OpenCode/components/Mono";
import Windsurf from "@lobehub/icons/es/Windsurf/components/Mono";
import type { Locale } from "@/i18n/config";
import { AppIcon } from "@/components/icon";
import { getLatestHighlight } from "@/lib/server/changelog";
import { signupHref } from "@/lib/env";
import { localizedHref } from "@/lib/locale-href";
import { cn } from "@/lib/utils";
import { BAND_TONES } from "./card-tones";
import { FilmButton } from "./film-button";
import { HeroApp } from "./figures/hero-app";
import { TrackedCta } from "./tracked-cta";

/**
 * The narrated versions of the landing film, rendered from `video/landing/`
 * and published to `public/videos/landing/` by `video/tools/publish.mjs`
 * (docs/marketing-video.md). The length is cut to whole seconds, as a player
 * shows it.
 */
const FILM_SECONDS: Record<Locale, number> = { en: 78, fr: 79, de: 79, es: 79, it: 78, "pt-BR": 78 };

const CTA =
  "flex h-[54px] items-center justify-center gap-2.5 rounded-full px-5 text-[17px] font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring";

const TOOL_LINK = "rounded-sm transition-opacity hover:opacity-65 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring";

/** What the visitor already uses: the three agents minddy launches, then the MCP clients. Each opens its setup page. */
const TOOLS = [
  { name: "Claude Code", path: "/mcp/claude-code", Logo: ClaudeCode },
  { name: "Codex", path: "/mcp/codex", Logo: Codex },
  { name: "OpenCode", path: "/mcp/opencode", Logo: OpenCode },
  { name: "Cursor", path: "/mcp/cursor", Logo: Cursor },
  { name: "Gemini CLI", path: "/mcp/gemini-cli", Logo: GeminiCli },
  { name: "Windsurf", path: "/mcp/windsurf", Logo: Windsurf },
  { name: "VS Code", path: "/mcp/vs-code", Logo: null },
] as const;

/**
 * The title and the two calls to action on a band of color that starts under
 * the navigation, then minddy itself, which fades into the page below.
 */
export async function Hero() {
  const locale = (await getLocale()) as Locale;
  const [t, tLanding, news] = await Promise.all([
    getTranslations("LandingPage"),
    getTranslations("Landing"),
    getLatestHighlight(locale),
  ]);
  const title = t("heroTitle");
  const words = title.split(/\s+/).filter(Boolean);
  // The buttons start as the last word lands (0.06 s per word).
  const wordsDelay = Math.min(words.length, 8) * 0.06;
  const seconds = FILM_SECONDS[locale];
  const film = `/videos/landing/${locale}`;
  const language = new Intl.DisplayNames([locale], { type: "language" }).of(locale) ?? locale;

  return (
    <>
      {/* Pulled up behind the navigation bar, which is transparent at the top of the page. */}
      <section className={cn("relative -mt-[76px] overflow-hidden pt-[76px]", BAND_TONES.sky)}>
        <div className="mx-auto w-full max-w-[1288px] px-6 pt-8 md:pt-[68px] md:text-center">
          {news && (
            <Link
              href={`${localizedHref("/changelog", locale)}#${news.id}`}
              className="hero-reveal group mb-6 inline-flex min-h-11 max-w-full items-center gap-2 rounded-full bg-background py-2 pr-3 pl-2 text-sm font-medium text-foreground transition-colors hover:bg-background/80 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring md:mb-8 md:gap-2.5 md:pr-4 md:text-[15px]"
            >
              <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-[13px] md:text-sm", BAND_TONES.lavender)}>{t("newsLabel")}</span>
              <span className="min-w-0 truncate">{news.title}</span>
              <AppIcon icon={ArrowRight01Icon} className="size-4 shrink-0 text-muted-foreground transition-transform max-md:hidden group-hover:translate-x-0.5 motion-reduce:transform-none" />
            </Link>
          )}
          {/* The title comes in word by word, then the rest follows
              (`hero-word`, `hero-reveal` in globals.css): played on load,
              above the fold, with no observer. The full sentence stays in
              aria-label, the words are hidden from screen readers. */}
          <h1
            aria-label={title}
            className="mx-auto max-w-[9.4em] md:max-w-[12.6em] text-[clamp(3rem,6.67vw,6rem)] leading-[1.06] font-medium tracking-[-0.055em] text-balance text-foreground md:leading-none"
          >
            <span aria-hidden="true">
              {words.map((word, i) => (
                <span key={i}>
                  {i > 0 ? " " : null}
                  <span className="hero-word" style={{ "--hero-i": i } as CSSProperties}>
                    {word}
                  </span>
                </span>
              ))}
            </span>
          </h1>
          <p
            className="hero-reveal mt-4 text-[17px] leading-[1.55] font-medium text-pretty text-[#3b5068] md:mx-auto md:mt-8 md:max-w-[600px] md:text-[21px] md:leading-normal md:text-balance dark:text-[#b9c9dc]"
            style={{ "--hero-d": wordsDelay - 0.12 } as CSSProperties}
          >
            {t("heroSubtitle")}
          </p>
          <div
            className="hero-reveal mt-5 flex flex-col gap-2.5 md:mt-8 md:flex-row md:justify-center md:gap-3.5"
            style={{ "--hero-d": wordsDelay } as CSSProperties}
          >
            <TrackedCta location="hero" href={signupHref()} className={cn(CTA, "bg-foreground text-background hover:bg-foreground/85 md:min-w-[240px]")}>
              {tLanding("heroCtaPrimary")}
            </TrackedCta>
            <FilmButton
              className={cn(CTA, "bg-background text-foreground hover:bg-background/80 md:min-w-[224px]")}
              film={{
                src: `${film}.mp4`,
                poster: `${film}-poster.webp`,
                captions: `${film}.vtt`,
                language: locale,
                captionsLabel: language.charAt(0).toLocaleUpperCase(locale) + language.slice(1),
                seconds,
                title: tLanding("filmTitle"),
                labels: {
                  start: tLanding("filmPlay"),
                  play: tLanding("filmResume"),
                  pause: tLanding("filmPause"),
                  mute: tLanding("filmMute"),
                  unmute: tLanding("filmUnmute"),
                  showCaptions: tLanding("filmShowCaptions"),
                  hideCaptions: tLanding("filmHideCaptions"),
                  fullscreen: tLanding("filmFullscreen"),
                  exitFullscreen: tLanding("filmExitFullscreen"),
                  seek: tLanding("filmSeek"),
                  // The player fills the two times in as the film plays.
                  time: tLanding("filmTime", { current: "{current}", total: "{total}" }),
                },
              }}
            >
              <svg viewBox="0 0 12 14" aria-hidden className="h-3.5 w-3 fill-current">
                <path d="M0 2.2C0 .6 1.6-.4 2.9.4l7.8 4.6a2.4 2.4 0 0 1 0 4L2.9 13.6C1.6 14.4 0 13.4 0 11.8Z" />
              </svg>
              {t("watchVideo")}
              <time dateTime={`PT${Math.floor(seconds / 60)}M${seconds % 60}S`} className="text-muted-foreground tabular-nums">
                {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
              </time>
            </FilmButton>
          </div>
        </div>
        <div
          style={{ "--hero-d": wordsDelay + 0.12 } as CSSProperties}
          className="hero-reveal hero-reveal-media mt-10 md:mt-12 md:px-6"
        >
          <HeroApp />
        </div>
        {/* The picture has no lower edge: the band dissolves into the page. */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[250px] bg-linear-to-t from-background from-10% to-transparent max-md:h-[180px]" />
      </section>

      <section aria-labelledby="works-with" className="mx-auto w-full max-w-[1288px] overflow-hidden px-6 py-9 md:py-14 xl:flex xl:items-center xl:justify-between">
        <h2 id="works-with" className="text-[15px] font-medium text-muted-foreground md:text-base">
          <Link href={localizedHref("/mcp", locale)} className={TOOL_LINK}>{t("worksWith")}</Link>
        </h2>
        {/* On a narrow screen the row runs off to the right and scrolls. */}
        <ul className="-mx-6 mt-5 flex gap-7 overflow-x-auto px-6 [scrollbar-width:none] md:gap-10 xl:mx-0 xl:mt-0 xl:overflow-visible xl:px-0">
          {TOOLS.map(({ name, path, Logo }) => (
            <li key={name} className="shrink-0">
              <Link href={localizedHref(path, locale)} className={cn(TOOL_LINK, "flex min-h-8 items-center gap-2.5 text-base font-medium whitespace-nowrap md:text-[17px]")}>
              {Logo ? (
                <Logo aria-hidden size={22} />
              ) : (
                <span aria-hidden className="size-[22px] bg-current [mask:url(/agents/vscode.svg)_center/contain_no-repeat]" />
              )}
              {name}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
