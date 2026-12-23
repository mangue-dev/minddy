"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type ReactElement } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { FavouriteIcon, MinusSignIcon, PlusSignIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "@/lib/utils";
import { MinddyLogo } from "@/components/minddy-logo";
import { CopyButton } from "@/components/marketing/copy-button";
import { MotionPauseButton } from "@/components/marketing/motion-pause";
import { MentionRows } from "@/components/marketing/mention-rows";
import { localizedHref } from "@/lib/locale-href";
import { ENV_LOGO_TINT, getAppEnv } from "@/lib/env";
import type { Locale } from "@/i18n/config";
import type { MessageKey } from "@/lib/i18n-keys";
import { MINDDY_REPOSITORY_URL } from "@/lib/brand-constants";
import { useRuntimeConfig } from "@/lib/runtime-config-provider";

/**
 * Public site footer (MIN-73, redrawn in MIN-1246): the brand and the contact
 * address, three short lists of links, the legal row, then the mention rows
 * cut by the bottom of the page.
 */

type FooterLink = { href: string; labelKey: MessageKey<"Landing">; external?: boolean };

/**
 * The landing's own sections are not listed: its navigation leads there. Every
 * page that should rank keeps its link here (docs/seo-surface.md).
 */
const COLUMNS: ReadonlyArray<{ titleKey: MessageKey<"Landing">; links: ReadonlyArray<FooterLink> }> = [
  {
    titleKey: "footerColProduct",
    links: [
      { href: "/pricing", labelKey: "navPricing" },
      { href: "/download", labelKey: "footerDownload" },
      { href: "/changelog", labelKey: "footerChangelog" },
      { href: MINDDY_REPOSITORY_URL, labelKey: "footerRepository", external: true },
    ],
  },
  {
    titleKey: "footerColResources",
    links: [
      { href: "/docs", labelKey: "navDocumentation" },
      { href: "/mcp", labelKey: "navMenu_mcp_title" },
      // The guide, not the installation wizard (MIN-673): the page that
      // explains self-hosting is the one engines should rank.
      { href: "/self-hosting", labelKey: "footerSelfHosting" },
      // English only (lib/blog.ts): the other catalogs say so in the label.
      { href: "/blog", labelKey: "footerBlog" },
    ],
  },
];

/**
 * Comparisons (MIN-93). The product menu only names a few of them: without
 * these links, the others would only have the sitemap to be discovered.
 */
const COMPARISONS: ReadonlyArray<FooterLink> = [
  { href: "/alternatives/linear", labelKey: "footerAltLinear" },
  { href: "/alternatives/notion", labelKey: "footerAltNotion" },
  { href: "/alternatives/jira", labelKey: "footerAltJira" },
  { href: "/alternatives/github-issues", labelKey: "footerAltGithubIssues" },
];
const MORE_COMPARISONS: ReadonlyArray<FooterLink> = [
  { href: "/alternatives/shortcut", labelKey: "footerAltShortcut" },
  { href: "/alternatives/plane", labelKey: "footerAltPlane" },
  { href: "/alternatives/openproject", labelKey: "footerAltOpenProject" },
  { href: "/alternatives/taiga", labelKey: "footerAltTaiga" },
  { href: "/best/self-hosted-jira-alternatives", labelKey: "footerListSelfHostedJira" },
  { href: "/best/issue-trackers-for-ai-coding-agents", labelKey: "footerListAgentTrackers" },
  { href: "/best/linear-alternatives-without-per-seat-pricing", labelKey: "footerListNoPerSeat" },
];

const LEGAL: ReadonlyArray<FooterLink> = [
  { href: "/legal", labelKey: "footerLegalNotice" },
  { href: "/terms", labelKey: "footerTerms" },
  { href: "/privacy", labelKey: "footerPrivacy" },
  { href: "/cookies", labelKey: "footerCookies" },
];

const FOCUS = "rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

/**
 * Footer links read at full contrast at rest; hovering or focusing one dims
 * every other link of the grid, so the pointed one stands out (MIN-805). The
 * `!` keeps the pointed link bright although the group rule also matches it.
 */
const FOOTER_LINK = cn(
  FOCUS,
  "text-[17px] leading-6 font-medium tracking-[-0.012em] text-foreground transition-colors duration-200 group-has-[a:hover]/footer-links:text-muted-foreground group-has-[a:focus-visible]/footer-links:text-muted-foreground hover:text-foreground! focus-visible:text-foreground!",
);

/**
 * The language selector is only loaded near the footer (MIN-100): its Radix
 * `Select` brings the floating positioner, 46 KB gzipped, for a list that opens
 * on click. Its place is reserved (`h-8`), so nothing moves when it appears.
 */
const LanguageSwitcher = dynamic(
  () => import("./language-switcher").then((m) => m.LanguageSwitcher),
  { ssr: false },
);

/** The copy button's tooltip, deferred for the same reason (footer-hint.tsx). */
const FooterHint = dynamic(() => import("./footer-hint").then((m) => m.FooterHint), {
  ssr: false,
});

function FooterLinks({ links, className, ...props }: { links: ReadonlyArray<FooterLink> } & ComponentProps<"ul">) {
  const t = useTranslations("Landing");
  const locale = useLocale() as Locale;
  return (
    <ul className={cn("flex flex-col gap-[18px] md:gap-4", className)} {...props}>
      {links.map((link) => (
        <li key={link.href}>
          {link.external ? (
            <a href={link.href} target="_blank" rel="noopener noreferrer" className={FOOTER_LINK}>
              {t(link.labelKey)}
            </a>
          ) : (
            <Link href={localizedHref(link.href, locale)} className={FOOTER_LINK}>
              {t(link.labelKey)}
            </Link>
          )}
        </li>
      ))}
    </ul>
  );
}

/**
 * The comparisons, folded: all of them on a phone, the last seven next to the
 * other columns on a wider screen. Folded links stay in the served HTML for
 * crawlers, and find-in-page opens the list where `hidden="until-found"` exists.
 */
function Comparisons() {
  const t = useTranslations("Landing");
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const listId = useId();
  const more = useRef<HTMLDivElement | null>(null);

  // React only writes the boolean form of `hidden`, so the richer one is set here.
  useEffect(() => {
    const el = more.current;
    if (!el || open || !("onbeforematch" in el)) return;
    el.setAttribute("hidden", "until-found");
    const reveal = () => setOpen(true);
    el.addEventListener("beforematch", reveal);
    return () => el.removeEventListener("beforematch", reveal);
  }, [open]);

  const icon = open ? MinusSignIcon : PlusSignIcon;
  const toggle = { type: "button", "aria-expanded": open, "aria-controls": listId, onClick: () => setOpen(!open) } as const;

  return (
    <nav aria-labelledby={titleId} className="border-y border-border md:border-0">
      <p id={titleId} className="hidden text-sm font-medium text-muted-foreground md:mb-5 md:block">
        {t("footerColCompare")}
      </p>
      <button {...toggle} className={cn(FOCUS, "flex h-16 w-full items-center justify-between text-[17px] font-medium tracking-[-0.012em] md:hidden")}>
        {t("footerCompareMinddy")}
        <HugeiconsIcon icon={icon} className="size-[18px] text-muted-foreground" aria-hidden />
      </button>
      <FooterLinks links={COMPARISONS} className={cn(!open && "max-md:hidden", "max-md:pb-[18px]")} />
      <div ref={more} id={listId} hidden={!open}>
        <FooterLinks links={MORE_COMPARISONS} className="max-md:pb-6 md:pt-4" />
      </div>
      <button {...toggle} className={cn(FOCUS, "mt-4 hidden items-center gap-2.5 text-[17px] leading-6 font-medium tracking-[-0.012em] text-muted-foreground transition-colors hover:text-foreground md:flex")}>
        {open ? t("footerCompareLess") : t("footerCompareMore", { count: MORE_COMPARISONS.length })}
        <HugeiconsIcon icon={icon} className="size-4" aria-hidden />
      </button>
    </nav>
  );
}

export function MarketingFooter() {
  const t = useTranslations("Landing");
  const locale = useLocale() as Locale;
  const { contactEmail } = useRuntimeConfig();
  const [reached, setReached] = useState(false);
  const footer = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = footer.current;
    // Without IntersectionObserver, load at once: better the weight than a
    // missing language selector.
    if (!el || typeof IntersectionObserver === "undefined") {
      setReached(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setReached(true);
        io.disconnect();
      },
      // A comfortable margin: loading starts before we get there, so
      // the selector is already there when the footer actually enters.
      { rootMargin: "600px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Bare until the tooltip's code arrives, then wrapped in it.
  const withHint = (label: string, child: ReactElement) =>
    reached ? <FooterHint label={label}>{child}</FooterHint> : child;

  return (
    <footer ref={footer} className="overflow-hidden">
      <div className="mx-auto w-full max-w-[1288px] px-6 pt-16 md:pt-28">
        <div className="group/footer-links grid lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] xl:grid-cols-[minmax(0,540fr)_minmax(0,700fr)]">
          <div className="contents md:block">
            <div className="flex items-center justify-between">
              <Link href={localizedHref("/", locale)} aria-label="minddy" className={cn(FOCUS, "flex w-fit items-center gap-[9px]")}>
                <MinddyLogo className={cn("h-[31px] w-auto text-foreground", ENV_LOGO_TINT[getAppEnv()])} />
                <span className="font-display text-xl font-semibold tracking-[-0.02em]">minddy</span>
              </Link>
              <div className="flex h-8 items-center md:hidden">{reached && <LanguageSwitcher />}</div>
            </div>
            <p className="mt-9 max-w-[330px] text-[26px] leading-[1.24] font-medium tracking-[-0.03em] text-balance lg:text-[34px] lg:leading-[1.2] lg:tracking-[-0.036em]">
              {t("footerTagline")}
            </p>
            {/* On a phone, the address follows the comparisons. */}
            <div className="flex h-16 items-center justify-between max-md:order-1 max-md:border-b max-md:border-border md:mt-9 md:h-auto md:justify-start md:gap-2">
              <a href={`mailto:${contactEmail}`} className={cn(FOOTER_LINK, "min-w-0 truncate")}>{contactEmail}</a>
              {withHint(
                t("footerCopyEmail"),
                <CopyButton
                  text={contactEmail}
                  label={t("footerCopyEmail")}
                  copiedLabel={t("footerEmailCopied")}
                  failedLabel={t("footerEmailCopyFailed")}
                  iconOnly
                  className="-mr-[5px] touch:-mr-[15px] touch:size-11"
                />,
              )}
            </div>
          </div>

          {/* `<nav aria-labelledby>` rather than `<h2>`: these labels name
              lists of links, they are not sections of the page's outline. */}
          <div className="mt-12 grid grid-cols-2 gap-x-6 md:mt-14 md:grid-cols-[220fr_240fr_240fr] md:gap-x-0 lg:mt-1">
            {COLUMNS.map((column) => (
              <nav key={column.titleKey} aria-labelledby={`footer-col-${column.titleKey}`} className="pb-10 md:pb-0">
                <p id={`footer-col-${column.titleKey}`} className="mb-5 text-sm font-medium text-muted-foreground">
                  {t(column.titleKey)}
                </p>
                <FooterLinks links={column.links} />
              </nav>
            ))}
            <div className="max-md:col-span-2">
              <Comparisons />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-6 py-6 text-[13px] text-muted-foreground md:mt-[72px] md:flex-row md:flex-wrap md:items-center md:justify-between md:border-t md:border-border md:text-sm">
          <ul className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3 md:order-2 md:mr-auto md:justify-start md:gap-x-7">
            {LEGAL.map((link) => (
              <li key={link.href}>
                <Link href={localizedHref(link.href, locale)} className={cn(FOCUS, "transition-colors hover:text-foreground")}>
                  {t(link.labelKey)}
                </Link>
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-between md:contents">
            <span className="md:order-1">&copy; {new Date().getFullYear()} minddy</span>
            <span className="md:order-3">
              {t.rich("footerMadeBy", {
                heart: (chunks) => (
                  <>
                    <HugeiconsIcon icon={FavouriteIcon} className="mx-0.5 inline size-3.5 -translate-y-px fill-[#d40c1a] text-[#d40c1a]" aria-hidden />
                    <span className="sr-only">{chunks}</span>
                  </>
                ),
                author: (chunks) => (
                  <a href="https://mangue.work" target="_blank" rel="noopener noreferrer" className={cn(FOCUS, "font-medium text-foreground transition-colors hover:text-muted-foreground")}>
                    {chunks}
                  </a>
                ),
              })}
            </span>
          </div>
          <div className="hidden h-8 items-center md:order-4 md:flex">{reached && <LanguageSwitcher />}</div>
        </div>
      </div>

      {/* Its height is reserved; the pills are only added when the footer comes
          near, so the served HTML does not repeat them. `content-visibility`
          stops the rows while they are off screen. */}
      <div className="relative mt-4 h-[302px] overflow-hidden [content-visibility:auto] md:mt-8 md:h-[474px]">
        {reached && (
          <>
            <div aria-hidden className="pointer-events-none select-none">
              <MentionRows describe={t("footerMentionDescribe")} code={t("footerMentionCode")} review={t("footerMentionReview")} />
            </div>
            <MotionPauseButton className="absolute right-4 bottom-4" />
          </>
        )}
      </div>
    </footer>
  );
}
