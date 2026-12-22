"use client";

import { useEffect, useState, type ReactElement } from "react";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { Skeleton } from "@/components/ui/skeleton";
import { TruncatedText } from "@/components/ui/truncated-text";
import { useMentionHoverAvailable } from "@/components/mention-hover";
import { INPUT_MODALITY_ATTRIBUTE } from "@/lib/keyboard-modality";
import {
  cachedLinkCard,
  isHttpLink,
  isPreviewableLink,
  linkCardKey,
  loadLinkCard,
  type LinkCard,
} from "@/lib/link-card";
import { markdownLinkIconUrl } from "@/lib/markdown-link";

function hostnameOf(href: string): string {
  return new URL(href).hostname.replace(/^www\./, "");
}

/** Hover cards belong to a pointer that hovers, or to keyboard focus. */
export function canShowLinkPreview(): boolean {
  return (
    window.matchMedia("(hover: hover)").matches ||
    document.documentElement.hasAttribute(INPUT_MODALITY_ATTRIBUTE)
  );
}

function SiteLine({ href }: { href: string }) {
  const favicon = markdownLinkIconUrl(href);
  return (
    <div className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
      {favicon && (
        // eslint-disable-next-line @next/next/no-img-element -- a same-origin icon endpoint; the optimizer adds nothing here.
        <img src={favicon} alt="" className="size-3.5 shrink-0 rounded-[3px]" />
      )}
      <span className="min-w-0 truncate">{hostnameOf(href)}</span>
    </div>
  );
}

function PreviewImage({ src }: { src: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a data URL the server re-encoded; the optimizer cannot take it.
    <img
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="aspect-[1.91/1] w-full rounded-md bg-surface-sunken object-cover"
    />
  );
}

/** What the card holds: a skeleton while the page is read, then its preview. */
export function LinkPreviewBody({ href }: { href: string }) {
  const key = linkCardKey(href);
  const [card, setCard] = useState<LinkCard | null | undefined>(() => cachedLinkCard(key));

  useEffect(() => {
    if (card !== undefined) return;
    let current = true;
    void loadLinkCard(key).then((loaded) => {
      if (current) setCard(loaded);
    });
    return () => {
      current = false;
    };
  }, [key, card]);

  if (card === undefined) {
    return (
      <div aria-busy className="flex flex-col gap-2 p-3">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-2/3" />
        <div className="pt-1">
          <SiteLine href={href} />
        </div>
      </div>
    );
  }

  const title = card?.title ?? card?.site_name ?? null;
  const description = card?.description ?? null;
  return (
    <div className="flex flex-col">
      {card?.image && (
        <div className="p-1.5 pb-0">
          <PreviewImage src={card.image} />
        </div>
      )}
      <div className="flex min-w-0 flex-col gap-1 p-3">
        {title && (
          <TruncatedText text={title} className="line-clamp-2 text-sm font-medium text-foreground" />
        )}
        {description && (
          <TruncatedText text={description} className="line-clamp-3 text-xs text-muted-foreground" />
        )}
        <div className={title || description ? "pt-1" : undefined}>
          <SiteLine href={href} />
        </div>
      </div>
    </div>
  );
}

/**
 * The preview of an external link, shown while a link rendered from Markdown
 * is hovered or focused from the keyboard: the page's social image, title,
 * description and site, as link unfurls show them.
 *
 * It reads `GET /api/link-preview`, which needs a session, so like mention
 * cards it shows in the signed-in app only; elsewhere the link renders alone.
 * Touch opens nothing (Radix ignores touch pointers), so a tap keeps following
 * the link, and nothing in the card is needed to use it. A link inside an
 * editor has no element of its own to wrap: `EditorLinkPreview`
 * (components/editor/link-preview.tsx) shows the same card there.
 */
export function LinkPreviewHover({
  href,
  children,
}: {
  href: string | undefined;
  /** The link itself: one element that takes a ref. */
  children: ReactElement;
}) {
  const available = useMentionHoverAvailable();
  const [open, setOpen] = useState(false);
  if (!available || !isHttpLink(href)) return children;

  return (
    <HoverCard
      open={open}
      onOpenChange={(next) => {
        setOpen(next && isPreviewableLink(href, window.location.origin) && canShowLinkPreview());
      }}
    >
      <HoverCardTrigger asChild onPointerDown={() => setOpen(false)}>
        {children}
      </HoverCardTrigger>
      <HoverCardContent className="cursor-default overflow-hidden p-0">
        <LinkPreviewBody href={href} />
      </HoverCardContent>
    </HoverCard>
  );
}
