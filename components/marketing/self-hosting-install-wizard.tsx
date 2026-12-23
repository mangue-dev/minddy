"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { AppIcon, type AppIcon as AppIconType } from "@/components/icon";
import { ArrowLeft01Icon, ArrowRight01Icon, BotIcon, CheckIcon, DatabaseIcon, Download01Icon, Globe02Icon as Globe2, HardDriveIcon, LaptopIcon, LinkSquare01Icon, Mail01Icon, Notification01Icon, ServerIcon as Server, ShieldCheckIcon as ShieldCheck, SquareTerminalIcon as TerminalSquare } from "@hugeicons/core-free-icons";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import type { Messages } from "next-intl";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { cn } from "@/lib/utils";
import { McpAvatar } from "@/components/actor-avatars";
import { CopyButton } from "@/components/marketing/copy-button";
import { BAND_TONES, type BandTone } from "@/components/marketing/card-tones";
import { INK_COPY, QUIET_PILL, TEXT } from "@/components/marketing/landing-layout";
import { useDocumentationWizardContext } from "@/components/documentation/documentation-help-context";
import type { SelfHostingHelpStep } from "@/lib/self-hosting-help-context";
import {
  APPLY_ENVIRONMENT_COMMAND,
  DOCTOR_COMMAND,
  quickInstallCommand,
  verifiedInstallCommand,
  type InstallChoices,
} from "@/lib/self-hosting-install-command";

type Path = "local" | "team";
type SupabaseMode = "managed" | "full";
type ServerAccess = "private" | "public";
type InstallMethod = "agent" | "manual";
type OptionalFeature = "application-email" | "web-push";

export type SelfHostingInstallCopy = Omit<
  Messages["SelfHostingInstall"],
  "metaTitle" | "metaDescription"
>;

interface GuideLinks {
  guide: string;
  download: string;
  operations: string;
  compatibility?: string;
  encryption: string;
  localInstallation: string;
  serverInstallation: string;
  mcpAccess: string;
}

interface EmailTemplate {
  subject: string;
  body: string;
}

interface WizardEmailTemplates {
  confirmSignup: EmailTemplate;
  resetPassword: EmailTemplate;
}

interface SelfHostingInstallWizardProps {
  copy: SelfHostingInstallCopy;
  links: GuideLinks;
  guidePath: string;
  /** Opens the help panel; the page owns it, since it needs the documentation session. */
  help?: ReactNode;
  emailTemplates: WizardEmailTemplates;
  repositoryUrl: string;
  releaseTag: string;
  /** Origin of the public site that serves the /install.sh redirect. */
  siteUrl: string;
  initialPath?: Path | null;
}

interface Step {
  id: Exclude<SelfHostingHelpStep, "overview">;
  title: string;
  body?: string;
  canContinue: boolean;
  continueLabel?: string;
  content: ReactNode;
}

/** The steps the reader sees listed, in the three phases of an installation. */
const PHASES: { label: "groupChoose" | "groupInstall" | "groupVerify"; ids: Step["id"][] }[] = [
  { label: "groupChoose", ids: ["desktop-app", "route", "encryption-choice", "migration-choice", "migration-export", "team-access", "team-backend"] },
  { label: "groupInstall", ids: ["capacity", "local-app", "method", "agent", "team-prepare", "team-installer", "team-email"] },
  { label: "groupVerify", ids: ["local-verify", "team-verify", "team-open", "migration-import", "done"] },
];

function replaceTokens(template: string, values: Record<string, string>) {
  return template.replace(/MINDDY_[A-Z_]+/g, (token) => values[token] ?? token);
}

function normalizeHostname(value: string) {
  return value.trim().toLowerCase().replace(/^https?:\/\//, "").split("/")[0];
}

function isHostname(value: string) {
  return /^(?:localhost|[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+)$/.test(value);
}

function isPrivateIpv4(value: string) {
  const parts = value.trim().split(".").map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return false;
  return parts[0] === 10 ||
    (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) ||
    (parts[0] === 192 && parts[1] === 168) ||
    (parts[0] === 169 && parts[1] === 254);
}

const PANEL = "min-w-0 rounded-[28px] bg-control p-6 sm:p-8";
const COPY_BUTTON = cn(INK_COPY, "w-fit shrink-0 disabled:cursor-not-allowed disabled:opacity-50");
const DISCLOSURE = "min-h-14 items-center gap-4 py-4 text-base font-medium lg:text-[17px]";
const PRIMARY = "inline-flex h-[50px] items-center justify-center rounded-full bg-foreground px-6 text-base font-medium text-background transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-35 lg:h-12";
/** What a step's code block shows: the terminal's own face, not the interface's. */
const CODE = "font-[family-name:ui-monospace,SFMono-Regular,Menlo,monospace]";

function CommandBlock({
  command,
  copy,
  className = "mt-4 rounded-2xl bg-background",
}: {
  command: string;
  copy: SelfHostingInstallCopy;
  className?: string;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-4 p-5 sm:flex-row sm:items-end", className)}>
      <pre tabIndex={0} role="region" aria-label={copy.copyContentLabel} className={cn("max-h-96 w-full min-w-0 overflow-auto overscroll-contain rounded-sm text-[13px] leading-[1.75] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring", CODE)}>
        <code>{command}</code>
      </pre>
      <CopyButton text={command} label={copy.copy} copiedLabel={copy.copied} failedLabel={copy.copyFailed} className={cn(COPY_BUTTON, "max-sm:w-full")} />
    </div>
  );
}

function Checklist({ items }: { items: string[] }) {
  return (
    <ul className="mt-4 space-y-2">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-2 text-sm leading-relaxed text-muted-foreground">
          <HugeiconsIcon icon={CheckIcon} className="mt-0.5 h-4 w-4 shrink-0 text-foreground" aria-hidden />
          {item}
        </li>
      ))}
    </ul>
  );
}

function ResourceLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-11 items-center gap-2 rounded-full bg-background/75 px-4 py-2 text-sm font-medium transition-colors hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      {children}
      <HugeiconsIcon icon={LinkSquare01Icon} className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
    </a>
  );
}

function OptionCard({
  selected,
  onSelect,
  icon,
  title,
  body,
  badge,
  describedBy,
  tone = "sky",
}: {
  selected: boolean;
  onSelect: () => void;
  icon: AppIconType;
  title: string;
  body: string;
  badge?: string;
  describedBy?: string;
  tone?: BandTone;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-describedby={describedBy}
      onClick={onSelect}
      className={cn(
        "flex min-w-0 flex-col rounded-[28px] p-6 text-left transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring sm:p-7 lg:min-h-[250px]",
        BAND_TONES[tone],
      )}
    >
      <span className="flex w-full items-start justify-between gap-4">
        <AppIcon icon={icon} className="size-6 shrink-0 text-foreground" strokeWidth={1.5} />
        <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-full", selected ? "bg-foreground text-background" : "border-[1.5px] border-current/35")} aria-hidden>
          {selected && <HugeiconsIcon icon={CheckIcon} className="size-4" strokeWidth={2} />}
        </span>
      </span>
      <h3 className="mt-7 text-[22px] leading-[1.2] font-medium tracking-[-0.03em] text-balance text-foreground lg:mt-auto lg:pt-10">{title}</h3>
      <p className="mt-2 text-base leading-normal text-pretty">{body}</p>
      {badge && <p className="mt-2 text-sm font-medium">{badge}</p>}
    </button>
  );
}

function CompletionNote({ copy, criterion }: { copy: SelfHostingInstallCopy; criterion: string }) {
  return (
    <p className="mt-5 text-sm leading-relaxed text-muted-foreground">
      <span className="font-medium">{copy.doneWhen}</span> {criterion}
    </p>
  );
}

function PromptCard({
  prompt,
  body,
  copy,
  disabled,
}: {
  prompt: string;
  body: string;
  copy: SelfHostingInstallCopy;
  disabled: boolean;
}) {
  return (
    <div className={PANEL}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-xl">
          <div className="flex items-center gap-3">
            <span
              className="flex items-center pl-1"
              role="img"
              aria-label="Claude Code, Codex, Cursor"
            >
              {["claude", "codex", "cursor"].map((agent, index) => (
                <McpAvatar
                  key={agent}
                  agent={agent}
                  className={cn(
                    "relative size-8 border-2 border-card shadow-sm",
                    index > 0 && "-ml-2",
                  )}
                  iconClassName="size-4"
                />
              ))}
            </span>
            <h3 className="text-xl font-medium tracking-tight">{copy.agentTitle}</h3>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
        </div>
        <CopyButton
          text={prompt}
          label={copy.copyPrompt}
          copiedLabel={copy.copied}
          failedLabel={copy.copyFailed}
          disabled={disabled}
          className={COPY_BUTTON}
        />
      </div>
      <Accordion type="single" collapsible className="mt-6 rounded-xl bg-background/50 px-4 motion-reduce:[&_[data-slot=accordion-content]]:animate-none">
        <AccordionItem value="installation-prompt">
          <AccordionTrigger className="min-h-11 items-center gap-4 py-4">{copy.reviewPrompt}</AccordionTrigger>
          <AccordionContent animated className="pb-4">
            <pre tabIndex={0} role="region" aria-label={copy.copyContentLabel} className="max-h-96 overflow-auto overscroll-contain whitespace-pre-wrap rounded-xl bg-background/70 p-4 font-[family-name:ui-monospace,SFMono-Regular,Menlo,monospace] text-xs leading-relaxed [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:outline-ring">
              {prompt}
            </pre>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
      {disabled && <p className="mt-3 text-sm text-destructive" role="alert">{copy.promptNeedsSetup}</p>}
    </div>
  );
}

function EmailTemplateCard({
  title,
  template,
  copy,
}: {
  title: string;
  template: EmailTemplate;
  copy: SelfHostingInstallCopy;
}) {
  return (
    <div className="min-w-0 rounded-xl border border-border bg-background p-4">
      <h4 className="text-sm font-medium">{title}</h4>
      <p className="mt-3 text-xs font-medium text-muted-foreground">{copy.emailSubjectLabel}</p>
      <CommandBlock command={template.subject} copy={copy} />
      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-muted-foreground">{copy.emailBodyLabel}</p>
        <CopyButton text={template.body} label={copy.copy} copiedLabel={copy.copied} failedLabel={copy.copyFailed} className={COPY_BUTTON} />
      </div>
      <details className="mt-3 rounded-lg border border-border p-3">
        <summary className="text-xs font-medium text-muted-foreground">{copy.emailReviewTemplate}</summary>
        <pre tabIndex={0} role="region" aria-label={copy.emailReviewTemplate} className="mt-3 max-h-80 overflow-auto overscroll-contain whitespace-pre-wrap font-[family-name:ui-monospace,SFMono-Regular,Menlo,monospace] text-xs leading-relaxed [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:outline-ring">{template.body}</pre>
      </details>
    </div>
  );
}

function smtpFieldsFor(mode: SupabaseMode, copy: SelfHostingInstallCopy) {
  return mode === "managed"
    ? copy.emailSmtpFields
    : "SMTP_ADMIN_EMAIL=accounts@example.com\nSMTP_HOST=smtp.example.com\nSMTP_PORT=587\nSMTP_USER=replace-with-smtp-user\nSMTP_PASS=replace-with-smtp-password\nSMTP_SENDER_NAME=minddy";
}


function EmailConfiguration({
  serverOrigin,
  mode,
  templates,
  copy,
}: {
  serverOrigin: string;
  mode: SupabaseMode;
  templates: WizardEmailTemplates;
  copy: SelfHostingInstallCopy;
}) {
  const callbackUrl = `${serverOrigin}/auth/callback`;
  const smtpFields = smtpFieldsFor(mode, copy);

  return (
    <div className="space-y-4">
      <div className="space-y-4">
        <section className={PANEL}>
          <h3 className="font-medium">{copy.emailUrlsTitle}</h3>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{mode === "managed" ? copy.emailCloudLocation : copy.emailFullLocation}</p>
          <CommandBlock command={`${copy.emailSiteUrlLabel}=${serverOrigin}\n${copy.emailRedirectUrlLabel}=${callbackUrl}`} copy={copy} />
        </section>
        <section className={PANEL}>
          <h3 className="font-medium">{copy.emailSmtpTitle}</h3>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{mode === "managed" ? copy.emailSmtpCloudBody : copy.emailSmtpFullBody}</p>
          <CommandBlock command={smtpFields} copy={copy} />
          {mode === "full" && <><p className="mt-3 text-xs leading-relaxed text-muted-foreground">{copy.emailRestartTitle}</p><CommandBlock command={APPLY_ENVIRONMENT_COMMAND} copy={copy} /></>}
        </section>
      </div>
      <section className={PANEL}>
        <h3 className="font-medium">{copy.emailTemplatesTitle}</h3>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{mode === "managed" ? copy.emailTemplatesManagedBody : copy.emailTemplatesFullBody}</p>
        <div className="mt-4 grid grid-cols-1 gap-4">
          <EmailTemplateCard title={copy.emailConfirmTitle} template={templates.confirmSignup} copy={copy} />
          <EmailTemplateCard title={copy.emailResetTitle} template={templates.resetPassword} copy={copy} />
        </div>
      </section>
    </div>
  );
}

function ClientAccess({
  serverOrigin,
  privateNetwork,
  copy,
}: {
  serverOrigin: string;
  privateNetwork?: boolean;
  copy: SelfHostingInstallCopy;
}) {
  return (
    <section className="space-y-4" aria-labelledby="desktop-source-title">
      <div className={PANEL}>
        <div className="flex items-start gap-3">
          <HugeiconsIcon icon={LaptopIcon} className="mt-0.5 h-5 w-5 shrink-0 text-foreground" aria-hidden />
          <div>
            <h3 id="desktop-source-title" className="font-medium">{copy.desktopAppTitle}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{copy.desktopAppBody}</p>
          </div>
        </div>

        <ol className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <li className="rounded-xl border border-border bg-background p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-foreground text-sm font-medium text-background" aria-hidden>1</span>
              <div>
                <h3 className="font-medium">{copy.desktopMenuStepTitle}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{copy.desktopMenuStepBody}</p>
              </div>
            </div>

            <div className="mt-5 overflow-hidden rounded-xl border border-border bg-card shadow-sm" aria-hidden>
              <div className="flex items-center gap-4 border-b border-border bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">minddy</span>
                <span>Edit</span>
                <span>View</span>
                <span>Window</span>
              </div>
              <div className="w-[min(100%,17rem)] border-r border-border py-1.5 text-xs">
                <div className="px-3 py-1.5 text-muted-foreground">Server: minddy Cloud</div>
                <div className="flex items-center justify-between bg-primary px-3 py-2 font-medium text-primary-foreground">
                  <span>Connect to a Server…</span>
                  <HugeiconsIcon icon={ArrowRight01Icon} className="h-3.5 w-3.5" />
                </div>
              </div>
            </div>
          </li>

          <li className="rounded-xl border border-border bg-background p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-foreground text-sm font-medium text-background" aria-hidden>2</span>
              <div>
                <h3 className="font-medium">{copy.desktopServerPathTitle}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  {privateNetwork ? copy.desktopPrivateBody : copy.desktopTeamBody}
                </p>
              </div>
            </div>

            <div className="mt-5 rounded-xl border border-border bg-card p-4 shadow-sm">
              <p className="text-sm font-semibold">{copy.desktopPickerTitle}</p>
              <div className="mt-4 space-y-3">
                <div>
                  <p className="text-xs font-medium text-foreground">{copy.desktopServerAddressLabel}</p>
                  <div className="mt-1.5 rounded-lg border border-primary bg-background px-3 py-2.5 font-mono text-xs break-all text-foreground ring-2 ring-primary/15">{serverOrigin}</div>
                </div>
                <div className="flex justify-end">
                  <span className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground">{copy.desktopConnectAction}</span>
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-start gap-2 rounded-lg bg-muted/50 px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
              <AppIcon icon={Server} className="mt-0.5 h-4 w-4 shrink-0 text-foreground" aria-hidden={true} />
              <span>{copy.desktopServerChoiceNote}</span>
            </div>
          </li>
        </ol>
      </div>
    </section>
  );
}

/** The local route: the desktop app's own installer does the work, step by step. */
function LocalAppInstall({ copy, manualGuide }: { copy: SelfHostingInstallCopy; manualGuide: string }) {
  const steps = [copy.localAppStepOpen, copy.localAppStepInstall, copy.localAppStepWait, copy.localAppStepOpened];
  return (
    <div className={PANEL}>
      <ol className="space-y-3">
        {steps.map((step, index) => (
          <li key={step} className="flex items-start gap-3 rounded-xl bg-background p-4">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-foreground text-sm font-medium text-background" aria-hidden>{index + 1}</span>
            <p className="pt-0.5 text-sm leading-relaxed">{step}</p>
          </li>
        ))}
      </ol>
      <p className="mt-5 flex items-start gap-2 text-sm leading-relaxed text-muted-foreground">
        <AppIcon icon={ShieldCheck} className="mt-0.5 h-4 w-4 shrink-0 text-foreground" aria-hidden />
        {copy.localAppEncryption}
      </p>
      <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{copy.localAppManual}</p>
      <div className="mt-3"><ResourceLink href={manualGuide}>{copy.localAppManualLink}</ResourceLink></div>
      <CompletionNote copy={copy} criterion={copy.localAppDone} />
    </div>
  );
}

export function SelfHostingInstallWizard({
  copy,
  links,
  guidePath,
  help,
  emailTemplates,
  repositoryUrl,
  releaseTag,
  siteUrl,
  initialPath = null,
}: SelfHostingInstallWizardProps) {
  const [path, setPath] = useState<Path | null>(initialPath);
  const [migrate, setMigrate] = useState<boolean | null>(null);
  const [method, setMethod] = useState<InstallMethod | null>(null);
  const [serverAccess, setServerAccess] = useState<ServerAccess>("private");
  const [supabaseMode, setSupabaseMode] = useState<SupabaseMode>("managed");
  const [serverIp, setServerIp] = useState("");
  const [domain, setDomain] = useState("");
  const [email, setEmail] = useState("");
  const [optionalFeatures, setOptionalFeatures] = useState<OptionalFeature[]>([]);
  const [stepIndex, setStepIndex] = useState(0);

  const enteredHost = normalizeHostname(domain);
  const domainValid = isHostname(enteredHost);
  const serverIpValid = isPrivateIpv4(serverIp);
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const addressValid = serverAccess === "private" ? serverIpValid : domainValid;
  const host = serverAccess === "private"
    ? (serverIpValid ? serverIp.trim() : "192.168.1.50")
    : (domainValid ? enteredHost : "tickets.example.com");
  const adminEmail = emailValid ? email.trim() : "ops@example.com";
  const serverOrigin = `${serverAccess === "private" ? "http" : "https"}://${host}`;
  const serverSetupValid = addressValid && emailValid;

  const encryptionReleaseNote = replaceTokens(copy.encryptionReleaseBody, { MINDDY_RELEASE_TAG: releaseTag });
  const encryptionKeyNote = copy.encryptionReleaseKeyNote;
  const installationGuide = links.serverInstallation;
  const releaseProcedureNote = replaceTokens(copy.releaseProcedureBody, { MINDDY_RELEASE_TAG: releaseTag });
  const releasePrompt = `${releaseProcedureNote}\n${copy.releaseProcedureGuide}: ${installationGuide}`;
  const encryptionPrompt = `${encryptionReleaseNote}\n${encryptionKeyNote}\n${copy.encryptionReleaseGuide}: ${links.encryption}\n${releasePrompt}`;

  const installChoices: InstallChoices = {
    mode: supabaseMode,
    appOrigin: serverOrigin,
    adminEmail,
    supabaseHost: serverAccess === "public" ? `supabase.${host}` : undefined,
    features: optionalFeatures,
  };
  const installServer = quickInstallCommand(siteUrl, installChoices);
  const verifiedInstall = verifiedInstallCommand(repositoryUrl, releaseTag, installChoices);
  const installerVerifyBody = replaceTokens(copy.installerVerifyBody, { MINDDY_RELEASE_TAG: releaseTag });
  const networkSetup = serverAccess === "private"
    ? (supabaseMode === "full" ? copy.networkSetupFullPrivate : copy.networkSetupManagedPrivate)
    : `${copy.networkSetupPublic}${supabaseMode === "full" ? ` ${copy.dnsSupabase}: supabase.${host} → ${copy.dnsTarget}.` : ""}`;
  const promptGuide = `${links.guide}?route=team`;
  const transferPrompt = migrate
    ? `\n\n${copy.transferPromptTitle}\n- ${copy.transferPromptBefore}: ${copy.exportOne} ${copy.exportTwo}\n- ${copy.transferPromptAfter}: ${copy.importOne} ${copy.importTwo}`
    : "";
  const featureCatalog = [
    { id: "application-email" as const, title: copy.serviceEmailTitle, body: copy.serviceEmailBody, setup: copy.serviceEmailSetup, icon: Mail01Icon },
    { id: "web-push" as const, title: copy.servicePushTitle, body: copy.servicePushBody, setup: copy.servicePushSetup, icon: Notification01Icon },
  ];
  const selectedFeatures = featureCatalog.filter(({ id }) => optionalFeatures.includes(id));
  const selectedFeaturePrompt = selectedFeatures.length > 0
    ? `\n\n${copy.selectedServicesPrompt}\n${selectedFeatures.map(({ title, setup }) => `- ${title}: ${setup}`).join("\n")}`
    : "";
  const emailSetupPrompt = path === "team"
    ? `\n\n${copy.emailAgentInstruction}\n\n${copy.emailUrlsTitle}\n${supabaseMode === "managed" ? copy.emailCloudLocation : copy.emailFullLocation}\n${copy.emailSiteUrlLabel}=${serverOrigin}\n${copy.emailRedirectUrlLabel}=${serverOrigin}/auth/callback\n\n${copy.emailSmtpTitle}\n${supabaseMode === "managed" ? copy.emailSmtpCloudBody : copy.emailSmtpFullBody}\n${smtpFieldsFor(supabaseMode, copy)}${supabaseMode === "full" ? `\n${copy.emailRestartTitle}\n${APPLY_ENVIRONMENT_COMMAND}` : ""}\n\n${copy.emailTemplatesTitle}\n${supabaseMode === "managed" ? copy.emailTemplatesManagedBody : copy.emailTemplatesFullBody}\n\n${copy.emailConfirmTitle}\n${copy.emailSubjectLabel}: ${emailTemplates.confirmSignup.subject}\n${copy.emailBodyLabel}:\n${emailTemplates.confirmSignup.body}\n\n${copy.emailResetTitle}\n${copy.emailSubjectLabel}: ${emailTemplates.resetPassword.subject}\n${copy.emailBodyLabel}:\n${emailTemplates.resetPassword.body}`
    : "";

  const teamPrompt = replaceTokens(copy.teamPromptTemplate, {
    MINDDY_GUIDE_URL: promptGuide,
    MINDDY_REPOSITORY_URL: repositoryUrl,
    MINDDY_RELEASE_TAG: releaseTag,
    MINDDY_ACCESS_MODE: serverAccess === "private" ? copy.privateAccessTitle : copy.publicAccessTitle,
    MINDDY_APP_ORIGIN: serverOrigin,
    MINDDY_ADMIN_EMAIL: adminEmail,
    MINDDY_SUPABASE_MODE: supabaseMode === "managed" ? copy.teamPromptManagedMode : copy.teamPromptFullMode,
    MINDDY_NETWORK_SETUP: networkSetup,
    MINDDY_DOWNLOAD_URL: links.download,
    MINDDY_SUPABASE_PREPARATION: supabaseMode === "managed" ? copy.teamPromptManagedPreparation.replaceAll("MINDDY_APP_ORIGIN", serverOrigin) : copy.teamPromptFullPreparation,
    MINDDY_INSTALL_COMMAND: verifiedInstall,
    MINDDY_DOCTOR_COMMAND: DOCTOR_COMMAND,
  }) + `\n\n${encryptionPrompt}` + emailSetupPrompt + selectedFeaturePrompt + `\n\n${copy.serverRoutinesPrompt}` + transferPrompt;
  const toggleFeature = (feature: OptionalFeature) => {
    setOptionalFeatures((current) => current.includes(feature) ? current.filter((item) => item !== feature) : [...current, feature]);
  };

  const capacity = path === "local"
    ? [copy.specsLocalMinimum, copy.specsLocalRecommended]
    : supabaseMode === "full"
      ? [copy.specsFullMinimum, copy.specsFullRecommended]
      : [copy.specsCloudMinimum, copy.specsCloudRecommended];

  const selectPath = (nextPath: Path) => {
    setPath(nextPath);
    setMethod(null);
  };

  const stages: Step[] = [
    {
      id: "desktop-app" as const,
      title: copy.desktopSetupTitle,
      body: copy.desktopSetupBody,
      canContinue: true,
      continueLabel: copy.confirmDesktop,
      content: (
        <div className={PANEL}>
          <div className="flex items-start gap-3">
            <HugeiconsIcon icon={LaptopIcon} className="mt-0.5 h-5 w-5 shrink-0 text-foreground" aria-hidden />
            <div>
              <p className="font-medium">{copy.desktopSetupPlatformTitle}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{copy.desktopSetupPlatformBody}</p>
            </div>
          </div>
          <div className="mt-4"><ResourceLink href={links.download}>{copy.downloadDesktopApp}</ResourceLink></div>
          <CompletionNote copy={copy} criterion={copy.desktopSetupDone} />
        </div>
      ),
    },
    {
      id: "route" as const,
      title: copy.routeTitle,
      body: copy.routeBody,
      canContinue: path !== null,
      content: (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <OptionCard selected={path === "local"} onSelect={() => selectPath("local")} icon={HardDriveIcon} title={copy.localTitle} body={copy.localBody} badge={copy.recommended} describedBy={path === "local" ? "local-mcp-access-help" : undefined} />
            <OptionCard tone="lavender" selected={path === "team"} onSelect={() => selectPath("team")} icon={Server} title={copy.teamTitle} body={copy.teamBody} />
          </div>
          {path === "local" && (
            <div id="local-mcp-access-help" className="rounded-[20px] bg-control p-5">
              <p className="mb-3 text-sm leading-relaxed text-muted-foreground">{copy.localMcpAccessHelp}</p>
              <ResourceLink href={links.mcpAccess}>{copy.mcpAccessGuide}</ResourceLink>
            </div>
          )}
        </div>
      ),
    },
    ...(path === "team" ? [{
      id: "encryption-choice" as const,
      title: copy.encryptionReleaseTitle,
      body: encryptionReleaseNote,
      canContinue: true,
      content: (
        <div className={PANEL}>
          <p className="text-sm leading-relaxed text-muted-foreground">{encryptionKeyNote}</p>
          <div className="mt-4"><ResourceLink href={links.encryption}>{copy.encryptionReleaseGuide}</ResourceLink></div>
          <p className="mt-5 text-sm leading-relaxed text-muted-foreground">{releaseProcedureNote}</p>
          <div className="mt-4"><ResourceLink href={installationGuide}>{copy.releaseProcedureGuide}</ResourceLink></div>
        </div>
      ),
    }] : []),
    {
      id: "migration-choice" as const,
      title: copy.migrateTitle,
      body: copy.migrateBody,
      canContinue: migrate !== null,
      content: (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <OptionCard tone="sky" selected={migrate === true} onSelect={() => setMigrate(true)} icon={Download01Icon} title={copy.migrateYes} body={copy.migrateYesHint} />
          <OptionCard tone="lavender" selected={migrate === false} onSelect={() => setMigrate(false)} icon={ArrowRight01Icon} title={copy.migrateNo} body={copy.migrateNoHint} />
        </div>
      ),
    },
    ...(migrate ? [{
      id: "migration-export" as const,
      title: copy.exportTitle,
      body: copy.exportGoal,
      canContinue: true,
      continueLabel: copy.confirmExport,
      content: (
        <div className={PANEL}>
          <p className="text-sm font-medium">{copy.exportHeading}</p>
          <Checklist items={[copy.exportOne, copy.exportTwo]} />
          <p className="mt-4 flex items-start gap-2 text-sm leading-relaxed text-muted-foreground">
            <AppIcon icon={ShieldCheck} className="mt-0.5 h-4 w-4 shrink-0 text-foreground" aria-hidden />
            {copy.exportNote}
          </p>
          <CompletionNote copy={copy} criterion={copy.exportDone} />
        </div>
      ),
    }] : []),
    ...(path === "team" ? [
      {
        id: "team-access" as const,
        title: copy.accessTitle,
        body: copy.accessBody,
        canContinue: serverSetupValid,
        content: (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <OptionCard selected={serverAccess === "private"} onSelect={() => setServerAccess("private")} icon={ShieldCheck} title={copy.privateAccessTitle} body={copy.privateAccessBody} badge={copy.privateAccessBadge} describedBy={serverAccess === "private" ? "private-mcp-access-help" : undefined} />
              <OptionCard tone="lavender" selected={serverAccess === "public"} onSelect={() => setServerAccess("public")} icon={Globe2} title={copy.publicAccessTitle} body={copy.publicAccessBody} />
            </div>
            {serverAccess === "private" && (
              <div id="private-mcp-access-help" className="rounded-[20px] bg-control p-5">
                <p className="mb-3 text-sm leading-relaxed text-muted-foreground">{copy.privateMcpAccessHelp}</p>
                <ResourceLink href={links.mcpAccess}>{copy.mcpAccessGuide}</ResourceLink>
              </div>
            )}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium">
                {serverAccess === "private" ? copy.serverIpLabel : copy.domainLabel}
                <input value={serverAccess === "private" ? serverIp : domain} onChange={(event) => serverAccess === "private" ? setServerIp(event.target.value) : setDomain(event.target.value)} inputMode={serverAccess === "private" ? "decimal" : "url"} spellCheck={false} placeholder={serverAccess === "private" ? copy.serverIpPlaceholder : copy.domainPlaceholder} aria-invalid={serverAccess === "private" ? serverIp.length > 0 && !serverIpValid : domain.length > 0 && !domainValid} className="mt-2 h-11 w-full rounded-xl border border-border bg-background px-3 font-normal outline-none transition-shadow focus:ring-2 focus:ring-ring" />
                <span className="mt-1.5 block text-xs font-normal text-muted-foreground">{serverAccess === "private" ? copy.serverIpHint : copy.domainHint}</span>
                {serverAccess === "private" && serverIp.length > 0 && !serverIpValid && <span className="mt-1 block text-xs font-normal text-destructive" role="alert">{copy.serverIpError}</span>}
                {serverAccess === "public" && domain.length > 0 && !domainValid && <span className="mt-1 block text-xs font-normal text-destructive" role="alert">{copy.domainError}</span>}
              </label>
              <label className="text-sm font-medium">
                {copy.emailLabel}
                <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" placeholder={copy.emailPlaceholder} aria-invalid={email.length > 0 && !emailValid} className="mt-2 h-11 w-full rounded-xl border border-border bg-background px-3 font-normal outline-none transition-shadow focus:ring-2 focus:ring-ring" />
                <span className="mt-1.5 block text-xs font-normal text-muted-foreground">{copy.emailHint}</span>
                {email.length > 0 && !emailValid && <span className="mt-1 block text-xs font-normal text-destructive" role="alert">{copy.emailError}</span>}
              </label>
            </div>
          </div>
        ),
      },
      {
        id: "team-backend" as const,
        title: copy.backendTitle,
        body: copy.backendBody,
        canContinue: true,
        content: (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <OptionCard selected={supabaseMode === "managed"} onSelect={() => setSupabaseMode("managed")} icon={DatabaseIcon} title={copy.managedTitle} body={copy.managedBody} badge={copy.managedBadge} />
              <OptionCard tone="lavender" selected={supabaseMode === "full"} onSelect={() => setSupabaseMode("full")} icon={Server} title={copy.fullTitle} body={copy.fullBody} badge={copy.fullBadge} />
            </div>
            <p className="rounded-[20px] bg-control p-5 text-sm leading-relaxed text-muted-foreground">{supabaseMode === "managed" && serverAccess === "private" ? copy.privateSupabaseManagedNotice : supabaseMode === "full" && serverAccess === "private" ? copy.privateSupabaseFullNotice : supabaseMode === "managed" ? copy.managedNeed : copy.fullNeed}</p>
            <div>
              <h3 className="font-medium">{copy.featuresTitle}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{copy.featuresBody}</p>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {featureCatalog.map(({ id, title, body, icon: Icon }) => (
                    <button key={id} type="button" aria-pressed={optionalFeatures.includes(id)} onClick={() => toggleFeature(id)} className={cn("flex min-h-11 flex-col rounded-[20px] border-2 bg-control p-5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring", optionalFeatures.includes(id) ? "border-foreground" : "border-transparent hover:bg-control-hover")}>
                      <div className="flex items-start gap-3">
                        <AppIcon icon={Icon} className="mt-0.5 h-5 w-5 shrink-0 text-foreground" aria-hidden={true} />
                        <span><span className="font-medium">{title}</span><span className="mt-1.5 block text-sm leading-relaxed text-muted-foreground">{body}</span></span>
                        {optionalFeatures.includes(id) && <HugeiconsIcon icon={CheckIcon} className="ml-auto h-4 w-4 shrink-0 text-foreground" aria-hidden />}
                      </div>
                    </button>
                  ))}
              </div>
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{copy.servicesExcluded}</p>
            </div>
          </div>
        ),
      },
    ] : []),
    {
      id: "capacity" as const,
      title: path === "local" ? copy.capacityLocalTitle : copy.capacityTeamTitle,
      body: copy.capacityBody,
      canContinue: true,
      continueLabel: copy.confirmCapacity,
      content: (
        <div className={PANEL}>
          <h3 className="font-medium">{copy.specsTitle}</h3>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{copy.specsAvailable}</p>
          <dl className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-border bg-background p-4"><dt className="text-xs font-medium text-muted-foreground">{copy.specsMinimum}</dt><dd className="mt-1 text-sm font-medium">{capacity[0]}</dd></div>
            <div className="rounded-xl border border-border bg-background p-4"><dt className="text-xs font-medium text-muted-foreground">{copy.specsRecommended}</dt><dd className="mt-1 text-sm font-medium">{capacity[1]}</dd></div>
          </dl>
          <p className="mt-4 text-xs leading-relaxed text-muted-foreground">{copy.specsStorageNote}</p>
          {links.compatibility && path === "team" && <div className="mt-4"><ResourceLink href={links.compatibility}>{copy.releaseRequirements}</ResourceLink></div>}
          <CompletionNote copy={copy} criterion={copy.capacityDone} />
        </div>
      ),
    },
    ...(path === "local" ? [{
      id: "local-app" as const,
      title: copy.localAppTitle,
      body: copy.localAppBody,
      canContinue: true,
      continueLabel: copy.confirmLocalApp,
      content: <LocalAppInstall copy={copy} manualGuide={`${links.localInstallation}#launch`} />,
    }] : []),
    ...(path === "team" ? [{
      id: "method" as const,
      title: copy.methodTitle,
      body: copy.methodBody,
      canContinue: method !== null,
      content: (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <OptionCard tone="sky" selected={method === "agent"} onSelect={() => setMethod("agent")} icon={BotIcon} title={copy.methodAgentTitle} body={copy.methodAgentBody} badge={copy.methodAgentBadge} />
          <OptionCard tone="lavender" selected={method === "manual"} onSelect={() => setMethod("manual")} icon={TerminalSquare} title={copy.methodManualTitle} body={copy.methodManualBody} badge={copy.methodManualBadge} />
        </div>
      ),
    }] : []),
    ...(path === "team" && method === "agent" ? [{
      id: "agent" as const,
      title: copy.agentTitle,
      body: copy.agentTeamGoal,
      canContinue: true,
      continueLabel: copy.confirmAgent,
      content: (
        <div>
          <PromptCard prompt={teamPrompt} body={copy.agentTeamRun} copy={copy} disabled={!serverSetupValid} />
          <CompletionNote copy={copy} criterion={copy.agentTeamDone} />
        </div>
      ),
    }] : []),
    ...(method === "manual" && path === "team" ? [
      {
        id: "team-prepare" as const,
        title: copy.prepareTitle,
        body: copy.prepareBody,
        canContinue: true,
        continueLabel: copy.confirmPrepare,
        content: (
          <div className={cn("space-y-5", PANEL)}>
            <p className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/[0.07] p-4 text-sm leading-relaxed text-muted-foreground"><AppIcon icon={ShieldCheck} className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden />{networkSetup}</p>
            <Checklist items={serverAccess === "private" ? [copy.serverChecklistDocker, networkSetup, copy.serverChecklistSmtp] : [copy.serverChecklistDocker, copy.serverChecklistDns, copy.serverChecklistPorts, copy.serverChecklistSmtp]} />
            {serverAccess === "public" && <div className="rounded-xl border border-border bg-background p-4"><div className="flex items-center gap-2 text-sm font-medium"><AppIcon icon={Globe2} className="h-4 w-4 text-foreground" aria-hidden />{copy.dnsTitle}</div><dl className="mt-3 space-y-2 font-mono text-xs"><div className="flex flex-wrap justify-between gap-3"><dt>{copy.dnsApp}</dt><dd className="[overflow-wrap:anywhere]">{host} → {copy.dnsTarget}</dd></div>{supabaseMode === "full" && <div className="flex flex-wrap justify-between gap-3"><dt>{copy.dnsSupabase}</dt><dd className="[overflow-wrap:anywhere]">supabase.{host} → {copy.dnsTarget}</dd></div>}</dl></div>}
            <CompletionNote copy={copy} criterion={copy.prepareDone} />
          </div>
        ),
      },
      {
        id: "team-installer" as const,
        title: copy.installerTitle,
        body: copy.installerBody,
        canContinue: true,
        continueLabel: copy.confirmInstaller,
        content: (
          <div>
            <CommandBlock command={installServer} copy={copy} className="rounded-[28px] bg-control lg:p-7" />
            {selectedFeatures.length > 0 && <div className={cn(PANEL, "mt-4")}><Checklist items={selectedFeatures.map(({ title, setup }) => `${title}: ${setup}`)} /></div>}
            <Accordion type="multiple" className="mt-7 border-y border-border motion-reduce:[&_[data-slot=accordion-content]]:animate-none">
              <AccordionItem value="verify">
                <AccordionTrigger className={DISCLOSURE}>{copy.installerVerifyTitle}</AccordionTrigger>
                <AccordionContent animated className="pb-5">
                  <p className="text-base leading-relaxed text-pretty text-muted-foreground">{installerVerifyBody}</p>
                  <CommandBlock command={verifiedInstall} copy={copy} className="mt-4 rounded-[20px] bg-control" />
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="writes">
                <AccordionTrigger className={DISCLOSURE}>{copy.installerWritesTitle}</AccordionTrigger>
                <AccordionContent animated className="space-y-3 pb-5 text-base leading-relaxed text-pretty text-muted-foreground">
                  <p>{copy.installerSafe}</p>
                  <p>{encryptionKeyNote}</p>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
            <CompletionNote copy={copy} criterion={copy.installerDone} />
          </div>
        ),
      },
    ] : []),
    ...(path === "team" && method === "manual" ? [{
      id: "team-email" as const,
      title: copy.emailTitle,
      body: supabaseMode === "managed" ? copy.emailManagedBody : copy.emailFullBody,
      canContinue: true,
      continueLabel: copy.confirmEmail,
      content: <div><EmailConfiguration serverOrigin={serverOrigin} mode={supabaseMode} templates={emailTemplates} copy={copy} /><CompletionNote copy={copy} criterion={copy.emailDone} /></div>,
    }] : []),
    ...(path === "local" && migrate === false ? [{
      id: "local-verify" as const,
      title: copy.verifyLocalTitle,
      body: copy.verifyLocalBody,
      canContinue: true,
      continueLabel: copy.confirmChecks,
      content: (
        <div className={PANEL}>
          <Checklist items={[copy.testProject, copy.testAttachment]} />
          <CompletionNote copy={copy} criterion={copy.verifyLocalDone} />
        </div>
      ),
    }] : []),
    ...(path === "team" ? [{
      id: "team-verify" as const,
      title: copy.verifyTeamTitle,
      body: copy.verifyTeamBody,
      canContinue: true,
      continueLabel: copy.confirmChecks,
      content: <div className={PANEL}><CommandBlock command={DOCTOR_COMMAND} copy={copy} /><Checklist items={serverAccess === "private" ? [copy.doctorPass, copy.emailPass, copy.backupPass] : [copy.doctorPass, copy.httpsPass, copy.emailPass, copy.backupPass]} /><CompletionNote copy={copy} criterion={copy.verifyTeamDone} /></div>,
    }] : []),
    ...(path === "team" && migrate === false ? [{
      id: "team-open" as const,
      title: copy.openTeamTitle,
      body: copy.openTeamBody,
      canContinue: true,
      continueLabel: copy.confirmOpen,
      content: (
        <div className="space-y-5">
          <ClientAccess serverOrigin={serverOrigin} privateNetwork={serverAccess === "private"} copy={copy} />
          <CompletionNote copy={copy} criterion={copy.openTeamDone} />
        </div>
      ),
    }] : []),
    ...(migrate ? [{
      id: "migration-import" as const,
      title: copy.importTitle,
      body: copy.importGoal,
      canContinue: true,
      continueLabel: copy.confirmImport,
      content: (
        <div className="space-y-5">
          {path === "team" && <ClientAccess serverOrigin={serverOrigin} privateNetwork={serverAccess === "private"} copy={copy} />}
          <div className={PANEL}>
            <p className="text-sm font-medium">{copy.importHeading}</p>
            <Checklist items={[copy.importOne, copy.importTwo]} />
            <p className="mt-4 flex items-start gap-2 text-sm leading-relaxed text-muted-foreground"><HugeiconsIcon icon={DatabaseIcon} className="mt-0.5 h-4 w-4 shrink-0 text-foreground" aria-hidden />{copy.importNote}</p>
            <CompletionNote copy={copy} criterion={copy.importDone} />
          </div>
        </div>
      ),
    }] : []),
    {
      id: "done" as const,
      title: path === "local" ? copy.doneLocalTitle : copy.doneTeamTitle,
      canContinue: false,
      content: (
        <div className={cn("space-y-5", PANEL)}>
          <div className="flex items-start gap-3"><AppIcon icon={CheckIcon} className="mt-0.5 h-5 w-5 shrink-0 text-foreground" aria-hidden /><p className="text-sm leading-relaxed">{path === "local" ? copy.localTeamAnswer : copy.answerUpdates}</p></div>
          {path === "local" && <Checklist items={[copy.desktopStopInstruction, copy.desktopRestartInstruction]} />}
          {path === "local" && <ResourceLink href={`${links.guide}?route=team`}>{copy.installServer}</ResourceLink>}
          {path === "team" && <div className="flex flex-wrap gap-2"><ResourceLink href={links.operations}>{copy.openOperationsGuide}</ResourceLink></div>}
        </div>
      ),
    },
  ];

  const currentIndex = Math.min(stepIndex, stages.length - 1);
  const currentStage = stages[currentIndex];
  useDocumentationWizardContext({ stepId: currentStage.id, path, method, serverAccess, supabaseMode, migrate });

  const headingRef = useRef<HTMLHeadingElement>(null);
  const previousIndex = useRef(currentIndex);
  useEffect(() => {
    if (previousIndex.current === currentIndex) return;
    previousIndex.current = currentIndex;
    headingRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }, [currentIndex]);

  const goBack = () => {
    if (currentIndex === 0) return;
    setStepIndex((current) => Math.max(0, current - 1));
  };

  const continueWizard = () => {
    if (!currentStage.canContinue || currentIndex >= stages.length - 1) return;
    setStepIndex((current) => current + 1);
  };

  const jumpBack = (target: number) => {
    if (target < currentIndex) setStepIndex(target);
  };

  const phases = PHASES.map(({ label, ids }) => ({
    label: copy[label],
    steps: stages.flatMap((stage, index) => ids.includes(stage.id) ? [{ id: stage.id, index }] : []),
  })).filter(({ steps }) => steps.length > 0);
  const phase = phases.find(({ steps }) => steps.some(({ index }) => index === currentIndex))!;
  const progress = (current: number, total: number) => copy.progressOf.replace("{current}", String(current)).replace("{total}", String(total));

  return (
    <div className={cn(TEXT, "pt-24 pb-24 lg:pt-32 lg:pb-32")}>
      <div className="flex items-center justify-between gap-4">
        <Link href={guidePath} className="-ml-1 inline-flex min-h-11 items-center gap-1.5 rounded-full pr-2 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
          <HugeiconsIcon icon={ArrowLeft01Icon} className="size-4" aria-hidden />{copy.backToGuide}
        </Link>
        {help}
      </div>
      <h1 className="mt-4 text-[2.5rem] leading-[1.06] font-medium tracking-[-0.055em] text-balance max-lg:sr-only lg:mt-6 lg:text-[clamp(3.5rem,5.4vw,4.75rem)]">{copy.pageTitle}</h1>

      <div className="lg:mt-14 lg:grid lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)] lg:gap-16">
        <div className="mt-4 lg:hidden">
          <div role="progressbar" aria-label={copy.progressTitle} aria-valuemin={1} aria-valuemax={stages.length} aria-valuenow={currentIndex + 1} aria-valuetext={progress(currentIndex + 1, stages.length)} className="h-1.5 overflow-hidden rounded-full bg-control">
            <div className="h-full rounded-full bg-primary transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${((currentIndex + 1) / stages.length) * 100}%` }} />
          </div>
          <p className="mt-3 flex justify-between gap-4 text-sm" aria-hidden>
            <span className="font-medium">{phase.label}</span>
            <span className="text-muted-foreground tabular-nums">{progress(currentIndex + 1, stages.length)}</span>
          </p>
        </div>
        <nav aria-label={copy.progressTitle} className="max-lg:hidden">
          <ol className="divide-y divide-border border-y border-border">
            {phases.map(({ label, steps }) => {
              const active = label === phase.label;
              const done = steps[steps.length - 1].index < currentIndex;
              return (
                <li key={label} className="py-5">
                  <p className={cn("flex min-h-6 items-center justify-between gap-4 text-lg", active || done ? "font-medium" : "text-muted-foreground")}>
                    {label}
                    {active && <span className="text-base font-normal text-muted-foreground tabular-nums">{progress(currentIndex - steps[0].index + 1, steps.length)}</span>}
                    {done && <HugeiconsIcon icon={CheckIcon} className="size-5 text-success" aria-hidden />}
                  </p>
                  {active && (
                    <ol className="mt-3 -mx-3">
                      {steps.map(({ id, index }) => {
                        const row = "flex min-h-11 w-full items-center gap-3 rounded-full px-4 text-left text-base";
                        const mark = index < currentIndex
                          ? <HugeiconsIcon icon={CheckIcon} className="size-4 shrink-0 text-success" aria-hidden />
                          : <span className="flex size-4 shrink-0 items-center justify-center" aria-hidden><span className={cn("size-2 rounded-full", index === currentIndex ? "bg-foreground" : "bg-foreground/20")} /></span>;
                        return (
                          <li key={id} aria-current={index === currentIndex ? "step" : undefined}>
                            {index < currentIndex ? (
                              <button type="button" onClick={() => jumpBack(index)} className={cn(row, "text-muted-foreground transition-colors hover:bg-control hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring")}>{mark}{copy[`nav_${id}`]}</button>
                            ) : (
                              <span className={cn(row, index === currentIndex ? "bg-control font-medium" : "text-muted-foreground")}>{mark}{copy[`nav_${id}`]}</span>
                            )}
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>

        <section className="min-w-0 max-lg:mt-9" aria-labelledby="install-step">
          <div key={currentStage.id} className="animate-in fade-in duration-200 motion-reduce:animate-none">
            <h2 id="install-step" ref={headingRef} tabIndex={-1} className="text-[32px] leading-[1.1] font-medium tracking-[-0.045em] text-balance outline-none lg:text-[40px]">{currentStage.title}</h2>
            {currentStage.body && <p className="mt-4 max-w-2xl text-base leading-normal text-pretty text-muted-foreground lg:text-lg">{currentStage.body}</p>}
            <div className="mt-8 min-w-0">{currentStage.content}</div>
          </div>
          <div className="mt-9 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
            {currentIndex > 0 && <button type="button" onClick={goBack} className={cn(QUIET_PILL, "px-6")}>{copy.backLabel}</button>}
            {currentIndex < stages.length - 1 && <button type="button" onClick={continueWizard} disabled={!currentStage.canContinue} className={cn(PRIMARY, "sm:ml-auto")}>{currentStage.continueLabel ?? copy.continueLabel}</button>}
          </div>
        </section>
      </div>
    </div>
  );
}
