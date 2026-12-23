import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { ChevronRight } from "lucide-react";
import { MinddyLogo } from "@/components/minddy-logo";
import { ProjectOrb } from "@/components/project-orb";
import { PublicBoardContent } from "@/components/public-board-content";
import { PublicBoardTabs } from "@/components/public-board-tabs";
import { TruncatedText } from "@/components/ui/truncated-text";
import { projectOrbSeed } from "@/lib/project-orb-colors";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { cn } from "@/lib/utils";
import type { PublicSiteTab } from "@/lib/feedback/types";

/**
 * Common chrome for anonymous public pages (shared view /share/[token],
 * shared page /p/[token], feedback board /f/[token]): one header, the same
 * on every surface, with the project on the left, the tabs of the project's
 * collaboration board next to it when the surface is on the board, an
 * actions slot and the mention “made with minddy” on the right.
 *
 * The header never depends on the surface: same width, same height, same
 * places. Going from one tab of the board to another changes the content
 * under it and nothing else.
 *
 * Two height modes: fullHeight (h-dvh, the content manages its overflow —
 * kanban) or natural scrollable page (min-h-dvh — feedback board).
 *
 * No legal footer: privacy information is given where a visitor hands over
 * personal data (the email verification dialog of the board).
 */
export async function PublicPageShell({
  heading,
  tabs = [],
  actions,
  fullHeight = false,
  children,
}: {
  /** Left slot of the header: `PublicProjectHeading`, or nothing. */
  heading?: ReactNode;
  /** The collaboration board's tabs; empty for a direct link. */
  tabs?: PublicSiteTab[];
  /** Right slot of the header (identity, connection, etc.). */
  actions?: ReactNode;
  fullHeight?: boolean;
  children: ReactNode;
}) {
  const t = await getTranslations("PublicShare");
  const tNav = await getTranslations("Nav");
  const onBoard = tabs.length > 0;

  return (
    <div className={cn(
      fullHeight ? "flex h-dvh flex-col" : "flex min-h-dvh flex-col",
      // A board is laid out as the application is on a computer: the chrome
      // behind, the content on a rounded pane.
      onBoard && "desktop:bg-sidebar",
    )}>
      {/* One row on a wide screen: project, tabs, actions. On a narrow one the
          tabs take a second row of their own, under the project. */}
      <header className={cn(
        "flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-border-subtle px-4 py-2 desktop:px-6",
        // With tabs, the header is the chrome they sit on in the application.
        onBoard && "bg-sidebar text-sidebar-foreground desktop:border-b-0",
      )}>
        {/* min-w-0 so the title truncates instead of pushing the actions. */}
        <div className="flex min-h-9 min-w-0 flex-1 items-center sm:flex-none">{heading ?? <span />}</div>
        {tabs.length > 0 && (
          <PublicBoardTabs
            tabs={tabs}
            label={tNav("mainNavigation")}
            protectedLabel={t("protectedTab")}
            className="order-last w-full sm:order-none sm:w-auto sm:flex-1"
          />
        )}
        <div className="ml-auto flex min-h-9 shrink-0 items-center gap-3 sm:gap-4">
          {actions}
          <a
            href={SITE_URL}
            className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            <MinddyLogo className="size-3.5" />
            {/* On mobile, the logo is enough — the wording would take the place of the title. */}
            <span className="hidden sm:inline">
              {t("madeWith")} <span className="font-semibold">{SITE_NAME}</span>
            </span>
          </a>
        </div>
      </header>
      <div className={cn(
        "flex min-h-0 flex-1 flex-col",
        // The pane of the application (`--app-pane-radius`, app/globals.css).
        onBoard && "bg-background desktop:mx-3 desktop:mb-3 desktop:overflow-hidden desktop:rounded-[var(--app-pane-radius)] desktop:border desktop:border-border",
      )}>
        <PublicBoardContent>{children}</PublicBoardContent>
      </div>
    </div>
  );
}

/**
 * The project a public surface belongs to: its mark and its name.
 *
 * `trail` names what a direct link opens (a view, "Feedback") after a
 * chevron. A surface on the collaboration board passes none: its tab already
 * says where the visitor is.
 */
export function PublicProjectHeading({
  project,
  trail,
  as: Tag = "div",
}: {
  project: { id: string; name: string; icon_url: string | null; orb_seed: string | null };
  trail?: string;
  /** `h1` where the page has no other title. */
  as?: "div" | "h1";
}) {
  return (
    <Tag className="flex min-w-0 items-center gap-2 text-sm font-semibold">
      <ProjectOrb
        seed={projectOrbSeed(project)}
        iconUrl={project.icon_url}
        className="size-5 shrink-0 rounded-[6px]"
      />
      <span className={trail ? "min-w-0 shrink text-muted-foreground" : "min-w-0 shrink"}>
        <TruncatedText text={project.name} />
      </span>
      {trail && (
        <>
          <ChevronRight aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
          <span className="min-w-0 shrink"><TruncatedText text={trail} /></span>
        </>
      )}
    </Tag>
  );
}
