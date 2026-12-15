"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { Unlink01Icon, ViewOffSlashIcon, UserRemove01Icon } from "@hugeicons/core-free-icons";
import { useEffect, useId, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { MIN_SHARE_PASSWORD_LENGTH } from "@/lib/share-password";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { PasswordInput } from "@/components/ui/password-input";
import { Skeleton } from "@/components/ui/skeleton";
import { RowsSkeleton } from "@/components/loading-skeletons";
import { UserAvatar } from "@/components/user-avatar";
import { TruncatedText } from "@/components/ui/truncated-text";
import { toast } from "sonner";
import { MentionChip } from "@/components/mention-chip";
import { ShareAccessChoice, ShareLevelChoice, ShareLinkField } from "@/components/pages/share-choices";
import { ShareBoardSwitch } from "@/components/share-board-switch";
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
 * - The settings are a draft: "Save and close" applies them in one request.
 *   Leaving another way (Escape, a click outside) changes nothing.
 * - The guests are the link's history: everyone who joined with a name, most
 *   recently active first, whatever the settings are now. Only a guest whose
 *   session still works can be removed.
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
  icon = null,
  open,
  onOpenChange,
}: {
  projectId: string;
  pageId: string;
  title: string;
  descendantCount: number;
  /** A database's entries are its subpages: they always leave with it. */
  database?: boolean;
  /** The page's emoji, shown with its name in the heading. */
  icon?: string | null;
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

  // The settings are a draft until "Save and close": a change of password or
  // access signs every guest out, so nothing applies on a mere click.
  const [level, setLevel] = useState<"password" | "public">("password");
  const [password, setPassword] = useState("");
  const [access, setAccess] = useState<ShareAccess>("read");
  const [includeChildren, setIncludeChildren] = useState(false);
  const [guestToRemove, setGuestToRemove] = useState<ShareGuestSummary | null>(null);
  // Turning a live link off kills it for whoever has it: ask first (MIN-743).
  const [confirmRevoke, setConfirmRevoke] = useState(false);

  const serverChildren = share?.include_children ?? false;
  // Re-synchronized on opening, and when the response arrives.
  useEffect(() => {
    if (open) {
      setLevel(serverLevel === "public" ? "public" : "password");
      setAccess(serverAccess);
      setIncludeChildren(serverChildren);
      setPassword("");
    }
  }, [open, serverLevel, serverAccess, serverChildren, pageId]);

  const update = useMutation({
    mutationFn: (input: {
      level: "password" | "public";
      access?: ShareAccess;
      password?: string;
      include_children?: boolean;
    }) => updatePageShareApi(projectId, pageId, input),
    onSuccess: (next) => {
      queryClient.setQueryData<PageShareState>(pageShareKey(pageId), (current) => ({
        share: next,
        guests: current?.guests ?? [],
      }));
      // A new password or access ends every guest session: read the list again.
      void queryClient.invalidateQueries({ queryKey: pageShareKey(pageId) });
      // Members editing the page join the link's caret channel (MIN-1065).
      void queryClient.invalidateQueries({ queryKey: ["page-share-live", projectId] });
      onOpenChange(false);
    },
    onError: (err) => toast.error((err as Error).message),
  });
  const revoke = useMutation({
    mutationFn: () => deletePageShareApi(projectId, pageId),
    onSuccess: () => {
      queryClient.setQueryData<PageShareState>(pageShareKey(pageId), EMPTY_STATE);
      toast.success(t("unpublished"));
      // Nothing is left to manage: sharing again starts from the wizard.
      onOpenChange(false);
    },
    onError: (err) => toast.error((err as Error).message),
  });
  const removeGuest = useMutation({
    mutationFn: (guestId: string) => removePageShareGuestApi(projectId, pageId, guestId),
    onSuccess: (_result, guestId) => {
      // The guest stays in the history: only their session ended.
      queryClient.setQueryData<PageShareState>(pageShareKey(pageId), (current) =>
        current
          ? { ...current, guests: current.guests.map((guest) => (guest.id === guestId ? { ...guest, active: false } : guest)) }
          : current);
      toast.success(t("guestRemoved"));
    },
    onError: (err) => toast.error((err as Error).message),
  });

  const trimmedPassword = password.trim();
  // A link that had no password needs one before it can ask for it.
  const passwordNeeded = level === "password" && (serverLevel !== "password" || trimmedPassword.length > 0);
  const passwordValid = !passwordNeeded || trimmedPassword.length >= MIN_SHARE_PASSWORD_LENGTH;
  const dirty = share != null && (
    level !== serverLevel
    || (level === "password" && access !== serverAccess)
    || trimmedPassword.length > 0
    || (!database && includeChildren !== serverChildren)
  );
  const saveAndClose = (event?: React.FormEvent) => {
    event?.preventDefault();
    if (!dirty) {
      onOpenChange(false);
      return;
    }
    if (update.isPending) return;
    // The button never greys out: a password that is missing or too short is
    // said where it is typed.
    if (!passwordValid) {
      toast.error(t("passwordMinHint"));
      document.getElementById(passwordId)?.focus();
      return;
    }
    update.mutate({
      level,
      ...(level === "password" ? { access } : {}),
      ...(level === "password" && trimmedPassword ? { password: trimmedPassword } : {}),
      ...(database ? {} : { include_children: includeChildren }),
    });
  };

  const shareUrl = share ? `${window.location.origin}/p/${share.token}` : null;
  const passwordId = useId();
  // Only a link that asks for a name knows who came through it.
  const named = share?.level === "password" && share.access !== "read";
  const guestsId = useId();
  const now = new Date();

  const hint = !share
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
        {/* Two panes: the link and its settings, then the people it let in.
            On a narrow screen they stack and scroll as one column. */}
        <div className="flex min-h-0 flex-1 overflow-y-auto app-mobile:flex-col md:overflow-hidden">
          <div className="flex min-w-0 flex-1 flex-col gap-6 p-8 md:overflow-y-auto app-mobile:px-[var(--mobile-sheet-inline)] app-mobile:py-6">
            <div className="space-y-1.5">
              <h2 className="text-xl font-semibold tracking-tight">
                {share || loading
                  ? t.rich("manageTitle", {
                      page: () => (
                        <MentionChip type="page" id={pageId} label={title} icon={icon} database={database} />
                      ),
                    })
                  : t("title")}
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

            {share && (
              <form onSubmit={saveAndClose} noValidate className="flex flex-col gap-5">
                <div className="space-y-2">
                  <h3 className="text-sm font-medium">{t("wizardLevelTitle")}</h3>
                  <ShareLevelChoice level={level} onChange={setLevel} />
                </div>

                {level === "password" && (
                  <div className="space-y-2">
                    <h3 className="text-sm font-medium">{t("accessLabel")}</h3>
                    <ShareAccessChoice access={access} onChange={setAccess} disabled={update.isPending} />
                  </div>
                )}

                {level === "password" && (
                  <div className="space-y-1.5">
                    <label htmlFor={passwordId} className="text-sm font-medium">{t("levelPassword")}</label>
                    <div className="flex items-center gap-2">
                      <PasswordInput
                        id={passwordId}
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
                    </div>
                    <p className="text-xs text-muted-foreground">{t("passwordMinHint")}</p>
                  </div>
                )}

                {!database && (
                  <label className="flex items-start gap-2.5">
                    <Checkbox
                      checked={includeChildren}
                      disabled={descendantCount === 0}
                      onCheckedChange={(checked) => setIncludeChildren(checked === true)}
                      className="mt-0.5"
                    />
                    <span className="flex flex-col gap-0.5">
                      <span className="text-sm">{t("includeChildren")}</span>
                      {/* A count, never a bare box: it is the only way to know what leaves. */}
                      <span className="text-xs text-muted-foreground">
                        {descendantCount === 0
                          ? t("noChildren")
                          : includeChildren
                            ? t("childrenIncluded", { count: descendantCount })
                            : t("childrenExcluded", { count: descendantCount })}
                      </span>
                    </span>
                  </label>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4">
                  <Button type="submit">
                    {tc("saveAndClose")}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className="text-destructive hover:text-destructive"
                    disabled={revoke.isPending}
                    onClick={() => setConfirmRevoke(true)}
                  >
                    <HugeiconsIcon icon={Unlink01Icon} />
                    {t("unpublishConfirm")}
                  </Button>
                </div>
              </form>
            )}
          </div>

          <section
            aria-labelledby={guestsId}
            className="flex min-w-0 flex-1 flex-col gap-3 bg-muted/40 p-8 md:m-3 md:rounded-xl md:overflow-y-auto app-mobile:px-[var(--mobile-sheet-inline)] app-mobile:py-6"
          >
            {share && shareUrl && (
              <div className="flex flex-col gap-3 pb-3">
                <h3 className="text-sm font-medium">{t("linkTitle")}</h3>
                <ShareLinkField url={shareUrl} title={title} />
                <ShareBoardSwitch projectId={projectId} kind="page" targetId={pageId} enabled={open} />
              </div>
            )}
            <h3 id={guestsId} className="text-sm font-medium">{t("guestsTitle")}</h3>
            {loading ? (
              <RowsSkeleton rows={3} leading="avatar" secondLine />
            ) : guests.length === 0 ? (
              <p className="text-sm text-muted-foreground">{named ? t("guestsEmpty") : t("guestsUnnamed")}</p>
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
                    {guest.active && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="shrink-0"
                        onClick={() => setGuestToRemove(guest)}
                      >
                        {tc("remove")}
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {named && <p className="text-xs text-muted-foreground">{t("hintGuestsReset")}</p>}
          </section>
        </div>
      </DialogContent>
    </Dialog>
      <ConfirmDeleteDialog icon={ViewOffSlashIcon}
        open={confirmRevoke}
        onOpenChange={setConfirmRevoke}
        title={t("unpublishTitle", { name: title })}
        description={t("unpublishDescription")}
        confirmLabel={t("unpublishConfirm")}
        cancelLabel={tc("cancel")}
        onConfirm={() => revoke.mutateAsync().catch(() => undefined)}
      />
      <ConfirmDeleteDialog icon={UserRemove01Icon}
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
