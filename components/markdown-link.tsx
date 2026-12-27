"use client";

import {
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from "react";
import type { ExtraProps } from "react-markdown";
import { cn } from "@/lib/utils";
import { isPlainNavigationClick } from "@/components/editor-node-link";
import { LinkPreviewHover } from "@/components/link-preview-card";
import { MentionHover } from "@/components/mention-hover";
import { pageLinkTarget } from "@/lib/page-link";
import { useOptionalPagePanelActions } from "@/lib/page-panel-context";
import { pullRequestLinkRef } from "@/lib/pull-request-link";
import { useRouter } from "next/navigation";
import { useOpenPullRequestWithNavigation } from "@/lib/pull-request-panel-context";
import { usePullRequestLink, type PullRequestLinkTarget as LinkedPullRequest } from "@/lib/use-pull-request-link";
import {
  emailLinkAddress,
  isVercelAgentReviewUrl,
  MARKDOWN_LINK_CLASS,
  markdownLinkIconUrl,
  PULL_REQUEST_LINK_STATE_ATTRIBUTE,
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

/** Renders `children` with the pull request of a forge link and the way to open it, once known. */
function PullRequestLinkTarget({
  href,
  children,
}: {
  href: string | undefined;
  children: (open: OpenInApp | null, pullRequest: LinkedPullRequest | null) => ReactNode;
}) {
  const openPullRequest = useOpenPullRequestWithNavigation(useRouter().push);
  const pullRequest = usePullRequestLink(href);
  if (!pullRequest) return children(null, null);
  return children(() => {
    openPullRequest(pullRequest.id);
    return true;
  }, pullRequest);
}

/** What a hovered link shows: the pull request's own card, as its mention
    does, or the preview of an external site. */
function LinkHover({
  href,
  pullRequest,
  children,
}: {
  href: string | undefined;
  pullRequest: LinkedPullRequest | null;
  /** The link itself: one element that takes a ref. */
  children: ReactElement;
}) {
  return pullRequest
    ? <MentionHover type="pull_request" id={pullRequest.id}>{children}</MentionHover>
    : <LinkPreviewHover href={href}>{children}</LinkPreviewHover>;
}

function MarkdownAnchor({
  href,
  className,
  style,
  onClick,
  openInApp,
  pullRequest = null,
  ...props
}: Omit<MarkdownLinkProps, "node"> & {
  openInApp: OpenInApp | null;
  pullRequest?: LinkedPullRequest | null;
}) {
  const iconUrl = markdownLinkIconUrl(href);
  const iconStyle = iconUrl
    ? ({ "--markdown-link-icon": `url(${JSON.stringify(iconUrl)})` } as CSSProperties)
    : undefined;

  return (
    <LinkHover href={href} pullRequest={pullRequest}>
      <a
        href={href}
        className={cn(MARKDOWN_LINK_CLASS, className)}
        // An email address carries the mail icon (app/globals.css).
        data-link-kind={emailLinkAddress(href) ? "email" : undefined}
        {...{ [PULL_REQUEST_LINK_STATE_ATTRIBUTE]: pullRequest?.state }}
        style={{ ...style, ...iconStyle }}
        onClick={(event) => {
          onClick?.(event);
          if (event.defaultPrevented || !openInApp || !isPlainNavigationClick(event)) return;
          if (openInApp()) event.preventDefault();
        }}
        {...props}
      />
    </LinkHover>
  );
}

/**
 * The common visual treatment for links rendered from Markdown. On a plain
 * click, a link to a page of the app (a comment, a Numo answer) opens it in
 * the page panel (MIN-777), and a link to a pull request minddy holds opens
 * its review and shows its state; a modified click keeps the browser's behavior.
 */
export function MarkdownLink({ node: _node, ...props }: MarkdownLinkProps) {
  const pagePanel = useOptionalPagePanelActions();
  // Without a page panel (marketing, public board), nothing opens in the app.
  if (!pagePanel) return <MarkdownAnchor {...props} openInApp={null} />;
  if (pullRequestLinkRef(props.href)) {
    return (
      <PullRequestLinkTarget href={props.href}>
        {(open, pullRequest) => <MarkdownAnchor {...props} openInApp={open} pullRequest={pullRequest} />}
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

  const link = (open: OpenInApp | null, pullRequest: LinkedPullRequest | null) => (
    <LinkHover href={href} pullRequest={pullRequest}>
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
    </LinkHover>
  );
  return pagePanel && pullRequestLinkRef(href)
    ? <PullRequestLinkTarget href={href}>{link}</PullRequestLinkTarget>
    : link(null, null);
}

export const MARKDOWN_LINK_COMPONENTS = { a: MarkdownLink };
