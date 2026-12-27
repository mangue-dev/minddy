"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon, BubbleChatAddIcon, FolderAddIcon, MailOpen01Icon, Settings01Icon } from "@hugeicons/core-free-icons";
import { toast } from "sonner";

import { BOARD_ICON } from "@/components/feature-icons";
import type { ContextMenuAction } from "@/components/issue-context-menu";

/** What each rail button's right click offers before "Open in a new tab" and "Copy link". */
export type RailContextActions = Record<"home" | "inbox" | "codeReview" | "agents", ContextMenuAction[]>;

export function useRailContextActions({ navigate, unread, markAllRead, createIssue, createProject }: {
  navigate: (href: string) => void;
  /** Some notification is unread. */
  unread: boolean;
  markAllRead: () => Promise<void>;
  /** Null while no project can take an issue. */
  createIssue: (() => void) | null;
  /** Null once the plan's project limit is reached. */
  createProject: (() => void) | null;
}): RailContextActions {
  const t = useTranslations("Nav");
  const tInbox = useTranslations("Inbox");
  const tAssistant = useTranslations("Assistant");
  return useMemo(() => {
    const settings = <HugeiconsIcon icon={Settings01Icon} className="size-4" />;
    return {
      home: [
        {
          id: "rail-new-issue", label: t("newIssue"), icon: <HugeiconsIcon icon={Add01Icon} className="size-4" />,
          transfersFocus: true, disabled: !createIssue, onSelect: () => createIssue?.(),
        },
        {
          id: "rail-new-project", label: t("newProject"), icon: <HugeiconsIcon icon={FolderAddIcon} className="size-4" />,
          transfersFocus: true, disabled: !createProject, onSelect: () => createProject?.(),
        },
        {
          id: "rail-my-issues", label: t("myIssues"), icon: <HugeiconsIcon icon={BOARD_ICON} className="size-4" />,
          onSelect: () => navigate("/all"),
        },
      ],
      inbox: [
        {
          id: "rail-mark-all-read", label: tInbox("markAllRead"), icon: <HugeiconsIcon icon={MailOpen01Icon} className="size-4" />,
          disabled: !unread,
          onSelect: () => void markAllRead().catch((error) => toast.error((error as Error).message)),
        },
        { id: "rail-inbox-settings", label: tInbox("settings"), icon: settings, onSelect: () => navigate("/settings?tab=inbox") },
      ],
      codeReview: [
        { id: "rail-git-settings", label: t("gitSettings"), icon: settings, onSelect: () => navigate("/settings?tab=git") },
      ],
      agents: [
        {
          id: "rail-new-conversation", label: tAssistant("newConversation"),
          icon: <HugeiconsIcon icon={BubbleChatAddIcon} className="size-4" />,
          transfersFocus: true, onSelect: () => navigate("/agents?session=new"),
        },
        { id: "rail-code-settings", label: t("codeAgentSettings"), icon: settings, onSelect: () => navigate("/settings?tab=code") },
      ],
    };
  }, [navigate, unread, markAllRead, createIssue, createProject, t, tInbox, tAssistant]);
}
