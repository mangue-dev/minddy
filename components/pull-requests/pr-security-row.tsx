"use client";

import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { Shield01Icon, SecurityWarningIcon, UndoIcon, ViewOffSlashIcon } from "@hugeicons/core-free-icons";
import type { BuildEntry } from "@/components/agent/build-actions";
import { PrInsightRow, type PrInsightTone } from "@/components/pull-requests/pr-insight-row";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { MetaList } from "@/components/ui/meta-list";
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
  /** Where the prompt that checks the findings goes: minddy's agent, a connected app, the clipboard. */
  destinations: readonly BuildEntry[];
  onSend: (entry: BuildEntry) => void;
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
  security, destinations, onSend, onOpenFile, onScan, onDismissedChange, pending,
}: PrSecurityRowProps) {
  const t = useTranslations("PullRequests");
  const open = openSecurityFindings(security);
  const scanned = security?.status === "flagged" || security?.status === "clear";
  const other = security && security.status !== "flagged" && security.status !== "clear" ? HINTS[security.status] : null;
  const badge = !security ? t("badgeUnknown")
    : other ? t(other.badge)
      : open.length > 0 ? t("securityFlagged", { count: open.length })
        : security.findings.length > 0 ? t("securityAllDismissed")
          : security.missedFiles > 0 ? t("securityClearPartial") : t("securityClear");
  const tone: PrInsightTone = open.length > 0 ? "danger" : security?.status === "running" ? "progress" : "neutral";

  return (
    <PrInsightRow
      label={t("insightSecurity")}
      tone={tone}
      testId="pr-status-card-security"
      detailsTestId="pr-security-popover"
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
      <div className="flex flex-col gap-3 text-sm">
        {!security ? <p className="text-muted-foreground">{t("readinessUnavailable")}</p> : null}
        {other ? <p className="text-muted-foreground">{t(other.hint)}</p> : null}
        {/* First, so it is read before the findings and never scrolled out of sight. */}
        {scanned ? <p className="text-muted-foreground">{t("securityCaveat")}</p> : null}
        {security && security.findings.length > 0 ? (
          <ul className="flex flex-col gap-3">
            {[...security.findings].sort((a, b) => Number(a.dismissed) - Number(b.dismissed)).map((finding) => (
              <Finding key={finding.path} finding={finding} onOpenFile={onOpenFile} pending={pending}
                onDismissedChange={security.canDismiss ? onDismissedChange : undefined} />
            ))}
          </ul>
        ) : null}
        {open.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {destinations.map((entry) => (
              <Button key={entry.id} variant="outline" size="sm" data-testid={`pr-security-${entry.id}`}
                onClick={() => onSend(entry)}>
                {entry.icon}
                {entry.label}
              </Button>
            ))}
          </div>
        ) : null}
        {security && scanned ? (
          <div className="flex flex-col gap-1 text-xs text-muted-foreground">
            <p>{t("securityScannedFiles", { count: security.scannedFiles })}</p>
            {security.missedFiles > 0 ? <p>{t("securityMissedFiles", { count: security.missedFiles })}</p> : null}
          </div>
        ) : null}
        {security?.canScan ? (
          <Button variant="outline" size="sm" className="self-start" data-testid="pr-security-scan" data-keep-popover-open
            disabled={pending} onClick={onScan}>
            {t(security.status === "failed" ? "securityScanAgain" : "securityScan")}
          </Button>
        ) : null}
      </div>
    </PrInsightRow>
  );
}

function Finding({ finding, onOpenFile, onDismissedChange, pending }: {
  finding: PrSecurityFinding;
  onOpenFile: (path: string) => void;
  onDismissedChange?: (path: string, dismissed: boolean) => void;
  pending: boolean;
}) {
  const t = useTranslations("PullRequests");
  return (
    <li className={cn("flex items-start gap-2", finding.dismissed && "text-muted-foreground")}>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <button type="button" onClick={() => onOpenFile(finding.path)}
          className="self-start rounded-sm text-left font-mono text-xs break-all outline-none hover:underline focus-visible:underline">
          {finding.path}
        </button>
        <MetaList className="font-medium"
          items={[finding.dismissed && t("securityDismissed"), ...finding.kinds.map((kind) => t(KIND_LABELS[kind]))]} />
        {finding.explanation && !finding.dismissed ? <p className="text-muted-foreground">{finding.explanation}</p> : null}
        {finding.uncertain && !finding.dismissed ? <p className="text-muted-foreground">{t("securityUncertain")}</p> : null}
      </div>
      {onDismissedChange ? (
        <IconButton data-keep-popover-open size="sm" disabled={pending}
          aria-label={t(finding.dismissed ? "securityRestore" : "securityDismiss")}
          onClick={() => onDismissedChange(finding.path, !finding.dismissed)}>
          <HugeiconsIcon icon={finding.dismissed ? UndoIcon : ViewOffSlashIcon} />
        </IconButton>
      ) : null}
    </li>
  );
}
