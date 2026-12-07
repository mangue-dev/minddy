"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { Unlink01Icon } from "@hugeicons/core-free-icons";
import { useEffect, useId, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { ShareLevelChoice, ShareLinkField } from "@/components/pages/share-choices";
import { ShareBoardSwitch } from "@/components/share-board-switch";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { WizardDialog, type WizardStep } from "@/components/wizard/wizard-dialog";
import { fetchProjectShares, projectSharesKey } from "@/lib/project-shares";
import { MIN_SHARE_PASSWORD_LENGTH } from "@/lib/share-password";
import type { ViewShare } from "@/lib/types";
import { deleteViewShareApi, fetchViewShareApi, updateViewShareApi } from "@/lib/views-api";

/**
 * Sharing a board view by link (MIN-26, MIN-1060), with the surfaces a page
 * is shared with (MIN-1065): a wizard while the view has no link, then a
 * two-pane dialog that manages the link. A shared view is always read-only,
 * so the questions stop at who opens the link and, behind a password, which
 * one.
 */

/** The share state cache key of a view. */
export function viewShareKey(viewId: string | null) {
  return ["view-share", viewId] as const;
}

/** Loads a view's share state ahead of the surface, from the menu that offers
    it, so the right one opens at once. */
export function prefetchViewShare(queryClient: QueryClient, viewId: string) {
  void queryClient.prefetchQuery({
    queryKey: viewShareKey(viewId),
    queryFn: () => fetchViewShareApi(viewId),
    staleTime: 30_000,
  });
}

interface ViewShareProps {
  /** The view's project: its shared items list the link. */
  projectId: string;
  viewId: string;
  name: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function shareUrlOf(share: ViewShare): string {
  return `${window.location.origin}/share/${share.token}`;
}

/**
 * What "Share view" opens: the wizard when the view has no link yet, the
 * dialog that manages the link when it has one. The choice is made once per
 * opening, as for a page (components/pages/page-share-flow.tsx).
 */
export function ViewShareFlow(props: ViewShareProps) {
  const { viewId, open } = props;
  const { data, isPending } = useQuery({
    queryKey: viewShareKey(viewId),
    queryFn: () => fetchViewShareApi(viewId),
    enabled: open,
    staleTime: 30_000,
  });
  const [surface, setSurface] = useState<"wizard" | "dialog" | null>(null);
  const shared = data != null;
  useEffect(() => {
    if (!open) setSurface(null);
    else if (!isPending) setSurface((current) => current ?? (shared ? "dialog" : "wizard"));
  }, [open, isPending, shared, viewId]);

  if (surface === "wizard") return <ViewShareWizard {...props} />;
  if (surface === "dialog") return <ViewShareDialog {...props} />;
  return null;
}

type StepId = "level" | "password" | "done";

/** Sharing a view for the first time: who opens the link, the password, the link. */
function ViewShareWizard({ projectId, viewId, name, open, onOpenChange }: ViewShareProps) {
  const t = useTranslations("ShareView");
  const tPublish = useTranslations("PublishPage");
  const tc = useTranslations("Common");
  const queryClient = useQueryClient();

  const [level, setLevel] = useState<"password" | "public">("password");
  const [password, setPassword] = useState("");
  const [stepIndex, setStepIndex] = useState(0);
  const [working, setWorking] = useState(false);
  const [share, setShare] = useState<ViewShare | null>(null);

  // A wizard opened again starts over.
  useEffect(() => {
    if (!open) return;
    setLevel("password");
    setPassword("");
    setStepIndex(0);
    setShare(null);
  }, [open, viewId]);

  const steps: StepId[] = ["level", ...(level === "password" ? (["password"] as const) : []), "done"];
  const lastQuestion = steps[steps.length - 2];

  const create = async () => {
    setWorking(true);
    try {
      const next = await updateViewShareApi(viewId, {
        level,
        ...(level === "password" ? { password: password.trim() } : {}),
      });
      setShare(next);
      queryClient.setQueryData(viewShareKey(viewId), next);
      void queryClient.invalidateQueries({ queryKey: projectSharesKey(projectId) });
      setStepIndex(steps.length - 1);
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setWorking(false);
    }
  };

  const submitLabel = (id: StepId) => (id === lastQuestion ? t("title") : undefined);
  const stepDefs: Record<StepId, WizardStep<StepId>> = {
    level: {
      id: "level",
      title: tPublish("wizardLevelTitle"),
      subtitle: t("description", { name }),
      wide: true,
      submitLabel: submitLabel("level"),
      content: (
        <ShareLevelChoice
          level={level}
          onChange={setLevel}
          detailed
          descriptions={{ password: t("levelPasswordDescription"), public: t("levelPublicDescription") }}
        />
      ),
    },
    password: {
      id: "password",
      title: tPublish("wizardPasswordTitle"),
      subtitle: tPublish("wizardPasswordSubtitle"),
      submitLabel: submitLabel("password"),
      submitDisabled: password.trim().length < MIN_SHARE_PASSWORD_LENGTH,
      content: (
        <div className="space-y-1.5">
          <Input
            type="password"
            autoComplete="new-password"
            autoFocus
            aria-label={tPublish("passwordPlaceholder")}
            minLength={MIN_SHARE_PASSWORD_LENGTH}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder={tPublish("passwordPlaceholder")}
          />
          <p className="text-xs text-muted-foreground">{tPublish("passwordMinHint")}</p>
        </div>
      ),
    },
    done: {
      id: "done",
      title: tPublish("wizardDoneTitle"),
      subtitle: level === "password" ? tPublish("wizardDonePassword") : t("hintPublic"),
      lockBack: true,
      submitLabel: tc("close"),
      content: (
        <div className="flex flex-col gap-5">
          <ShareLinkField url={share ? shareUrlOf(share) : ""} title={name} />
          <ShareBoardSwitch projectId={projectId} kind="view" targetId={viewId} enabled={share !== null} />
        </div>
      ),
    },
  };

  return (
    <WizardDialog
      open={open}
      onOpenChange={onOpenChange}
      label={t("title")}
      steps={steps.map((id) => stepDefs[id])}
      stepIndex={stepIndex}
      onStepIndexChange={setStepIndex}
      submitting={working}
      onSubmit={(id) => {
        if (id === "done") onOpenChange(false);
        else if (id === lastQuestion) void create();
        else setStepIndex((index) => index + 1);
      }}
    />
  );
}

/**
 * The link of a shared view: on the left who opens it and its password, on
 * the right the link and how much it is used. The settings are a draft that
 * "Save and close" applies in one request; stopping the share asks first.
 * Also opened from the project's Shared items.
 */
export function ViewShareDialog({ projectId, viewId, name, open, onOpenChange }: ViewShareProps) {
  const t = useTranslations("ShareView");
  const tPublish = useTranslations("PublishPage");
  const tShared = useTranslations("SharedItems");
  const tc = useTranslations("Common");
  const format = useFormatter();
  const queryClient = useQueryClient();

  const { data: share, isPending } = useQuery({
    queryKey: viewShareKey(viewId),
    queryFn: () => fetchViewShareApi(viewId),
    enabled: open,
    staleTime: 30_000,
  });
  const loading = open && isPending;
  // The visits of this link, from the list the Shared items settings read.
  const { data: shares } = useQuery({
    queryKey: projectSharesKey(projectId),
    queryFn: () => fetchProjectShares(projectId),
    enabled: open,
    staleTime: 30_000,
  });
  const summary = shares?.shares.find((item) => item.kind === "view" && item.target_id === viewId && !item.disabled);

  const serverLevel = share?.level ?? null;
  const [level, setLevel] = useState<"password" | "public">("password");
  const [password, setPassword] = useState("");
  const [confirmRevoke, setConfirmRevoke] = useState(false);
  useEffect(() => {
    if (open) {
      setLevel(serverLevel === "public" ? "public" : "password");
      setPassword("");
    }
  }, [open, serverLevel, viewId]);

  const refreshLists = () => void queryClient.invalidateQueries({ queryKey: projectSharesKey(projectId) });
  const update = useMutation({
    mutationFn: (input: { level: "password" | "public"; password?: string }) =>
      updateViewShareApi(viewId, input),
    onSuccess: (next) => {
      queryClient.setQueryData(viewShareKey(viewId), next);
      refreshLists();
      onOpenChange(false);
    },
    onError: (err) => toast.error((err as Error).message),
  });
  const revoke = useMutation({
    mutationFn: () => deleteViewShareApi(viewId),
    onSuccess: () => {
      queryClient.setQueryData(viewShareKey(viewId), null);
      refreshLists();
      toast.success(t("sharingDisabled"));
      // Nothing is left to manage: sharing again starts from the wizard.
      onOpenChange(false);
    },
    onError: (err) => toast.error((err as Error).message),
  });

  const passwordId = useId();
  const statsId = useId();
  const trimmedPassword = password.trim();
  // A link that had no password needs one before it can ask for it.
  const passwordNeeded = level === "password" && (serverLevel !== "password" || trimmedPassword.length > 0);
  const passwordValid = !passwordNeeded || trimmedPassword.length >= MIN_SHARE_PASSWORD_LENGTH;
  const dirty = share != null && (level !== serverLevel || trimmedPassword.length > 0);
  const saveAndClose = (event?: React.FormEvent) => {
    event?.preventDefault();
    if (!dirty) {
      onOpenChange(false);
      return;
    }
    if (update.isPending) return;
    if (!passwordValid) {
      toast.error(tPublish("passwordMinHint"));
      document.getElementById(passwordId)?.focus();
      return;
    }
    update.mutate({
      level,
      ...(level === "password" && trimmedPassword ? { password: trimmedPassword } : {}),
    });
  };

  const totals = (summary?.days ?? []).reduce(
    (sum, day) => ({ views: sum.views + day.views, visitors: sum.visitors + day.visitors }),
    { views: 0, visitors: 0 },
  );
  const stats = [
    { label: tShared("statVisits"), value: totals.views },
    { label: tShared("statVisitors"), value: totals.visitors },
    {
      label: tShared("statLastVisit"),
      value: summary?.last_visit_at
        ? format.relativeTime(new Date(summary.last_visit_at), new Date())
        : tShared("neverVisited"),
    },
  ];

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          showCloseButton={false}
          className="dialog-pane-mirror flex h-[var(--spacing-dialog-h)] max-w-[calc(100%-2rem)] flex-col overflow-hidden p-0 -translate-x-0 -translate-y-0 rounded-(--app-pane-radius) sm:max-h-[var(--spacing-dialog-h)] sm:max-w-[var(--spacing-dialog-w)]"
        >
          <DialogTitle className="sr-only">{t("title")}</DialogTitle>
          <DialogDescription className="sr-only">{t("description", { name })}</DialogDescription>
          <div className="flex min-h-0 flex-1 overflow-y-auto app-mobile:flex-col md:overflow-hidden">
            <div className="flex min-w-0 flex-1 flex-col gap-6 p-8 md:overflow-y-auto app-mobile:px-[var(--mobile-sheet-inline)] app-mobile:py-6">
              <div className="space-y-1.5">
                <h2 className="text-xl font-semibold tracking-tight">{t("manageTitle", { name })}</h2>
                <p className="max-w-lg text-sm text-muted-foreground">
                  {loading ? " " : level === "password" ? t("hintPassword") : t("hintPublic")}
                </p>
              </div>

              {loading && (
                <div className="flex flex-col gap-3" aria-hidden>
                  <Skeleton className="h-9 w-full" />
                  <Skeleton className="h-9 w-2/3" />
                </div>
              )}

              {share && (
                <form onSubmit={saveAndClose} noValidate className="flex flex-col gap-5">
                  <div className="space-y-2">
                    <h3 className="text-sm font-medium">{tPublish("wizardLevelTitle")}</h3>
                    <ShareLevelChoice level={level} onChange={setLevel} />
                  </div>

                  {level === "password" && (
                    <div className="space-y-1.5">
                      <label htmlFor={passwordId} className="text-sm font-medium">
                        {tPublish("levelPassword")}
                      </label>
                      <Input
                        id={passwordId}
                        type="password"
                        autoComplete="new-password"
                        minLength={MIN_SHARE_PASSWORD_LENGTH}
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        placeholder={
                          serverLevel === "password"
                            ? tPublish("changePasswordPlaceholder")
                            : tPublish("passwordPlaceholder")
                        }
                      />
                      <p className="text-xs text-muted-foreground">{tPublish("passwordMinHint")}</p>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4">
                    <Button type="submit">{tc("saveAndClose")}</Button>
                    <Button
                      type="button"
                      variant="ghost"
                      className="text-destructive hover:text-destructive"
                      disabled={revoke.isPending}
                      onClick={() => setConfirmRevoke(true)}
                    >
                      <HugeiconsIcon icon={Unlink01Icon} />
                      {t("stopSharingConfirm")}
                    </Button>
                  </div>
                </form>
              )}
            </div>

            <section
              aria-labelledby={statsId}
              className="flex min-w-0 flex-1 flex-col gap-3 bg-muted/40 p-8 md:m-3 md:rounded-xl md:overflow-y-auto app-mobile:px-[var(--mobile-sheet-inline)] app-mobile:py-6"
            >
              {share && (
                <div className="flex flex-col gap-3 pb-3">
                  <h3 className="text-sm font-medium">{tPublish("linkTitle")}</h3>
                  <ShareLinkField url={shareUrlOf(share)} title={name} />
                  <ShareBoardSwitch projectId={projectId} kind="view" targetId={viewId} enabled={open} />
                </div>
              )}
              <h3 id={statsId} className="text-sm font-medium">{tShared("stats")}</h3>
              <dl className="grid grid-cols-3 gap-x-6 gap-y-3 app-mobile:grid-cols-2">
                {stats.map((stat) => (
                  <div key={stat.label} className="min-w-0">
                    <dt className="text-xs text-muted-foreground">{stat.label}</dt>
                    <dd className="truncate text-sm font-medium tabular-nums">{stat.value}</dd>
                  </div>
                ))}
              </dl>
              <p className="text-xs text-muted-foreground">{t("statsHint")}</p>
            </section>
          </div>
        </DialogContent>
      </Dialog>
      <ConfirmDeleteDialog
        open={confirmRevoke}
        onOpenChange={setConfirmRevoke}
        title={t("stopSharingTitle", { name })}
        description={t("stopSharingDescription")}
        confirmLabel={t("stopSharingConfirm")}
        cancelLabel={tc("cancel")}
        onConfirm={() => revoke.mutateAsync().catch(() => undefined)}
      />
    </>
  );
}
