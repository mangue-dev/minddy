"use client";

import { useOpenPullRequestWithNavigation } from "@/lib/pull-request-panel-context";
import { useAppRouter } from "@/lib/use-app-router";

/**
 * Opens a pull request where it is read first: the side panel (MIN-1358), or
 * the Code review page where there is no panel. A component a public page also
 * renders passes its own router to `useOpenPullRequestWithNavigation` instead:
 * the app router would bring the whole application into that page.
 */
export function useOpenPullRequest(): (prId: string) => void {
  return useOpenPullRequestWithNavigation(useAppRouter().push);
}
