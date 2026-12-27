"use client";

import { lazy, Suspense, useEffect, useRef, useState, type ComponentProps } from "react";
import { createPortal } from "react-dom";
import type { Editor } from "@tiptap/core";
import { canShowLinkPreview, LinkPreviewBody } from "@/components/link-preview-card";
import { shouldShowLinkMenu } from "@/components/markdown-link-menu";
import { useMentionHoverAvailable } from "@/components/mention-hover";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { isPreviewableLink } from "@/lib/link-card";
import { MARKDOWN_LINK_CLASS } from "@/lib/markdown-link";
import { pullRequestLinkRef } from "@/lib/pull-request-link";
import { useRouter } from "next/navigation";
import { useOpenPullRequestWithNavigation } from "@/lib/pull-request-panel-context";
import { usePullRequestLink } from "@/lib/use-pull-request-link";

/** Kept out of the public surfaces this editor also serves (components/mention-hover.tsx). */
const MentionPreviewBody = lazy(() =>
  import("@/components/mention-hover-card").then((card) => ({ default: card.MentionPreviewBody })));

/** The hover card's own delays (components/ui/hover-card.tsx). */
const OPEN_DELAY_MS = 450;
const CLOSE_DELAY_MS = 150;

interface Target {
  href: string;
  /** The hovered line of the link, in window coordinates. */
  rect: { top: number; left: number; width: number; height: number };
}

/** The box of the line under the pointer: a link may wrap over several. */
function hoveredLine(link: Element, y: number): Target["rect"] {
  const rects = Array.from(link.getClientRects());
  const { top, left, width, height } =
    rects.find((rect) => y >= rect.top && y <= rect.bottom) ?? link.getBoundingClientRect();
  return { top, left, width, height };
}

/**
 * The preview card of a link inside an editor, under the hovered link: the
 * same card as a link rendered from Markdown (components/markdown-link.tsx),
 * a pull request's own when minddy holds it. ProseMirror
 * owns the link's element, so nothing can wrap it; the card hangs from an
 * invisible box laid over it instead. It gives way to the link's menu, which
 * opens in the same place on a click.
 */
export function EditorLinkPreview({ editor }: { editor: Editor | null }) {
  const available = useMentionHoverAvailable();
  const [target, setTarget] = useState<Target | null>(null);
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    if (!editor || !available) return;
    let hovered: Element | null = null;
    const schedule = (delay: number, run: () => void) => {
      clearTimeout(timer.current);
      timer.current = setTimeout(run, delay);
    };
    const close = () => {
      hovered = null;
      clearTimeout(timer.current);
      setOpen(false);
    };
    const leave = () => {
      if (!hovered) return;
      hovered = null;
      schedule(CLOSE_DELAY_MS, () => setOpen(false));
    };
    const onPointerOver = (event: PointerEvent) => {
      if (event.pointerType === "touch" || !(event.target instanceof Element)) return;
      const link = event.target.closest(`a.${MARKDOWN_LINK_CLASS}`);
      if (link === hovered) return;
      if (!link || event.buttons !== 0) return leave();
      const href = link.getAttribute("href") ?? undefined;
      if (!href || !isPreviewableLink(href, window.location.origin)) return leave();
      hovered = link;
      const { clientY } = event;
      schedule(OPEN_DELAY_MS, () => {
        if (!link.isConnected || !canShowLinkPreview() || shouldShowLinkMenu({ editor })) return;
        setTarget({ href, rect: hoveredLine(link, clientY) });
        setOpen(true);
      });
    };

    // `pointerout`, not `pointerleave`: React reports the pointer entering the
    // card from the former, so the latter would restart the closing after it.
    const onPointerOut = (event: PointerEvent) => {
      const next = event.relatedTarget;
      if (!(next instanceof Node) || !dom?.contains(next)) leave();
    };

    // The view exists once the editor is created; reading it earlier throws.
    let dom: HTMLElement | null = null;
    const attach = () => {
      if (dom || editor.isDestroyed) return;
      dom = editor.view.dom;
      dom.addEventListener("pointerover", onPointerOver);
      dom.addEventListener("pointerout", onPointerOut);
      dom.addEventListener("pointerdown", close);
      dom.addEventListener("keydown", close);
    };
    if (editor.isInitialized) attach();
    else editor.on("create", attach);
    // The box is placed once: the card closes rather than drift from its link.
    window.addEventListener("scroll", close, { capture: true, passive: true });
    window.addEventListener("resize", close);
    return () => {
      clearTimeout(timer.current);
      editor.off("create", attach);
      dom?.removeEventListener("pointerover", onPointerOver);
      dom?.removeEventListener("pointerout", onPointerOut);
      dom?.removeEventListener("pointerdown", close);
      dom?.removeEventListener("keydown", close);
      window.removeEventListener("scroll", close, { capture: true });
      window.removeEventListener("resize", close);
    };
  }, [editor, available]);

  if (!target) return null;
  const Card = pullRequestLinkRef(target.href) ? PullRequestLinkCard : LinkCard;
  return (
    <HoverCard
      open={open}
      onOpenChange={(next) => {
        clearTimeout(timer.current);
        setOpen(next);
      }}
    >
      {createPortal(
        <HoverCardTrigger asChild>
          <span aria-hidden className="pointer-events-none fixed" style={target.rect} />
        </HoverCardTrigger>,
        document.body,
      )}
      <Card
        href={target.href}
        onClose={() => setOpen(false)}
        // The pointer moved from the link into the card, which then closes on
        // leaving by itself.
        onPointerEnter={() => clearTimeout(timer.current)}
      />
    </HoverCard>
  );
}

type CardProps = Pick<ComponentProps<typeof HoverCardContent>, "onPointerEnter"> & {
  href: string;
  onClose: () => void;
};

function LinkCard({ href, onPointerEnter }: CardProps) {
  return (
    <HoverCardContent
      side="bottom"
      onPointerEnter={onPointerEnter}
      className="pointer-events-auto cursor-default overflow-hidden p-0"
    >
      <LinkPreviewBody key={href} href={href} />
    </HoverCardContent>
  );
}

/** A pull request minddy holds shows its own card, which opens its review. */
function PullRequestLinkCard(props: CardProps) {
  const openPullRequest = useOpenPullRequestWithNavigation(useRouter().push);
  const pullRequest = usePullRequestLink(props.href);
  if (!pullRequest) return <LinkCard {...props} />;
  return (
    <HoverCardContent
      side="bottom"
      onPointerEnter={props.onPointerEnter}
      className="pointer-events-auto w-72 cursor-default"
      onClick={() => {
        props.onClose();
        openPullRequest(pullRequest.id);
      }}
    >
      <Suspense>
        <MentionPreviewBody type="pull_request" id={pullRequest.id} project={null} open />
      </Suspense>
    </HoverCardContent>
  );
}
