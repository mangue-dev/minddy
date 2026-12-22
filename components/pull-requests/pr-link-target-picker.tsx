"use client";

import { useEffect, useMemo, useRef } from "react";
import { useTranslations } from "next-intl";
import { PickerLoading, pullRequestPickerRow } from "@/components/palette-picker-rows";
import { usePalettePicker, type PalettePickerRequest } from "@/lib/palette-picker";
import type { PullRequestListItem } from "@/lib/agent-api";
import { useAllPullRequestsQuery } from "@/lib/use-pull-request-queries";

/** Shared default: a new array per render would rebuild the picker. */
const NONE: readonly string[] = [];

/**
 * Open pull requests an issue of `projectId` can be linked to. The server only
 * accepts a PR whose repository the issue's project links, which is what the
 * list's `project` names. Those the issue already has are left out.
 */
export function linkablePullRequests(
  pullRequests: readonly PullRequestListItem[],
  projectId: string | null,
  linkedPullRequestIds: readonly string[] = NONE,
): PullRequestListItem[] {
  return pullRequests.filter((pr) =>
    !linkedPullRequestIds.includes(pr.prId) &&
    (pr.pr_state === "open" || pr.pr_state === "draft") &&
    (projectId === null || pr.project?.id === projectId));
}

/** The open pull requests list, read only while a picker is mounted. */
function useLinkablePullRequests(projectId: string | null, linkedPullRequestIds?: readonly string[]) {
  const { pullRequests, loading } = useAllPullRequestsQuery("open");
  return { pullRequests: linkablePullRequests(pullRequests, projectId, linkedPullRequestIds), loading };
}

/**
 * Reports whether `projectId` has a pull request an issue can join; null while
 * the list loads. Mounted only while a menu is open, so the cards of a board do
 * not each subscribe to the pull request list.
 */
export function LinkablePullRequestsProbe({
  projectId,
  linkedPullRequestIds,
  onChange,
}: {
  projectId: string;
  /** Pull requests the issue already has. */
  linkedPullRequestIds?: readonly string[];
  onChange: (hasLinkable: boolean | null) => void;
}) {
  const { pullRequests, loading } = useLinkablePullRequests(projectId, linkedPullRequestIds);
  const hasLinkable = loading ? null : pullRequests.length > 0;
  useEffect(() => {
    onChange(hasLinkable);
  }, [hasLinkable, onChange]);
  return null;
}

/**
 * The ⌘K palette on the pull requests an issue can join (MIN-844). Mounted
 * only while it is open, so the list is only read then.
 */
export function PullRequestPalettePicker({
  projectId,
  subject,
  linkedPullRequestIds,
  onClose,
  onSelect,
}: {
  projectId: string;
  /** What is being linked, named in the placeholder (an identifier, or a count). */
  subject: string;
  /** Pull requests the issue already has: not offered again. */
  linkedPullRequestIds?: readonly string[];
  onClose: () => void;
  onSelect: (pr: PullRequestListItem) => void;
}): null {
  const t = useTranslations("PullRequests");
  const { pullRequests, loading } = useLinkablePullRequests(projectId, linkedPullRequestIds);
  const handlers = useRef({ onClose, onSelect });
  handlers.current = { onClose, onSelect };
  const request = useMemo<PalettePickerRequest>(() => ({
    key: `link-pull-request:${projectId}`,
    placeholder: t("linkToPullRequestPlaceholder", { subject }),
    categories: [{ id: "pull-requests", label: t("linkToPullRequest") }],
    items: pullRequests.map((pr) =>
      pullRequestPickerRow(pr, "pull-requests", () => handlers.current.onSelect(pr))),
    status: loading ? <PickerLoading label={t("linkToPullRequestLoading")} />
      : pullRequests.length === 0 ? t("linkToPullRequestEmpty") : undefined,
    onClose: () => handlers.current.onClose(),
  }), [projectId, subject, pullRequests, loading, t]);
  usePalettePicker(request);
  return null;
}
