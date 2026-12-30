"use client";

import { memo, useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import dynamic from "next/dynamic";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { InboxSkeleton } from "@/components/inbox-skeleton";
import { ResponsivePopover, ResponsivePopoverAnchor, ResponsivePopoverContent } from "@/components/ui/responsive-popover";
import { OPEN_INBOX_EVENT, type OpenInboxDetail } from "@/lib/inbox-launcher";
import type { InboxFocus } from "@/components/inbox-content";
import { useOverlayCollisionPadding } from "@/components/ui/overlay-collision-padding";
import { useClearInboxNotifications } from "@/lib/push/use-clear-inbox-notifications";

const InboxContent = dynamic(() => import("@/components/inbox-content"), {
  loading: () => <InboxSkeleton />,
});

function visibleTrigger() {
  return Array.from(document.querySelectorAll<HTMLElement>("[data-inbox-trigger], [data-nav-slot='inbox']"))
    .find((element) => element.getBoundingClientRect().width > 0);
}

// Memoized (MIN-875): the shell re-renders for every query it reads.
export const InboxPopover = memo(function InboxPopover({ open, onOpenChange: setOpen }: {
  open: boolean;
  onOpenChange: Dispatch<SetStateAction<boolean>>;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const t = useTranslations("Inbox");
  const collisionPadding = useOverlayCollisionPadding(12);
  const returnFocus = useRef<HTMLElement | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const anchor = useRef({
    getBoundingClientRect: () => visibleTrigger()?.getBoundingClientRect()
      ?? new DOMRect(window.innerWidth / 2, window.innerHeight - 72, 0, 0),
    // The popover follows this element when it moves, resizes or hides. Reading
    // its place on every frame kept the page drawing while the inbox was open.
    get contextElement() {
      return visibleTrigger();
    },
  });

  // The notification a launch asked to show. `seq` makes a second request for
  // the same row a new one, so it pulses again.
  const [focus, setFocus] = useState<InboxFocus | null>(null);

  useEffect(() => {
    const launch = (event: Event) => {
      returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      const detail = (event as CustomEvent<OpenInboxDetail | null>).detail;
      const notificationId = detail?.notificationId;
      if (detail?.show) {
        setOpen(true);
        return;
      }
      if (notificationId) {
        setFocus((current) => ({ id: notificationId, seq: (current?.seq ?? 0) + 1 }));
        setOpen(true);
        return;
      }
      setOpen((current) => !current);
    };
    window.addEventListener(OPEN_INBOX_EVENT, launch);
    return () => window.removeEventListener(OPEN_INBOX_EVENT, launch);
  }, [setOpen]);

  useEffect(() => { setOpen(false); }, [pathname, setOpen]);

  useClearInboxNotifications(open);

  useEffect(() => {
    if (searchParams.get("inbox") !== "1") return;
    setOpen(true);
    const next = new URLSearchParams(searchParams.toString());
    next.delete("inbox");
    router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false });
  }, [pathname, router, searchParams, setOpen]);

  return (
    <ResponsivePopover open={open} onOpenChange={setOpen}>
      <ResponsivePopoverAnchor virtualRef={anchor} />
      <ResponsivePopoverContent
        ref={contentRef}
        id="inbox-popover"
        mobileTitle={t("title")}
        aria-label={t("title")}
        // Out of the rail's Inbox button, beside it, its top on the button's.
        side="right"
        align="start"
        sideOffset={8}
        collisionPadding={collisionPadding}
        className="mobile-inbox-sheet app-desktop:rounded-[1.75rem] h-[min(600px,calc(100dvh-96px))] max-h-[var(--radix-popover-content-available-height)] w-[480px] max-w-[calc(100vw-24px)] gap-0 overflow-hidden p-0"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          contentRef.current?.focus({ preventScroll: true });
        }}
        onInteractOutside={(event) => {
          if (event.target instanceof Element && event.target.closest("[data-inbox-trigger]")) {
            event.preventDefault();
          }
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          const target = returnFocus.current;
          if (target?.isConnected) target.focus();
          else visibleTrigger()?.focus();
        }}
      >
        <InboxContent onNavigate={() => setOpen(false)} focus={focus} />
      </ResponsivePopoverContent>
    </ResponsivePopover>
  );
});
