"use client";

import { memo, useId, useState, type MouseEvent, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { AnimatePresence, motion } from "framer-motion";
import { GitPullRequestIcon, Home01Icon, Search01Icon } from "@hugeicons/core-free-icons";

import Link from "@/components/app-link";
import { AppRailFooter, BACK_BADGE_ALERT_CLASS, type AppNavItem, type SidebarBackBadge } from "@/components/app-sidebar";
import { LauncherUnreadDot } from "@/components/assistant/numo-launcher-icon";
import { AGENTS_ICON } from "@/components/feature-icons";
import { AppIcon } from "@/components/icon";
import { IssueContextMenu, type ContextMenuAction } from "@/components/issue-context-menu";
import { countLabel } from "@/components/nav-badge";
import { useNavigationContextActions } from "@/components/navigation-context-actions";
import type { RailContextActions } from "@/components/rail-context-actions";
import { Kbd, KbdSequence } from "@/components/ui/kbd";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useCodeActivitySignals } from "@/lib/code-agent/code-activity";
import { CHORD_PREFIX, useChordPrefix } from "@/lib/keyboard/keyboard-context";
import { useModKey } from "@/lib/keyboard/use-mod-shortcut";
import { transitions } from "@/lib/motion";
import { useDisplayedPathname } from "@/lib/pending-navigation";
import { useSecondarySidebar } from "@/lib/secondary-sidebar-context";
import {
  RAIL_BUTTON_CLASS,
  SIDEBAR_ROW_SELECTED_CLASS,
  SIDEBAR_TOOLTIP_DELAY_MS,
} from "@/lib/sidebar-control-styles";
import { cn } from "@/lib/utils";
import { oncePerPress } from "@/lib/overlay-dismiss";

/** The section a route belongs to, for the rail's selected button. */
export function railSectionForPath(pathname: string): "home" | "code-review" | "agents" | null {
  if (pathname.startsWith("/pull-requests")) return "code-review";
  if (/^\/agents(?:\/|$)/.test(pathname)) return "agents";
  // Account settings, billing and the admin dashboard belong to the account
  // menu at the rail's foot, not to a section.
  if (/^\/(settings|billing|admin)(?:\/|$)/.test(pathname)) return null;
  return "home";
}

/**
 * A badge on a rail button: the inbox's red pill as given, or a neutral
 * count (amber for an alert, a dot when the alert has no count) in the same
 * geometry as the back rows' chevron badge.
 */
function RailBadge({ badge }: { badge: SidebarBackBadge }) {
  if (badge.count <= 0 && !badge.alert) return null;
  return (
    <span
      role="img"
      aria-label={badge.label}
      data-rail-badge=""
      className={cn(
        "absolute flex items-center justify-center rounded-full font-semibold leading-none tabular-nums ring-2 ring-sidebar",
        badge.alert ? BACK_BADGE_ALERT_CLASS : "bg-muted-foreground text-background",
        // From the glyph's upper right corner (an 18 px glyph centered in
        // the 36 px button), as the inbox's pill.
        badge.count > 0
          ? "top-0.5 left-[19px] h-4 min-w-4 px-1 text-[0.625rem]"
          : "top-1.5 left-[22px] size-2.5",
      )}
    >
      {badge.count > 0 ? countLabel(badge.count) : null}
    </span>
  );
}

function RailButton({
  icon,
  working = false,
  label,
  href,
  onClick,
  onWarm,
  active = false,
  disabled = false,
  tooltip,
  shortcut,
  chordKey,
  badge,
  popup,
  menuHref,
  menu,
}: {
  icon: AppNavItem["icon"];
  /** Something behind the button runs now: its icon shimmers. */
  working?: boolean;
  label: string;
  href?: string;
  onClick?: () => void;
  onWarm?: () => void;
  active?: boolean;
  disabled?: boolean;
  /** What the hover says when it differs from the name (a plan lock). */
  tooltip?: string;
  shortcut?: ReactNode;
  /** The second key of the button's G chord, shown on it while G is armed. */
  chordKey?: string;
  badge?: ReactNode;
  /** The button opens a dialog (the inbox). */
  popup?: boolean;
  /** What a right click opens in a new tab, or copies, when it differs from `href`. */
  menuHref?: string;
  /** What a right click offers first. */
  menu?: ContextMenuAction[];
}) {
  const linkActions = useNavigationContextActions(disabled ? null : menuHref ?? href);
  const menuActions = disabled || !menu ? linkActions : [...menu, ...linkActions];
  const [menuPosition, setMenuPosition] = useState<{ x: number; y: number } | null>(null);
  const onContextMenu = menuActions.length ? (event: MouseEvent) => {
    event.preventDefault();
    setMenuPosition({ x: event.clientX, y: event.clientY });
  } : undefined;
  const className = cn(
    RAIL_BUTTON_CLASS,
    active && cn(SIDEBAR_ROW_SELECTED_CLASS, "text-sidebar-foreground"),
    disabled && "cursor-not-allowed opacity-50 hover:bg-transparent",
  );
  // While a G chord is armed, the button shows its second key in the
  // badge's corner, as the sidebar rows and Numo's button do.
  const hint = useChordPrefix() === CHORD_PREFIX && chordKey && !disabled ? chordKey : null;
  const content = (
    <>
      {icon ? <AppIcon icon={icon} className={cn("size-[18px]", working && "text-sidebar-foreground icon-shimmer")} aria-hidden /> : null}
      {hint ? null : badge}
      <AnimatePresence>
        {hint ? (
          <motion.span
            key="rail-chord-hint"
            aria-hidden
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.6 }}
            transition={transitions.snappy}
            className="absolute -top-1 -right-1 flex"
          >
            <Kbd size="sm" className="ring-1 ring-border-chrome">
              {hint}
            </Kbd>
          </motion.span>
        ) : null}
      </AnimatePresence>
    </>
  );
  const control = href && !disabled ? (
    <Link
      href={href}
      aria-label={label}
      aria-current={active ? "page" : undefined}
      className={className}
      onClick={onClick}
      onContextMenu={onContextMenu}
      onPointerEnter={onWarm}
      onFocus={onWarm}
    >
      {content}
    </Link>
  ) : (
    <button
      type="button"
      aria-label={label}
      aria-disabled={disabled || undefined}
      aria-haspopup={popup ? "dialog" : undefined}
      data-inbox-trigger={popup || undefined}
      className={className}
      onClick={disabled || !onClick ? undefined : oncePerPress(() => onClick())}
      onContextMenu={onContextMenu}
      onPointerEnter={onWarm}
      onFocus={onWarm}
    >
      {content}
    </button>
  );
  return (
    <>
      <Tooltip delayDuration={SIDEBAR_TOOLTIP_DELAY_MS} disableHoverableContent>
        <TooltipTrigger asChild>{control}</TooltipTrigger>
        <TooltipContent side="right" className="flex items-center gap-2">
          <span>{tooltip ?? label}</span>
          {disabled ? null : shortcut}
        </TooltipContent>
      </Tooltip>
      {menuActions.length ? (
        <IssueContextMenu position={menuPosition} onClose={() => setMenuPosition(null)} actions={menuActions} searchable={false} />
      ) : null}
    </>
  );
}

/**
 * The Agents button (MIN-1300): its icon shimmers while one of the person's
 * code conversations works, and Numo's launcher dot marks one that ended
 * unseen, orange when it waits on an answer. Both may show: one agent works
 * while another has finished. Its name says it too, for the hover, a screen
 * reader and reduced motion.
 */
function AgentsRailButton({ active, onClick, shortcut, menu }: {
  active: boolean;
  onClick: () => void;
  shortcut: ReactNode;
  menu?: ContextMenuAction[];
}) {
  const t = useTranslations("Nav");
  const tAssistant = useTranslations("Assistant");
  const tCode = useTranslations("CodeAgent");
  const { busy, unreadSessionId, awaitsAnswer } = useCodeActivitySignals();
  const state = unreadSessionId ? tAssistant(awaitsAnswer ? "unreadQuestion" : "unreadConversation")
    : busy ? tCode("statusWorking") : null;
  return (
    <RailButton
      icon={AGENTS_ICON}
      working={busy}
      label={state ? `${t("agentsPage")} — ${state}` : t("agentsPage")}
      href="/agents"
      active={active}
      onClick={onClick}
      shortcut={shortcut}
      chordKey="C"
      menu={menu}
      // In the corner the other buttons' badges take.
      badge={unreadSessionId
        ? <LauncherUnreadDot question={awaitsAnswer} className="top-1.5 right-auto left-[22px] size-2.5" /> : undefined}
    />
  );
}

/**
 * The primary rail (MIN-1207): the app's sections and global controls, in
 * the gray chrome left of the content pane. Always shown on the desktop
 * layout and never folded; the toggle above it, in the top bar's first cell,
 * folds the secondary sidebar instead.
 *
 * Home, Code review and Agents open their section; the inbox opens its popover and
 * Search the command palette. Help, the AI budget ring and the account menu
 * sit at its foot.
 */
export const AppRail = memo(function AppRail({
  inbox,
  codeReview,
  homeBadge,
  onSearch,
  onSearchWarm,
  onLayerOpenChange,
  menus,
}: {
  inbox: AppNavItem;
  /** The Code review entry: its route, plan lock and open count. */
  codeReview: { disabled: boolean; tooltip?: string; badge?: SidebarBackBadge };
  /** What waits at Home: the to-sort total, amber while assignment rules are missing. */
  homeBadge?: SidebarBackBadge;
  onSearch: () => void;
  onSearchWarm?: () => void;
  onLayerOpenChange?: (open: boolean) => void;
  /** Each button's own right-click actions. */
  menus?: RailContextActions;
}) {
  const t = useTranslations("Nav");
  const tk = useTranslations("Keyboard");
  const modKey = useModKey();
  const pathname = useDisplayedPathname();
  const { resetBack } = useSecondarySidebar();
  const portalOwner = useId();
  const section = railSectionForPath(pathname);
  const chord = (key: string) => (
    <KbdSequence keys={[[CHORD_PREFIX.toUpperCase()], [key]]} separator={tk("then")} size="sm" />
  );

  return (
    <nav
      aria-label={t("railNavigation")}
      data-app-rail=""
      className="flex h-full w-14 flex-col items-center bg-sidebar pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] text-sidebar-foreground"
    >
      <ul className="flex flex-col items-center gap-1.5">
        <li>
          <RailButton
            icon={Home01Icon}
            label={t("home")}
            href="/home"
            active={section === "home"}
            // A browse up the sidebar's levels ends with the section's own row.
            onClick={() => resetBack("/home")}
            shortcut={chord("H")}
            chordKey="H"
            menu={menus?.home}
            badge={homeBadge ? <RailBadge badge={homeBadge} /> : undefined}
          />
        </li>
        <li>
          <RailButton
            icon={inbox.icon}
            label={inbox.label}
            onClick={inbox.onClick}
            popup
            menuHref="/inbox"
            menu={menus?.inbox}
            shortcut={inbox.shortcut ? chord(inbox.shortcut) : null}
            chordKey={inbox.shortcut}
            badge={inbox.badge ? <span className="absolute top-0.5 left-[19px] flex rounded-full ring-2 ring-sidebar">{inbox.badge}</span> : undefined}
          />
        </li>
        <li>
          <RailButton
            icon={GitPullRequestIcon}
            label={t("pullRequests")}
            href="/pull-requests"
            active={section === "code-review"}
            disabled={codeReview.disabled}
            tooltip={codeReview.tooltip}
            onClick={() => resetBack("/pull-requests")}
            shortcut={chord("R")}
            chordKey="R"
            menu={menus?.codeReview}
            badge={codeReview.badge ? <RailBadge badge={codeReview.badge} /> : undefined}
          />
        </li>
        <li>
          <AgentsRailButton active={section === "agents"} onClick={() => resetBack("/agents")} shortcut={chord("C")} menu={menus?.agents} />
        </li>
        <li>
          <RailButton
            icon={Search01Icon}
            label={t("searchPlaceholder")}
            onClick={onSearch}
            onWarm={onSearchWarm}
            shortcut={<KbdSequence keys={[[modKey, "K"]]} size="sm" />}
          />
        </li>
      </ul>
      <div className="mt-auto pt-2">
        <AppRailFooter portalOwner={portalOwner} onMenuOpenChange={onLayerOpenChange} />
      </div>
    </nav>
  );
});
