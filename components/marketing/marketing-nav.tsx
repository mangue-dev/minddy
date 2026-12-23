"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { AppIcon } from "@/components/icon";
import { Cancel01Icon, EqualIcon as Equal } from "@hugeicons/core-free-icons";
import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { TrackedCta } from "./tracked-cta";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { MinddyLogo } from "@/components/minddy-logo";
import styles from "./nav-wordmark.module.css";
import { WordmarkLetters } from "./wordmark-letters";
import { NavProductMenu, type ProductEntry } from "./nav-product-menu";
import { PreviewEnvBanner } from "@/components/preview-env-banner";
import { ENV_LOGO_TINT, getAppEnv, signupHref } from "@/lib/env";
import { localizedHref } from "@/lib/locale-href";
import type { Locale } from "@/i18n/config";
import type { MessageKey } from "@/lib/i18n-keys";

/**
 * Public site navigation bar (MIN-73) — landing, prices, legal pages.
 *
 * Sticky bar, transparent at the top of the page, with a `1fr auto 1fr` grid so the links remain
 * optically centered regardless of the logo and account actions. It stays
 * visible across the whole marketing surface so navigation and conversion
 * actions remain available on long pages.
 */

type NavLink = {
  href: string;
  key: MessageKey<"Landing">;
};

/** Shared destinations for the desktop product menu and mobile drawer. */
const PRODUCT_ENTRIES: ReadonlyArray<ProductEntry> = [
  // The landing's sections, in its order, then the product's own pages.
  { key: "agents", href: "/#agents" },
  { key: "ai", href: "/#ai" },
  { key: "tracker", href: "/#tracker" },
  { key: "pages", href: "/#pages" },
  { key: "mcp", href: "/mcp" },
  { key: "selfHosting", href: "/self-hosting/install" },
  { key: "compare", href: "/alternatives/linear" },
  // The apps come last: they say where minddy runs rather than what it does.
  { key: "download", href: "/download" },
];

/** The pages a visitor looks for by name, next to the product menu. */
const LINKS: ReadonlyArray<NavLink> = [
  { href: "/docs", key: "navDocumentation" },
  { href: "/pricing", key: "navPricing" },
  { href: "/changelog", key: "footerChangelog" },
];

const MOBILE_ROW =
  "flex min-h-11 items-center justify-between gap-4 rounded-lg py-2 text-xl leading-snug tracking-tight transition-colors hover:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring";

function NavLogo() {
  return (
    <span className={cn("flex items-center gap-2", styles.brand)}>
      <MinddyLogo className={cn("h-7 w-auto text-foreground", ENV_LOGO_TINT[getAppEnv()])} />
      <span className="font-display text-lg font-semibold tracking-tight" aria-hidden>
        <WordmarkLetters text="minddy" />
      </span>
    </span>
  );
}

/** Load the session SDK only when an auth cookie suggests a returning visitor. */
const SessionProbe = dynamic(
  () => import("./session-probe").then((m) => m.SessionProbe),
  { ssr: false },
);

function hasAuthCookie(): boolean {
  // Supabase cookies are only a hint; the SDK checks session validity.
  return document.cookie.includes("-auth-token");
}

/** `[has a session, should probe]`. Starting false keeps server and first paint aligned. */
function useSession(): [boolean, boolean, (v: boolean) => void] {
  const [hasSession, setHasSession] = useState(false);
  const [probe, setProbe] = useState(false);
  useEffect(() => setProbe(hasAuthCookie()), []);
  return [hasSession, probe, setHasSession];
}

/** Whether the page has left its top, where the bar sits on the page's own color. */
function useScrolled(): boolean {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 8);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return scrolled;
}

export function MarketingNav() {
  const t = useTranslations("Landing");
  // Links are written once in canonical English; on `/fr` they must
  // point to French URLs, otherwise the first click returns to English.
  const locale = useLocale() as Locale;
  const href = (path: string) => localizedHref(path, locale);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = () => { if (desktop.matches) setMobileOpen(false); };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);
  const [hasSession, probeSession, setHasSession] = useSession();
  const scrolled = useScrolled();

  // On the landing, clicking the logo does not trigger any navigation (we are there
  // already): we therefore go back explicitly, and we delete the anchor so that the URL
  // reflects the actual position. Elsewhere, the link does its job.
  const handleLogoClick = useCallback((event: React.MouseEvent<HTMLAnchorElement>) => {
    if (window.location.pathname !== localizedHref("/", locale)) return;
    event.preventDefault();
    window.scrollTo({
      top: 0,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
    if (window.location.hash) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }, [locale]);

  return (
    <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
      {probeSession && <SessionProbe onChange={setHasSession} />}
      {/* Above the sticky bar and scrolled away with the page: only preview shows it. */}
      <PreviewEnvBanner />
      <header
        className={cn(
          "sticky top-0 z-50 h-[76px] border-b text-foreground transition-colors duration-200",
          scrolled ? "border-border bg-background/95 backdrop-blur-md" : "border-transparent",
        )}
      >
        <div className="mx-auto grid h-full w-full max-w-[1288px] grid-cols-[1fr_auto_1fr] items-center gap-3 px-6">
          <Link
            href={href("/")}
            onClick={handleLogoClick}
            aria-label="minddy"
            className="justify-self-start rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <NavLogo />
          </Link>

          <nav aria-label={t("navLabel")} className="hidden items-center gap-5 text-[15px] whitespace-nowrap text-foreground/75 lg:flex lg:gap-8">
            <NavProductMenu entries={PRODUCT_ENTRIES} label={t("navProduct")} locale={locale} />
            {LINKS.map((link) => (
              <Link key={link.href} href={href(link.href)} className="transition-colors hover:text-foreground">
                {t(link.key)}
              </Link>
            ))}
          </nav>

          {/* Sign in, then sign up; the drawer trigger closes the row below lg. */}
          <div className="col-start-3 flex items-center gap-2 justify-self-end">
            <Link
              href={hasSession ? "/home" : "/login"}
              className="hidden rounded-full px-3.5 py-2 text-[15px] font-medium transition-colors hover:text-foreground/70 focus-visible:outline-2 focus-visible:outline-ring sm:block"
            >
              {t(hasSession ? "navOpenApp" : "navSignIn")}
            </Link>
            {!hasSession && (
              <TrackedCta
                href={signupHref()}
                location="nav"
                className="flex h-10 items-center rounded-full bg-foreground px-4 text-[15px] font-medium whitespace-nowrap text-background transition-colors hover:bg-foreground/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <span className="sm:hidden">{t("navStart")}</span>
                <span className="max-sm:hidden">{t("heroCtaPrimary")}</span>
              </TrackedCta>
            )}
            <SheetTrigger asChild>
              <button
                type="button"
                aria-label={t("mobileMenuOpen")}
                className="flex h-11 w-11 items-center justify-center -mr-2.5 rounded-full transition-colors hover:bg-foreground/5 lg:hidden"
              >
                <AppIcon icon={Equal} className="h-5 w-5" />
              </button>
            </SheetTrigger>
          </div>
        </div>
      </header>

      <SheetContent
        side="right"
        autoFocusOnOpen
        showCloseButton={false}
        aria-describedby={undefined}
        onCloseAutoFocus={event => {
          if (window.matchMedia("(min-width: 1024px)").matches) {
            event.preventDefault();
            return;
          }
        }}
        overlayClassName="motion-reduce:animate-none"
        className="flex min-h-0 flex-col gap-0 bg-background p-0 data-[side=right]:h-dvh data-[side=right]:w-full data-[side=right]:sm:max-w-[26rem] motion-reduce:animate-none motion-reduce:transition-none"
      >
        <SheetTitle className="sr-only">{t("mobileMenuTitle")}</SheetTitle>
        <div className="flex h-[76px] shrink-0 items-center justify-between px-6">
          <Link href={href("/")} aria-label="minddy"
            className="rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
            onClick={event => {
              setMobileOpen(false);
              handleLogoClick(event);
            }}>
            <NavLogo />
          </Link>
          <SheetClose asChild>
            <button type="button" aria-label={t("mobileMenuClose")}
              className="-mr-2 flex size-11 items-center justify-center rounded-full transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring">
              <HugeiconsIcon icon={Cancel01Icon} className="size-5" aria-hidden />
            </button>
          </SheetClose>
        </div>

        <nav aria-label={t("mobileMenuTitle")} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-6">
          <ul className="space-y-1">
            {LINKS.map(link => (
              <li key={link.href}>
                <SheetClose asChild>
                  <a href={href(link.href)} className={cn(MOBILE_ROW, "text-2xl")}>
                    {t(link.key)}
                  </a>
                </SheetClose>
              </li>
            ))}
          </ul>
          <p className="mt-7 mb-3 text-sm text-muted-foreground">{t("navProduct")}</p>
          <ul>
            {PRODUCT_ENTRIES.filter(entry => entry.key !== "compare").map(entry => (
              <li key={entry.href}>
                <SheetClose asChild>
                  <a href={href(entry.href)} className={MOBILE_ROW}>
                    {t(`navMenu_${entry.key}_title`)}
                  </a>
                </SheetClose>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex shrink-0 flex-col gap-2 px-6 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <SheetClose asChild>
            <TrackedCta
              href={signupHref()}
              location="nav"
              className="flex min-h-12 items-center justify-center rounded-full bg-foreground text-base font-medium text-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {t("heroCtaPrimary")}
            </TrackedCta>
          </SheetClose>
          <SheetClose asChild>
            <Button asChild variant="ghost" size="lg" className="min-h-11 w-full rounded-full">
              <Link href={hasSession ? "/home" : "/login"}>
                {t(hasSession ? "navOpenApp" : "navSignIn")}
              </Link>
            </Button>
          </SheetClose>
        </div>
      </SheetContent>
    </Sheet>
  );
}
