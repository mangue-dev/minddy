"use client";

import type { MouseEvent, ReactNode } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { Book02Icon, DatabaseIcon, LockIcon } from "@hugeicons/core-free-icons";
import { isPlainNavigationClick } from "@/components/editor-node-link";
import { AppIcon } from "@/components/icon";
import { StatusIndicator } from "@/components/issue-indicators";
import { MentionHover, useMentionHoverAvailable } from "@/components/mention-hover";
import { mentionStatus, useMentionLinks } from "@/components/mention-links";
import { PageIconGlyph } from "@/components/page-icon";
import { PR_STATE_ICONS, PR_STATE_STYLES } from "@/components/pull-requests/pr-state-styles";
import { useTypedMentionLabel } from "@/components/typed-mention-chip";
import { TruncatedText } from "@/components/ui/truncated-text";
import { useResolvedMentionDetails } from "@/lib/mention-resolution";
import { cn } from "@/lib/utils";

type MentionRowType = "issue" | "pull_request" | "page";

/** A pull request's label, `#12 Fix the login` (`!12` on GitLab). */
const PULL_REQUEST_LABEL = /^([#!]\d+) (.+)$/;

/**
 * An issue, a pull request or a page on a line of its own: its state, its
 * title, and its reference at the end. It names the record from the same
 * sources as the pill of a text (`TypedMentionChip`), with the same rule: the
 * reader sees its current title, or that they cannot open it.
 */
export function MentionRow({ type, id }: { type: MentionRowType; id: string }) {
  const t = useTranslations("Common");
  const links = useMentionLinks();
  const label = useTypedMentionLabel(type, id, undefined, links, type !== "issue");
  const details = useResolvedMentionDetails(type, id);
  if (label === null) {
    return <RecordRow icon={<HugeiconsIcon icon={LockIcon} className="size-4" />} title={t("mentionUnavailable")} muted />;
  }
  const status = mentionStatus(links, type, id) ?? details?.issueStatus;
  const issueTitle = links?.issueTitle?.(id) || details?.issueTitle;
  const pullRequest = type === "pull_request" ? PULL_REQUEST_LABEL.exec(label ?? "") : null;
  const state = details?.prState;
  const icon = type === "issue"
    ? status ? <StatusIndicator status={status} className="size-4" /> : null
    : type === "pull_request"
      ? <AppIcon icon={PR_STATE_ICONS[state ?? "open"]}
          className={cn("size-4", state && PR_STATE_STYLES[state], "bg-transparent dark:bg-transparent")} />
      : <PageIconGlyph icon={details?.page?.icon} className="size-4"
          fallback={<HugeiconsIcon icon={details?.page?.database ? DatabaseIcon : Book02Icon} className="size-4" />} />;
  const href = label === undefined ? null : links?.href(type, id) ?? null;
  return (
    <RecordRow
      icon={icon}
      title={(type === "issue" ? issueTitle : pullRequest?.[2]) || (label ?? "…")}
      reference={type === "issue" ? (issueTitle ? label : null) : pullRequest?.[1]}
      link={href ? { href, open: () => links?.navigate(type, id) } : undefined}
      hover={label === undefined ? undefined : { type, id, project: links?.projectId ?? null }}
    />
  );
}

/** The line itself, for a record known only by the words that name it. */
export function RecordRow({ icon, title, reference, link, hover, muted = false }: {
  icon: ReactNode;
  title: string;
  reference?: string | null;
  link?: { href: string; open: () => void };
  hover?: { type: MentionRowType; id: string; project: string | null };
  muted?: boolean;
}) {
  // The hover card says the whole title: a cut one does not open a tooltip over it.
  const cardSaysTitle = useMentionHoverAvailable() && hover !== undefined;
  const name = cardSaysTitle ? <span className="block truncate">{title}</span> : <TruncatedText text={title} className="truncate" />;
  const words = link ? (
    <a
      href={link.href}
      className="block min-w-0 rounded-sm underline-offset-3 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
      onClick={(event: MouseEvent<HTMLAnchorElement>) => {
        if (!isPlainNavigationClick(event)) return;
        event.preventDefault();
        link.open();
      }}
    >
      {name}
    </a>
  ) : <span className="block min-w-0">{name}</span>;
  return (
    <div className="flex min-w-0 items-center gap-2">
      <span aria-hidden className="flex size-4 shrink-0 items-center justify-center text-muted-foreground">{icon}</span>
      <span className={muted ? "min-w-0 flex-1 text-muted-foreground" : "min-w-0 flex-1 font-medium"}>
        {hover ? <MentionHover {...hover} onOpen={link?.open}>{words}</MentionHover> : words}
      </span>
      {reference ? <span className="shrink-0 text-md text-muted-foreground">{reference}</span> : null}
    </div>
  );
}
