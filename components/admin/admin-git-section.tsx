"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { SettingsGroup, SettingsRow } from "@/components/settings/settings-ui";
import { ReauthDialog, SaveError, useGuardedWrite } from "@/components/admin/admin-guarded-write";
import { Command, StateMark, variableRowId } from "@/components/admin/admin-instance-status";
import { useGitRelayDocsHref } from "@/components/git/git-availability";
import { ADMIN_SECTIONS, adminSectionAnchor } from "@/lib/admin-sections";
import type { MessageKey } from "@/lib/i18n-keys";
import { Unlink04Icon } from "@hugeicons/core-free-icons";

/**
 * Administration → Instance → Git (MIN-854): how this self-hosted instance
 * reaches GitHub and GitLab, and the switch of minddy's relay.
 *
 * Three ways, mirrored from `lib/server/forge-relay/status.ts`: the
 * administrator's own app (per forge, it wins for new connections), minddy's
 * relay (the default, which registers the instance on first connect), or
 * nothing. The relay switch writes `MINDDY_FORGE_RELAY` through the instance
 * variables, so it exists only where those can be overridden; elsewhere the
 * section says which line of the environment file does it.
 */

type AdminKey = MessageKey<"Admin">;

export interface GitChannelView {
  mode: "own" | "relay" | "off";
  ownApp: { github: boolean; gitlab: boolean };
  optedOut: boolean;
  relay: {
    pinned: boolean;
    state: "ready" | "pending" | "failed" | "incomplete" | "unreadable";
    instanceId: string | null;
    failure:
      | { reason: "blocked"; missing: string[] }
      | { reason: "unreachable" }
      | { reason: "refused"; status: number }
      | { reason: "storage" }
      | null;
    missing: string[];
  };
  reachability: "public" | "network" | "local";
}

const GIT_QUERY_KEY = ["admin", "git"] as const;

async function readGit(response: Response): Promise<GitChannelView> {
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return (await response.json()) as GitChannelView;
}

async function setRelay(on: boolean): Promise<void> {
  const response = await fetch("/api/admin/instance-variables", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ key: "MINDDY_FORGE_RELAY", value: on ? "1" : "0" }),
  });
  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as { code?: string; error?: string } | null;
    throw new SaveError(data?.code ?? null, data?.error ?? `HTTP ${response.status}`);
  }
}

/** Why the last registration failed, in words an administrator can act on. */
function failureKey(failure: NonNullable<GitChannelView["relay"]["failure"]>): AdminKey {
  if (failure.reason === "refused" && failure.status === 503) return "git.failure.notOffered";
  return `git.failure.${failure.reason}` as AdminKey;
}

/** How the instance reaches GitHub and GitLab, read by an administrator. */
export function useGitChannel(enabled = true) {
  return useQuery({
    queryKey: GIT_QUERY_KEY,
    queryFn: async () => readGit(await fetch("/api/admin/git", { cache: "no-store" })),
    staleTime: 30_000,
    enabled,
  });
}

/**
 * The switch of minddy's relay. Turning it off asks first when `confirmOff`
 * is set, since the accounts connected through the relay stop working.
 */
export function RelaySwitch({ id, git, confirmOff, label }: {
  id: string;
  git: GitChannelView;
  confirmOff: boolean;
  label?: string;
}) {
  const t = useTranslations("Admin");
  const tCommon = useTranslations("Common");
  const queryClient = useQueryClient();
  const { run, reauth, closeReauth } = useGuardedWrite();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const switchRelay = async (on: boolean) => {
    setBusy(true);
    await run(async () => {
      await setRelay(on);
      await queryClient.invalidateQueries({ queryKey: GIT_QUERY_KEY });
      // The variable list and the capabilities show the same change.
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
      await queryClient.invalidateQueries({ queryKey: ["admin-capabilities"] });
    }, on ? t("git.relayTurnedOn") : t("git.relayTurnedOff"));
    setBusy(false);
  };
  return (
    <>
      {busy ? <Spinner className="shrink-0" /> : null}
      <Switch
        id={id}
        aria-label={label}
        checked={!git.optedOut}
        disabled={busy || git.relay.pinned}
        onCheckedChange={(checked) => {
          if (checked || !confirmOff) void switchRelay(checked);
          else setAsking(true);
        }}
      />
      <ConfirmDeleteDialog icon={Unlink04Icon}
        open={asking}
        onOpenChange={setAsking}
        title={t("git.offTitle")}
        description={t("git.offDescription")}
        confirmLabel={t("git.offConfirm")}
        cancelLabel={tCommon("cancel")}
        onConfirm={() => switchRelay(false)}
      />
      <ReauthDialog request={reauth} onClose={closeReauth} />
    </>
  );
}

export function AdminGitSection({ overrides }: { overrides: boolean }) {
  const t = useTranslations("Admin");
  const queryClient = useQueryClient();
  const docsHref = useGitRelayDocsHref();
  const [registering, setRegistering] = useState(false);
  const query = useGitChannel();
  const git = query.data;

  const anchor = adminSectionAnchor(ADMIN_SECTIONS.instanceGit);
  if (query.isError) {
    return (
      <SettingsGroup id={anchor} title={t("git.title")}>
        <SettingsRow label={t("git.loadError")} orientation="vertical" />
      </SettingsGroup>
    );
  }
  if (!git) return <Skeleton className="h-40 rounded-xl" />;

  const relayOn = !git.optedOut;
  const register = async () => {
    setRegistering(true);
    try {
      const next = await readGit(await fetch("/api/admin/git", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "register" }),
      }));
      queryClient.setQueryData(GIT_QUERY_KEY, next);
    } catch {
      // The section reloads and shows the state it can read.
      await queryClient.invalidateQueries({ queryKey: GIT_QUERY_KEY });
    } finally {
      setRegistering(false);
    }
  };

  const channelLabel = (own: boolean) =>
    own ? t("git.modeOwn") : relayOn ? t("git.modeRelay") : t("git.modeOff");
  const usesRelay = relayOn && (!git.ownApp.github || !git.ownApp.gitlab);

  return (
    <>
      <SettingsGroup id={anchor} title={t("git.title")} help={t("git.help")}>
        <SettingsRow
          label="GitHub"
          control={git.ownApp.github || relayOn
            ? <span className="text-sm text-muted-foreground">{channelLabel(git.ownApp.github)}</span>
            : <StateMark tone="warn" label={t("git.modeOff")} />}
        />
        <SettingsRow
          label="GitLab"
          control={git.ownApp.gitlab || relayOn
            ? <span className="text-sm text-muted-foreground">{channelLabel(git.ownApp.gitlab)}</span>
            : <StateMark tone="warn" label={t("git.modeOff")} />}
        />
        <SettingsRow
          label={t("git.relay")}
          htmlFor="admin-git-relay"
          hint={t("git.relayHint")}
          orientation={overrides ? undefined : "vertical"}
          control={overrides ? <RelaySwitch id="admin-git-relay" git={git} confirmOff /> : undefined}
        >
          <div className="flex flex-col gap-2 text-xs text-muted-foreground">
            <p>{t("git.relaySends")}</p>
            <p>{t("git.relayKeeps")}</p>
            <a href={docsHref} target="_blank" rel="noopener noreferrer" className="self-start underline underline-offset-2 hover:text-foreground">
              {t("git.docsLink")}
            </a>
            {overrides ? null : (
              <>
                <p>{relayOn ? t("git.relayOffInFile") : t("git.relayOnInFile")}</p>
                <Command command={relayOn ? "MINDDY_FORGE_RELAY=0" : "MINDDY_FORGE_RELAY=1"} />
              </>
            )}
          </div>
        </SettingsRow>
        {usesRelay ? <RelayIdentityRow git={git} busy={registering} onRegister={register} /> : null}
        {usesRelay && git.reachability !== "public" ? (
          <SettingsRow
            label={t("git.privateTitle")}
            hint={t("git.privateHint")}
            orientation="vertical"
            control={<StateMark tone="warn" label={t("git.privateState")} />}
          />
        ) : null}
        <SettingsRow label={t("git.ownTitle")} hint={t("git.ownHint")} orientation="vertical">
          {overrides ? (
            // The forge variables live in the Variables tab (MIN-1185).
            <Link
              href={`/admin?tab=variables#${variableRowId("GITHUB_APP_ID")}`}
              className="self-start rounded text-xs text-foreground underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {t("git.ownLink")}
            </Link>
          ) : null}
        </SettingsRow>
      </SettingsGroup>
    </>
  );
}

function RelayIdentityRow({
  git,
  busy,
  onRegister,
}: {
  git: GitChannelView;
  busy: boolean;
  onRegister: () => void;
}) {
  const t = useTranslations("Admin");
  const tCommon = useTranslations("Common");
  const { relay } = git;
  const retry = relay.pinned ? null : (
    <Button type="button" variant="outline" size="sm" disabled={busy} onClick={onRegister} className="self-start">
      {busy ? <Spinner className="size-3.5" /> : null}
      {relay.state === "pending" ? t("git.registerNow") : tCommon("retry")}
    </Button>
  );

  if (relay.state === "ready") {
    return (
      <SettingsRow
        label={t("git.identity")}
        hint={relay.pinned ? t("git.identityPinned") : undefined}
        control={<StateMark tone="ok" label={t("git.identityReady")} />}
      />
    );
  }
  if (relay.state === "incomplete") {
    return (
      <SettingsRow label={t("git.identity")} orientation="vertical" control={<StateMark tone="bad" label={t("git.identityIncomplete")} />}>
        <p className="flex flex-wrap gap-2 text-xs text-muted-foreground">
          {t("health.missing")}
          {relay.missing.map((key) => <code key={key} className="font-mono text-foreground/80">{key}</code>)}
        </p>
      </SettingsRow>
    );
  }
  if (relay.state === "failed" && relay.failure) {
    return (
      <SettingsRow
        label={t("git.identity")}
        hint={t(failureKey(relay.failure))}
        orientation="vertical"
        control={<StateMark tone="bad" label={t("git.identityFailed")} />}
      >
        {retry}
      </SettingsRow>
    );
  }
  return (
    <SettingsRow
      label={t("git.identity")}
      hint={relay.state === "unreadable" ? t("git.identityUnreadable") : t("git.identityPending")}
      orientation="vertical"
      control={relay.state === "unreadable" ? <StateMark tone="bad" label={t("git.identityFailed")} /> : null}
    >
      {retry}
    </SettingsRow>
  );
}
