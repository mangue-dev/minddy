"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { GlobeIcon } from "@hugeicons/core-free-icons";
import { useEffect, useId, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { MIN_SHARE_PASSWORD_LENGTH } from "@/lib/share-password";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { TruncatedText } from "@/components/ui/truncated-text";
import { toast } from "sonner";
import { CopyStateIcon, CopyStatus } from "@/components/ui/copy-state-icon";
import { useCopyFeedback } from "@/lib/use-copy-feedback";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  deletePageShareApi,
  fetchPageShareApi,
  removePageShareGuestApi,
  updatePageShareApi,
  type PageShareState,
} from "@/lib/pages-api";
import type { ShareAccess, ShareGuestSummary, ViewShareLevel } from "@/lib/types";

/**
 * PUBLISH a page for reading (MIN-283).
 *
 * Same grammar as sharing a view (components/share-view-dialog) — three
 * levels, a link, an optional password — because it's the same
 * machinery below and that two dialogs which do the same thing in two
 * ways read like two features.
 *
 * What this dialog adds, and which only makes sense on a document:
 *
 * - the SUBPAGES. The box says the NUMBER of pages that would leave, because a blank checkbox would cause someone to publish an entire branch who thinks they are publishing a page. A branch of seventeen pages that we send to a
 * client, this is not a checked option: it's a leak;
 * - NOTHING about indexing, and that's the point: a published page is always
 * `noindex`. The link is the secret, as for a shared view, and a checkbox
 * "allow Google" checked once "to view" does not uncheck a
 * index.
 *
 * Since MIN-1065 a password-protected link also says what it GRANTS: reading,
 * commenting or editing. A public link only ever reads: a visitor who
 * comments or edits is identified by a name they type, which is only
 * acceptable behind a password. The guests who joined are listed here, where
 * the link is managed, and each can be removed.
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
    if (next === "private" && share) {
      setConfirmRevoke(true);
      return;
    }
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

  const accessId = useId();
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
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <HugeiconsIcon icon={GlobeIcon} className="size-4 text-brand" />
            {t("title")}
          </DialogTitle>
          <DialogDescription>{t("description", { name: title })}</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="space-y-1.5">
            <Select value={level} onValueChange={(next) => changeLevel(next as ViewShareLevel)} disabled={loading}>
              <SelectTrigger className="w-full" aria-label={t("title")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="private">{t("levelPrivate")}</SelectItem>
                <SelectItem value="password">{t("levelPassword")}</SelectItem>
                <SelectItem value="public">{t("levelPublic")}</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">{loading ? "\u00a0" : hint}</p>
          </div>

          {level === "password" && (
            <form onSubmit={submitPassword} className="space-y-1.5">
              <div className="flex items-center gap-2">
                <Input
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
                  disabled={
                    update.isPending ||
                    password.trim().length < MIN_SHARE_PASSWORD_LENGTH
                  }
                >
                  {update.isPending && <Spinner />}
                  {tc("save")}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">{t("passwordMinHint")}</p>
            </form>
          )}

          {level === "password" && (
            <div className="space-y-1.5">
              <label htmlFor={accessId} className="text-sm font-medium">{t("accessLabel")}</label>
              <Select
                value={access}
                onValueChange={(next) => changeAccess(next as ShareAccess)}
                disabled={loading || update.isPending}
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

          {share && shareUrl && (
            <>
              <div className="flex items-center gap-2">
                <Input
                  readOnly
                  value={shareUrl}
                  onFocus={(e) => e.currentTarget.select()}
                  className="font-mono text-xs"
                />
                <Button
                  type="button"
                  variant="outline"
                  className="shrink-0"
                  onClick={copyLink}
                >
                  <CopyStateIcon copied={linkCopy.copied} checkClassName="text-success" />
                  {t("copyLink")}
                </Button>
                <CopyStatus state={linkCopy.state} copiedLabel={t("linkCopied")} failedLabel={tc("copyFailed")} />
              </div>

              <div data-sheet-section className="flex flex-col gap-3 border-t pt-3">
                {database ? (
                  <p className="text-xs text-muted-foreground">{t("databaseChildren")}</p>
                ) : (
                <label className="flex items-start gap-2.5">
                  <Checkbox
                    checked={share.include_children}
                    disabled={descendantCount === 0}
                    onCheckedChange={(checked) =>
                      update.mutate({
                        level: share.level,
                        include_children: checked === true,
                      })
                    }
                    className="mt-0.5"
                  />
                  <span className="flex flex-col gap-0.5">
                    <span className="text-sm">{t("includeChildren")}</span>
                    {/* An ACCOUNT, never a blank box: this is the only
 way to know what we are really sending. */}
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
              </div>

              {share.level === "password" && share.access !== "read" && (
                <section aria-labelledby={guestsId} className="flex flex-col gap-1 border-t pt-3">
                  <h3 id={guestsId} className="text-sm font-medium">{t("guestsTitle")}</h3>
                  {guests.length === 0 ? (
                    <p className="text-xs text-muted-foreground">{t("guestsEmpty")}</p>
                  ) : (
                    <ul className="flex max-h-48 flex-col overflow-y-auto">
                      {guests.map((guest) => (
                        <li key={guest.id} className="flex items-center gap-2 py-1.5">
                          <div className="min-w-0 flex-1">
                            <TruncatedText text={guest.name} className="truncate text-sm" />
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
                  <p className="text-xs text-muted-foreground">{t("hintGuestsReset")}</p>
                </section>
              )}
            </>
          )}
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
