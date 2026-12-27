"use client";

import type { ComponentProps } from "react";
import AppLink from "@/components/app-link";
import { pullRequestHref } from "@/lib/app-urls";
import { useOptionalPullRequestPanelActions } from "@/lib/pull-request-panel-context";

/**
 * A link to a pull request: a plain click reads it in the side panel
 * (MIN-1358), a modified one or the browser's menu opens its page.
 */
export function PullRequestLink({ prId, ...props }: Omit<ComponentProps<typeof AppLink>, "href" | "onNavigate"> & {
  prId: string;
}) {
  // Without a panel, the link goes to its address like any other.
  const panel = useOptionalPullRequestPanelActions();
  return <AppLink {...props} href={pullRequestHref(prId)} onNavigate={panel ? (event) => {
    event.preventDefault();
    panel.openPullRequest(prId);
  } : undefined} />;
}
