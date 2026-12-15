"use client";

import { PageHeading } from "@/components/page-heading";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, Search01Icon, Undo02Icon, UserRemove01Icon, ShieldUserIcon } from "@hugeicons/core-free-icons";
import {useCallback, useEffect, useRef, useState} from "react";
import {useQuery} from "@tanstack/react-query";
import type {ReactNode} from "react";
import {useFormatter, useTranslations} from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {UserAvatar} from "@/components/user-avatar";
import {SettingsGroup, SettingsRow} from "@/components/settings/settings-ui";
import {BILLING_PLANS} from "@/lib/billing-plans";
import type {BillingPlanId} from "@/lib/billing-plans";
import {DEFAULT_GIFT_DURATION, GIFT_DURATIONS, giftExpiresAt} from "@/lib/billing-gift";
import type {GiftDuration} from "@/lib/billing-gift";
import type {
  AdminAccountsOverview,
  AdminQuotaReset,
  AdminQuotaResetsResponse,
  AdminUserRow,
  AdminAccountSummary,
} from "@/lib/types";
import type { MessageKey } from "@/lib/i18n-keys";
import {useAdminCapabilities} from "@/lib/use-admin-capabilities";
import {giftSectionVisible} from "@/lib/admin-tabs";
import {ADMIN_SECTIONS, adminSectionAnchor} from "@/lib/admin-sections";
import {Tooltip, TooltipContent, TooltipTrigger} from "@/components/ui/tooltip";
import { AppTooltip } from "@/components/ui/app-tooltip";
import { fetchSeeded } from "@/lib/server-seed";
import { ShareLinkField } from "@/components/pages/share-choices";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { ReauthDialog, SaveError, useGuardedWrite, type ErrorKeys } from "@/components/admin/admin-guarded-write";
import { AdminAccountUsagePlan } from "@/components/admin/admin-usage-plans";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

/**
 * `/admin` → “Accounts” (MIN-829): how many accounts the instance has, then
 * support on ONE of them — exact lookup, then billing and quota actions on
 * demand. No directory, no activity, no content: an administrator opens an
 * account for a support or billing task, nothing else.
 */

const NO_OVERRIDE = "none";
/** Duration selector value that sends NO duration: the deadline in place
 * don't move. Only offered when a gift is already in progress — otherwise
 *  “do not change” would change nothing at all. */
const KEEP_DURATION = "keep";

/** The role change's refusals the server names (MIN-857). */
const ROLE_ERROR_KEYS: ErrorKeys = { last_admin: "users.roleLastAdmin" };

function fmtCost(n: number): string {
  if (n === 0) return "$0";
  if (n < 0.01) return `$${n.toFixed(6)}`;
  if (n < 1) return `$${n.toFixed(4)}`;
  return `$${n.toFixed(2)}`;
}

function PlanBadge({ user }: { user: AdminUserRow }) {
  const t = useTranslations("Admin");
  const format = useFormatter();
  const overridden = user.billing.source === "admin_override";
  const until = user.billing.overrideExpiresAt;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Badge
          variant={overridden ? "secondary" : "outline"}
          className="h-5 shrink-0 text-[0.625rem]"
        >
          {user.billing.planId}
          {overridden ? (
            <span className="font-normal opacity-70">{t("users.overrideMark")}</span>
          ) : null}
        </Badge>
      </TooltipTrigger>
      <TooltipContent>
        <span>{t(`billing.source_${user.billing.source}`)}</span>
        {until ? (
          <span className="block text-muted-foreground">
            {t("billing.giftUntil", {
              at: format.dateTime(new Date(until), {
                day: "numeric",
                month: "short",
                year: "numeric",
              }),
            })}
          </span>
        ) : null}
      </TooltipContent>
    </Tooltip>
  );
}

/** Support panel: account confirmation, billing and budget actions. */
function UserSheet({
  user,
  giftVisible,
  onClose,
  onChanged,
}: {
  user: AdminUserRow | null;
  /** Whether the “Gift a plan” section renders for THIS account
   * (`giftSectionVisible`, lib/admin-tabs.ts): the instance needs Stripe or
   * paid plans configured, unless an override is already in progress — it
   * then needs its section to be removable. */
  giftVisible: (user: AdminUserRow | null) => boolean;
  onClose: () => void;
  onChanged: (updated: Partial<AdminUserRow> & { userId: string }) => void;
}) {
  const t = useTranslations("Admin");
  const tCommon = useTranslations("Common");
  const format = useFormatter();
  const [override, setOverride] = useState<string>(NO_OVERRIDE);
  /** The role change waiting for its confirmation (MIN-857). */
  const [roleChange, setRoleChange] = useState<"grant" | "revoke" | null>(null);
  const [savingRole, setSavingRole] = useState(false);
  const { run: runGuarded, reauth, closeReauth } = useGuardedWrite(ROLE_ERROR_KEYS);
  const [duration, setDuration] = useState<string>(DEFAULT_GIFT_DURATION);
  const [note, setNote] = useState("");
  const [savingPlan, setSavingPlan] = useState(false);
  const [busyQuota, setBusyQuota] = useState(false);
  /** The period reset register — `null` as long as it loads. */
  const [resets, setResets] = useState<AdminQuotaReset[] | null>(null);
  // Without Auth mail (MIN-855), "Forgot password" sends people here: the
  // administrator creates a one-time link and hands it over.
  const capabilities = useAdminCapabilities();
  const offerResetLink = capabilities.configured("authEmail") === false;
  const usagePlansShown = capabilities.configured("instanceAi") === true && !capabilities.cloud;
  const [resetLink, setResetLink] = useState<string | null>(null);
  const [creatingLink, setCreatingLink] = useState(false);

  // The panel fills up with each opening (and with each subsequent count).
  useEffect(() => {
    setOverride(user?.billing.override ?? NO_OVERRIDE);
    setNote(user?.billing.overrideNote ?? "");
    // Gift already in progress → we do not touch its deadline by default;
    // otherwise the current duration, “1 month”.
    setDuration(user?.billing.override ? KEEP_DURATION : DEFAULT_GIFT_DURATION);
  }, [user?.userId, user?.billing.override, user?.billing.overrideNote]);

  // The register does not travel with the list of accounts: it would cost
  // one more request per line for information that can only be read here.
  const userId = user?.userId;
  useEffect(() => {
    if (!userId) return;
    let alive = true;
    setResets(null);
    void (async () => {
      try {
        const response = await fetch(`/api/admin/agent-quota?userId=${userId}`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = (await response.json()) as AdminQuotaResetsResponse;
        if (alive) setResets(data.resets);
      } catch {
        // The missing register should not condemn the rest of the panel: we
        // it shows empty, the “Reset” gesture remains available.
        if (alive) setResets([]);
      }
    })();
    return () => {
      alive = false;
    };
  }, [userId]);

  if (!user) return null;

  /** One moment: date AND time — “last connected” reads on time. */
  const dt = (iso: string | null) =>
    iso
      ? format.dateTime(new Date(iso), {
          day: "numeric",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      : "—";

  /** A deadline: the date alone. Time for a gift that ends in three months
   * learns nothing and lengthens the line by a third. */
  const day = (iso: string) =>
    format.dateTime(new Date(iso), {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  const createResetLink = async () => {
    if (creatingLink || !user) return;
    setCreatingLink(true);
    try {
      const response = await fetch("/api/admin/users/recovery-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.userId }),
      });
      const data = (await response.json().catch(() => ({}))) as { url?: string };
      if (!response.ok || !data.url) throw new Error("recovery link");
      setResetLink(data.url);
    } catch {
      toast.error(t("users.resetLinkFailed"));
    } finally {
      setCreatingLink(false);
    }
  };

  const saveRole = async (grant: boolean) => {
    if (savingRole || !user) return;
    setSavingRole(true);
    try {
      // Changing who administers asks for a recent second factor, like
      // ADMIN_EMAILS: a refusal opens the code dialog, then runs again.
      await runGuarded(async () => {
        const response = await fetch("/api/admin/users/role", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: user.userId, admin: grant }),
        });
        const data = (await response.json().catch(() => ({}))) as {
          administrator?: AdminUserRow["administrator"];
          code?: string;
        };
        if (!response.ok || !data.administrator) throw new SaveError(data.code ?? null, t("users.roleFailed"));
        onChanged({ userId: user.userId, administrator: data.administrator });
      }, grant ? t("users.roleGranted") : t("users.roleRemoved"));
    } finally {
      setSavingRole(false);
      setRoleChange(null);
    }
  };

  const savePlan = async () => {
    if (savingPlan) return;
    setSavingPlan(true);
    try {
      const response = await fetch("/api/admin/billing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.userId,
          planId: override === NO_OVERRIDE ? null : override,
          note: note.trim() || null,
          // Duration omitted = the deadline in place does not move (the server does not
          // do not restart the countdown on a simple note correction).
          duration: duration === KEEP_DURATION ? null : duration,
        }),
      });
      const data = (await response.json()) as {
        planId?: BillingPlanId;
        source?: AdminUserRow["billing"]["source"];
        override?: BillingPlanId | null;
        note?: string | null;
        expiresAt?: string | null;
        error?: string;
      };
      if (!response.ok) throw new Error(data.error);
      onChanged({
        userId: user.userId,
        billing: {
          ...user.billing,
          planId: data.planId ?? user.billing.planId,
          source: data.source ?? user.billing.source,
          override: data.override ?? null,
          overrideNote: data.note ?? null,
          overrideExpiresAt: data.expiresAt ?? null,
        },
      });
      toast.success(t("billing.saved"));
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSavingPlan(false);
    }
  };

  /**
   * Installs one more reset (`undoId` absent), or removes one.
   *
   * The server returns the recalculated state in both cases: remove a discount
   * to zero REOPENS the window on expenses that were no longer counted, and the
   * new amount cannot be guessed from here. The REAL expense of the month is not
   * never moves — that’s the whole point of the watermark.
   */
  const setQuotaReset = async (undoId?: string) => {
    if (busyQuota) return;
    setBusyQuota(true);
    try {
      const response = undoId
        ? await fetch(`/api/admin/agent-quota?id=${undoId}`, { method: "DELETE" })
        : await fetch("/api/admin/agent-quota", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ userId: user.userId }),
          });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = (await response.json()) as AdminQuotaResetsResponse;
      setResets(data.resets);
      onChanged({
        userId: user.userId,
        usage: {
          ...user.usage,
          spentUsd: data.usage.spentUsd,
          blocked: data.usage.blocked,
        },
      });
      toast.success(
        undoId
          ? t("quotas.undoToast", { name: user.name })
          : t("quotas.resetToast", { name: user.name }),
      );
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusyQuota(false);
    }
  };

  const ratio =
    user.usage.budgetUsd !== null && user.usage.budgetUsd > 0
      ? Math.min(user.usage.spentUsd / user.usage.budgetUsd, 1)
      : 0;

  /** What the “Offer” button will ask: a duration does not say itself to
   *  what date it falls on. */
  const preview =
    duration === KEEP_DURATION
      ? user.billing.overrideExpiresAt
        ? t("billing.previewKeep", { at: day(user.billing.overrideExpiresAt) })
        : t("billing.previewNoEnd")
      : duration === "unlimited"
        ? t("billing.previewNoEnd")
        : t("billing.previewUntil", {
            at: day(giftExpiresAt(duration as GiftDuration) as string),
          });

  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        className="flex !w-full flex-col gap-0 sm:!w-[92%] sm:!max-w-[540px]"
      >
        {/* ── Who is it ───────────────────────── ────────────────────────── */}
        {/* Header on panel card surface; the body, for its part, passes into
            `bg-background` — the shell convention (gray background, maps
            white), otherwise `bg-card` cards on a `bg-card` panel
            would not come off of anything. */}
        <SheetHeader className="shrink-0 gap-3 border-b border-border pr-12">
          <div className="flex min-w-0 items-center gap-3">
            <UserAvatar seed={user.userId} className="size-9 shrink-0" />
            <div className="flex min-w-0 flex-col">
              <SheetTitle className="truncate">{user.name}</SheetTitle>
              <SheetDescription className="truncate text-xs">
                {user.email ?? "—"}
              </SheetDescription>
            </div>
          </div>
          {/* The state of the account, in tablets: the plan, what sets it apart, what
              which blocks it. Under the identity, never in its title — a badge
              stuck to the name is what truncated it. */}
          <div className="flex flex-wrap items-center gap-1.5">
            {/* A plan only exists with minddy Cloud's billing (MIN-1151). */}
            {capabilities.configured("managedBilling") !== false ? <PlanBadge user={user} /> : null}
            {user.usage.blocked ? (
              <Badge variant="destructive" className="h-5 shrink-0 text-[0.625rem]">
                {t("quotas.blocked")}
              </Badge>
            ) : null}
          </div>
        </SheetHeader>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-background p-4">
          <SettingsGroup
            title={t("users.accountTitle")}
          >
            <SettingsRow
              label={t("users.emailStatus")}
              control={
                <Badge variant={user.emailConfirmed ? "secondary" : "outline"}>
                  {user.emailConfirmed
                    ? t("users.confirmed")
                    : t("users.unconfirmed")}
                </Badge>
              }
            />
            <SettingsRow
              label={t("users.roleLabel")}
              hint={
                user.administrator.allowlisted
                  ? t("users.roleAllowlistedHint")
                  : user.administrator.role
                    ? t("users.roleHint")
                    : undefined
              }
              control={
                user.administrator.allowlisted ? (
                  <Badge variant="secondary">{t("users.roleAdministrator")}</Badge>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setRoleChange(user.administrator.role ? "revoke" : "grant")}
                    disabled={savingRole}
                  >
                    {savingRole ? <Spinner /> : null}
                    {user.administrator.role ? t("users.roleRemove") : t("users.roleGrant")}
                  </Button>
                )
              }
            />
            {offerResetLink ? (
              <SettingsRow
                label={t("users.resetLinkLabel")}
                hint={t("users.resetLinkHint")}
                orientation={resetLink ? "vertical" : undefined}
                control={
                  resetLink ? undefined : (
                    <Button size="sm" variant="outline" onClick={() => void createResetLink()} disabled={creatingLink}>
                      {creatingLink ? <Spinner /> : null}
                      {t("users.resetLinkCreate")}
                    </Button>
                  )
                }
              >
                {resetLink ? <ShareLinkField url={resetLink} title={t("users.resetLinkLabel")} /> : null}
              </SettingsRow>
            ) : null}
          </SettingsGroup>

          {/* Usage budget and support resets. */}
          <SettingsGroup
            title={t("users.usageTitle")}
            help={t("users.usageSubtitle")}
            // How much has already been offered over this period: that is the question
            // that we ask ourselves before offering one more, so it is
            // left of the button that does it.
            footer={
              <>
                {resets && resets.length > 0 ? (
                  <span className="mr-auto text-xs text-muted-foreground">
                    {t("quotas.resetsCount", { count: resets.length })}
                  </span>
                ) : null}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void setQuotaReset()}
                  disabled={busyQuota}
                >
                  {busyQuota ? <Spinner /> : <HugeiconsIcon icon={Undo02Icon} className="size-3.5" />}
                  {t("quotas.reset")}
                </Button>
              </>
            }
          >
            {/* The usage plan of a self-hosted instance with an instance AI
                (MIN-864) sets the budget the rows below count against. */}
            {usagePlansShown && user.usagePlanId !== undefined ? (
              <AdminAccountUsagePlan
                userId={user.userId}
                name={user.name}
                planId={user.usagePlanId}
                onChanged={() => onChanged({ userId: user.userId })}
              />
            ) : null}
            <SettingsRow
              label={t("quotas.counted")}
              control={
                <Value
                  className={cn(user.usage.blocked && "text-destructive")}
                >
                  {user.usage.budgetUsd === null
                    ? fmtCost(user.usage.spentUsd)
                    : `${fmtCost(user.usage.spentUsd)} / ${fmtCost(user.usage.budgetUsd)}`}
                </Value>
              }
            >
              {/* Nothing caps an unlimited account: no meter to fill. */}
              {user.usage.budgetUsd === null ? null : (
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn(
                      "h-full rounded-full transition-[width]",
                      user.usage.blocked ? "bg-destructive" : "bg-foreground/70",
                    )}
                    style={{ width: `${Math.round(ratio * 100)}%` }}
                  />
                </div>
              )}
            </SettingsRow>
            {/* The actual expense for the month NEVER moves from a reset:
                that's the whole point of showing it next to the count. */}
            <SettingsRow
              label={t("quotas.realSpend")}
              control={<Value>{fmtCost(user.usage.spentMonthUsd)}</Value>}
            />
            {/* The register of the period. Nothing to show as long as no discount
                zero has been placed: an empty row would make noise to say
                that nothing happened. */}
            {resets && resets.length > 0 ? (
              <SettingsRow
                label={t("quotas.resetsTitle")}
                hint={t("quotas.resetsHint")}
                orientation="vertical"
              >
                <ul className="flex flex-col gap-1.5">
                  {resets.map((entry, index) => (
                    <li
                      key={entry.id}
                      className="flex items-center gap-2 rounded-lg border border-border px-2.5 py-1.5"
                    >
                      <HugeiconsIcon icon={Undo02Icon} className="size-3.5 shrink-0 text-muted-foreground" />
                      <span className="min-w-0 flex-1 truncate text-xs tabular-nums">
                        {dt(entry.at)}
                      </span>
                      {/* The most recent is the ONLY one that still matters: the
                          others are behind her, they no longer release
                          Nothing. Saying this avoids reading the stack as a cumulation. */}
                      {index === 0 ? (
                        <Badge variant="secondary" className="h-5 shrink-0 text-[0.625rem]">
                          {t("quotas.resetActive")}
                        </Badge>
                      ) : null}
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        className="shrink-0"
                        aria-label={t("quotas.undoOne")}
                        onClick={() => void setQuotaReset(entry.id)}
                        disabled={busyQuota}
                      >
                        <HugeiconsIcon icon={Cancel01Icon} className="size-3.5" />
                      </Button>
                    </li>
                  ))}
                </ul>
              </SettingsRow>
            ) : null}
          </SettingsGroup>

          {/* ── Plan: offer, for a time or without limit ───────────── */}
          {giftVisible(user) ? (
          <SettingsGroup
            title={t("billing.title")}
            help={t("billing.help")}
            footer={
              <Button size="sm" onClick={() => void savePlan()} disabled={savingPlan}>
                {savingPlan ? <Spinner /> : null}
                {override === NO_OVERRIDE
                  ? t("billing.stopGift")
                  : t("billing.gift")}
              </Button>
            }
          >
            <SettingsRow
              label={t("billing.planLabel")}
              hint={
                user.billing.override
                  ? user.billing.overrideExpiresAt
                    ? t("billing.giftUntil", {
                        at: day(user.billing.overrideExpiresAt),
                      })
                    : t("billing.giftNoEnd")
                  : user.billing.stripePlanId && user.billing.source !== "stripe"
                    ? t("billing.stripeUnderneath", {
                        plan: user.billing.stripePlanId,
                      })
                    : undefined
              }
              control={
                <>
                  <Badge variant="secondary">{user.billing.planId}</Badge>
                  <Badge variant="outline">
                    {t(`billing.source_${user.billing.source}`)}
                  </Badge>
                </>
              }
            />
            <SettingsRow
              htmlFor="admin-gift-plan"
              label={t("billing.overrideLabel")}
              control={
                <Select value={override} onValueChange={setOverride}>
                  <SelectTrigger id="admin-gift-plan" size="sm" className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NO_OVERRIDE}>
                      {t("billing.overrideNone")}
                    </SelectItem>
                    {BILLING_PLANS.map((plan) => (
                      <SelectItem key={plan.id} value={plan.id}>
                        {plan.id}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              }
            />
            <SettingsRow
              htmlFor="admin-gift-duration"
              label={t("billing.durationLabel")}
              hint={override === NO_OVERRIDE ? undefined : preview}
              control={
                <Select
                  value={duration}
                  onValueChange={setDuration}
                  disabled={override === NO_OVERRIDE}
                >
                  <SelectTrigger
                    id="admin-gift-duration"
                    size="sm"
                    className="w-40"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {/* “Do not change” only makes sense on a gift already in
                        course — and this is then the default choice. */}
                    {user.billing.override ? (
                      <SelectItem value={KEEP_DURATION}>
                        {t("billing.durationKeep")}
                      </SelectItem>
                    ) : null}
                    {GIFT_DURATIONS.map((id) => (
                      <SelectItem key={id} value={id}>
                        {/* Key assembled from the duration list. */}
                        {t(`billing.duration_${id}` as MessageKey<"Admin">)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              }
            />
            <SettingsRow
              htmlFor="admin-gift-note"
              label={t("billing.noteLabel")}
              orientation="vertical"
              control={
                <Input
                  id="admin-gift-note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={t("billing.notePlaceholder")}
                  disabled={override === NO_OVERRIDE}
                />
              }
            />
          </SettingsGroup>
          ) : null}
        </div>
      </SheetContent>
      <AlertDialog open={roleChange === "grant"} onOpenChange={(open) => !open && setRoleChange(null)}>
        <AlertDialogContent>
          <AlertDialogHeader icon={ShieldUserIcon}>
            <AlertDialogTitle>{t("users.roleGrantTitle", { name: user.name })}</AlertDialogTitle>
            <AlertDialogDescription>{t("users.roleGrantDescription")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{tCommon("cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={() => void saveRole(true)}>{t("users.roleGrant")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <ConfirmDeleteDialog icon={UserRemove01Icon}
        open={roleChange === "revoke"}
        onOpenChange={(open) => !open && setRoleChange(null)}
        title={t("users.roleRemoveTitle", { name: user.name })}
        description={t("users.roleRemoveDescription")}
        confirmLabel={t("users.roleRemove")}
        cancelLabel={tCommon("cancel")}
        onConfirm={() => saveRole(false)}
        isLoading={savingRole}
      />
      <ReauthDialog
        request={reauth}
        onClose={closeReauth}
        errorKeys={ROLE_ERROR_KEYS}
        description={t("users.roleReauthDescription")}
      />
    </Sheet>
  );
}

/** The value of a row: a fact, right-aligned, never truncated in the middle. */
function Value({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span className={cn("text-sm tabular-nums", className)}>{children}</span>
  );
}


/**
 * The instance in one sentence, set like the statistics' opening line. Read
 * once per visit: an account count does not move fast enough to deserve a
 * refresh button.
 */
function AccountCount() {
  const t = useTranslations("Admin");
  const format = useFormatter();
  const { data, isError } = useQuery({
    queryKey: ["admin", "overview"],
    queryFn: async (): Promise<AdminAccountsOverview> => {
      const response = await fetchSeeded("/api/admin/overview", { cache: "no-store" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return (await response.json()) as AdminAccountsOverview;
    },
    staleTime: 60 * 1000,
  });
  const total = data?.totalAccounts ?? null;
  const anchor = adminSectionAnchor(ADMIN_SECTIONS.accountsSummary);

  if (isError) {
    return <p id={anchor} className="scroll-mt-20 text-sm text-muted-foreground">{t("accounts.countFailed")}</p>;
  }
  if (total === null) return <Skeleton id={anchor} className="h-7 w-72 max-w-full scroll-mt-20" />;
  return (
    <p id={anchor} className="scroll-mt-20 font-display text-xl font-semibold leading-tight tracking-[-0.02em] sm:text-2xl">
      <span data-account-count className="tabular-nums">{format.number(total)}</span>{" "}
      <span className="text-muted-foreground">{t("accounts.countSentence", { count: total })}</span>
    </p>
  );
}

type LookupState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "found"; account: AdminAccountSummary }
  | { kind: "notFound" }
  | { kind: "failed" };

export function AdminAccountsDashboard() {
  const t = useTranslations("Admin");
  const billingAvailable = useAdminCapabilities().configured("managedBilling");
  const giftVisible = useCallback(
    (user: AdminUserRow | null) => giftSectionVisible(billingAvailable, !!user?.billing.override),
    [billingAvailable],
  );
  const [search, setSearch] = useState("");
  // One lookup lifecycle: an empty result and a failed lookup can no longer
  // be shown together.
  const [lookupState, setLookupState] = useState<LookupState>({ kind: "idle" });
  const account = lookupState.kind === "found" ? lookupState.account : null;
  const loading = lookupState.kind === "loading";
  const [selected, setSelected] = useState<AdminUserRow | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [detailsError, setDetailsError] = useState(false);
  const requestRef = useRef(0);
  const selectedIdRef = useRef<string | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => () => {
    selectedIdRef.current = null;
    requestRef.current++;
    controllerRef.current?.abort();
  }, []);

  // Clearing or editing the address immediately retires the previous account.
  const changeSearch = (value: string) => {
    selectedIdRef.current = null;
    requestRef.current++;
    controllerRef.current?.abort();
    setSearch(value);
    setLookupState({ kind: "idle" });
    setSelected(null);
    setDetailsError(false);
    setLoadingDetails(false);
  };

  const lookup = async () => {
    const token = ++requestRef.current;
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setLookupState({ kind: "loading" });
    setLoadingDetails(false);
    selectedIdRef.current = null;
    setSelected(null);
    setDetailsError(false);
    try {
      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: search.trim() }),
        cache: "no-store",
        signal: controller.signal,
      });
      if (!response.ok) throw new Error("Lookup failed");
      const data = await response.json() as { account: AdminAccountSummary | null };
      if (token === requestRef.current) {
        setLookupState(data.account ? { kind: "found", account: data.account } : { kind: "notFound" });
      }
    } catch {
      if (token === requestRef.current) setLookupState({ kind: "failed" });
    }
  };

  const loadDetails = async (userId: string) => {
    const token = ++requestRef.current;
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setLoadingDetails(true);
    setDetailsError(false);
    try {
      const response = await fetch(`/api/admin/users?userId=${encodeURIComponent(userId)}`, {
        cache: "no-store",
        signal: controller.signal,
      });
      if (!response.ok) throw new Error("Details failed");
      const data = await response.json() as { user: AdminUserRow };
      if (token === requestRef.current) {
        selectedIdRef.current = data.user.userId;
        setSelected(data.user);
      }
    } catch {
      if (token === requestRef.current) {
        if (selectedIdRef.current === userId) {
          // A refresh after a support action failed: the action itself
          // succeeded and its patch is applied, so the panel stays open.
          toast.error(t("users.detailsFailed"));
        } else {
          selectedIdRef.current = null;
          setSelected(null);
          setDetailsError(true);
        }
      }
    } finally {
      if (token === requestRef.current) setLoadingDetails(false);
    }
  };

  const closeDetails = () => {
    selectedIdRef.current = null;
    requestRef.current++;
    controllerRef.current?.abort();
    setSelected(null);
    setLoadingDetails(false);
  };

  const applyChange = (patch: Partial<AdminUserRow> & { userId: string }) => {
    if (selectedIdRef.current !== patch.userId) return;
    setSelected((prev) => prev?.userId === patch.userId ? { ...prev, ...patch } : prev);
    // Re-read the effective plan and budget after a support action.
    void loadDetails(patch.userId);
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeading as="h2" title={t("tabs.accounts")} />
      <AccountCount />
      <div className="flex flex-col gap-4">
      <div id={adminSectionAnchor(ADMIN_SECTIONS.accountsSupport)} className="flex scroll-mt-20 flex-col gap-1 rounded-lg">
        <h2 className="text-sm font-semibold">{t("accounts.supportTitle")}</h2>
        <p id="admin-support-purpose" className="max-w-xl text-sm text-muted-foreground">{t(billingAvailable === false ? "users.subtitleWithoutBilling" : "users.subtitle")}</p>
      </div>
      <form onSubmit={(event) => { event.preventDefault(); void lookup(); }}>
        <div className="flex items-center gap-2">
          <div className="relative max-w-sm flex-1">
            <HugeiconsIcon icon={Search01Icon} className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input id="admin-support-email" type="email" required maxLength={254} autoComplete="off"
              value={search} onChange={(e) => changeSearch(e.target.value)}
              // The placeholder names the field; the paragraph above says the rest.
              aria-label={t("users.emailLabel")} placeholder={t("users.emailLabel")}
              className="pr-8 pl-8" aria-describedby="admin-support-purpose" />
            {search ? (
              <AppTooltip label={t("users.clearSearch")}>
                <button type="button" onClick={() => changeSearch("")} aria-label={t("users.clearSearch")}
                  className="absolute top-1/2 right-2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  <HugeiconsIcon icon={Cancel01Icon} className="size-3.5" />
                </button>
              </AppTooltip>
            ) : null}
          </div>
          <Button type="submit" size="sm" disabled={loading || !search.trim()}>
            {loading ? <Spinner /> : null}{t("users.findAccount")}
          </Button>
        </div>
      </form>
      <div aria-live="polite" aria-busy={loading || loadingDetails}>
        {loading ? <Skeleton className="h-14 rounded-lg" /> : account ? (
          <button type="button" onClick={() => void loadDetails(account.userId)} disabled={loadingDetails}
            className="flex w-full items-center gap-3 rounded-xl border border-border px-3 py-3 text-left transition-colors hover:bg-muted/50">
            <UserAvatar seed={account.userId} className="size-8" />
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-sm font-medium">{account.name}</span>
              <span className="truncate text-xs text-muted-foreground">{account.email ?? "—"}</span>
            </div>
            {loadingDetails ? <Spinner /> : <span className="text-xs text-muted-foreground">{t("users.openAccount")}</span>}
          </button>
        ) : lookupState.kind === "notFound" ? <p className="text-sm text-muted-foreground">{t("users.empty")}</p> : null}
        {lookupState.kind === "failed" ? <p role="alert" className="mt-2 text-sm text-destructive">{t("users.lookupFailed")}</p> : null}
        {detailsError ? <p role="alert" className="mt-2 text-sm text-destructive">{t("users.detailsFailed")}</p> : null}
      </div>
      </div>
      {selected ? <UserSheet key={selected.userId} user={selected} giftVisible={giftVisible} onClose={closeDetails} onChanged={applyChange} /> : null}
    </div>
  );
}
