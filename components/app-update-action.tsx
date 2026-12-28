"use client";
import { HugeiconsIcon } from "@hugeicons/react";
import { Download01Icon as ArrowDownToLine, LoaderCircleIcon, Refresh01Icon, ArrowUpRight01Icon } from "@hugeicons/core-free-icons";
import { useId, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Popover, PopoverAnchor, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { AppIcon } from "@/components/icon";
import { getDesktopBridge } from "@/lib/desktop/bridge";
import type { UpdateDismissal } from "@/lib/desktop/update-choice";
import { useDesktopUpdateStatus } from "@/lib/desktop/use-update-status";
import { useWindowsStoreUpdateAvailable } from "@/lib/desktop/use-windows-store-update";
import { useNewVersion } from "@/lib/use-new-version";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { SIDEBAR_TOOLTIP_DELAY_MS } from "@/lib/sidebar-control-styles";

/** Hovers like a primary button (`--primary-hover`), a step toward the page.
 Opaque in both states: over the desktop app's transparent chrome, a
 translucent hover let the window's material through. */
const UPDATE_FILL_CLASS = "bg-[#0085FF] hover:bg-[color-mix(in_oklab,#0085FF_90%,var(--background))]";

function FooterRow({
  icon: Icon,
  label,
  expandedLabel = label,
  onClick,
  collapsed,
  active = false,
  disabled = false,
  iconClassName,
  iconCollapsedOnly = false,
  centerLabel = false,
  filled = false,
  trailingIcon: TrailingIcon,
  ariaControls,
  ariaExpanded,
  className,
  compact = false,
}: {
  icon: AppIcon;
  label: string;
  expandedLabel?: string;
  onClick: () => void;
  collapsed: boolean;
  active?: boolean;
  /** Keep progress rows focusable for their tooltip while disabling activation. */
  disabled?: boolean;
  iconClassName?: string;
  iconCollapsedOnly?: boolean;
  centerLabel?: boolean;
  /** A colored button keeps its own hover in the desktop chrome (app/globals.css). */
  filled?: boolean;
  trailingIcon?: AppIcon;
  ariaControls?: string;
  ariaExpanded?: boolean;
  className?: string;
  compact?: boolean;
}) {
  const btn = (
    <button
      type="button"
      data-filled={filled || undefined}
      onClick={disabled ? undefined : onClick}
      aria-disabled={disabled || undefined}
      aria-controls={ariaControls}
      aria-expanded={ariaExpanded}
      aria-haspopup={ariaControls ? "dialog" : undefined}
      className={cn(
        "relative flex items-center rounded-lg text-sm font-medium transition-colors",
        !disabled && "hover:bg-sidebar-accent hover:text-foreground",
        active ? "bg-sidebar-accent text-foreground" : "text-muted-foreground",
        compact ? "h-8" : "h-9",
        "pl-[9px]",
        collapsed
          ? cn("w-9", "pr-[9px]")
          : compact
            ? "w-auto gap-2 pr-[9px] text-left"
            : "w-full gap-3 pr-3 text-left",
        centerLabel && !collapsed && "px-[9px]",
        className,
      )}
    >
      {collapsed || !iconCollapsedOnly ? (
        <AppIcon icon={Icon} className={cn(
          "size-[18px] shrink-0",
          centerLabel && !collapsed && "absolute left-[9px]",
          iconClassName,
        )} />
      ) : null}
      {/* Keep long translated labels on one line in the reserved update slot. */}
      {!collapsed && (
        <span
          className={cn(
            "min-w-0 flex-1 truncate",
            centerLabel && "px-6 text-center",
          )}
        >
          {expandedLabel}
        </span>
      )}
      {!collapsed && TrailingIcon && (
        <AppIcon icon={TrailingIcon} className={cn("size-4 shrink-0", centerLabel && "absolute right-[7px]")} />
      )}
    </button>
  );
  // Keep the trigger mounted when switching presentation so focus is retained.
  return (
    <Tooltip
      delayDuration={SIDEBAR_TOOLTIP_DELAY_MS}
      disableHoverableContent
      open={collapsed ? undefined : false}
    >
      <TooltipTrigger asChild>{btn}</TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  );
}

/**
 * Persistent update entry for the desktop shell, Microsoft Store package, and
 * deployed web app. A desktop update takes priority because updating the shell
 * also reloads the current web app.
 */
export function AppUpdateAction({
  collapsed,
  onOpenChange,
  compact = false,
}: {
  collapsed: boolean;
  onOpenChange?: (open: boolean) => void;
  compact?: boolean;
}) {
  const tNav = useTranslations("Nav");
  const tWebUpdate = useTranslations("NewVersion");
  const tCommon = useTranslations("Common");
  const confirmationId = useId();
  const confirmationTitleId = `${confirmationId}-title`;
  const confirmationDescriptionId = `${confirmationId}-description`;
  const [confirmationOpen, setConfirmationOpen] = useState(false);
  const desktopStatus = useDesktopUpdateStatus();
  const windowsStoreUpdateAvailable = useWindowsStoreUpdateAvailable();
  const webUpdate = useNewVersion();
  const hasDirectDesktopUpdate = desktopStatus.state !== "idle";
  const isStoreUpdate =
    !hasDirectDesktopUpdate && windowsStoreUpdateAvailable;
  const isWebUpdate = !hasDirectDesktopUpdate && !isStoreUpdate;
  if (isWebUpdate && !webUpdate.visible) return null;

  const ready =
    isWebUpdate || isStoreUpdate || desktopStatus.state === "ready";
  const pending = isWebUpdate && webUpdate.refreshing;
  const label =
    desktopStatus.state !== "idle"
      ? tNav(
          desktopStatus.state === "ready"
            ? "updateReady"
            : desktopStatus.state === "installing"
              ? "updateInstalling"
              : "updateDownloading",
          { version: desktopStatus.version },
        )
      : isStoreUpdate
        ? tNav("windowsStoreUpdateReady")
        : tWebUpdate("title");
  const actionLabel = isWebUpdate
    ? tWebUpdate("refresh")
    : tNav("updateAction");
  const confirmationTitle = isWebUpdate
    ? tWebUpdate("confirmTitle")
    : isStoreUpdate
      ? tNav("windowsStoreUpdateReady")
      : tNav("updateConfirmTitle");
  const confirmationDescription = isWebUpdate
    ? tWebUpdate("confirmDescription")
    : isStoreUpdate
      ? tNav("windowsStoreUpdateDescription")
      : tNav("updateConfirmDescription");
  const handleConfirmationOpenChange = (open: boolean) => {
    setConfirmationOpen(open);
    onOpenChange?.(open);
  };
  // Shells released before MIN-1368 cannot put an update off.
  const canDismiss = isWebUpdate || Boolean(getDesktopBridge()?.dismissUpdate);
  const dismissUpdate = (answer: UpdateDismissal) => {
    handleConfirmationOpenChange(false);
    if (isWebUpdate) webUpdate.dismiss();
    else getDesktopBridge()?.dismissUpdate?.(answer);
  };
  const applyUpdate = () => {
    handleConfirmationOpenChange(false);
    if (isWebUpdate) {
      webUpdate.refresh();
      return;
    }
    if (isStoreUpdate) {
      getDesktopBridge()?.openWindowsStoreUpdate?.();
      return;
    }
    getDesktopBridge()?.installUpdate();
  };
  const confirmation = (
    <PopoverContent
      id={confirmationId}
      role="dialog"
      aria-labelledby={confirmationTitleId}
      aria-describedby={confirmationDescriptionId}
      side="bottom"
      align="end"
      sideOffset={8}
      className="w-72 gap-3 rounded-xl p-3"
    >
      <PopoverHeader>
        <PopoverTitle id={confirmationTitleId}>
          {confirmationTitle}
        </PopoverTitle>
        <PopoverDescription id={confirmationDescriptionId}>
          {confirmationDescription}
        </PopoverDescription>
      </PopoverHeader>
      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => (canDismiss ? dismissUpdate("later") : handleConfirmationOpenChange(false))}
        >
          {canDismiss ? tNav("updateLater") : tCommon("cancel")}
        </Button>
        <Button
          type="button"
          size="sm"
          disabled={pending}
          className={cn(UPDATE_FILL_CLASS, "text-white")}
          onClick={applyUpdate}
        >
          {pending && <HugeiconsIcon icon={LoaderCircleIcon} className="animate-spin" />}
          {actionLabel}
          {isStoreUpdate && <HugeiconsIcon icon={ArrowUpRight01Icon} />}
        </Button>
      </div>
      {canDismiss && desktopStatus.state === "ready" && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="self-end text-muted-foreground"
          onClick={() => dismissUpdate("skip")}
        >
          {tNav("updateSkip")}
        </Button>
      )}
    </PopoverContent>
  );

  const opensConfirmation = ready && !pending && !(isStoreUpdate && !canDismiss);
  const row = (
    <FooterRow
      icon={
        isWebUpdate
          ? Refresh01Icon
          : isStoreUpdate
            ? ArrowUpRight01Icon
            : ready
              ? ArrowDownToLine
              : LoaderCircleIcon
      }
      iconClassName={!ready || pending ? "animate-spin" : undefined}
      iconCollapsedOnly={ready && !pending}
      // The Store installs this one: the arrow says the click leaves the app.
      trailingIcon={isStoreUpdate && !canDismiss ? ArrowUpRight01Icon : undefined}
      centerLabel={ready}
      filled={ready}
      className={
        ready
          ? cn(
              UPDATE_FILL_CLASS,
              "my-px text-white hover:text-white",
              compact ? "h-8" : "h-[34px]",
              collapsed && "mx-px w-[34px] px-2",
            )
          : undefined
      }
      label={label}
      expandedLabel={ready ? actionLabel : label}
      collapsed={collapsed}
      disabled={!ready || pending}
      compact={compact}
      ariaControls={
        opensConfirmation ? confirmationId : undefined
      }
      ariaExpanded={
        opensConfirmation ? confirmationOpen : undefined
      }
      onClick={
        isStoreUpdate && !canDismiss
          ? applyUpdate
          : () => handleConfirmationOpenChange(true)
      }
    />
  );

  // The compact variant shows its icon; the full variant uses the action label.
  if (isStoreUpdate && !canDismiss) return row;
  return (
    <Popover
      open={confirmationOpen}
      onOpenChange={handleConfirmationOpenChange}
    >
      <PopoverAnchor asChild>
        <div className={compact ? "w-fit" : "w-full"}>{row}</div>
      </PopoverAnchor>
      {confirmation}
    </Popover>
  );
}
