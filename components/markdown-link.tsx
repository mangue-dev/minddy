"use client";

import {
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import type { ExtraProps } from "react-markdown";
import { cn } from "@/lib/utils";
import { isPlainNavigationClick } from "@/components/editor-node-link";
import { LinkPreviewHover } from "@/components/link-preview-card";
import { pageLinkTarget } from "@/lib/page-link";
import { useOptionalPagePanelActions } from "@/lib/page-panel-context";
import { pullRequestLinkRef } from "@/lib/pull-request-link";
import { usePullRequestLink } from "@/lib/use-pull-request-link";
import {
  emailLinkAddress,
  isVercelAgentReviewUrl,
  MARKDOWN_LINK_CLASS,
  markdownLinkIconUrl,
} from "@/lib/markdown-link";

type MarkdownLinkProps = ComponentPropsWithoutRef<"a"> & ExtraProps;

function VercelAgentReviewLink({
  href,
  className,
  children,
  tabIndex,
  ...props
}: Omit<MarkdownLinkProps, "node">) {
  const anchorRef = useRef<HTMLAnchorElement>(null);
  const [imageState, setImageState] = useState<"loading" | "loaded" | "failed">(
    "loading",
  );

  useEffect(() => {
    const image = anchorRef.current?.querySelector("img");
    if (!image) {
      setImageState("failed");
    } else if (image.complete) {
      setImageState(image.naturalWidth > 0 ? "loaded" : "failed");
    }
  }, [href]);

  if (imageState === "failed") return null;

  return (
    <a
      {...props}
      ref={anchorRef}
      href={href}
      aria-hidden={imageState === "loaded" ? undefined : true}
      tabIndex={imageState === "loaded" ? tabIndex : -1}
      className={cn(
        "inline-block no-underline",
        imageState !== "loaded" && "invisible pointer-events-none",
        className,
      )}
      onLoadCapture={(event) => {
        if (event.target instanceof HTMLImageElement) setImageState("loaded");
      }}
      onErrorCapture={(event) => {
        if (event.target instanceof HTMLImageElement) setImageState("failed");
      }}
    >
      {children}
    </a>
  );
}

/** Opens the link in the app; `false` leaves it to the browser. */
type OpenInApp = () => boolean;

function useOpenPullRequestLink(href: string | undefined): OpenInApp | null {
  const router = useRouter();
  const target = usePullRequestLink(href);
  if (!target) return null;
  return () => {
    router.push(target);
    return true;
  };
}

/** Renders `children` with the way to open a forge link in the app, once known. */
function PullRequestLinkTarget({
  href,
  children,
}: {
  href: string | undefined;
  children: (open: OpenInApp | null) => ReactNode;
}) {
  return children(useOpenPullRequestLink(href));
}

function MarkdownAnchor({
  href,
  className,
  style,
  onClick,
  openInApp,
  ...props
}: Omit<MarkdownLinkProps, "node"> & { openInApp: OpenInApp | null }) {
  const iconUrl = markdownLinkIconUrl(href);
  const iconStyle = iconUrl
    ? ({ "--markdown-link-icon": `url(${JSON.stringify(iconUrl)})` } as CSSProperties)
    : undefined;

  // An external site shows its preview while the link is hovered.
  return (
    <LinkPreviewHover href={href}>
      <a
        href={href}
        className={cn(MARKDOWN_LINK_CLASS, className)}
        // An email address carries the mail icon (app/globals.css).
        data-link-kind={emailLinkAddress(href) ? "email" : undefined}
        style={{ ...style, ...iconStyle }}
        onClick={(event) => {
          onClick?.(event);
          if (event.defaultPrevented || !openInApp || !isPlainNavigationClick(event)) return;
          if (openInApp()) event.preventDefault();
        }}
        {...props}
      />
    </LinkPreviewHover>
  );
}

/**
 * The common visual treatment for links rendered from Markdown. On a plain
 * click, a link to a page of the app (a comment, a Numo answer) opens it in
 * the page panel (MIN-777), and a link to a pull request minddy holds opens
 * its review; a modified click keeps the browser's behavior.
 */
export function MarkdownLink({ node: _node, ...props }: MarkdownLinkProps) {
  const pagePanel = useOptionalPagePanelActions();
  // Without a page panel (marketing, public board), nothing opens in the app.
  if (!pagePanel) return <MarkdownAnchor {...props} openInApp={null} />;
  if (pullRequestLinkRef(props.href)) {
    return (
      <PullRequestLinkTarget href={props.href}>
        {(open) => <MarkdownAnchor {...props} openInApp={open} />}
      </PullRequestLinkTarget>
    );
  }
  return (
    <MarkdownAnchor
      {...props}
      openInApp={() => {
        const page = pageLinkTarget(props.href, window.location.origin);
        if (page) pagePanel.openPage(page.projectId, page.pageId);
        return page !== null;
      }}
    />
  );
}

/** Standard text link for surfaces that must preserve forge-authored layouts. */
export function PlainMarkdownLink({
  node: _node,
  href,
  className,
  children,
  onClick,
  ...props
}: MarkdownLinkProps) {
  const pagePanel = useOptionalPagePanelActions();
  if (isVercelAgentReviewUrl(href)) {
    return (
      <VercelAgentReviewLink
        href={href}
        className={className}
        onClick={onClick}
        {...props}
      >
        {children}
      </VercelAgentReviewLink>
    );
  }

  const link = (open: OpenInApp | null) => (
    <LinkPreviewHover href={href}>
      <a
        href={href}
        className={cn("text-primary underline underline-offset-2", className)}
        {...props}
        onClick={(event) => {
          onClick?.(event);
          if (event.defaultPrevented || !open || !isPlainNavigationClick(event)) return;
          if (open()) event.preventDefault();
        }}
      >
        {children}
      </a>
    </LinkPreviewHover>
  );
  return pagePanel && pullRequestLinkRef(href)
    ? <PullRequestLinkTarget href={href}>{link}</PullRequestLinkTarget>
    : link(null);
}

export const MARKDOWN_LINK_COMPONENTS = { a: MarkdownLink };
