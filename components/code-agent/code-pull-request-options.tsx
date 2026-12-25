"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { DropdownMenuCheckboxItem } from "@/components/ui/dropdown-menu";
import { maintainPullRequestApi } from "@/lib/agent-api";
import {
  CODE_AUTO_FIX_MAX_ATTEMPTS, type CodeSession, type CodeSessionDetail, type CodeSessionPullRequest,
} from "@/lib/code-agent/sessions";
import { codeSessionQueryKey, setCodeAutoFixApi } from "@/lib/code-sessions-api";
import { MY_CODE_SESSIONS_KEY } from "@/lib/query-keys";
import type { usePullRequestReadinessBatchQuery } from "@/lib/use-pull-request-queries";

/** Same polling floor as the boards: realtime invalidation does the rest. */
export const READINESS_POLL_MS = 5 * 60_000;

/** An option that stays in the open menu once clicked, with what it does under its name. */
function OptionItem({ label, hint, checked, disabled, onToggle }: {
  label: string; hint: string; checked: boolean; disabled: boolean; onToggle: () => void;
}) {
  return (
    <DropdownMenuCheckboxItem checked={checked} disabled={disabled}
      onSelect={(event) => { event.preventDefault(); onToggle(); }}>
      <span className="flex min-w-0 flex-col">
        <span>{label}</span>
        <span className="text-xs text-muted-foreground">{hint}</span>
      </span>
    </DropdownMenuCheckboxItem>
  );
}

/**
 * The menu of one of a conversation's pull requests, for the conversation's
 * owner while it is open: what lets it move on by itself (MIN-1252), merging
 * once it is ready and having the agent fix its CI. Each pull request has its
 * own (MIN-1307).
 */
export function CodePullRequestOptions({ sessionId, pullRequest, merge }: {
  sessionId: string;
  pullRequest: CodeSessionPullRequest;
  /** Where the merge of this pull request stands, read by the caller. */
  merge: Pick<ReturnType<typeof usePullRequestReadinessBatchQuery>, "readinessByPrId" | "mergeFlowByPrId" | "loading">;
}) {
  const t = useTranslations("CodeAgent");
  const tPr = useTranslations("PullRequests");
  const client = useQueryClient();
  const [saving, setSaving] = useState<"merge" | "fix" | null>(null);
  const { id: prId, state, autoFix } = pullRequest;
  const readiness = merge.readinessByPrId[prId];
  const flow = merge.mergeFlowByPrId[prId];
  const merging = flow?.active === true;
  const mergeable = readiness?.mergeAllowed === true;
  // Same rule as the pull request page: offered while the merge must wait, or to cancel it once set.
  const canAutoMerge = state === "open" && flow?.canWrite === true && readiness !== undefined &&
    (merging || (flow.autoMergeAllowed !== false && !mergeable));
  const mergeHint = merge.loading || canAutoMerge ? t("autoMergeHint")
    : mergeable && state === "open" ? t("autoMergeReady") : t("autoMergeUnavailable");

  const toggleAutoMerge = async () => {
    setSaving("merge");
    try {
      await maintainPullRequestApi(prId, merging ? "disable_auto_merge" : "enable_auto_merge");
      toast.success(merging ? tPr("autoMergeDisabledToast") : tPr("autoMergeEnabledToast"));
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      void client.invalidateQueries({ queryKey: ["pull-request", prId] });
      await client.invalidateQueries({ queryKey: ["pull-request-readiness"] });
      setSaving(null);
    }
  };

  const toggleAutoFix = async () => {
    setSaving("fix");
    try {
      const { pullRequests } = await setCodeAutoFixApi(sessionId, prId, autoFix !== "on");
      client.setQueryData<CodeSessionDetail>(codeSessionQueryKey(sessionId), (held) =>
        (held ? { ...held, session: { ...held.session, pullRequests } } : held));
      client.setQueryData<CodeSession[]>(MY_CODE_SESSIONS_KEY, (held) =>
        held?.map((item) => (item.id === sessionId ? { ...item, pullRequests } : item)));
    } catch (error) {
      toast.error((error as Error).message === "fork" ? t("autoFixFork") : t("autoFixFailed"));
    } finally {
      setSaving(null);
    }
  };

  return (
    <>
      <OptionItem label={tPr("autoMergeWhenReady")} hint={mergeHint} checked={merging}
        disabled={!canAutoMerge || saving === "merge"} onToggle={() => void toggleAutoMerge()} />
      <OptionItem label={t("autoFix")}
        hint={autoFix === "stopped" ? t("autoFixStopped", { count: CODE_AUTO_FIX_MAX_ATTEMPTS }) : t("autoFixHint")}
        checked={autoFix === "on"} disabled={saving === "fix"} onToggle={() => void toggleAutoFix()} />
    </>
  );
}
