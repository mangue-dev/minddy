"use client";

import { Fragment } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { Shield01Icon, SecurityWarningIcon, UndoIcon, ViewOffSlashIcon } from "@hugeicons/core-free-icons";
import type { BuildActions } from "@/components/agent/build-actions";
import { BuildButton } from "@/components/agent/build-button";
import { PropertyRow } from "@/components/issue-property-fields";
import { PrInsightRow, useClosePrInsightPopover, type PrInsightTone } from "@/components/pull-requests/pr-insight-row";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Skeleton } from "@/components/ui/skeleton";
import type { MessageKey } from "@/lib/i18n-keys";
import {
  openSecurityFindings,
  type PrSecurity,
  type PrSecurityFinding,
  type PrSecurityKind,
  type PrSecurityStatus,
} from "@/lib/pr-security";
import { cn } from "@/lib/utils";

type Key = MessageKey<"PullRequests">;

const KIND_LABELS: Record<PrSecurityKind, Key> = {
  injection: "securityKindInjection",
  authentication: "securityKindAuthentication",
  access_control: "securityKindAccessControl",
  weak_check: "securityKindWeakCheck",
  path_or_address: "securityKindPathOrAddress",
  redirect: "securityKindRedirect",
  secret_exposure: "securityKindSecretExposure",
  cryptography: "securityKindCryptography",
  client_fields: "securityKindClientFields",
  origin: "securityKindOrigin",
  race_condition: "securityKindRaceCondition",
};

/** Why there is no result. A scan that ran speaks through its findings. */
const HINTS: Record<Exclude<PrSecurityStatus, "flagged" | "clear">, { badge: Key; hint: Key }> = {
  running: { badge: "securityRunning", hint: "securityRunningHint" },
  draft: { badge: "securityNotScanned", hint: "securityDraftHint" },
  no_code: { badge: "securityNoCode", hint: "securityNoCodeHint" },
  not_scanned: { badge: "securityNotScanned", hint: "securityNotScannedHint" },
  hidden: { badge: "securityNotScanned", hint: "securityHiddenHint" },
  no_ai: { badge: "securityNotScanned", hint: "securityNoAiHint" },
  limited: { badge: "securityNotScanned", hint: "securityLimitedHint" },
  failed: { badge: "securityFailed", hint: "securityFailedHint" },
};

interface PrSecurityRowProps {
  /** Null when it could not be read. */
  security: PrSecurity | null;
  /** It is still being read. The other rows do not wait for it. */
  loading?: boolean;
  /** The prompt that checks the findings, offered by the same Agent button as the page's header. */
  build: BuildActions;
  /** Opens the file in the changes. */
  onOpenFile: (path: string) => void;
  onScan: () => void;
  onDismissedChange: (path: string, dismissed: boolean) => void;
  /** A change is on its way to the server. */
  pending: boolean;
}

/**
 * The security scan's row, first of the pull request's properties (MIN-1329).
 * A scan that flags nothing stays neutral: green is for checks that prove
 * something, and a small model reading a diff proves nothing.
 */
export function PrSecurityRow({
  security, loading = false, build, onOpenFile, onScan, onDismissedChange, pending,
}: PrSecurityRowProps) {
  const t = useTranslations("PullRequests");
  if (loading) {
    return (
      <PropertyRow label={t("insightSecurity")}>
        <Skeleton aria-hidden data-testid="pr-security-skeleton" className="h-7 w-32 rounded-full" />
      </PropertyRow>
    );
  }
  const open = openSecurityFindings(security);
  const scanned = security?.status === "flagged" || security?.status === "clear";
  const other = security && security.status !== "flagged" && security.status !== "clear" ? HINTS[security.status] : null;
  const badge = !security ? t("badgeUnknown")
    : other ? t(other.badge)
      : open.length > 0 ? t("securityFlagged", { count: open.length })
        : security.findings.length > 0 ? t("securityAllDismissed")
          : security.missedFiles > 0 ? t("securityClearPartial") : t("securityClear");
  const findings = [...(security?.findings ?? [])].sort((a, b) => Number(a.dismissed) - Number(b.dismissed));
  const tone: PrInsightTone = open.length > 0 ? "danger" : security?.status === "running" ? "progress" : "neutral";

  return (
    <PrInsightRow
      label={t("insightSecurity")}
      tone={tone}
      testId="pr-status-card-security"
      detailsTestId="pr-security-popover"
      framed
      ariaLabel={`${t("insightSecurity")}: ${badge}`}
      summary={
        <>
          <span aria-hidden className={cn("flex shrink-0 items-center",
            tone === "danger" ? "text-destructive" : tone === "progress" ? "text-warning-strong" : "text-muted-foreground")}>
            <HugeiconsIcon icon={open.length > 0 ? SecurityWarningIcon : Shield01Icon} className="size-4" />
          </span>
          <span className="min-w-0 truncate">{badge}</span>
        </>
      }
    >
      <div className="flex min-w-0 flex-col text-sm">
        {security && findings.length > 0 ? (
          <div className="flex gap-2 px-3 pt-1.5 pb-2 text-md">
            <ShieldMark />
            <Coverage security={security} />
          </div>
        ) : null}
        <div className="overflow-hidden rounded-md bg-background shadow-sm">
          {findings.length > 0 ? (
            <ul className="max-h-[min(26rem,calc(var(--radix-popover-content-available-height)-8rem))] min-h-24 divide-y divide-border-subtle overflow-y-auto">
              {findings.map((finding) => (
                <Finding key={finding.path} finding={finding} onOpenFile={onOpenFile} pending={pending}
                  onDismissedChange={security?.canDismiss ? onDismissedChange : undefined} />
              ))}
            </ul>
          ) : (
            <div className="flex gap-2 p-3">
              <ShieldMark />
              {security && scanned ? (
                <div className="flex min-w-0 flex-col gap-1">
                  <Coverage security={security} />
                  <p className="text-muted-foreground">{t("securityCaveat")}</p>
                </div>
              ) : <p className="min-w-0">{t(other ? other.hint : "readinessUnavailable")}</p>}
            </div>
          )}
        </div>
        {security?.canScan ? (
          <div className="flex px-1 pt-2 pb-1">
            <Button variant="outline" className="flex-1" data-testid="pr-security-scan" data-keep-popover-open
              disabled={pending} onClick={onScan}>
              {t(security.status === "failed" ? "securityScanAgain" : "securityScan")}
            </Button>
          </div>
        ) : null}
        {/* Outside the list, so a long one never scrolls the caveat or the action out of sight. */}
        {findings.length > 0 ? (
          <div className="flex items-center gap-3 py-2 pr-1.5 pl-3">
            <p className="min-w-0 flex-1 text-xs text-muted-foreground">{t("securityCaveat")}</p>
            {open.length > 0 ? <CheckFindingsButton build={build} /> : null}
          </div>
        ) : null}
      </div>
    </PrInsightRow>
  );
}

/** Choosing where the prompt goes closes the popover, as its other actions do. */
function CheckFindingsButton({ build }: { build: BuildActions }) {
  const close = useClosePrInsightPopover();
  return (
    <BuildButton className="shrink-0" actions={{
      ...build,
      run: (destination, kind) => {
        close();
        build.run(destination, kind);
      },
    }} />
  );
}

function ShieldMark() {
  return <HugeiconsIcon icon={Shield01Icon} aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />;
}

/** How much of the pull request was read. */
function Coverage({ security }: { security: PrSecurity }) {
  const t = useTranslations("PullRequests");
  return (
    <div className="min-w-0">
      <p className="font-medium">{t("securityScannedFiles", { count: security.scannedFiles })}</p>
      {security.missedFiles > 0 ? (
        <p className="text-muted-foreground">{t("securityMissedFiles", { count: security.missedFiles })}</p>
      ) : null}
    </div>
  );
}

/** A flagged file: what is wrong first, then the kinds of flaw. A dismissed one keeps a single line. */
function Finding({ finding, onOpenFile, onDismissedChange, pending }: {
  finding: PrSecurityFinding;
  onOpenFile: (path: string) => void;
  onDismissedChange?: (path: string, dismissed: boolean) => void;
  pending: boolean;
}) {
  const t = useTranslations("PullRequests");
  const { path, dismissed } = finding;
  const name = path.lastIndexOf("/") + 1;
  return (
    <li className={cn("flex gap-2 px-3", dismissed ? "py-2 text-muted-foreground" : "py-3")}>
      <HugeiconsIcon icon={dismissed ? ViewOffSlashIcon : SecurityWarningIcon} aria-hidden
        className={cn("mt-0.5 size-4 shrink-0", !dismissed && "text-destructive")} />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <button type="button" onClick={() => onOpenFile(path)}
          className="self-start rounded-sm text-left text-md leading-5 [overflow-wrap:anywhere] outline-none hover:underline focus-visible:underline">
          <span className="text-muted-foreground">
            {/* A long path wraps between its folders rather than inside a name. */}
            {path.slice(0, name).split(/(?<=\/)/).map((folder, index) => <Fragment key={index}>{folder}<wbr /></Fragment>)}
          </span>
          <span className="font-medium">{path.slice(name)}</span>
        </button>
        {dismissed ? null : (
          <>
            {finding.explanation ? <p>{finding.explanation}</p> : null}
            {finding.uncertain ? <p className="text-muted-foreground">{t("securityUncertain")}</p> : null}
            <ul className="flex flex-wrap gap-1">
              {finding.kinds.map((kind) => (
                <li key={kind} className="flex min-w-0">
                  <Badge variant="secondary" className="h-auto min-h-5.5 shrink rounded-xl py-0.5 font-normal whitespace-normal">
                    {t(KIND_LABELS[kind])}
                  </Badge>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
      {dismissed ? <span className="shrink-0 text-md leading-5">{t("securityDismissed")}</span> : null}
      {onDismissedChange ? (
        <IconButton data-keep-popover-open size="sm" disabled={pending} className="-my-1.5 -mr-1.5 shrink-0 text-muted-foreground"
          aria-label={t(dismissed ? "securityRestore" : "securityDismiss")}
          onClick={() => onDismissedChange(path, !dismissed)}>
          <HugeiconsIcon icon={dismissed ? UndoIcon : ViewOffSlashIcon} />
        </IconButton>
      ) : null}
    </li>
  );
}
