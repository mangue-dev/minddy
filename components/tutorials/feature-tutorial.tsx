"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverAnchor, PopoverContent, PopoverDescription, PopoverTitle } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useMobileLayout } from "@/lib/use-mobile-layout";
import type { FeatureTutorialId } from "@/lib/feature-tutorials";
import { FEATURE_TUTORIALS } from "./registry";
import { useFeatureTutorial } from "./use-feature-tutorial";

/** The action a tutorial offers: the feature itself, done from the tutorial. */
export interface FeatureTutorialAction {
  /** Verb + object, already translated; an existing label of the feature when there is one. */
  label: string;
  run: () => void;
}

/**
 * Wraps the control where a person first meets a feature (MIN-1034). The
 * first time that control is on screen, its tutorial opens beside it: a
 * popover on a desktop, a bottom sheet in the mobile layout. Closing it in any
 * way, or using its action, records it as seen for the account.
 *
 * The children render exactly as without the wrapper, inside a box-less
 * `<span>`: a control that must stay the direct child of its parent (a Radix
 * `asChild` trigger) is wrapped one level up, around its menu or tooltip.
 *
 * docs/feature-tutorials.md explains how to add, change and remove one.
 */
export function FeatureTutorial({
  id,
  enabled = true,
  after,
  action,
  side = "bottom",
  align = "start",
  children,
}: {
  id: FeatureTutorialId;
  /** The anchor's own condition: the person can use the feature here. */
  enabled?: boolean;
  /**
   * The tutorial this one continues on the same screen: it waits for that one
   * to be seen and opens right behind it. Leave it out where that tutorial has
   * no anchor, or this one would never open.
   */
  after?: FeatureTutorialId;
  action?: FeatureTutorialAction;
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
  children: ReactNode;
}) {
  const { open, close } = useFeatureTutorial(id, enabled, after);
  const mobile = useMobileLayout() === true;
  const box = useRef<HTMLSpanElement | null>(null);
  // The popover measures the wrapped control, not the box-less span.
  const anchor = useMemo(
    () => ({
      current: {
        getBoundingClientRect: () =>
          (box.current?.firstElementChild ?? box.current)?.getBoundingClientRect() ?? new DOMRect(),
      },
    }),
    [],
  );
  // Mounted from its first opening on, so the surface can play its exit.
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    if (open) setMounted(true);
  }, [open]);

  const onOpenChange = (next: boolean) => {
    if (!next) close("dismissed");
  };
  const card = (
    <TutorialCard
      id={id}
      mobile={mobile}
      action={action && { label: action.label, run: () => { close("action"); action.run(); } }}
      onDone={() => close("dismissed")}
    />
  );

  return (
    <>
      <span ref={box} className="contents">
        {children}
      </span>
      {mounted &&
        (mobile ? (
          // The mobile layout turns a dialog into the app's bottom sheet.
          <Dialog open={open} onOpenChange={onOpenChange}>
            {/* A tutorial is read, so its sheet keeps the description that
                sheets otherwise leave to the accessibility tree. */}
            <DialogContent data-sheet-keeps-description className="gap-3">
              {card}
            </DialogContent>
          </Dialog>
        ) : (
          <Popover open={open} onOpenChange={onOpenChange}>
            <PopoverAnchor virtualRef={anchor} />
            <PopoverContent
              side={side}
              align={align}
              sideOffset={8}
              // The person keeps typing where they were: the tutorial never takes the focus.
              onOpenAutoFocus={(event) => event.preventDefault()}
              onCloseAutoFocus={(event) => event.preventDefault()}
              // Concentric corners: the figure and the buttons have the
              // app's 1rem radius, the popover that radius plus its padding.
              className="w-80 min-w-0 gap-3 rounded-[calc(var(--radius)+0.75rem)] p-3"
            >
              {card}
            </PopoverContent>
          </Popover>
        ))}
    </>
  );
}

function TutorialCard({
  id,
  mobile,
  action,
  onDone,
}: {
  id: FeatureTutorialId;
  mobile: boolean;
  action?: FeatureTutorialAction;
  onDone: () => void;
}) {
  const t = useTranslations("Tutorials");
  const { icon, title, body, Figure } = FEATURE_TUTORIALS[id];
  const figure = (
    <div className="relative h-44 shrink-0 overflow-hidden rounded-lg bg-muted/50">
      <Figure />
    </div>
  );
  const heading = (
    <>
      <HugeiconsIcon icon={icon} className="size-4 shrink-0 text-primary" aria-hidden />
      {t(title)}
    </>
  );
  return (
    <div data-slot="feature-tutorial" data-tutorial={id} className="contents">
      {mobile ? (
        // A sheet starts with its title bar, beside the close button; the
        // figure and the text come under it.
        <>
          <DialogHeader icon={icon}>
            {/* A sheet's title bar is text alone, centred beside the close button. */}
            <DialogTitle>{t(title)}</DialogTitle>
          </DialogHeader>
          {figure}
          <DialogDescription>{t(body)}</DialogDescription>
        </>
      ) : (
        <>
          {figure}
          <div className="flex flex-col gap-1 px-0.5">
            <PopoverTitle className="flex items-center gap-1.5 text-sm font-medium">{heading}</PopoverTitle>
            <PopoverDescription className="text-sm leading-relaxed">{t(body)}</PopoverDescription>
          </div>
        </>
      )}
      <div className="flex items-center justify-end gap-2 app-mobile:*:flex-1">
        {action ? (
          <>
            <Button type="button" variant="ghost" size="sm" onClick={onDone}>
              {t("gotIt")}
            </Button>
            <Button type="button" size="sm" onClick={action.run}>
              {action.label}
            </Button>
          </>
        ) : (
          <Button type="button" size="sm" onClick={onDone}>
            {t("gotIt")}
          </Button>
        )}
      </div>
    </div>
  );
}
