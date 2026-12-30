"use client";

import { Suspense, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { useTranslations } from "next-intl";
import { AppContentHeader } from "@/components/app-content-header";
import { WhatsNewBand, useWhatsNew } from "@/components/changelog/whats-new-band";
import { DesktopInstallBanner } from "@/components/home/desktop-install-banner";
import { HomeAiSetupNotice } from "@/components/home/home-ai-setup-notice";
import { HomeAssignmentRulesNotice } from "@/components/home/home-assignment-rules-notice";
import { HomeCodeSessionLink } from "@/components/home/home-code-session-link";
import { HomeCycleLine } from "@/components/home/home-cycle-line";
import { HomeInvitations } from "@/components/home/home-invitations";
import { HomeNewcomer } from "@/components/home/home-newcomer";
import { HomeInboxPanel, HomeReviewPanel, HomeWaitingPanel } from "@/components/home/home-panel";
import { HomePlaces } from "@/components/home/home-places";
import { MobileInstallHint } from "@/components/home/mobile-install-hint";
import { PAGE_SCROLL, PAGE_TITLE } from "@/components/page-heading";
import { PageScroll } from "@/components/page-scroll";
import { useAuth } from "@/lib/auth-context";
import { displayName } from "@/lib/display-name";
import { pickGreeting } from "@/lib/home-greeting";
import { mediaSettled } from "@/lib/media-settled";
import { markPageContentShown } from "@/lib/mobile/launch-cover";
import { useAiSurfaceAvailability } from "@/lib/use-ai-surface-availability";
import { useHomeWork } from "@/lib/use-home-work";
import { useMyInvitations } from "@/lib/use-invitations-query";
import { useNotifications } from "@/lib/use-notifications";
import { useSmartAssignWarningsQuery } from "@/lib/use-smart-assign-warnings-query";
import { cn } from "@/lib/utils";

type AuthMeta = { display_name?: string; full_name?: string; name?: string };

// Resolve local time after hydration and keep the greeting stable for this visit.
function useGreeting(name: string): { greeting: string; settled: boolean } {
  const t = useTranslations("Home");
  const [seed, setSeed] = useState<number | null>(null);
  useEffect(() => {
    setSeed(Math.floor(Math.random() * 1_000_000));
  }, []);

  if (seed === null) {
    return { greeting: name ? t("greeting", { name }) : t("greetingNoName"), settled: false };
  }
  const variant = pickGreeting(new Date(), seed);
  return { greeting: t(name ? variant.key : variant.keyNoName, { name }), settled: true };
}

/** The longest the page waits before showing what it has. */
const REVEAL_CAP_MS = 1500;

/**
 * Home arrives in one step. Its parts come from different reads (the session
 * for the name, the time of day for the greeting, the issues, the pull
 * requests, the code conversations, the inbox), and shown as each one lands
 * the page would rewrite itself several times in a second. It waits for all
 * of them, at most `REVEAL_CAP_MS`, then reveals them together once the
 * images they show are ready to paint. Once shown it stays shown: what
 * changes later changes in place.
 *
 * Until it has all its parts the page counts as loading content
 * (`data-pending-content`), so in the mobile app the launch screen stays over
 * Home and crossfades into the finished page while it rises
 * (lib/mobile/launch-cover.ts). A reveal forced by the cap shows the page in
 * a browser, but does not lift the launch screen: a part is still missing.
 */
function useHomeReveal(inputsReady: boolean, content: RefObject<HTMLElement | null>): { revealed: boolean; complete: boolean } {
  const [ready, setReady] = useState(false);
  // Revealed with all its parts, and not by the cap with what it had.
  const [complete, setComplete] = useState(false);
  useEffect(() => {
    if (ready) return;
    const cap = setTimeout(() => setReady(true), REVEAL_CAP_MS);
    return () => clearTimeout(cap);
  }, [ready]);
  useEffect(() => {
    if (complete || !inputsReady) return;
    let cancelled = false;
    // One frame first: the cards mount, still hidden, with the images to wait for.
    const frame = requestAnimationFrame(() => {
      void (content.current ? mediaSettled(content.current) : Promise.resolve()).then(() => {
        if (cancelled) return;
        setReady(true);
        setComplete(true);
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [inputsReady, complete, content]);
  return { revealed: ready, complete };
}

/** A fade, a blur and a short rise, applied to the whole page at once. */
const REVEAL_CLASS =
  "transition-[opacity,filter,translate] duration-200 ease-out motion-reduce:transition-none motion-reduce:blur-none motion-reduce:translate-y-0";

/**
 * Home (MIN-1354): the way back to where the reader works. Under the greeting
 * come the boards, pages and screens they visit most, then what waits for
 * them, the pull requests to review or merge and their unread notifications. An account with nothing yet gets its first steps instead.
 * The latest release closes the page for a week (`WhatsNewBand`).
 *
 * Nothing here is written by a model: the page reads the same with and
 * without AI, except for the line that offers to add a key and the one about
 * the assignment rules Smart Fill is missing.
 */
export default function HomePage() {
  const t = useTranslations("Home");
  const { user } = useAuth();
  const meta = user?.user_metadata as AuthMeta | undefined;
  // Empty fallback: without name or e-mail, we greet without first name rather than injecting
  // a filler word in the sentence.
  const name = displayName(
    {
      full_name: meta?.display_name || meta?.full_name || meta?.name || null,
      email: user?.email ?? null,
    },
    "",
  );
  const { greeting, settled: greetingSettled } = useGreeting(name);
  const work = useHomeWork();
  const { loading: invitationsLoading } = useMyInvitations();
  const { loading: warningsLoading } = useSmartAssignWarningsQuery();
  const { notifications, loading: notificationsLoading } = useNotifications();
  const unread = useMemo(() => notifications.filter((notification) => !notification.read_at), [notifications]);
  const whatsNew = useWhatsNew();
  const ai = useAiSurfaceAvailability("assistant");

  const contentRef = useRef<HTMLDivElement>(null);
  const { revealed, complete } = useHomeReveal(
    !!user && greetingSettled && !work.loading && !invitationsLoading && !notificationsLoading &&
      !warningsLoading && !whatsNew.loading && !ai.loading,
    contentRef,
  );
  // Complete: the mobile app's launch screen need not wait for the shell's
  // other startup reads (lib/mobile/launch-cover.ts).
  useEffect(() => {
    if (complete) markPageContentShown();
  }, [complete]);

  const newcomer = work.stage === "no_project" || work.stage === "first_issue" ? work.stage : null;
  const title = work.stage === "no_project" ? (name ? t("welcome", { name }) : t("welcomeNoName")) : greeting;

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      {/* Suspense: it reads `useSearchParams`. */}
      <Suspense fallback={null}>
        <HomeCodeSessionLink />
      </Suspense>
      <AppContentHeader />
      <PageScroll className={PAGE_SCROLL}>
        <div
          ref={contentRef}
          aria-busy={!revealed}
          data-pending-content={complete ? undefined : ""}
          className={cn(
            "@container/home mx-auto w-full max-w-content",
            REVEAL_CLASS,
            // Hidden, the page takes no tap either.
            revealed ? "opacity-100" : "pointer-events-none translate-y-1.5 opacity-0 blur-[6px]",
          )}
        >
          <div className="flex min-w-0 flex-col gap-6 @2xl/home:gap-8">
            <header className="flex min-w-0 flex-col gap-1.5 @2xl/home:flex-row @2xl/home:items-center @2xl/home:justify-between @2xl/home:gap-6">
              <div className="flex min-w-0 flex-col gap-1.5">
                <h1 className={cn("min-w-0 text-balance wrap-break-word", PAGE_TITLE)}>{title}</h1>
                {work.stage === "no_project" && (
                  <p className="text-sm text-pretty text-muted-foreground">{t("welcomeBody")}</p>
                )}
              </div>
              {work.stage === "work" && <HomeCycleLine cycles={work.cycles} issues={work.cycleIssues} />}
            </header>
            <HomeInvitations />
            <HomeAssignmentRulesNotice />
            {newcomer && <HomeNewcomer stage={newcomer} />}
            {work.stage === "work" && <HomePlaces places={work.places} />}
            {(work.waiting.length > 0 || work.review.length > 0 || unread.length > 0) && (
              <div className="flex flex-col gap-3">
                <HomeWaitingPanel items={work.waiting} />
                <div className="flex flex-col gap-3 empty:hidden @2xl/home:flex-row">
                  <HomeReviewPanel rows={work.review} />
                  <HomeInboxPanel unread={unread} />
                </div>
              </div>
            )}
            <WhatsNewBand state={whatsNew} />
            <div className="flex flex-col gap-3 empty:hidden">
              {!ai.loading && !ai.available && <HomeAiSetupNotice />}
              {/* One announcement at a time. */}
              {!whatsNew.announcement && (
                <>
                  <DesktopInstallBanner />
                  <MobileInstallHint key={user?.id} />
                </>
              )}
            </div>
          </div>
        </div>
      </PageScroll>
    </div>
  );
}
