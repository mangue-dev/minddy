"use client";

import { createContext, useContext, useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { PropertyRow } from "@/components/issue-property-fields";
import { cn } from "@/lib/utils";

export type PrInsightTone = "danger" | "progress" | "success" | "neutral";

/** A property value is a pill that reads as a control at rest: the same
    place and shape whatever the state, so it never jumps as the PR moves.
    A verdict tints it: green when it passed, red when it needs a fix.
    The left inset equals the vertical one ((28 − 16) / 2 = 6 px), so the
    16 px icon or avatar sits concentric with the pill's rounded end. On a
    phone the pill is a 44 px target (`[data-property-row]`, app/globals.css)
    and its insets grow with it. */
const PR_PROPERTY_PILL =
  "flex h-7 max-w-full min-w-0 items-center gap-1.5 rounded-full pr-2.5 pl-1.5 app-mobile:pr-4 app-mobile:pl-3.5 text-sm whitespace-nowrap outline-none transition-colors disabled:cursor-default disabled:opacity-60";

const PILL_TONE: Record<PrInsightTone, string> = {
  success: "bg-success/10 text-success hover:bg-success/15 focus-visible:bg-success/15 data-[state=open]:bg-success/15",
  danger: "bg-destructive/10 text-destructive hover:bg-destructive/15 focus-visible:bg-destructive/15 data-[state=open]:bg-destructive/15",
  progress: "bg-muted/60 text-foreground hover:bg-muted focus-visible:bg-muted data-[state=open]:bg-muted",
  neutral: "bg-muted/60 text-foreground hover:bg-muted focus-visible:bg-muted data-[state=open]:bg-muted",
};

function prPropertyPill(tone: PrInsightTone = "neutral") {
  return cn(PR_PROPERTY_PILL, PILL_TONE[tone]);
}

const PopoverActionContext = createContext<{
  close: () => void;
  skipFocusRestore: { current: boolean };
} | null>(null);

/** For an action the popover does not see as a click on one of its buttons, such as an item of a menu it holds. */
export function useClosePrInsightPopover() {
  const actions = useContext(PopoverActionContext);
  return () => {
    if (!actions) return;
    actions.skipFocusRestore.current = true;
    actions.close();
  };
}

/** Close action popovers before opening a sidebar or dialog. */
export function PrInsightPopover({ children, open, onOpenChange }: {
  children: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [localOpen, setLocalOpen] = useState(false);
  const skipFocusRestore = useRef(false);
  const changeOpen = (next: boolean) => {
    if (next) skipFocusRestore.current = false;
    setLocalOpen(next);
    onOpenChange?.(next);
  };
  return (
    <PopoverActionContext.Provider value={{ close: () => changeOpen(false), skipFocusRestore }}>
      <Popover open={open ?? localOpen} onOpenChange={changeOpen}>{children}</Popover>
    </PopoverActionContext.Provider>
  );
}

export function PrInsightPopoverContent(props: ComponentProps<typeof PopoverContent>) {
  const actions = useContext(PopoverActionContext);
  return (
    <PopoverContent
      {...props}
      onClickCapture={(event) => {
        props.onClickCapture?.(event);
        const button = event.target instanceof Element ? event.target.closest("button") : null;
        if (!event.defaultPrevented && button && !button.disabled && !button.hasAttribute("data-keep-popover-open") && actions) {
          actions.skipFocusRestore.current = true;
          actions.close();
        }
      }}
      onCloseAutoFocus={(event) => {
        props.onCloseAutoFocus?.(event);
        // The destination sidebar or dialog owns focus after a navigation action.
        if (actions?.skipFocusRestore.current) event.preventDefault();
      }}
    />
  );
}

export interface PrInsightMenuAction {
  label: string;
  onClick: () => void;
  testId?: string;
  disabled?: boolean;
  icon?: ReactNode;
  keepOpen?: boolean;
  feedbackLabel?: string;
}

/** Action-only disclosures use the standard keyboard-accessible menu. */
export function PrInsightActionMenu({ trigger, actions, testId }: {
  trigger: ReactNode;
  actions: PrInsightMenuAction[];
  testId?: string;
}) {
  const [pressed, setPressed] = useState<string | null>(null);
  useEffect(() => {
    if (!pressed) return;
    const timer = setTimeout(() => setPressed(null), 1_600);
    return () => clearTimeout(timer);
  }, [pressed]);
  const skipFocusRestore = useRef(false);
  return (
    <DropdownMenu onOpenChange={(open) => {
      if (open) { skipFocusRestore.current = false; setPressed(null); }
    }}>
      <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent align="end" data-testid={testId} onCloseAutoFocus={(event) => {
        if (skipFocusRestore.current) event.preventDefault();
      }}>
        {actions.map((action, index) => (
          <DropdownMenuItem key={index} data-testid={action.testId} disabled={action.disabled} onSelect={(event) => {
            if (action.keepOpen) event.preventDefault();
            else skipFocusRestore.current = true;
            setPressed(action.label);
            action.onClick();
          }}>
            {action.icon}
            {pressed === action.label && action.feedbackLabel ? action.feedbackLabel : action.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Match ticket property values while keeping details outside the page flow. */
export function PrInsightRow({
  label,
  tone,
  summary,
  children,
  testId,
  detailsTestId,
  ariaLabel,
  showTitle = true,
  framed = false,
  open,
  onOpenChange,
  onSelect,
  disabled,
  menuActions,
}: {
  label: string;
  tone?: PrInsightTone;
  summary: ReactNode;
  children?: ReactNode;
  onSelect?: () => void;
  disabled?: boolean;
  menuActions?: PrInsightMenuAction[];
  testId: string;
  detailsTestId?: string;
  ariaLabel?: string;
  showTitle?: boolean;
  /** The details are cards of their own, set in a thin frame: they bring their heading and their scroll area. */
  framed?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  if (onSelect || menuActions) {
    const trigger = (
      <button type="button" aria-label={ariaLabel ?? label} data-testid={testId}
        disabled={disabled} onClick={onSelect} className={prPropertyPill(tone)}>
        {summary}
      </button>
    );
    return (
      <PropertyRow label={label}>
        {menuActions ? <PrInsightActionMenu trigger={trigger} actions={menuActions} testId={detailsTestId} /> : trigger}
      </PropertyRow>
    );
  }
  return (
    <PropertyRow label={label}>
      <PrInsightPopover open={open} onOpenChange={onOpenChange}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label={ariaLabel ?? label}
            data-testid={testId}
            className={prPropertyPill(tone)}
          >
            {summary}
          </button>
        </PopoverTrigger>
        <PrInsightPopoverContent
          align="end"
          data-testid={detailsTestId}
          aria-label={label}
          className={cn("w-[min(26rem,calc(100vw-2rem))]", framed ? "rounded-[calc(var(--radius-md)+4px)] p-1" : "p-3")}
        >
          {framed ? children : (
            <>
              {showTitle ? <h3 className="mb-3 text-sm font-medium">{label}</h3> : null}
              <div className="max-h-[min(28rem,60dvh)] min-w-0 overflow-y-auto">
                {children}
              </div>
            </>
          )}
        </PrInsightPopoverContent>
      </PrInsightPopover>
    </PropertyRow>
  );
}
