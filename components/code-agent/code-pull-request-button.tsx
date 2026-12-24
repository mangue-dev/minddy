"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import AppLink from "@/components/app-link";
import { AppIcon } from "@/components/icon";
import { PrReadinessIcon } from "@/components/pull-requests/pr-readiness";
import { PR_STATE_ICONS, PR_STATE_STYLES } from "@/components/pull-requests/pr-state-styles";
import { Button } from "@/components/ui/button";
import { DropdownMenuCheckboxItem } from "@/components/ui/dropdown-menu";
import { SplitButton } from "@/components/ui/split-button";
import { maintainPullRequestApi } from "@/lib/agent-api";
import { pullRequestHref } from "@/lib/app-urls";
import { useAuthOptional } from "@/lib/auth-context";
import { CODE_AUTO_FIX_MAX_ATTEMPTS, type CodeSession, type CodeSessionDetail } from "@/lib/code-agent/sessions";
import { codeSessionQueryKey, setCodeAutoFixApi } from "@/lib/code-sessions-api";
import { MY_CODE_SESSIONS_KEY } from "@/lib/query-keys";
import { usePullRequestReadinessBatchQuery } from "@/lib/use-pull-request-queries";
import { cn } from "@/lib/utils";

/** Same polling floor as the boards: realtime invalidation does the rest. */
const READINESS_POLL_MS = 5 * 60_000;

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
 * A conversation's pull request in its header: a link to it, and for the
 * conversation's owner, while it is open, a menu that lets it move on by
 * itself (MIN-1252): merging once it is ready, and having the agent fix its
 * CI. While it is open, its readiness follows its number, as on an issue
 * card; a draft's is asked of the forge only once the menu opens.
 */
export function CodePullRequestButton({ session }: { session: CodeSession & { pullRequestId: string } }) {
  const t = useTranslations("CodeAgent");
  const tPr = useTranslations("PullRequests");
  const client = useQueryClient();
  const userId = useAuthOptional()?.user?.id ?? null;
  const [menuOpen, setMenuOpen] = useState(false);
  const [saving, setSaving] = useState<"merge" | "fix" | null>(null);
  const { pullRequestId: prId, pullRequestState: state } = session;
  const { readinessByPrId, mergeFlowByPrId, unavailablePrIds, error, loading } = usePullRequestReadinessBatchQuery(
    state === "open" || menuOpen ? [prId] : [], { minPollMs: menuOpen ? 0 : READINESS_POLL_MS });
  const readiness = readinessByPrId[prId];
  const flow = mergeFlowByPrId[prId];
  const merging = flow?.active === true;

  const link = (
    <AppLink href={pullRequestHref(prId)}>
      <AppIcon icon={PR_STATE_ICONS[state ?? "open"]} aria-hidden
        className={cn("size-4", state && PR_STATE_STYLES[state], "bg-transparent dark:bg-transparent")} />
      {session.pullRequestRef ? (
        <span><span className="sr-only">{t("pullRequest")} </span>{session.pullRequestRef}</span>
      ) : t("pullRequest")}
      {state === "open" && !loading ? (
        <PrReadinessIcon readiness={readiness ?? null} unavailable={error || unavailablePrIds.has(prId)} autoMerge={merging} />
      ) : null}
    </AppLink>
  );
  const live = state === "open" || state === "draft";
  if (!live || session.owner.id !== userId) {
    return <Button asChild variant="outline" size="sm" className="shrink-0">{link}</Button>;
  }

  const mergeable = readiness?.mergeAllowed === true;
  // Same rule as the pull request page: offered while the merge must wait, or to cancel it once set.
  const canAutoMerge = state === "open" && flow?.canWrite === true && readiness !== undefined &&
    (merging || (flow.autoMergeAllowed !== false && !mergeable));
  const mergeHint = loading || canAutoMerge ? t("autoMergeHint")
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
      const { autoFix } = await setCodeAutoFixApi(session.id, session.autoFix !== "on");
      client.setQueryData<CodeSessionDetail>(codeSessionQueryKey(session.id), (held) =>
        (held ? { ...held, session: { ...held.session, autoFix } } : held));
      client.setQueryData<CodeSession[]>(MY_CODE_SESSIONS_KEY, (held) =>
        held?.map((item) => (item.id === session.id ? { ...item, autoFix } : item)));
    } catch (error) {
      toast.error((error as Error).message === "fork" ? t("autoFixFork") : t("autoFixFailed"));
    } finally {
      setSaving(null);
    }
  };

  return (
    <SplitButton
      asChild
      variant="outline"
      size="sm"
      className="shrink-0"
      menuOpen={menuOpen}
      onMenuOpenChange={setMenuOpen}
      menuLabel={t("pullRequestOptions")}
      menuContentProps={{ className: "w-72" }}
      menu={<>
        <OptionItem label={tPr("autoMergeWhenReady")} hint={mergeHint} checked={merging}
          disabled={!canAutoMerge || saving === "merge"} onToggle={() => void toggleAutoMerge()} />
        <OptionItem label={t("autoFix")}
          hint={session.autoFix === "stopped" ? t("autoFixStopped", { count: CODE_AUTO_FIX_MAX_ATTEMPTS }) : t("autoFixHint")}
          checked={session.autoFix === "on"} disabled={saving === "fix"} onToggle={() => void toggleAutoFix()} />
      </>}
    >
      {link}
    </SplitButton>
  );
}
