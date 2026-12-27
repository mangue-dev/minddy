"use client";

import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { Alert02Icon, ArrowDown01Icon, CancelCircleIcon, Refresh01Icon, Download01Icon, RefreshIcon } from "@hugeicons/core-free-icons";
import { useCallback, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { CopyStateIcon } from "@/components/ui/copy-state-icon";
import { MetaList } from "@/components/ui/meta-list";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { InstanceMeasuresGroup } from "@/components/admin/admin-instance-measures";
import { ReauthDialog, SaveError, useGuardedWrite, type ErrorKeys } from "@/components/admin/admin-guarded-write";
import { SettingsGroup, SettingsRow } from "@/components/settings/settings-ui";
import type { CapabilityId, CapabilityStatus } from "@/lib/capabilities";
import { CAPABILITY_DOCUMENTATION } from "@/lib/capability-availability";
import { documentationHref } from "@/lib/documentation-core.mjs";
import { getDesktopBridge } from "@/lib/desktop/bridge";
import { LOCAL_INSTANCE_ORIGIN } from "@/lib/desktop/local-account";
import type { MessageKey } from "@/lib/i18n-keys";
import {
  ARCHIVE_LATE_MS,
  INSTANCE_AGENT_COMMAND,
  INSTANCE_OPERATION_COMMANDS,
  instanceServiceCondition,
  LOW_SHARE,
  operationInFlight,
  releaseNotesUrl,
  type InstanceAlertsView,
  type InstanceJobView,
  type InstanceOperation,
  type InstanceOperationView,
  type InstanceStatusView,
  type InstanceUpdateView,
} from "@/lib/instance-ops";
import { ADMIN_SECTION_PARAM, ADMIN_SECTIONS, adminSectionAnchor } from "@/lib/admin-sections";
import { CAPABILITY_VARIABLE_THEMES, instanceFeatureOrder, variableThemeAnchor } from "@/lib/admin-tabs";
import { useAdminCapabilities } from "@/lib/use-admin-capabilities";
import { useCopyFeedback } from "@/lib/use-copy-feedback";
import { useLiveNow, useTimeAgo } from "@/lib/use-live-now";
import { SCHEDULER_SILENT_MS } from "@/lib/scheduled-jobs";
import { cn } from "@/lib/utils";

/**
 * `/admin` → “Instance” (MIN-1146): whether the instance is well, and the
 * operations an administrator runs from here: back up, restart, check.
 *
 * A self-hosted server answers through its host agent (`minddyctl agent`),
 * the desktop app's local instance through its bridge (restart only), and
 * minddy Cloud shows its features alone. Without an agent each section shows
 * the command to run on the server instead of its button.
 *
 * Updates (MIN-853) go one published release at a time: the agent names the
 * next one, and `minddyctl update` backs up, updates and checks it, going
 * back to the previous release by itself when the new one does not answer.
 */

type AdminKey = MessageKey<"Admin">;

export const INSTANCE_STATUS_QUERY_KEY = ["admin", "instance-status"] as const;

const OPERATION_ERRORS: ErrorKeys = {
  busy: "health.errors.busy",
  agent_unavailable: "health.errors.agent_unavailable",
  cloud: "health.errors.cloud",
  unavailable: "health.errors.unavailable",
  unknown_operation: "health.errors.unknown_operation",
  up_to_date: "health.errors.up_to_date",
};

/** The desktop app shows its own local instance: restart goes through its bridge. */
function localDesktopBridge() {
  const bridge = getDesktopBridge();
  if (typeof bridge?.restartLocalInstance !== "function") return null;
  return window.location.origin === LOCAL_INSTANCE_ORIGIN ? bridge : null;
}

const noSubscription = () => () => {};
const isLocalDesktop = () => localDesktopBridge() !== null;
const notLocalOnServer = () => false;

async function postOperation(operation: InstanceOperation, via?: "desktop"): Promise<void> {
  const res = await fetch("/api/admin/instance/operations", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(via ? { operation, via } : { operation }),
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as { code?: string; error?: string } | null;
    throw new SaveError(data?.code ?? null, data?.error ?? `HTTP ${res.status}`);
  }
}

export interface InstanceOperations {
  status: InstanceStatusView | null;
  failed: boolean;
  /** Whether this page can run the operation now (and not only show its command). */
  canRun: (operation: InstanceOperation) => boolean;
  /** Whether the operation can run here at all, busy or not. */
  supports: (operation: InstanceOperation) => boolean;
  run: (operation: InstanceOperation) => Promise<boolean>;
  inFlight: InstanceOperationView | null;
  /** The last read worked but the next ones fail: the instance restarts, or is down. */
  unreachable: boolean;
  local: boolean;
  reauth: ReturnType<typeof useGuardedWrite>["reauth"];
  closeReauth: () => void;
}

/** The instance's state, polled faster while an operation is under way. */
export function useInstanceOperations(): InstanceOperations {
  const t = useTranslations("Admin");
  const queryClient = useQueryClient();
  const { run: guarded, reauth, closeReauth } = useGuardedWrite(OPERATION_ERRORS);
  const statusQuery = useQuery({
    queryKey: INSTANCE_STATUS_QUERY_KEY,
    queryFn: async (): Promise<InstanceStatusView> => {
      const res = await fetch("/api/admin/instance/status", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as InstanceStatusView;
    },
    staleTime: 15_000,
    refetchInterval: (query) => {
      const data = query.state.data;
      return data && (operationInFlight(data) || data.update?.state === "running") ? 3_000 : 60_000;
    },
  });
  const status = statusQuery.data ?? null;
  const inFlight = status ? operationInFlight(status) : null;
  const local = useSyncExternalStore(noSubscription, isLocalDesktop, notLocalOnServer);

  const supports = useCallback((operation: InstanceOperation) => {
    if (!status || status.transport === "cloud") return false;
    if (local) return operation === "restart";
    return status.canOperate;
  }, [local, status]);
  const updating = status?.update?.state === "running";
  const canRun = useCallback(
    (operation: InstanceOperation) => supports(operation) && !inFlight && !updating,
    [inFlight, supports, updating],
  );

  const run = useCallback(async (operation: InstanceOperation) => {
    const success: Record<InstanceOperation, AdminKey> = {
      backup: "health.backupStarted",
      restart: "health.restartStarted",
      doctor: "health.checkStarted",
      update: "health.updateStarted",
    };
    return guarded(async () => {
      const bridge = localDesktopBridge();
      if (bridge?.restartLocalInstance && operation === "restart") {
        await postOperation(operation, "desktop");
        // The app restarts the instance, then reloads this window.
        if (!(await bridge.restartLocalInstance())) throw new SaveError(null, t("instance.restartFailed"));
        return;
      }
      await postOperation(operation);
      await queryClient.invalidateQueries({ queryKey: INSTANCE_STATUS_QUERY_KEY });
    }, t(success[operation]));
  }, [guarded, queryClient, t]);

  return {
    status,
    failed: statusQuery.isError && !status,
    unreachable: statusQuery.isError && status !== null,
    canRun,
    supports,
    run,
    inFlight,
    local,
    reauth,
    closeReauth,
  };
}

/** A command to run on the server, with a copy button. */
export function Command({ command }: { command: string }) {
  const tCommon = useTranslations("Common");
  const t = useTranslations("Admin");
  const copy = useCopyFeedback();
  return (
    <div className="flex items-center gap-2">
      <code className="min-w-0 flex-1 overflow-x-auto rounded-md border border-border bg-muted px-3 py-2 font-mono text-xs whitespace-nowrap select-text">
        {command}
      </code>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={t("health.copyCommand")}
        onClick={async () => {
          if (!(await copy.copy(command))) toast.error(tCommon("copyFailed"));
        }}
      >
        <CopyStateIcon copied={copy.copied} checkClassName="text-success" />
      </Button>
    </div>
  );
}

/**
 * A state put in words. A problem also gets a shape, never color alone; the
 * normal state stays plain text.
 */
export function StateMark({ tone, label }: { tone: "ok" | "warn" | "bad"; label: string }) {
  if (tone === "ok") return <span className="shrink-0 text-xs text-muted-foreground">{label}</span>;
  return (
    <span className={cn(
      "inline-flex shrink-0 items-center gap-1 text-xs",
      tone === "warn" && "text-warning-strong",
      tone === "bad" && "text-destructive",
    )}>
      <HugeiconsIcon icon={tone === "warn" ? Alert02Icon : CancelCircleIcon} className="size-3.5" />
      {label}
    </span>
  );
}

function useRelative() {
  const timeAgo = useTimeAgo();
  return useCallback((iso: string | null) => (iso ? timeAgo(iso) ?? "" : ""), [timeAgo]);
}

function useBytes() {
  const format = useFormatter();
  return useCallback((bytes: number) => {
    const gigabytes = bytes / 1e9;
    return gigabytes >= 1
      ? format.number(gigabytes, { style: "unit", unit: "gigabyte", maximumFractionDigits: 1 })
      : format.number(bytes / 1e6, { style: "unit", unit: "megabyte", maximumFractionDigits: 0 });
  }, [format]);
}

export function AdminInstanceStatus({ ops }: { ops: InstanceOperations }) {
  const t = useTranslations("Admin");
  const { status, failed } = ops;

  if (failed) {
    return (
      <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive-surface p-4 text-sm text-destructive">
        {t("health.loadError")}
      </div>
    );
  }
  if (!status) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-48 rounded-xl" />
        <Skeleton className="h-28 rounded-xl" />
      </div>
    );
  }
  const cloud = status.transport === "cloud";
  return (
    <>
      <HealthGroup status={status} local={ops.local} />
      {status.alerts ? <AlertsGroup alerts={status.alerts} hasAgent={status.transport !== "none"} /> : null}
      <InstanceMeasuresGroup />
      {cloud ? null : <UpdatesGroup status={status} ops={ops} />}
      <ServicesGroup />
      {/* The Cloud's server reports its backups; nothing there runs from here. */}
      {cloud && !status.backup ? null : <BackupsGroup status={status} ops={ops} />}
      <JobsGroup status={status} local={ops.local} />
      {cloud ? null : (
        <>
          <MaintenanceGroup status={status} ops={ops} />
          <ActivityGroup operations={status.operations} />
        </>
      )}
      <ReauthDialog request={ops.reauth} onClose={ops.closeReauth} errorKeys={OPERATION_ERRORS} description={t("health.reauthDescription")} />
    </>
  );
}

function HealthGroup({ status, local }: { status: InstanceStatusView; local: boolean }) {
  const t = useTranslations("Admin");
  const relative = useRelative();
  const bytes = useBytes();
  const hasState = status.generatedAt !== null;
  const problems = status.services.filter((service) => instanceServiceCondition(service) !== "running");
  const diskLow = status.disk?.totalBytes ? status.disk.availableBytes / status.disk.totalBytes < LOW_SHARE : false;
  const memoryLow = status.memory ? status.memory.availableBytes / status.memory.totalBytes < LOW_SHARE : false;
  const noAgent = status.transport === "none" && !local;
  // The desktop app's local instance has no agent: its health is its features.
  if (!hasState && !noAgent) return null;

  return (
    <SettingsGroup
      id={adminSectionAnchor(ADMIN_SECTIONS.instanceHealth)}
      title={t("health.title")}
      action={hasState ? (
        <span className="text-xs text-muted-foreground">{t("health.updated", { time: relative(status.generatedAt) })}</span>
      ) : null}
    >
      {status.transport === "agent-stale" ? (
        <SettingsRow label={t("health.agentStaleTitle")} hint={t("health.agentStale", { time: relative(status.generatedAt) })} orientation="vertical">
          <Command command="sudo systemctl status minddy-agent.timer" />
        </SettingsRow>
      ) : null}
      {noAgent ? (
        <SettingsRow label={t("health.noAgentTitle")} hint={t("health.noAgent")} orientation="vertical">
          <Command command={INSTANCE_AGENT_COMMAND} />
        </SettingsRow>
      ) : null}
      {/* Elsewhere the version is under Updates, which the Cloud does not have. */}
      {status.transport === "cloud" && BUNDLE_RELEASE ? (
        <SettingsRow label={t("health.version")} control={<span className="font-mono text-sm">{BUNDLE_RELEASE}</span>} />
      ) : null}
      {status.services.length > 0 ? (
        <SettingsRow
          label={t("health.services")}
          control={problems.length === 0
            ? <StateMark tone="ok" label={t("health.servicesRunning", { count: status.services.length })} />
            : <StateMark tone="bad" label={t("health.servicesProblems", { count: problems.length })} />}
        >
          {problems.length > 0 ? (
            <ul className="flex flex-col gap-1 text-xs">
              {problems.map((service) => {
                const condition = instanceServiceCondition(service);
                return (
                  <li key={service.name} className="flex items-center justify-between gap-3">
                    <code className="font-mono text-foreground/80">{service.name}</code>
                    <StateMark tone={condition === "starting" || condition === "restarting" ? "warn" : "bad"} label={t(`health.service.${condition}`)} />
                  </li>
                );
              })}
            </ul>
          ) : null}
        </SettingsRow>
      ) : null}
      {status.disk ? (
        <SettingsRow
          label={t("health.disk")}
          hint={diskLow ? t("health.diskLow") : undefined}
          control={
            <span className={cn("text-sm", diskLow && "text-warning-strong")}>
              {status.disk.totalBytes
                ? t("health.diskValue", { free: bytes(status.disk.availableBytes), total: bytes(status.disk.totalBytes) })
                : t("health.diskValueFree", { free: bytes(status.disk.availableBytes) })}
            </span>
          }
        />
      ) : null}
      {status.memory ? (
        <SettingsRow
          label={t("health.memory")}
          hint={memoryLow ? t("health.memoryLow") : undefined}
          control={
            <span className={cn("text-sm", memoryLow && "text-warning-strong")}>
              {t("health.memoryValue", { free: bytes(status.memory.availableBytes), total: bytes(status.memory.totalBytes) })}
            </span>
          }
        />
      ) : null}
      {status.cpu ? (
        <SettingsRow
          label={t("health.cpu")}
          control={
            <span className="text-sm">
              {t("health.cpuValue", { used: status.cpu.usedPercent / 100, cores: status.cpu.cores })}
            </span>
          }
        />
      ) : null}
    </SettingsGroup>
  );
}

/**
 * The one switch of the alerts about this server (MIN-1294), for every
 * administrator. Without a host agent only the scheduler can be watched.
 */
function AlertsGroup({ alerts, hasAgent }: { alerts: InstanceAlertsView; hasAgent: boolean }) {
  const t = useTranslations("Admin");
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState(false);
  const channel = alerts.email ? "email" : "inbox";

  const save = async (enabled: boolean) => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/instance/alerts", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const next = (await res.json()) as InstanceAlertsView;
      queryClient.setQueryData<InstanceStatusView>(INSTANCE_STATUS_QUERY_KEY, (current) =>
        current ? { ...current, alerts: next } : current);
    } catch {
      toast.error(t("alerts.saveError"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <SettingsGroup id={adminSectionAnchor(ADMIN_SECTIONS.instanceAlerts)} title={t("alerts.title")}>
      <SettingsRow
        htmlFor="instance-alerts"
        label={t("alerts.label")}
        hint={hasAgent ? t("alerts.hint", { channel }) : t("alerts.hintNoAgent", { channel })}
        control={
          <Switch
            id="instance-alerts"
            checked={alerts.enabled}
            disabled={saving}
            onCheckedChange={(enabled) => void save(enabled)}
          />
        }
      />
    </SettingsGroup>
  );
}

/** The release this page was built from, for a server whose agent reports none. */
const BUNDLE_RELEASE = process.env.NEXT_PUBLIC_APP_VERSION ?? "";

/**
 * The installed release, the next one with its notes and the button that
 * installs it, the progress of an update under way and the result of the
 * last one. The desktop app's local instance updates with the app.
 */
function UpdatesGroup({ status, ops }: { status: InstanceStatusView; ops: InstanceOperations }) {
  const t = useTranslations("Admin");
  const update = status.update;
  const running = update?.state === "running" || ops.inFlight?.operation === "update";
  const installed = status.release ?? (BUNDLE_RELEASE || null);

  if (ops.local) return <LocalUpdatesGroup image={status.image ?? null} />;
  return (
    <SettingsGroup id={adminSectionAnchor(ADMIN_SECTIONS.instanceUpdates)} title={t("health.updates")}>
      {installed ? (
        <SettingsRow
          label={t("health.version")}
          control={
            <div className="flex items-center gap-3">
              {!running && !status.nextRelease && status.latestRelease ? <StateMark tone="ok" label={t("health.upToDate")} /> : null}
              <span className="font-mono text-sm">{installed}</span>
            </div>
          }
        />
      ) : null}
      {running ? (
        <UpdateProgress
          release={update?.state === "running" ? update.to : status.nextRelease}
          step={update?.state === "running" ? update.step : null}
          unreachable={ops.unreachable}
        />
      ) : status.nextRelease ? (
        <SettingsRow
          label={t("health.updateAvailable")}
          hint={status.latestRelease && status.latestRelease !== status.nextRelease
            ? t("health.updateOneAtATime", { latest: status.latestRelease })
            : undefined}
          control={
            <div className="flex items-center gap-3">
              <a
                href={releaseNotesUrl(status.nextRelease)}
                target="_blank"
                rel="noreferrer"
                className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                {t("health.releaseNotes")}
              </a>
              <UpdateButton ops={ops} from={installed ?? ""} to={status.nextRelease} />
            </div>
          }
        />
      ) : null}
      {!running && update ? <LastUpdate update={update} /> : null}
      {ops.supports("update") ? null : (
        <SettingsRow label={t("health.updateOnServer")} orientation="vertical">
          <CommandFallback ops={ops} operation="update" />
        </SettingsRow>
      )}
    </SettingsGroup>
  );
}

/**
 * The step under way. While the application restarts, this page's reads
 * fail: it says so and keeps asking until the new release answers.
 */
function UpdateProgress({ release, step, unreachable }: {
  release: string | null;
  step: InstanceUpdateView["step"];
  unreachable: boolean;
}) {
  const t = useTranslations("Admin");
  let hint: string;
  if (unreachable) hint = t("health.updateRestarting");
  else if (step) hint = t(`health.updateStep.${step}`);
  else hint = t("health.updateWaiting");
  return (
    <SettingsRow
      label={release ? t("health.updateRunning", { release }) : t("health.updateRunningUnknown")}
      hint={hint}
      control={<Spinner />}
    />
  );
}

function LastUpdate({ update }: { update: InstanceUpdateView }) {
  const t = useTranslations("Admin");
  const relative = useRelative();
  const time = relative(update.finishedAt);
  if (update.state === "succeeded") {
    return (
      <SettingsRow
        label={t("health.updateLast")}
        control={<StateMark tone="ok" label={t("health.updateSucceeded", { from: update.from, to: update.to, time })} />}
      />
    );
  }
  return (
    <SettingsRow
      label={t("health.updateLast")}
      hint={update.state === "rolled-back"
        ? t("health.updateRolledBackHint", { from: update.from })
        : update.step === "rollback"
          ? t("health.updateRollbackFailedHint")
          : t("health.updateFailedHint", { from: update.from })}
      control={<StateMark tone="bad" label={t("health.updateFailed", { to: update.to, time })} />}
    >
      {update.error ? <p className="font-mono text-xs text-muted-foreground select-text">{update.error}</p> : null}
    </SettingsRow>
  );
}

/**
 * Update, behind a confirmation that says what happens: a backup first, a
 * few minutes without minddy, and the way back. The server then asks for a
 * recent second factor.
 */
export function UpdateButton({ ops, from, to }: { ops: InstanceOperations; from: string; to: string }) {
  const t = useTranslations("Admin");
  const tCommon = useTranslations("Common");
  const [confirming, setConfirming] = useState(false);
  return (
    <>
      <OperationControl ops={ops} operation="update" label={t("health.updateButton")} onRun={() => setConfirming(true)} />
      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader icon={Download01Icon}>
            <AlertDialogTitle>{t("health.updateConfirmTitle", { to })}</AlertDialogTitle>
            <AlertDialogDescription>
              {from ? t("health.updateConfirmDescription", { from, to }) : t("health.updateConfirmDescriptionUnknown", { to })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{tCommon("cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={() => void ops.run("update")}>
              {t("health.updateButton")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

/** The desktop app's local instance runs the app's own release. */
/** The local instance's release, and the image it really runs, so a test can say what it ran on (MIN-1160). */
function LocalUpdatesGroup({ image }: { image: InstanceStatusView["image"] }) {
  const t = useTranslations("Admin");
  const tAccount = useTranslations("Account");
  const bridge = getDesktopBridge();
  const [checking, setChecking] = useState(false);
  if (!bridge) return null;
  const check = bridge.checkForUpdates;
  return (
    <SettingsGroup id={adminSectionAnchor(ADMIN_SECTIONS.instanceUpdates)} title={t("health.updates")}>
      <SettingsRow
        label={t("health.version")}
        hint={t("health.updateLocal")}
        control={
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm">{BUNDLE_RELEASE || bridge.version}</span>
            {check ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={checking}
                onClick={async () => {
                  setChecking(true);
                  try {
                    await check();
                  } finally {
                    setChecking(false);
                  }
                }}
              >
                {tAccount(checking ? "desktopUpdateChecking" : "desktopUpdateCheck")}
              </Button>
            ) : null}
          </div>
        }
      />
      {image ? (
        <SettingsRow
          label={t("health.serverImage")}
          orientation="vertical"
          control={
            <div className="flex min-w-0 flex-col gap-0.5 font-mono text-xs">
              <span className="break-all">{image.reference}</span>
              {image.id ? <span className="break-all text-muted-foreground">{image.id}</span> : null}
            </div>
          }
        />
      ) : null}
    </SettingsGroup>
  );
}

/**
 * Where a service is set up (MIN-1185): the instance AI in the AI tab, push
 * notifications in their section of this tab, a service with variables in
 * its group of the Variables tab, anything else in the manual.
 */
export function useServicePlace(): (id: CapabilityId) => { href: string; internal: boolean } {
  const { cloud } = useAdminCapabilities();
  const locale = useLocale();
  return useCallback((id) => {
    if (!cloud) {
      if (id === "instanceAi") {
        return { href: `/admin?tab=ai&${ADMIN_SECTION_PARAM}=${ADMIN_SECTIONS.aiProviders}`, internal: true };
      }
      if (id === "webPush") {
        return { href: `/admin?tab=instance&${ADMIN_SECTION_PARAM}=${ADMIN_SECTIONS.instancePush}`, internal: true };
      }
      const theme = CAPABILITY_VARIABLE_THEMES[id];
      if (theme) return { href: `/admin?tab=variables#${variableThemeAnchor(theme)}`, internal: true };
    }
    const docs = CAPABILITY_DOCUMENTATION[id];
    return {
      href: documentationHref(docs.id, locale, { edition: cloud ? "cloud" : "self-hosted", section: docs.section }),
      internal: false,
    };
  }, [cloud, locale]);
}

/** A link to where a service is set up. */
export function ServiceLink({ id, children }: { id: CapabilityId; children: ReactNode }) {
  const place = useServicePlace()(id);
  const className = "rounded text-xs text-foreground underline underline-offset-2 outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring";
  return place.internal ? (
    <Link href={place.href} className={className}>{children}</Link>
  ) : (
    <a href={place.href} target="_blank" rel="noopener noreferrer" className={className}>{children}</a>
  );
}

/**
 * The services of the instance (MIN-1185), as a summary: each one that needs
 * attention on its own row, with what is missing and a link to where it is
 * set up, then the ones that work, then the ones that are off, each linked
 * to where it is turned on.
 */
function ServicesGroup() {
  const t = useTranslations("Admin");
  const { statuses, cloud } = useAdminCapabilities();
  const ordered = useMemo(
    () => instanceFeatureOrder(cloud)
      .map((id) => statuses?.[id]).filter((entry): entry is CapabilityStatus => !!entry),
    [statuses, cloud],
  );
  if (!statuses) return <Skeleton className="h-28 rounded-xl" />;
  const incomplete = ordered.filter((entry) => entry.state === "incomplete");
  const working = ordered.filter((entry) => entry.configured);
  const off = ordered.filter((entry) => entry.state === "disabled");
  const name = (entry: CapabilityStatus) => t(`health.capabilities.${entry.id}`);

  return (
    <SettingsGroup title={t("health.features")} help={t("health.featuresHelp")}>
      {incomplete.map((entry) => (
        <SettingsRow
          key={entry.id}
          label={name(entry)}
          hint={entry.missing.length > 0
            ? t("health.missingList", { keys: entry.missing.join(", ") })
            : entry.diagnostic}
          control={
            <span className="flex shrink-0 items-center gap-3">
              <StateMark tone="warn" label={t("health.featureState.incomplete")} />
              <ServiceLink id={entry.id}>{t("health.featureFix")}</ServiceLink>
            </span>
          }
        />
      ))}
      {working.length > 0 ? (
        <SettingsRow
          label={t("health.featuresWorking")}
          hint={working.map(name).join(", ")}
          orientation="vertical"
        />
      ) : null}
      {off.length > 0 ? (
        <SettingsRow label={t("health.featuresOffList")} orientation="vertical">
          <ul className="flex flex-wrap gap-x-4 gap-y-1.5">
            {off.map((entry) => (
              <li key={entry.id}>
                <ServiceLink id={entry.id}>{name(entry)}</ServiceLink>
              </li>
            ))}
          </ul>
        </SettingsRow>
      ) : null}
    </SettingsGroup>
  );
}

/** The row of an instance variable, which a missing variable links to. */
export function variableRowId(key: string): string {
  return `instance-variable-${key}`;
}

/** The button of an operation, or the command to run without one. */
function OperationControl({
  ops,
  operation,
  label,
  onRun,
}: {
  ops: InstanceOperations;
  operation: InstanceOperation;
  label: string;
  onRun?: () => void;
}) {
  const running = ops.inFlight?.operation === operation;
  if (!ops.supports(operation)) return null;
  return (
    <Button size="sm" variant="outline" disabled={!ops.canRun(operation)} onClick={() => (onRun ? onRun() : void ops.run(operation))}>
      {running ? <Spinner /> : null}
      {label}
    </Button>
  );
}

function CommandFallback({ ops, operation }: { ops: InstanceOperations; operation: InstanceOperation }) {
  const t = useTranslations("Admin");
  if (ops.supports(operation)) return null;
  if (ops.local) return <p className="text-xs text-muted-foreground">{t("health.notOnLocal")}</p>;
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs text-muted-foreground">{t("health.onServer")}</span>
      <Command command={INSTANCE_OPERATION_COMMANDS[operation]} />
    </div>
  );
}

function BackupsGroup({ status, ops }: { status: InstanceStatusView; ops: InstanceOperations }) {
  const t = useTranslations("Admin");
  const relative = useRelative();
  const bytes = useBytes();
  const now = useLiveNow();
  const { backup, verify, archive } = status;
  const archiveLate = archive?.pendingSince ? now.getTime() - Date.parse(archive.pendingSince) > ARCHIVE_LATE_MS : false;
  let summary: ReactNode = <span className="text-sm text-muted-foreground">{t("health.backupNone")}</span>;
  if (backup?.ok) {
    summary = <MetaList className="text-sm" items={[relative(backup.finishedAt), backup.bytes !== null ? bytes(backup.bytes) : null]} />;
  } else if (backup) {
    summary = <StateMark tone="bad" label={t("health.backupFailed", { time: relative(backup.finishedAt) })} />;
  }
  return (
    <SettingsGroup id={adminSectionAnchor(ADMIN_SECTIONS.instanceBackups)} title={t("health.backups")}>
      <SettingsRow
        label={t("health.backupLast")}
        hint={backup?.ok && backup.scope === "configuration" ? t("health.backupConfigOnly") : undefined}
        control={
          <div className="flex items-center gap-3">
            {status.generatedAt ? summary : null}
            <OperationControl ops={ops} operation="backup" label={t("health.backupNow")} />
          </div>
        }
      >
        {backup && !backup.ok && backup.error ? (
          <p className="font-mono text-xs text-muted-foreground select-text">{backup.error}</p>
        ) : null}
        {backup?.ok && backup.warnings.length > 0 ? (
          <ul className="flex flex-col gap-0.5 text-xs text-warning-strong">
            {backup.warnings.map((warning) => <li key={warning}>{warning}</li>)}
          </ul>
        ) : null}
        {status.transport === "cloud" ? null : <CommandFallback ops={ops} operation="backup" />}
      </SettingsRow>
      {archive ? (
        <SettingsRow
          label={t("health.archive")}
          hint={archiveLate ? t("health.archiveLateHint", { time: relative(archive.pendingSince) }) : undefined}
          control={archiveLate
            ? <StateMark tone="bad" label={t("health.archiveLate")} />
            : <StateMark tone="ok" label={archive.lastSentAt ? t("health.archiveSent", { time: relative(archive.lastSentAt) }) : t("health.archiveNone")} />}
        />
      ) : null}
      {verify ? (
        <SettingsRow
          label={t("health.verifyLast")}
          control={verify.ok
            ? <StateMark tone="ok" label={t("health.verifyPassed", { time: relative(verify.finishedAt) })} />
            : <StateMark tone="bad" label={t("health.verifyFailed", { time: relative(verify.finishedAt) })} />}
        >
          {!verify.ok && verify.error ? <p className="font-mono text-xs text-muted-foreground select-text">{verify.error}</p> : null}
        </SettingsRow>
      ) : null}
    </SettingsGroup>
  );
}

function jobFailed(job: InstanceJobView): boolean {
  return job.lastRunAt !== null && job.ok === false;
}

/**
 * The scheduled jobs (MIN-865), from the runs the scheduler reported to the
 * app: last run, next run and last failure of each. When nothing reported for
 * a while, no scheduler runs, and the row says how to find out why.
 */
function JobsGroup({ status, local }: { status: InstanceStatusView; local: boolean }) {
  const t = useTranslations("Admin");
  const relative = useRelative();
  const format = useFormatter();
  const now = useLiveNow();
  const [open, setOpen] = useState(false);
  const jobs = status.jobs;
  if (!jobs) return null;
  const failed = jobs.filter(jobFailed);
  const reportedAt = status.schedulerReportedAt;
  const silent = reportedAt === null || now.getTime() - Date.parse(reportedAt) > SCHEDULER_SILENT_MS;
  const sorted = [...jobs].sort((a, b) => Number(jobFailed(b)) - Number(jobFailed(a)));

  return (
    <SettingsGroup id={adminSectionAnchor(ADMIN_SECTIONS.instanceJobs)} title={t("health.jobs")}>
      {silent ? (
        <SettingsRow
          label={reportedAt ? t("health.jobsSilent") : t("health.jobsNone")}
          hint={reportedAt
            ? t(local ? "health.jobsSilentLocal" : "health.jobsSilentServer", { time: relative(reportedAt) })
            : t(local ? "health.jobsNoneLocal" : "health.jobsNoneHint")}
          orientation="vertical"
        >
          {local ? null : <Command command={status.transport === "cloud" ? "docker compose logs scheduler" : "sudo minddyctl logs scheduler"} />}
        </SettingsRow>
      ) : null}
      {reportedAt ? (
        <SettingsRow
          label={t("health.jobsLast")}
          control={failed.length > 0
            ? <StateMark tone="bad" label={t("health.jobsFailed", { count: failed.length })} />
            : <StateMark tone="ok" label={t("health.jobsOk")} />}
        >
          <Collapsible open={open} onOpenChange={setOpen}>
            <CollapsibleTrigger className="flex items-center gap-1 rounded text-xs font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
              {t("health.jobsShow", { count: jobs.length })}
              <HugeiconsIcon icon={ArrowDown01Icon} className={cn("size-3.5 transition-transform", open && "rotate-180")} />
            </CollapsibleTrigger>
            <CollapsibleContent>
              <ul className="mt-2 flex flex-col gap-2 text-xs">
                {sorted.map((job) => (
                  <li key={job.path} className="flex flex-col gap-0.5">
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5">
                      <code className="font-mono text-foreground/80">{job.path.replace(/^\/api\/cron\//, "")}</code>
                      <span className="flex items-center gap-3 text-muted-foreground">
                        {job.lastRunAt ? relative(job.lastRunAt) : t("health.jobNeverRan")}
                        {job.lastRunAt ? (
                          job.ok
                            ? <StateMark tone="ok" label={t("health.jobOk")} />
                            : <StateMark tone="bad" label={job.status !== null ? t("health.jobError", { status: job.status }) : t("health.jobNoAnswer")} />
                        ) : null}
                      </span>
                    </div>
                    <span className="flex flex-wrap gap-x-3 text-muted-foreground">
                      {/* `relative` reads a future instant as now: the next run is ahead. */}
                      {job.nextRunAt ? <span>{t("health.jobNext", { time: format.relativeTime(new Date(job.nextRunAt), now) })}</span> : null}
                      {job.ok && job.lastFailureAt ? <span>{t("health.jobLastFailure", { time: relative(job.lastFailureAt) })}</span> : null}
                    </span>
                    {job.ok === false && job.error ? (
                      <p className="font-mono text-muted-foreground select-text">{job.error}</p>
                    ) : null}
                  </li>
                ))}
              </ul>
            </CollapsibleContent>
          </Collapsible>
        </SettingsRow>
      ) : null}
    </SettingsGroup>
  );
}

/**
 * Restart, behind a confirmation: the instance stops answering for a moment.
 * The server then asks for a recent second factor (`useGuardedWrite`).
 */
export function RestartButton({ ops }: { ops: InstanceOperations }) {
  const t = useTranslations("Admin");
  const tCommon = useTranslations("Common");
  const [confirming, setConfirming] = useState(false);
  return (
    <>
      <OperationControl ops={ops} operation="restart" label={t("health.restartButton")} onRun={() => setConfirming(true)} />
      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader icon={RefreshIcon}>
            <AlertDialogTitle>{t("health.restartConfirmTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t("health.restartConfirmDescription")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{tCommon("cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={() => void ops.run("restart")}>
              <HugeiconsIcon icon={Refresh01Icon} className="size-3.5" />
              {t("health.restartButton")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

/** What restarts the instance from here: the button, or the command to run. */
export function RestartFallback({ ops }: { ops: InstanceOperations }) {
  return <CommandFallback ops={ops} operation="restart" />;
}

function MaintenanceGroup({ status, ops }: { status: InstanceStatusView; ops: InstanceOperations }) {
  const t = useTranslations("Admin");
  const relative = useRelative();
  const doctor = status.doctor;
  const failedChecks = doctor?.checks.filter((check) => check.state === "fail") ?? [];
  const warnedChecks = doctor?.checks.filter((check) => check.state === "warn") ?? [];
  const findings = [...failedChecks, ...warnedChecks];

  return (
    <SettingsGroup id={adminSectionAnchor(ADMIN_SECTIONS.instanceMaintenance)} title={t("health.maintenance")}>
      <SettingsRow label={t("health.restart")} hint={t("health.restartHint")} control={<RestartButton ops={ops} />}>
        <CommandFallback ops={ops} operation="restart" />
      </SettingsRow>
      <SettingsRow
        label={t("health.check")}
        hint={t("health.checkHint")}
        control={<OperationControl ops={ops} operation="doctor" label={t("health.checkButton")} />}
      >
        {doctor ? (
          <div className="flex flex-col gap-1.5 text-xs">
            <MetaList
              className="text-muted-foreground"
              items={[
                findings.length === 0
                  ? t("health.checkClean")
                  : t("health.checkSummary", { failed: failedChecks.length, warned: warnedChecks.length }),
                relative(doctor.finishedAt),
              ]}
            />
            {findings.length > 0 ? (
              <ul className="flex flex-col gap-1">
                {findings.map((check) => (
                  <li key={`${check.name}-${check.detail}`} className="flex flex-col gap-0.5 rounded-lg border border-border px-2.5 py-1.5">
                    <StateMark tone={check.state === "fail" ? "bad" : "warn"} label={check.name} />
                    <span className="text-muted-foreground select-text">{check.detail}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
        <CommandFallback ops={ops} operation="doctor" />
      </SettingsRow>
    </SettingsGroup>
  );
}

const OPERATION_TONES: Record<InstanceOperationView["state"], "ok" | "warn" | "bad" | null> = {
  pending: null,
  sent: null,
  running: null,
  succeeded: "ok",
  failed: "bad",
  refused: "bad",
};

function ActivityGroup({ operations }: { operations: InstanceOperationView[] }) {
  const t = useTranslations("Admin");
  const relative = useRelative();
  if (operations.length === 0) return null;
  return (
    <SettingsGroup title={t("health.activity")} variant="block">
      <ul className="flex flex-col divide-y divide-border px-4">
        {operations.slice(0, 8).map((entry) => {
          const tone = OPERATION_TONES[entry.state];
          const stateLabel = t(`health.operationState.${entry.state}`);
          return (
            <li key={entry.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2.5 text-sm">
              <span className="flex min-w-0 flex-col">
                <span>{t("health.operationEntry", { operation: t(`health.operation.${entry.operation}`), actor: entry.actorName ?? t("instance.someone") })}</span>
                {entry.message ? <span className="text-xs text-muted-foreground select-text">{entry.message}</span> : null}
              </span>
              <span className="flex items-center gap-3 text-xs text-muted-foreground">
                {relative(entry.finishedAt ?? entry.requestedAt)}
                {tone ? <StateMark tone={tone} label={stateLabel} /> : (
                  <Badge variant="secondary" className="h-5 text-2xs">{stateLabel}</Badge>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </SettingsGroup>
  );
}
