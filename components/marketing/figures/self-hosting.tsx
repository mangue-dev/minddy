import type { ReactNode } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { Download01Icon, Tick02Icon, Upload01Icon } from "@hugeicons/core-free-icons";
import { ProviderLogo } from "@/components/model-logo";
import { selfHostingRelease } from "@/lib/self-hosting-release";
import { cn } from "@/lib/utils";

/** The screens of a self-hosted minddy: its two installers, its administration page, its settings. */

const RELEASE = selfHostingRelease.tag.replace(/^v/, "");

/** The desktop app installing minddy on this computer (`components/desktop/server-choice.tsx`). */
export function LocalInstall() {
  const t = useTranslations("DesktopWelcome");
  // The database stage is under way, so it is the one that shows its steps.
  const steps = [
    { label: t("stageDocker"), state: "done" },
    { label: t("stepImage", { version: RELEASE }), state: "done" },
    { label: t("stepPrepare"), state: "running" },
    { label: t("stepDatabaseDownload"), state: "done", nested: true },
    { label: t("stepConfigure"), state: "running", nested: true },
    { label: t("stageOpen"), state: "pending" },
  ];
  return (
    <div className="h-full rounded-t-[28px] bg-background px-6 pt-7 text-foreground lg:px-9 lg:pt-9">
      <p className="font-display text-2xl font-semibold tracking-tight">{t("progressHeading")}</p>
      <p className="mt-2 text-sm text-muted-foreground">{t("progressLead")}</p>
      <ol className="mt-6 grid gap-1">
        {steps.map(({ label, state, nested }) => (
          <li key={label} className={cn("grid grid-cols-[18px_1fr] items-center gap-x-3 text-sm", nested ? "ml-[30px] py-1.5" : "py-2.5")}>
            <span
              className={cn(
                "flex size-[18px] items-center justify-center rounded-full",
                state === "done" && "bg-success text-success-foreground",
                state === "running" && "border-2 border-foreground/20 border-t-foreground",
                state === "pending" && "border border-border",
              )}
            >
              {state === "done" && <HugeiconsIcon icon={Tick02Icon} className="size-3" strokeWidth={2.5} />}
            </span>
            <span className={cn(state === "pending" && "text-muted-foreground")}>{label}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** What the installer prints on the server (`deploy/self-hosted/install.sh`, then `minddyctl`). */
const SERVER_OUTPUT = [
  "✓ Docker 29.1.3 and Compose 2.41.0",
  "→ download the release bundle (latest).",
  "→ verify its signature.",
  "✓ signed by the minddy release workflow",
  `✓ minddy v${RELEASE} in /opt/minddy/releases/v${RELEASE}`,
  "→ pull the images of the full profile.",
  "→ apply migrations and prepare Storage.",
  "✓ minddy is running at https://tickets.example.com",
] as const;

export function ServerInstall() {
  return (
    <div className="h-full rounded-t-[28px] bg-[#17171a] px-6 pt-7 font-[family-name:ui-monospace,SFMono-Regular,Menlo,monospace] text-[13px] leading-[1.9] text-[#e4e4e7] lg:px-9 lg:pt-9">
      <p className="break-words">
        <span className="text-[#8e8e96]">$ </span>
        curl -fsSL https://www.minddy.app/install.sh | sudo sh -s -- --mode full
      </p>
      <ul className="mt-3">
        {SERVER_OUTPUT.map((line) => (
          <li key={line} className="flex gap-2.5">
            <span className={line.startsWith("✓") ? "text-[#7dd3a0]" : "text-[#8e8e96]"}>{line.slice(0, 1)}</span>
            <span className="min-w-0 break-words">{line.slice(2)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Sheet({ children }: { children: ReactNode }) {
  return <div className="mx-5 mt-8 flex h-full flex-col gap-6 rounded-t-[24px] bg-background px-5 pt-6 text-sm text-foreground lg:mx-7 lg:mt-10">{children}</div>;
}

/** A group of the settings and administration pages (`components/settings/settings-ui.tsx`). */
function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-2 px-0.5 font-medium">{title}</p>
      <div className="divide-y divide-border rounded-xl bg-control px-4">{children}</div>
    </div>
  );
}

function Row({ label, value, className }: { label: string; value: ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-center justify-between gap-3 py-3", className)}>
      <span className="min-w-0 font-medium">{label}</span>
      <span className="shrink-0 text-xs text-muted-foreground">{value}</span>
    </div>
  );
}

function OutlineButton({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-border bg-background px-3 text-[13px] font-medium whitespace-nowrap text-foreground", className)}>
      {children}
    </span>
  );
}

/** The administration page of the instance (`components/admin/admin-instance-status.tsx`). */
export function InstancePage() {
  const t = useTranslations("Admin");
  const format = useFormatter();
  const ago = (hours: number) => format.relativeTime(new Date(Date.UTC(2026, 0, 2, 12 - hours)), new Date(Date.UTC(2026, 0, 2, 12)));
  const gigabytes = (value: number) => format.number(value, { style: "unit", unit: "gigabyte" });
  return (
    <Sheet>
      <Group title={t("health.title")}>
        <Row label={t("health.services")} value={t("health.servicesRunning", { count: 14 })} />
        <Row label={t("health.disk")} value={t("health.diskValue", { free: gigabytes(148), total: gigabytes(200) })} />
      </Group>
      <Group title={t("health.updates")}>
        <Row label={t("health.version")} value={<span className="flex gap-3"><span>{t("health.upToDate")}</span><span className="font-[family-name:ui-monospace,SFMono-Regular,Menlo,monospace] text-sm text-foreground">{RELEASE}</span></span>} />
      </Group>
      <Group title={t("health.backups")}>
        <Row label={t("health.backupLast")} value={ago(7)} />
        <div className="py-3"><OutlineButton>{t("health.backupNow")}</OutlineButton></div>
      </Group>
    </Sheet>
  );
}

const PROVIDERS = [
  { id: "anthropic", label: "Anthropic", key: "sk-ant-…" },
  { id: "openrouter", label: "OpenRouter", key: "sk-or-…" },
  { id: "openai", label: "OpenAI", key: "sk-proj-…" },
] as const;

/** The AI providers of the settings (`components/settings/provider-credentials-panel.tsx`). */
export function ProviderSettings() {
  const t = useTranslations("Account");
  const tc = useTranslations("Common");
  return (
    <Sheet>
      <div className="flex flex-col gap-3">
        {PROVIDERS.map(({ id, label, key }) => (
          <div key={id} className="flex items-center gap-3 rounded-lg border border-border bg-card p-3">
            <ProviderLogo provider={id} size={20} />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="font-medium">{label}</span>
              <span className="truncate font-[family-name:ui-monospace,SFMono-Regular,Menlo,monospace] text-xs text-muted-foreground">{key}</span>
            </span>
            <OutlineButton className="h-7 px-2.5">{tc("edit")}</OutlineButton>
          </div>
        ))}
        <span><OutlineButton className="h-7 px-2.5">{t("aiAddProvider")}</OutlineButton></span>
      </div>
    </Sheet>
  );
}

/** The two halves of a transfer, from the account's data settings (`account-data-section.tsx`). */
export function DataTransfer({ className }: { className?: string }) {
  const t = useTranslations("AccountData");
  const halves = [
    { title: t("exportTitle"), hint: t("exportHint"), icon: Download01Icon, action: t("exportButton") },
    { title: t("importTitle"), hint: t("importHint"), icon: Upload01Icon, action: t("importButton") },
  ];
  return (
    <div className={cn("flex flex-col gap-6 bg-background px-5 pt-6 text-sm text-foreground lg:px-7 lg:pt-8", className)}>
      {halves.map(({ title, hint, icon, action }) => (
        <Group key={action} title={title}>
          <div className="flex flex-col items-start gap-3 py-3.5">
            <p className="text-xs leading-relaxed text-muted-foreground">{hint}</p>
            <OutlineButton><HugeiconsIcon icon={icon} className="size-4" />{action}</OutlineButton>
          </div>
        </Group>
      ))}
    </div>
  );
}
