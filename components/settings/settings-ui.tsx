"use client";

import { Children, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { AppIcon } from "@/components/icon";
import {
  settingsSectionAnchor,
  type SettingsSectionId,
} from "@/lib/settings-sections";
import {
  Field,
  FieldContent,
  FieldGroup,
  FieldLabel,
  FieldTitle,
  type FieldOrientation,
} from "@/components/ui/field";
import { HelpHint } from "@/components/settings/help-hint";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { TruncatedText } from "@/components/ui/truncated-text";

/**
 * The grammar of the settings screens (MIN-167).
 *
 * Before: `SettingsSection` only gave a `<h2>` and a `children`, so each
 * tab reinvented its layout — switch left here, right there,
 * label above field elsewhere. Six recipes for the same thing.
 *
 * The pattern chosen is not invented: it is that of the Feedback tab (MIN-37),
 * the only tab that read well, raised in shared primitives. Three levels,
 * and each one is MARKED — that's what was missing, everything was in `text-sm` :
 *
 * Page title: the title line of the header bar (SettingsShell)
 * └─ Group: section name text-sm font-medium ABOVE the card, with the ⓘ
 *   hint and the master action on the same line (Linear-style); the card
 *   carries only the options, no in-card header anymore
 * └─ Row labeled on the left · control on the right, net between two
 *
 * The row is in DEFAULT key/value, not in key/value always: a
 * textarea of 500 characters, an enrollment QR code or a dropzone CSV pass
 * into `orientation="vertical"`. The rule is to only lower the control
 * when it clearly does not fit at the end of the line.
 */

/** Group: title line ABOVE the card (Linear-style), body card, footer. */
export function SettingsGroup({
  id,
  anchor,
  title,
  help,
  action,
  footer,
  tone = "default",
  variant = "rows",
  className,
  children,
}: {
  /** Optional DOM destination for non-settings catalogs, such as Admin search. */
  id?: string;
  /** Settings catalog entry ([lib/settings-sections.ts]): the map
 * becomes reachable from ⌘K, who opens it then expands and highlights it.
 * The type prohibits an anchor absent from the catalog — the opposite (an entry in the
 * catalog that no one returns) is held by settings-sections.test.ts. */
  anchor?: SettingsSectionId;
  title: ReactNode;
  /** Long prose, taken off the page behind a ⓘ. */
  help?: ReactNode;
  /** Control to the right of the title — the master switch of the group. It
   *  sits ABOVE the card, on the title line. */
  action?: ReactNode;
  /** Footer: the “Save” button of a submitting group. */
  footer?: ReactNode;
  tone?: "default" | "destructive";
  /** `rows`: `SettingsRow` separated by a net. `block`: free content. */
  variant?: "rows" | "block";
  className?: string;
  children?: ReactNode;
}) {
  const destructive = tone === "destructive";
  // `Children.toArray` throws away the `false` / `null`: without that, a body made of
  // rows all conditional (`{enabled && <Row/>}`) remains “truthy” and
  // the card draws an empty gray sliver under its header.
  const hasBody = Children.toArray(children).length > 0;
  // Linear-style layout: the section name lives ABOVE the card, together with
  // the ⓘ hint and the master action; the card carries only the options.
  return <div className={cn("flex min-w-0 flex-col", className)}>
    <header className="mb-2 flex items-center justify-between gap-4 px-0.5">
      <div className="flex min-w-0 items-center gap-1.5">
        <h2
          className={cn(
            "text-sm font-medium",
            destructive && "text-destructive",
          )}
        >
          {title}
        </h2>
        {help && <HelpHint>{help}</HelpHint>}
      </div>
      {action && (
        <div className="flex shrink-0 items-center gap-2.5">{action}</div>
      )}
    </header>
    {/* An empty group draws NOTHING below the title line: a gray card with
        zero content would render as a stray sliver (e.g. the public board
        section while it is off). */}
    {(hasBody || footer) && (
      <section
        id={anchor ? settingsSectionAnchor(anchor) : id}
        // The comment composer's gray, without an outer edge (MIN-1210): the
        // fill alone sets the group apart from the page. The slot shifts the
        // fields, selects and switches inside one shade down
        // (app/globals.css), so they stay visible on the gray, and gives the
        // group an edge again under a high-contrast palette.
        data-slot="settings-group"
        data-group-surface=""
        className={cn(
          "rounded-xl text-card-foreground",
          /* `scroll-mt`: the shell unrolls the card CENTERING it, but a card
 higher than the window is aligned at the top — under the sticky header
 without this margin. */
          (anchor || id) && "scroll-mt-20",
          // A danger zone is tinted rather than outlined, as the composer
          // tints itself when a comment goes public.
          destructive ? "bg-destructive/[0.06]" : "bg-control",
        )}
      >
        {hasBody && (
          <FieldGroup
            className={cn(
              variant === "rows" ? "divide-y divide-border px-4" : "p-4",
            )}
          >
            {children}
          </FieldGroup>
        )}

        {footer && (
          <div
            className={cn(
              "flex items-center justify-end gap-2 border-t px-4 py-3",
              destructive ? "border-destructive/20" : "border-border",
            )}
          >
            {footer}
          </div>
        )}
      </section>
    )}
  </div>;
}

/**
 * A catalog destination WITHOUT the card frame: the profile header and its
 * statistics (MIN-737) are a page of their own rather than rows of options,
 * but ⌘K must still be able to land on them and highlight them.
 */
export function SettingsBlock({
  anchor,
  label,
  className,
  children,
}: {
  anchor: SettingsSectionId;
  /** Accessible name of the region. */
  label?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={settingsSectionAnchor(anchor)}
      aria-label={label}
      className={cn("scroll-mt-20 rounded-xl", className)}
    >
      {children}
    </section>
  );
}

/**
 * One-line row hint (MIN-593): a description that wraps to several lines
 * breaks the rhythm of the card. The hint is clamped to a single line; when
 * the text does not fit, it is truncated with an ellipsis and readable via a
 * tooltip on hover/focus, so nothing is lost. Measured, not guessed: a
 * `scrollWidth > clientWidth` check keeps the tooltip dead when the text
 * simply fits. The DOM is identical in both cases (`open=false` → `undefined`
 * re-enables hover — a transition our Tooltip wrapper holds stable), so the
 * swap costs no remount. Fonts change `scrollWidth` without changing the
 * node's size, so they are checked explicitly alongside the ResizeObserver.
 */
function OneLineHint({ hint }: { hint: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [overflows, setOverflows] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const check = () => {
      if (node.isConnected) {
        setOverflows(node.scrollWidth > node.clientWidth + 1);
      }
    };
    check();
    const observer = new ResizeObserver(check);
    observer.observe(node);
    // The swap happens long before anyone hovers, but if the font swap or the
    // layout settles right under the pointer, the tooltip opens on re-enter.
    // Font loading changes `scrollWidth` without resizing the node.
    document.fonts?.ready.then(check).catch(() => {});
    return () => observer.disconnect();
  }, [hint]);

  return (
    <p className="w-full min-w-0">
      <Tooltip open={overflows ? undefined : false}>
        <TooltipTrigger
          asChild
          tabIndex={overflows ? 0 : undefined}
          className="block w-full min-w-0 truncate text-xs leading-relaxed font-normal text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span ref={ref} data-slot="field-description">
            {hint}
          </span>
        </TooltipTrigger>
        {overflows && (
          <TooltipContent side="top" align="start" className="max-w-sm text-start">
            {hint}
          </TooltipContent>
        )}
      </Tooltip>
    </p>
  );
}

/**
 * Setting row: label (+ ⓘ) and index on the left, control on the right,
 * drop-down content below. `htmlFor` makes it a real `<label>` — without it
 * it's a title, which is the right choice when the control is not a single field
 * (a group of buttons, a list of gestures).
 */
export function SettingsRow({
  anchor,
  id,
  label,
  hint,
  help,
  htmlFor,
  control,
  orientation = "responsive",
  className,
  children,
}: {
  /** Catalog entry for ONE setting (MIN-737): ⌘K and the settings filter can
   *  then land on the row itself rather than on its whole card. */
  anchor?: SettingsSectionId;
  /** DOM destination outside the settings catalog (an admin row a link points to). */
  id?: string;
  label: ReactNode;
  hint?: ReactNode;
  help?: ReactNode;
  htmlFor?: string;
  control?: ReactNode;
  orientation?: FieldOrientation;
  className?: string;
  children?: ReactNode;
}) {
  const head = (
    <>
      {label}
      {help && <HelpHint>{help}</HelpHint>}
    </>
  );
  return (
    <div
      id={anchor ? settingsSectionAnchor(anchor) : id}
      className={cn(
        "flex flex-col gap-2.5 py-3.5",
        // Scroll margin only: a rounded row would bend the separator that
        // `divide-y` draws on its top edge.
        (anchor || id) && "scroll-mt-20",
        className,
      )}
    >
      <Field orientation={orientation}>
        <FieldContent>
          {htmlFor ? (
            <FieldLabel htmlFor={htmlFor}>{head}</FieldLabel>
          ) : (
            <FieldTitle>{head}</FieldTitle>
          )}
          {hint && <OneLineHint hint={hint} />}
        </FieldContent>
        {control && (
          <div
            className={cn(
              "flex items-center gap-2",
              orientation === "vertical" ? "w-full" : "shrink-0",
            )}
          >
            {control}
          </div>
        )}
      </Field>
      {children}
    </div>
  );
}

/**
 * Inventory row: a thing that already exists (a git account, a connected app
 *, a linked repository, a recurring ticket) — icon or avatar, name, state in
 * below, gesture to the right. It was copied identically in three sections.
 */
export function SettingsListRow({
  icon: Icon,
  avatar,
  title,
  subtitle,
  action,
  /** The state SAYS why a gesture is not offered: truncating it makes it useless. */
  truncateSubtitle = true,
  stackOnPhone = false,
  className,
}: {
  icon?: AppIcon;
  avatar?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  truncateSubtitle?: boolean;
  /**
   * On a phone, the title on a line of its own, in full, and the actions
   * under it: a long address (a pending invitation) no longer shares its
   * width with a badge, a role and a button (MIN-907).
   */
  stackOnPhone?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-3 py-3", stackOnPhone && "app-mobile:flex-col app-mobile:items-stretch app-mobile:gap-2", className)}>
      {avatar ??
        (Icon && (
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <AppIcon icon={Icon} className="size-4" />
          </span>
        ))}
      <div className="min-w-0 flex-1">
        {/* A cut name, email or path shows in full on hover. */}
        {stackOnPhone && typeof title === "string" ? (
          <>
            <TruncatedText text={title} className="truncate text-sm font-medium app-mobile:hidden" />
            <div className="hidden text-sm font-medium break-all app-mobile:block">{title}</div>
          </>
        ) : typeof title === "string" ? (
          <TruncatedText text={title} className="truncate text-sm font-medium" />
        ) : (
          <div className="truncate text-sm font-medium">{title}</div>
        )}
        {subtitle && (typeof subtitle === "string" && truncateSubtitle ? (
          <TruncatedText text={subtitle} className="truncate text-xs text-muted-foreground" />
        ) : (
          <div
            className={cn(
              "text-xs text-muted-foreground",
              truncateSubtitle && "truncate",
            )}
          >
            {subtitle}
          </div>
        ))}
      </div>
      {action && <div className={cn("flex shrink-0 items-center gap-2", stackOnPhone && "app-mobile:justify-end")}>{action}</div>}
    </div>
  );
}

/** What is said when there is nothing to show — or not yet. */
export function SettingsEmpty({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <p className={cn("py-3.5 text-sm text-muted-foreground", className)}>
      {children}
    </p>
  );
}
