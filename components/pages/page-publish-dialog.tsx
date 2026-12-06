"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { Share03Icon, Unlink01Icon } from "@hugeicons/core-free-icons";
import { useEffect, useId, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { MIN_SHARE_PASSWORD_LENGTH } from "@/lib/share-password";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { CloseButton } from "@/components/ui/close-button";
import { RowsSkeleton } from "@/components/loading-skeletons";
import { UserAvatar } from "@/components/user-avatar";
import { useNativeShare } from "@/lib/use-native-share";
import { TruncatedText } from "@/components/ui/truncated-text";
import { toast } from "sonner";
import { CopyStateIcon, CopyStatus } from "@/components/ui/copy-state-icon";
import { useCopyFeedback } from "@/lib/use-copy-feedback";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import {
  deletePageShareApi,
  fetchPageShareApi,
  removePageShareGuestApi,
  updatePageShareApi,
  type PageShareState,
} from "@/lib/pages-api";
import type { ShareAccess, ShareGuestSummary, ViewShareLevel } from "@/lib/types";

/**
 * The link of a shared page or database, and what it grants (MIN-283,
 * MIN-1065).
 *
 * A pane-sized surface in two halves, opened once the link exists (the
 * wizard in page-share-wizard.tsx creates it): on the left the link and its
 * settings, on the right the guests who joined through it.
 *
 * - Who opens the link: with a password, or anyone. A link anyone can open
 *   only reads: a visitor who comments or edits is identified by a name they
 *   type, which is only acceptable behind a password.
 * - The sub-pages. The box says the NUMBER of pages that leave with the page,
 *   because a bare checkbox lets someone publish a whole branch while they
 *   think they publish one page.
 * - Nothing about indexing: a shared page is always `noindex`. The link is
 *   the secret.
 * - Stopping the share asks first, then closes the surface: the link is dead
 *   for whoever has it (MIN-743).
 */
export function PagePublishDialog({
  projectId,
  pageId,
  title,
  /** The number of living descendants of the page — told by the checkbox. */
  descendantCount,
  database = false,
  open,
  onOpenChange,
}: {
  projectId: string;
  pageId: string;
  title: string;
  descendantCount: number;
  /** A database's entries are its subpages: they always leave with it. */
  database?: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("PublishPage");
  const tc = useTranslations("Common");
  const format = useFormatter();
  const queryClient = useQueryClient();

  const { data: state, isPending } = useQuery({
    queryKey: pageShareKey(pageId),
    queryFn: () => fetchPageShareApi(projectId, pageId),
    enabled: open,
    staleTime: 30_000,
  });
  // The controls show at once (MIN-283 follow-up); only the very first read
  // keeps the level from changing, since it is not known yet.
  const loading = open && isPending;
  const share = state?.share ?? null;
  const guests = state?.guests ?? [];
  const serverLevel: ViewShareLevel = share?.level ?? "private";
  const serverAccess: ShareAccess = share?.access ?? "read";

  const [level, setLevel] = useState<ViewShareLevel>("private");
  const [password, setPassword] = useState("");
  const [access, setAccess] = useState<ShareAccess>("read");
  const [guestToRemove, setGuestToRemove] = useState<ShareGuestSummary | null>(null);
  // Turning a live link off kills it for whoever has it: ask first (MIN-743).
  const [confirmRevoke, setConfirmRevoke] = useState(false);

  // Re-synchronized on opening, and when the response arrives.
  useEffect(() => {
    if (open) {
      setLevel(serverLevel);
      setAccess(serverAccess);
      setPassword("");
    }
  }, [open, serverLevel, serverAccess, pageId]);

  const update = useMutation({
    mutationFn: (input: {
      level: "password" | "public";
      access?: ShareAccess;
      password?: string;
      include_children?: boolean;
    }) => updatePageShareApi(projectId, pageId, input),
    // Applied on screen before the server answers, rolled back if it
    // refuses; a new link shows its address once the server has made it.
    onMutate: (input) => {
      const previous = queryClient.getQueryData<PageShareState>(pageShareKey(pageId));
      if (previous?.share) {
        queryClient.setQueryData<PageShareState>(pageShareKey(pageId), {
          ...previous,
          share: {
            ...previous.share,
            level: input.level,
            // A public link only reads, whatever the dialog last showed.
            access: input.level === "public" ? "read" : input.access ?? previous.share.access,
            ...(input.include_children === undefined ? {} : { include_children: input.include_children }),
          },
        });
      }
      setPassword("");
      return { previous };
    },
    onSuccess: (next) => {
      queryClient.setQueryData<PageShareState>(pageShareKey(pageId), (current) => ({
        share: next,
        guests: current?.guests ?? [],
      }));
      // A new password or access ends every guest session: read the list again.
      void queryClient.invalidateQueries({ queryKey: pageShareKey(pageId) });
      // Members editing the page join the link's caret channel (MIN-1065).
      void queryClient.invalidateQueries({ queryKey: ["page-share-live", projectId] });
    },
    onError: (err, _input, context) => {
      queryClient.setQueryData(pageShareKey(pageId), context?.previous ?? EMPTY_STATE);
      setLevel(context?.previous?.share?.level ?? "private");
      setAccess(context?.previous?.share?.access ?? "read");
      toast.error((err as Error).message);
    },
  });
  const revoke = useMutation({
    mutationFn: () => deletePageShareApi(projectId, pageId),
    onMutate: () => {
      const previous = queryClient.getQueryData<PageShareState>(pageShareKey(pageId));
      setLevel("private");
      setAccess("read");
      queryClient.setQueryData<PageShareState>(pageShareKey(pageId), EMPTY_STATE);
      return { previous };
    },
    onSuccess: () => {
      toast.success(t("unpublished"));
      // Nothing is left to manage: sharing again starts from the wizard.
      onOpenChange(false);
    },
    onError: (err, _input, context) => {
      queryClient.setQueryData(pageShareKey(pageId), context?.previous ?? EMPTY_STATE);
      setLevel(context?.previous?.share?.level ?? "private");
      setAccess(context?.previous?.share?.access ?? "read");
      toast.error((err as Error).message);
    },
  });
  const removeGuest = useMutation({
    mutationFn: (guestId: string) => removePageShareGuestApi(projectId, pageId, guestId),
    onSuccess: (_result, guestId) => {
      queryClient.setQueryData<PageShareState>(pageShareKey(pageId), (current) =>
        current ? { ...current, guests: current.guests.filter((guest) => guest.id !== guestId) } : current);
      toast.success(t("guestRemoved"));
    },
    onError: (err) => toast.error((err as Error).message),
  });

  const changeLevel = (next: ViewShareLevel) => {
    if (loading || revoke.isPending) return;
    setLevel(next);
    if (next === serverLevel) return;
    if (next === "public") {
      update.mutate({ level: "public" });
    }
    // “password” expects the password below: the server requires one
    // before creating the share.
  };

  const submitPassword = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = password.trim();
    // The server refuses below (MIN-347): the form says so before.
    if (trimmed.length < MIN_SHARE_PASSWORD_LENGTH) return;
    update.mutate({ level: "password", access, password: trimmed });
  };

  const changeAccess = (next: ShareAccess) => {
    setAccess(next);
    // Before the link exists, the choice leaves with the password. Once it
    // does, it applies at once: the server keeps the stored password.
    if (serverLevel === "password" && next !== serverAccess) {
      update.mutate({ level: "password", access: next });
    }
  };

  const shareUrl = share ? `${window.location.origin}/p/${share.token}` : null;
  const linkCopy = useCopyFeedback();
  const copyLink = async () => {
    if (!shareUrl) return;
    // The confirmation is the button's icon and the dialog's own live region:
    // the modal hides the toaster from screen readers.
    if (!(await linkCopy.copy(shareUrl))) toast.error(tc("copyFailed"));
  };

  const nativeShare = useNativeShare();
  const levelId = useId();
  const passwordId = useId();
  const accessId = useId();
  // Only a link that asks for a name knows who came through it.
  const named = share?.level === "password" && share.access !== "read";
  const guestsId = useId();
  const now = new Date();

  const hint =
    level === "private"
      ? t("hintPrivate")
      : level === "password"
        ? t("hintPassword")
        : t("hintPublic");

  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="dialog-pane-mirror flex h-[var(--spacing-dialog-h)] max-w-[calc(100%-2rem)] flex-col overflow-hidden p-0 -translate-x-0 -translate-y-0 rounded-(--app-pane-radius) sm:max-h-[var(--spacing-dialog-h)] sm:max-w-[var(--spacing-dialog-w)]"
      >
        <DialogTitle className="sr-only">{t("title")}</DialogTitle>
        <DialogDescription className="sr-only">{t("description", { name: title })}</DialogDescription>
        <div data-mobile-sheet-close-wrapper className="absolute top-4 right-4 z-30">
          <CloseButton onClick={() => onOpenChange(false)} data-mobile-sheet-close />
        </div>

        {/* Two panes: the link and its settings, then the people it let in.
            On a narrow screen they stack and scroll as one column. */}
        <div className="flex min-h-0 flex-1 overflow-y-auto app-mobile:flex-col md:overflow-hidden">
          <div className="flex min-w-0 flex-1 flex-col gap-6 p-8 md:overflow-y-auto app-mobile:px-[var(--mobile-sheet-inline)] app-mobile:py-6">
            <div className="space-y-1.5 pr-8">
              <h2 className="text-xl font-semibold tracking-tight">
                {share || loading ? t("manageTitle", { name: title }) : t("title")}
              </h2>
              <p className="max-w-lg text-sm text-muted-foreground">{loading ? "\u00a0" : hint}</p>
            </div>

            {loading && (
              <div className="flex flex-col gap-3" aria-hidden>
                <Skeleton className="h-9 w-full" />
                <Skeleton className="h-9 w-full" />
                <Skeleton className="h-9 w-2/3" />
              </div>
            )}

            {share && shareUrl && (
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  readOnly
                  aria-label={t("copyLink")}
                  value={shareUrl}
                  onFocus={(e) => e.currentTarget.select()}
                  className="min-w-40 flex-1 font-mono text-xs"
                />
                <Button type="button" variant="outline" className="shrink-0" onClick={copyLink}>
                  <CopyStateIcon copied={linkCopy.copied} checkClassName="text-success" />
                  {t("copyLink")}
                </Button>
                {nativeShare.canShare && (
                  <Button
                    type="button"
                    variant="outline"
                    className="shrink-0"
                    onClick={() => void nativeShare.share({ title, url: shareUrl })}
                  >
                    <HugeiconsIcon icon={Share03Icon} />
                    {tc("share")}
                  </Button>
                )}
                <CopyStatus state={linkCopy.state} copiedLabel={t("linkCopied")} failedLabel={tc("copyFailed")} />
              </div>
            )}

            {share && (
              <div className="flex flex-col gap-5">
                <div className="space-y-1.5">
                  <label htmlFor={levelId} className="text-sm font-medium">{t("wizardLevelTitle")}</label>
                  <Select value={level} onValueChange={(next) => changeLevel(next as ViewShareLevel)}>
                    <SelectTrigger id={levelId} className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="password">{t("levelPassword")}</SelectItem>
                      <SelectItem value="public">{t("levelPublic")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {level === "password" && (
                  <div className="space-y-1.5">
                    <label htmlFor={accessId} className="text-sm font-medium">{t("accessLabel")}</label>
                    <Select
                      value={access}
                      onValueChange={(next) => changeAccess(next as ShareAccess)}
                      disabled={update.isPending}
                    >
                      <SelectTrigger id={accessId} className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="read">{t("accessRead")}</SelectItem>
                        <SelectItem value="comment">{t("accessComment")}</SelectItem>
                        <SelectItem value="edit">{t("accessEdit")}</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      {access === "read" ? t("hintAccessRead") : t("hintAccessNamed")}
                    </p>
                  </div>
                )}

                {level === "password" && (
                  <form onSubmit={submitPassword} className="space-y-1.5">
                    <label htmlFor={passwordId} className="text-sm font-medium">{t("levelPassword")}</label>
                    <div className="flex items-center gap-2">
                      <Input
                        id={passwordId}
                        type="password"
                        autoComplete="new-password"
                        minLength={MIN_SHARE_PASSWORD_LENGTH}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={
                          serverLevel === "password"
                            ? t("changePasswordPlaceholder")
                            : t("passwordPlaceholder")
                        }
                      />
                      <Button
                        type="submit"
                        variant="outline"
                        disabled={update.isPending || password.trim().length < MIN_SHARE_PASSWORD_LENGTH}
                      >
                        {tc("save")}
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">{t("passwordMinHint")}</p>
                  </form>
                )}

                {database ? (
                  <p className="text-xs text-muted-foreground">{t("databaseChildren")}</p>
                ) : (
                  <label className="flex items-start gap-2.5">
                    <Checkbox
                      checked={share.include_children}
                      disabled={descendantCount === 0}
                      onCheckedChange={(checked) =>
                        update.mutate({ level: share.level, include_children: checked === true })
                      }
                      className="mt-0.5"
                    />
                    <span className="flex flex-col gap-0.5">
                      <span className="text-sm">{t("includeChildren")}</span>
                      {/* A count, never a bare box: it is the only way to know what leaves. */}
                      <span className="text-xs text-muted-foreground">
                        {descendantCount === 0
                          ? t("noChildren")
                          : share.include_children
                            ? t("childrenIncluded", { count: descendantCount })
                            : t("childrenExcluded", { count: descendantCount })}
                      </span>
                    </span>
                  </label>
                )}

                <div className="border-t pt-4">
                  <Button
                    type="button"
                    variant="ghost"
                    className="-ml-2.5 text-destructive hover:text-destructive"
                    disabled={revoke.isPending}
                    onClick={() => setConfirmRevoke(true)}
                  >
                    <HugeiconsIcon icon={Unlink01Icon} />
                    {t("unpublishConfirm")}
                  </Button>
                </div>
              </div>
            )}
          </div>

          <section
            aria-labelledby={guestsId}
            className="flex min-w-0 flex-1 flex-col gap-3 bg-muted/40 p-8 md:m-3 md:rounded-xl md:overflow-y-auto app-mobile:px-[var(--mobile-sheet-inline)] app-mobile:py-6"
          >
            <h3 id={guestsId} className="text-sm font-medium">{t("guestsTitle")}</h3>
            {loading ? (
              <RowsSkeleton rows={3} leading="avatar" secondLine />
            ) : !named ? (
              <p className="text-sm text-muted-foreground">{t("guestsUnnamed")}</p>
            ) : guests.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("guestsEmpty")}</p>
            ) : (
              <ul className="flex flex-col">
                {guests.map((guest) => (
                  <li key={guest.id} className="flex items-center gap-3 py-2">
                    <UserAvatar seed={guest.id} alt="" className="size-8" />
                    <div className="min-w-0 flex-1">
                      <TruncatedText text={tc("guestName", { name: guest.name })} className="truncate text-sm" />
                      <p className="text-xs text-muted-foreground">
                        {t("guestLastSeen", {
                          time: format.relativeTime(new Date(guest.last_seen_at), now),
                        })}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="shrink-0"
                      onClick={() => setGuestToRemove(guest)}
                    >
                      {tc("remove")}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            {named && <p className="text-xs text-muted-foreground">{t("hintGuestsReset")}</p>}
          </section>
        </div>
      </DialogContent>
    </Dialog>
      <ConfirmDeleteDialog
        open={confirmRevoke}
        onOpenChange={setConfirmRevoke}
        title={t("unpublishTitle", { name: title })}
        description={t("unpublishDescription")}
        confirmLabel={t("unpublishConfirm")}
        cancelLabel={tc("cancel")}
        onConfirm={() => revoke.mutateAsync().catch(() => undefined)}
      />
      <ConfirmDeleteDialog
        open={guestToRemove !== null}
        onOpenChange={(next) => {
          if (!next) setGuestToRemove(null);
        }}
        title={t("removeGuestTitle", { name: guestToRemove?.name ?? "" })}
        description={t("removeGuestDescription")}
        confirmLabel={tc("remove")}
        cancelLabel={tc("cancel")}
        onConfirm={() =>
          guestToRemove
            ? removeGuest.mutateAsync(guestToRemove.id).catch(() => undefined)
            : undefined
        }
      />
    </>
  );
}

const EMPTY_STATE: PageShareState = { share: null, guests: [] };

/** The publish state cache key. */
export function pageShareKey(pageId: string): [string, string] {
  return ["page-share", pageId];
}
