"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import {
  Cancel01Icon,
  CrownIcon,
  MailSend01Icon,
  Clock01Icon,
  MoreHorizontalIcon,
  RefreshIcon,
  UserAdd01Icon,
  UserRemove01Icon,
  UserSwitchIcon,
  ShieldUserIcon,
} from "@hugeicons/core-free-icons";
import { useId, useMemo, useState, type ReactNode } from "react";
import Link from "@/components/app-link";
import { useFormatter, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/lib/auth-context";
import { parseInviteEmails } from "@/lib/invite-emails";
import { useMembersQuery } from "@/lib/use-members-query";
import { usePurchasesHidden } from "@/lib/native-app";
import { usePlanGates } from "@/lib/use-billing-query";
import {
  SettingsGroup,
  SettingsListRow,
} from "@/components/settings/settings-ui";
import { HelpHint } from "@/components/settings/help-hint";
import { SETTINGS_SECTIONS, type SettingsSectionId } from "@/lib/settings-sections";
import { UserAvatar } from "@/components/user-avatar";
import { displayName as resolveDisplayName } from "@/lib/display-name";
import { isMemberRole, type MemberRole, type ProjectRole } from "@/lib/project-roles";
import { PROJECT_ROLE_BADGE_CLASS, PROJECT_ROLE_PICKER_CLASS } from "@/lib/project-role-styles";
import { cn } from "@/lib/utils";
import type { Collaborator, Member } from "@/lib/types";
import { useCollaboratorsQuery } from "@/lib/use-collaborators-query";
import { matchCollaborators } from "@/lib/collaborator-search";
import { CollaboratorSuggestions } from "@/components/collaborator-suggestions";
import { RowsSkeleton } from "@/components/loading-skeletons";
import { TruncatedText } from "@/components/ui/truncated-text";
import { AppTooltip } from "@/components/ui/app-tooltip";
import { ShareLinkField } from "@/components/pages/share-choices";
import { Skeleton } from "@/components/ui/skeleton";
import { useInviteLinkQuery } from "@/lib/use-invite-link-query";
import { useCapability } from "@/lib/use-capability";
import { useCanInvite } from "@/lib/use-public-reachability";

function displayName(m: Pick<Member, "email" | "full_name">): string {
  return resolveDisplayName(m);
}

type MembersT = ReturnType<typeof useTranslations<"Members">>;

function roleLabel(t: MembersT, role: ProjectRole): string {
  if (role === "owner") return t("owner");
  return role === "reader" ? t("roleReader") : t("roleMember");
}

/**
 * Trigger shapes: `badge` matches the Owner badge it sits next to in member
 * and invitation rows; `field` matches the Invite button of the invite form.
 * The `data-[size=…]` overrides are needed because the trigger sets its
 * height and radius through those variants.
 */
const ROLE_TRIGGER_CLASS = {
  badge:
    "w-auto gap-1 rounded-full px-2 py-1.5 text-xs app-desktop:text-xs font-medium leading-tight data-[size=sm]:h-7 data-[size=sm]:app-desktop:h-7 data-[size=sm]:rounded-full [&_svg]:size-3.5 [&_svg]:text-current",
  field:
    "w-auto gap-1.5 rounded-full px-3 font-medium data-[size=default]:h-9 data-[size=default]:app-desktop:h-9",
} as const;

/** Compact Member/Reader picker shared by members, invitations and the invite form. */
function RoleSelect({
  value,
  onChange,
  disabled,
  ariaLabel,
  id,
  shape = "badge",
}: {
  value: MemberRole;
  onChange: (role: MemberRole) => void;
  disabled?: boolean;
  ariaLabel: string;
  id?: string;
  shape?: keyof typeof ROLE_TRIGGER_CLASS;
}) {
  const t = useTranslations("Members");
  const tIssueUI = useTranslations("IssueUI");
  return (
    <Select
      value={value}
      onValueChange={(v) => {
        if (isMemberRole(v)) onChange(v);
      }}
      disabled={disabled}
    >
      <SelectTrigger
        id={id}
        size={shape === "badge" ? "sm" : "default"}
        // A badge-shaped picker wears its role's color, as the role badges do.
        className={cn(ROLE_TRIGGER_CLASS[shape], shape === "badge" && PROJECT_ROLE_PICKER_CLASS[value])}
        // The name keeps the visible role (WCAG 2.5.3).
        aria-label={tIssueUI("fieldValueAria", {
          field: ariaLabel,
          value: value === "member" ? t("roleMember") : t("roleReader"),
        })}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="member">{t("roleMember")}</SelectItem>
        <SelectItem value="reader">{t("roleReader")}</SelectItem>
      </SelectContent>
    </Select>
  );
}

/** The reader-only "Can comment" option, shown under the row it belongs to. */
function CanCommentToggle({
  checked,
  onChange,
  disabled,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  const t = useTranslations("Members");
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-3 pb-3 pl-11">
      <label htmlFor={id} className="flex min-w-0 flex-col">
        <span className="text-sm">{t("canComment")}</span>
        <span className="text-xs text-muted-foreground">{t("canCommentHint")}</span>
      </label>
      <Switch
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onChange}
      />
    </div>
  );
}

/** Where member management is shown: the settings page, or the share panel. */
type MembersLayout = "settings" | "panel";

/**
 * One block of member management. In the settings it is a card under its
 * title; in the share panel, a narrow column, it is the title and its content,
 * without a card inside the sheet.
 */
function MembersSection({
  layout,
  title,
  aside,
  help,
  anchor,
  variant,
  children,
}: {
  layout: MembersLayout;
  title: ReactNode;
  /** Panel only: a short figure at the end of the title's row. */
  aside?: ReactNode;
  help?: ReactNode;
  anchor?: SettingsSectionId;
  variant?: "rows" | "block";
  children: ReactNode;
}) {
  if (layout === "settings") {
    return (
      <SettingsGroup anchor={anchor} title={title} help={help} variant={variant}>
        {children}
      </SettingsGroup>
    );
  }
  return (
    <section className="flex min-w-0 flex-col gap-2">
      <div className="flex items-center gap-1.5">
        <h3 className="text-sm font-medium">{title}</h3>
        {help && <HelpHint>{help}</HelpHint>}
        {aside && <div className="ml-auto">{aside}</div>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

/**
 * The project's invite link (MIN-1105): always there, created on this first
 * read. The owner and members choose the role it grants and can reset it
 * when it got out; resetting is confirmed because the old link stops working.
 */
function InviteLinkSection({
  projectId,
  layout,
  enabled,
  onShared,
}: {
  projectId: string;
  layout: MembersLayout;
  enabled: boolean;
  onShared?: () => void;
}) {
  const t = useTranslations("Members");
  const tc = useTranslations("Common");
  const { link: data, isPending, isError, refetch, changeRole, changingRole, reset, resetting } =
    useInviteLinkQuery(projectId, enabled);
  const [confirmReset, setConfirmReset] = useState(false);
  const setRole = (role: MemberRole, canComment: boolean) => {
    changeRole({ role, can_comment: canComment }).catch((err: Error) => toast.error(err.message));
  };
  const confirmResetLink = () => {
    reset().then(
      () => {
        setConfirmReset(false);
        toast.success(t("inviteLinkReset"));
      },
      (err: Error) => toast.error(err.message),
    );
  };
  const url = data && typeof window !== "undefined"
    ? `${window.location.origin}/join/${data.token}`
    : "";

  return (
    <MembersSection layout={layout} title={t("inviteLinkTitle")} help={t("inviteLinkHint")} variant="block">
      {isError && !data ? (
        // A failed read used to leave the skeleton forever (MIN-1106).
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">{t("inviteLinkLoadError")}</span>
          <Button type="button" variant="outline" size="sm" onClick={() => void refetch()}>
            {tc("retry")}
          </Button>
        </div>
      ) : isPending || !data ? (
        <div className="flex flex-col gap-2">
          <Skeleton className="h-9 w-full" />
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">{t("inviteLinkJoinsAs")}</span>
            <RoleSelect
              value={data.role}
              disabled={changingRole}
              ariaLabel={t("inviteLinkRoleAria")}
              onChange={(role) => setRole(role, false)}
            />
            {changingRole && <Spinner />}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="ml-auto"
                  aria-label={t("inviteLinkMenuAria")}
                >
                  <HugeiconsIcon icon={MoreHorizontalIcon} />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem variant="destructive" onSelect={() => setConfirmReset(true)}>
                  <HugeiconsIcon icon={RefreshIcon} />
                  {t("resetInviteLink")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          {data.role === "reader" && (
            <CanCommentToggle
              checked={data.canComment}
              disabled={changingRole}
              onChange={(value) => setRole("reader", value)}
            />
          )}
          <ShareLinkField url={url} title={t("inviteLinkTitle")} onShared={onShared} />
        </div>
      )}
      <ConfirmDeleteDialog icon={RefreshIcon}
        open={confirmReset}
        onOpenChange={setConfirmReset}
        title={t("resetInviteLinkTitle")}
        description={t("resetInviteLinkDescription")}
        confirmLabel={t("resetInviteLink")}
        cancelLabel={tc("cancel")}
        isLoading={resetting}
        closeOnConfirm={false}
        onConfirm={confirmResetLink}
      />
    </MembersSection>
  );
}

/**
 * Everything a project's members need: inviting, roles, removal and pending
 * invitations. The settings page and the share panel (MIN-1089) show this one
 * component, so neither can do less than the other.
 */
export function ProjectMembers({
  projectId,
  enabled,
  layout = "settings",
  presentIds,
  onInvited,
}: {
  projectId: string;
  enabled: boolean;
  layout?: MembersLayout;
  /** Someone was invited, by email or by copying the invite link. */
  onInvited?: () => void;
  /**
   * Members in the project right now. When given, every member carries a dot,
   * green when present and gray otherwise, and the present ones come first.
   */
  presentIds?: ReadonlySet<string>;
}) {
  const panel = layout === "panel";
  const t = useTranslations("Members");
  const tc = useTranslations("Common");
  const tb = useTranslations("Billing");
  const format = useFormatter();
  // Without application email (MIN-855, MIN-863) an invitation reaches an
  // account through its Inbox and anyone else through the invite link: the
  // form says so, and "resend" only extends the invitation.
  const emailAvailable = useCapability("transactionalEmail") === "available";
  const billingAvailable = useCapability("managedBilling") === "available";
  const purchasesHidden = usePurchasesHidden();
  const { user } = useAuth();
  const {
    members,
    invitations,
    isOwner,
    canInvite: roleCanInvite,
    seats,
    loading,
    invite,
    inviteCollaborator,
    cancelInvitation,
    resendInvitation,
    removeMember,
    updateMemberRole,
    updateInvitationRole,
    transferOwnership,
  } = useMembersQuery(projectId, enabled);
  // A local instance has nobody else to invite (MIN-1166): no form, no
  // invite link, no pending invitations; the member list stays.
  const instanceCanInvite = useCanInvite();
  const canInvite = roleCanInvite && instanceCanInvite;
  // The plan caps project guests rather than collaboration itself (MIN-199),
  // so the form remains visible with a counter and disables only when the last
  // slot is occupied. This mirrors the server RPC: non-owner members (readers
  // included) plus live pending invitations. A member invites against the
  // owner's plan, which the server counts for them (MIN-1105).
  const planGates = usePlanGates();
  const maxMembersPerProject = seats ? seats.limit : planGates.maxMembersPerProject;
  const guestsUsed = seats
    ? seats.used
    : members.filter((m) => !m.is_owner).length + invitations.length;
  // The panel answers "who is here": present members lead, in their usual order.
  const listedMembers = useMemo(
    () =>
      panel && presentIds
        ? [...members].sort(
            (a, b) => Number(presentIds.has(b.user_id)) - Number(presentIds.has(a.user_id)),
          )
        : members,
    [members, panel, presentIds],
  );
  // The settings page and the panel can be open together: one id each.
  const inviteFieldId = panel ? "invite-email-panel" : "invite-email";
  const suggestionsId = panel ? "invite-suggestions-panel" : "invite-suggestions";
  // A project can exceed its ceiling (expired subscription): we cannot withdraw
  // person, we only refuse the next one — hence the `>=`.
  const limitReached =
    maxMembersPerProject != null && guestsUsed >= maxMembersPerProject;

  // In the panel a capped project shows "2 of 3" beside "Members" instead of
  // a sentence under the form.
  const guestQuota =
    panel && !loading && maxMembersPerProject != null
      ? { used: guestsUsed, limit: maxMembersPerProject }
      : null;

  const [email, setEmail] = useState("");
  // Someone from my other projects, picked by name (MIN-689): invited by
  // account, the server resolving and checking their address.
  const [selected, setSelected] = useState<Collaborator | null>(null);
  const collaborators = useCollaboratorsQuery(enabled && canInvite);
  const suggestions =
    selected || limitReached || !email.trim()
      ? []
      : matchCollaborators(collaborators, email, {
          userIds: members.map((m) => m.user_id),
          emails: invitations.map((i) => i.invited_email),
        });
  const [inviteRole, setInviteRole] = useState<MemberRole>("member");
  const [inviteCanComment, setInviteCanComment] = useState(false);
  const [inviting, setInviting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  // Removing a member is irreversible on the server side (the `project_members` line
  // is deleted): we go through an explicit confirmation.
  const [removeTarget, setRemoveTarget] = useState<Member | null>(null);
  const [cancelInvitationTarget, setCancelInvitationTarget] = useState<{ id: string; email: string } | null>(null);
  // Demotion unassigns the person's open issues, so it is confirmed too.
  const [demoteTarget, setDemoteTarget] = useState<Member | null>(null);
  const [transferTarget, setTransferTarget] = useState<Member | null>(null);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = email.trim();
    if (!selected && !value) return;
    // A name rather than an address: it must designate one person of the list.
    if (!selected && !value.includes("@")) {
      if (suggestions.length === 1) {
        setSelected(suggestions[0]);
        setEmail("");
      } else {
        toast.error(t("inviteChooseOrEmail"));
      }
      return;
    }
    const access = {
      role: inviteRole,
      can_comment: inviteRole === "reader" && inviteCanComment,
    };
    setInviting(true);
    try {
      if (selected) {
        await inviteCollaborator(selected.user_id, access);
        toast.success(t("invitationSent", { email: displayName(selected) }));
        onInvited?.();
        setSelected(null);
        setEmail("");
        return;
      }
      // Several addresses go out one after the other: one that is refused
      // (the guest limit, an address already invited) does not hold the others.
      const refused: string[] = [];
      const sent: string[] = [];
      let emailed = true;
      for (const address of parseInviteEmails(value)) {
        try {
          const created = await invite(address, access);
          if (created?.emailed === false) emailed = false;
          sent.push(address);
        } catch (err) {
          refused.push(address);
          toast.error(`${address}: ${(err as Error).message}`);
        }
      }
      if (sent.length > 0) onInvited?.();
      // Without application mail nothing reaches a new address (MIN-855):
      // the toast says how the person learns of it instead.
      if (sent.length > 0 && !emailed) toast.success(t("invitationNotEmailed"));
      else if (sent.length === 1) toast.success(t("invitationSent", { email: sent[0] }));
      else if (sent.length > 1) toast.success(t("invitationsSent", { count: sent.length }));
      // The refused addresses stay in the field, ready to be corrected.
      setEmail(refused.join(", "));
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setInviting(false);
    }
  };

  /** Returns `false` if the call failed — the caller then keeps its dialog open. */
  const withBusy = async (id: string, fn: () => Promise<unknown>) => {
    setBusyId(id);
    try {
      await fn();
      return true;
    } catch (err) {
      toast.error((err as Error).message);
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const changeRole = (m: Member, role: MemberRole) => {
    if (role === m.role) return;
    if (role === "reader") {
      setDemoteTarget(m);
      return;
    }
    void withBusy(m.user_id, () =>
      updateMemberRole(m.user_id, { role, can_comment: false })
    );
  };

  const isBusy = (id: string | undefined) => id !== undefined && busyId === id;

  const resend = (id: string, email: string) =>
    void withBusy(id, async () => {
      const { emailed } = await resendInvitation(id);
      toast.success(emailed ? t("invitationResent", { email }) : t("invitationExtended", { email }));
    });

  const day = (iso: string) => format.dateTime(new Date(iso), { day: "numeric", month: "short" });

  return (
    <>
      {canInvite && (
        <MembersSection
          layout={layout}
          title={panel ? t("inviteToProject") : t("inviteCardTitle")}
          variant="block"
        >
          <form onSubmit={handleInvite} className="flex flex-col gap-2">
            {/* On a phone, and in the panel's narrow column, the address
                takes its own line; role and Invite follow beneath it. */}
            <div className={cn("flex flex-wrap items-end gap-2", panel ? "justify-end" : "sm:flex-nowrap")}>
              <div className={cn("flex min-w-0 basis-full flex-col gap-1.5", !panel && "sm:flex-1 sm:basis-0")}>
                {/* The card title already says it; the label stays for
                    screen readers. */}
                <label htmlFor={inviteFieldId} className="sr-only">
                  {t("inviteFieldLabel")}
                </label>
                {selected ? (
                  <div className="flex h-9 items-center gap-2 rounded-md border border-border pl-2 pr-1">
                    <UserAvatar seed={selected.avatar_seed} className="size-6" />
                    <TruncatedText text={displayName(selected)} className="min-w-0 flex-1 truncate text-sm" />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t("inviteClearSelection", { name: displayName(selected) })}
                      onClick={() => setSelected(null)}
                    >
                      <HugeiconsIcon icon={Cancel01Icon} />
                    </Button>
                  </div>
                ) : (
                  <CollaboratorSuggestions
                    id={suggestionsId}
                    label={t("inviteSuggestionsLabel")}
                    suggestions={suggestions}
                    onPick={(c) => {
                      setSelected(c);
                      setEmail("");
                    }}
                  >
                    {(field) => (
                      <Input
                        {...field}
                        id={inviteFieldId}
                        type="text"
                        autoComplete="off"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={t("inviteSearchPlaceholder")}
                        disabled={limitReached}
                      />
                    )}
                  </CollaboratorSuggestions>
                )}
              </div>
              <RoleSelect
                value={inviteRole}
                onChange={(role) => {
                  setInviteRole(role);
                  if (role !== "reader") setInviteCanComment(false);
                }}
                disabled={limitReached}
                ariaLabel={t("inviteRoleAria")}
                shape="field"
              />
              <Button type="submit" disabled={inviting || limitReached}>
                {inviting ? <Spinner /> : <HugeiconsIcon icon={UserAdd01Icon} />}
                {t("invite")}
              </Button>
            </div>
            {inviteRole === "reader" && (
              <CanCommentToggle
                checked={inviteCanComment}
                onChange={setInviteCanComment}
                disabled={limitReached}
              />
            )}
          </form>
          {/* The panel is a narrow column opened to act: the settings keep the explanation. */}
          {!panel && (
            <p className="mt-2 text-xs text-muted-foreground">
              {emailAvailable ? t("inviteHint") : t("inviteHintNoEmail")} {t("rolesHint")}
            </p>
          )}
          {/* As long as the list loads, `guestsUsed` is 0 because we haven't received ANYTHING yet — not because the project is empty. Showing the
 counter there would announce "0 guests of 2" to a full project, a half second, each time the tab is opened. */}
          {/* The panel says the count in two numbers beside "Members"; only a
              full project gets a sentence there, because it explains the
              disabled form. */}
          {!loading && maxMembersPerProject != null && (!panel || limitReached) && (
            <p className={cn("text-xs text-muted-foreground", panel ? "mt-2" : "mt-1")}>
              {limitReached && !isOwner ? (
                t("inviteLimitReachedOwner", { limit: maxMembersPerProject })
              ) : limitReached ? (
                <>
                  {t("inviteLimitReached", { limit: maxMembersPerProject })}
                  {!purchasesHidden && (
                    <>
                      {" "}
                      <Link
                        href="/billing"
                        className="font-medium text-foreground underline underline-offset-2"
                      >
                        {tb("membersGateCta")}
                      </Link>
                    </>
                  )}
                </>
              ) : (
                <span className="tabular-nums">
                  {t("guestCount", {
                    used: guestsUsed,
                    limit: maxMembersPerProject,
                  })}
                </span>
              )}
            </p>
          )}
        </MembersSection>
      )}

      {canInvite && (
        <InviteLinkSection projectId={projectId} layout={layout} enabled={enabled} onShared={onInvited} />
      )}

      <MembersSection
        layout={layout}
        anchor={SETTINGS_SECTIONS.projectMembers}
        title={
          loading || guestQuota ? (
            t("membersLabel")
          ) : (
            <>
              {t("membersLabel")}{" "}
              <span className="ml-1 font-normal tabular-nums text-muted-foreground">{members.length}</span>
            </>
          )
        }
        aside={
          guestQuota && (
            <AppTooltip label={t("guestCount", guestQuota)}>
              <span
                tabIndex={0}
                aria-label={t("guestCount", guestQuota)}
                className="rounded-sm text-xs tabular-nums text-muted-foreground"
              >
                {t("guestCountShort", guestQuota)}
              </span>
            </AppTooltip>
          )
        }
      >
        {loading ? (
          <RowsSkeleton rows={3} leading="avatar" secondLine rowClassName="py-3" />
        ) : (
          <div className="flex flex-col divide-y divide-border">
            {listedMembers.map((m) => {
              const manageable = isOwner && !m.is_owner;
              const presence = presentIds ? (presentIds.has(m.user_id) ? "online" : "offline") : null;
              const busy = isBusy(m.user_id);
              return (
                <div key={m.user_id} className="flex flex-col">
                  <SettingsListRow
                    avatar={
                      <span className="relative shrink-0">
                        <UserAvatar seed={m.avatar_seed} className="size-8" />
                        {presence && (
                          <AppTooltip label={t(presence)}>
                            <span
                              role="img"
                              aria-label={t(presence)}
                              className={cn(
                                "absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full ring-2 ring-card",
                                presence === "online" ? "bg-success" : "bg-muted-foreground",
                              )}
                            />
                          </AppTooltip>
                        )}
                      </span>
                    }
                    title={m.user_id === user?.id ? t("you") : displayName(m)}
                    subtitle={m.email && (m.full_name || m.user_id === user?.id) ? m.email : undefined}
                    action={
                      manageable ? (
                        <>
                          {busy && <Spinner />}
                          <RoleSelect
                            value={m.role === "reader" ? "reader" : "member"}
                            onChange={(role) => changeRole(m, role)}
                            disabled={busy}
                            ariaLabel={t("memberRoleAria", { name: displayName(m) })}
                          />
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                disabled={busy}
                                aria-label={t("manageMemberAria", { name: displayName(m) })}
                              >
                                <HugeiconsIcon icon={MoreHorizontalIcon} />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              {m.role === "member" && (
                                <DropdownMenuItem onSelect={() => setTransferTarget(m)}>
                                  <HugeiconsIcon icon={CrownIcon} />
                                  {t("transferOwnership")}
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuItem
                                variant="destructive"
                                onSelect={() => setRemoveTarget(m)}
                              >
                                <HugeiconsIcon icon={UserRemove01Icon} />
                                {t("removeFromProject")}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </>
                      ) : (
                        <Badge
                          variant="secondary"
                          className={PROJECT_ROLE_BADGE_CLASS[m.is_owner ? "owner" : m.role]}
                        >
                          {m.role === "reader" && m.can_comment
                            ? t("roleReaderCanComment")
                            : roleLabel(t, m.is_owner ? "owner" : m.role)}
                        </Badge>
                      )
                    }
                  />
                  {manageable && m.role === "reader" && (
                    <CanCommentToggle
                      checked={m.can_comment}
                      disabled={busy}
                      onChange={(value) =>
                        void withBusy(m.user_id, () =>
                          updateMemberRole(m.user_id, { role: "reader", can_comment: value })
                        )
                      }
                    />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </MembersSection>

      {canInvite && invitations.length > 0 && (
        <MembersSection
          layout={layout}
          title={t("pendingInvitations")}
          help={t("pendingInvitationsHint")}
        >
          {/* The wait is said ONCE, for the entire list, and never by
 line (MIN-197). A status per line — “waiting for registration”
 versus “waiting for response” — would answer the question “does this
 address have a minddy account?” » for any address
 that we enter: an account enumeration oracle. The inviter needs to know that an invitation can wait for a registration; he does not need to know WHICH one does. */}
          <div className="flex flex-col divide-y divide-border">
            {invitations.map((inv) => {
              const busy = isBusy(inv.id);
              const role: MemberRole = inv.role === "reader" ? "reader" : "member";
              return (
                <div key={inv.id} className="flex flex-col">
                  <SettingsListRow
                    // The panel is one narrow column on every screen: the
                    // address, its role and its menu share one line.
                    stackOnPhone={!panel}
                    title={inv.invited_email}
                    subtitle={inv.expires_at
                      ? t("invitationDates", { sent: day(inv.created_at), expires: day(inv.expires_at) })
                      : undefined}
                    action={
                      <>
                        {busy && <Spinner />}
                        {/* The section's title already says these are pending. */}
                        {!panel && <Badge variant="outline">{t("pending")}</Badge>}
                        {/* Only the owner changes the role an invitation grants. */}
                        {isOwner ? (
                          <RoleSelect
                            value={role}
                            disabled={busy}
                            ariaLabel={t("invitationRoleAria", { email: inv.invited_email })}
                            onChange={(next) =>
                              void withBusy(inv.id, () =>
                                updateInvitationRole(inv.id, { role: next, can_comment: false })
                              )
                            }
                          />
                        ) : (
                          <Badge variant="secondary" className={PROJECT_ROLE_BADGE_CLASS[role]}>
                            {role === "reader" && inv.can_comment
                              ? t("roleReaderCanComment")
                              : roleLabel(t, role)}
                          </Badge>
                        )}
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              disabled={busy}
                              aria-label={t("manageInvitationAria", { email: inv.invited_email })}
                            >
                              <HugeiconsIcon icon={MoreHorizontalIcon} />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onSelect={() => resend(inv.id, inv.invited_email)}>
                              <HugeiconsIcon icon={emailAvailable ? MailSend01Icon : Clock01Icon} />
                              {emailAvailable ? t("resendInvitation") : t("extendInvitation")}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              variant="destructive"
                              onSelect={() => setCancelInvitationTarget({ id: inv.id, email: inv.invited_email })}
                            >
                              <HugeiconsIcon icon={Cancel01Icon} />
                              {t("cancelInvitationConfirm")}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </>
                    }
                  />
                  {isOwner && role === "reader" && (
                    <CanCommentToggle
                      checked={inv.can_comment}
                      disabled={busy}
                      onChange={(value) =>
                        void withBusy(inv.id, () =>
                          updateInvitationRole(inv.id, { role: "reader", can_comment: value })
                        )
                      }
                    />
                  )}
                </div>
              );
            })}
          </div>
        </MembersSection>
      )}

      <ConfirmDeleteDialog icon={UserRemove01Icon}
        open={removeTarget !== null}
        onOpenChange={(open) => {
          if (!open) setRemoveTarget(null);
        }}
        title={t("removeMemberTitle", {
          name: removeTarget ? displayName(removeTarget) : "",
        })}
        description={t("removeMemberDescription")}
        confirmLabel={tc("remove")}
        cancelLabel={tc("cancel")}
        isLoading={isBusy(removeTarget?.user_id)}
        closeOnConfirm={false}
        onConfirm={async () => {
          if (!removeTarget) return;
          const userId = removeTarget.user_id;
          const ok = await withBusy(userId, () => removeMember(userId));
          if (ok) setRemoveTarget(null);
        }}
      />

      <ConfirmDeleteDialog icon={UserRemove01Icon}
        open={cancelInvitationTarget !== null}
        onOpenChange={(open) => {
          if (!open) setCancelInvitationTarget(null);
        }}
        title={t("cancelInvitationTitle", { email: cancelInvitationTarget?.email ?? "" })}
        description={t("cancelInvitationDescription")}
        confirmLabel={t("cancelInvitationConfirm")}
        cancelLabel={t("keepInvitation")}
        isLoading={isBusy(cancelInvitationTarget?.id)}
        closeOnConfirm={false}
        onConfirm={async () => {
          if (!cancelInvitationTarget) return;
          const id = cancelInvitationTarget.id;
          const ok = await withBusy(id, () => cancelInvitation(id));
          if (ok) setCancelInvitationTarget(null);
        }}
      />

      <Dialog
        open={demoteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDemoteTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader icon={ShieldUserIcon}>
            <DialogTitle>
              {t("demoteTitle", {
                name: demoteTarget ? displayName(demoteTarget) : "",
              })}
            </DialogTitle>
            <DialogDescription>{t("demoteDescription")}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDemoteTarget(null)}>
              {tc("cancel")}
            </Button>
            <Button
              disabled={isBusy(demoteTarget?.user_id)}
              onClick={async () => {
                if (!demoteTarget) return;
                const userId = demoteTarget.user_id;
                const ok = await withBusy(userId, () =>
                  updateMemberRole(userId, { role: "reader", can_comment: false })
                );
                if (ok) setDemoteTarget(null);
              }}
            >
              {isBusy(demoteTarget?.user_id) ? <Spinner /> : null}
              {t("demoteConfirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* The owner gives the project away: confirmed like a removal. */}
      <ConfirmDeleteDialog icon={UserSwitchIcon}
        open={transferTarget !== null}
        onOpenChange={(open) => {
          if (!open) setTransferTarget(null);
        }}
        title={t("transferTitle", {
          name: transferTarget ? displayName(transferTarget) : "",
        })}
        description={
          <span className="flex flex-col gap-2">
            <span>{t("transferDescription")}</span>
            <span className="flex list-disc flex-col gap-1.5 pl-5 text-left" role="list">
              <span role="listitem" className="list-item">{t("transferBecomeMember")}</span>
              <span role="listitem" className="list-item">{t("transferRoutinesPaused")}</span>
              {/* Plans and subscriptions exist only with minddy Cloud's billing (MIN-1151). */}
              {billingAvailable && <span role="listitem" className="list-item">{t("transferPlanFollows")}</span>}
              <span role="listitem" className="list-item">{t(billingAvailable ? "transferPersonalStays" : "transferKeysStay")}</span>
            </span>
          </span>
        }
        confirmLabel={t("transferConfirm")}
        cancelLabel={tc("cancel")}
        isLoading={isBusy(transferTarget?.user_id)}
        closeOnConfirm={false}
        onConfirm={async () => {
          if (!transferTarget) return;
          const target = transferTarget;
          let paused = 0;
          const ok = await withBusy(target.user_id, async () => {
            paused = (await transferOwnership(target.user_id)).disabledRoutines;
          });
          if (!ok) return;
          setTransferTarget(null);
          toast.success(t("transferDone", { name: displayName(target) }), {
            description:
              paused > 0 ? t("transferRoutinesPausedCount", { count: paused }) : undefined,
          });
        }}
      />
    </>
  );
}
