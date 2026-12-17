"use client";

import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { GitBranchIcon, GitPullRequestIcon } from "@hugeicons/core-free-icons";
import { MetaList } from "@/components/ui/meta-list";
import { TruncatedText } from "@/components/ui/truncated-text";
import { UserAvatar } from "@/components/user-avatar";
import { pullRequestHref } from "@/lib/app-urls";
import { CODE_AGENT_CLI_LABELS, codeModelLabel, type CodeAgentCapabilities } from "@/lib/code-agent/capabilities";
import type { CodeSession } from "@/lib/code-agent/sessions";
import { codeEffortLabel } from "@/lib/reasoning-labels";
import { CodeModelPicker } from "./code-model-picker";

/**
 * A code agent session's parameters (MIN-1132), the same for every member:
 * who started it, the CLI and its version, the model and reasoning, the
 * permission mode the CLI reports, the branch, when it started and the pull
 * request it follows. Its owner, on the computer that runs it, changes the
 * model and reasoning here; everyone else reads them.
 */
export function CodeSessionMeta({
  session,
  capabilities,
  ownerView,
  editable,
  onModelChange,
}: {
  session: CodeSession;
  capabilities: CodeAgentCapabilities | null;
  /** The viewer started this session. */
  ownerView: boolean;
  editable: boolean;
  onModelChange: (model: string | null, effort: string | null) => void;
}) {
  const t = useTranslations("CodeAgent");
  const tAgent = useTranslations("Agent");
  const format = useFormatter();
  const cli = CODE_AGENT_CLI_LABELS[session.cli];
  const modelText = session.model ? codeModelLabel(capabilities, session.model) ?? session.model : t("modelDefault");

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex min-w-0 items-center gap-2 text-sm">
        <UserAvatar seed={session.owner.avatarSeed} className="size-5" alt="" />
        <span className="min-w-0 truncate font-medium">
          {ownerView ? session.owner.name : t("agentOf", { name: session.owner.name })}
        </span>
      </div>
      <MetaList
        className="text-xs text-muted-foreground"
        items={[
          session.cliVersion ? t("cliWithVersion", { cli, version: session.cliVersion }) : cli,
          editable ? null : modelText,
          editable || !session.effort ? null : codeEffortLabel(session.effort, tAgent),
          session.permissionMode ? t("permissionMode", { mode: session.permissionMode }) : null,
          session.branch ? (
            <span className="inline-flex min-w-0 items-baseline gap-1">
              <HugeiconsIcon icon={GitBranchIcon} className="size-3 shrink-0 self-center" aria-hidden />
              <TruncatedText text={session.branch} className="max-w-48 truncate font-mono" />
            </span>
          ) : null,
          t("startedOn", { date: format.dateTime(new Date(session.createdAt), { dateStyle: "medium", timeStyle: "short" }) }),
          session.pullRequestId ? (
            <Link
              href={pullRequestHref(session.pullRequestId)}
              className="inline-flex items-baseline gap-1 underline-offset-4 hover:text-foreground hover:underline"
            >
              <HugeiconsIcon icon={GitPullRequestIcon} className="size-3 shrink-0 self-center" aria-hidden />
              {t("pullRequest")}
            </Link>
          ) : null,
        ]}
      />
      {editable ? (
        <div className="-ml-2.5">
          <CodeModelPicker
            capabilities={capabilities}
            model={session.model}
            effort={session.effort}
            onChange={onModelChange}
          />
        </div>
      ) : null}
    </div>
  );
}
