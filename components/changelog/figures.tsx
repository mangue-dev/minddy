import { demoPortraitSource } from "@/lib/avatar-source";
import type { ReactNode } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Add01Icon,
  ArrowDown01Icon,
  ArrowLeft01Icon,
  ArrowRight01Icon,
  ArrowUp02Icon,
  CheckmarkCircle02Icon,
  Copy01Icon,
  FileEditIcon,
  HddIcon,
  LaptopIcon,
  MailSend01Icon,
  MoreHorizontalIcon,
  Note01Icon,
  Search01Icon,
  SecurityCheckIcon,
  ServerStack01Icon,
  Target01Icon,
  Tick02Icon,
  ViewIcon,
} from "@hugeicons/core-free-icons";
import { AgentOrb } from "@/components/agent-orb";
import { PULL_REQUEST_ICON, ROUTINE_ICON, SMART_FILL_ICON } from "@/components/feature-icons";
import { EffortIndicator, PriorityIndicator, RelationIcon, StatusIndicator } from "@/components/issue-indicators";
import { McpAgentLogo } from "@/components/mcp-agent-logo";
import { McpServiceLogo } from "@/components/mcp-service-logo";
import { MentionChip } from "@/components/mention-chip";
import { NumoFace } from "@/components/numo-face";
import { ObjectiveIconBadge } from "@/components/objective-icon";
import { ProjectOrb } from "@/components/project-orb";
import { ResourceTypeIcon } from "@/components/resource-type-icon";
import { Button } from "@/components/ui/button";
import { Dot } from "@/components/ui/color-dot";
import { UserAvatar } from "@/components/user-avatar";
import type { ChangelogFigureName } from "@/lib/changelog-types";
import { DEFAULT_CATEGORIES, type DefaultCategoryKey } from "@/lib/default-categories";
import type { IssueStatus } from "@/lib/issue-constants";
import { cn } from "@/lib/utils";

/**
 * The interface fragments of the changelog's highlights: still pieces of the
 * app, built from its own components and filled with the demo workspace. They
 * are decoration, hidden from assistive tech by `HighlightPanel`, which also
 * cuts them at its bottom edge.
 *
 * No hook but next-intl's, so the public pages render them on the server while
 * the in-app window renders the same file on the client. A new highlight adds
 * its fragment here and its name to `CHANGELOG_FIGURES` in
 * `scripts/changelog-lib.mjs`.
 */

const PEOPLE = {
  camille: { name: "Camille Roy", seed: demoPortraitSource("camille") },
  alice: { name: "Alice", seed: demoPortraitSource("alice") },
  noah: { name: "Noah", seed: demoPortraitSource("noah") },
  tom: { name: "Tom", seed: demoPortraitSource("tom") },
} as const;
type Person = keyof typeof PEOPLE;
const AURORA_ORB = "bdd736ea-c04b-49f0-9217-6965c2339364";

function Avatar({ who, className = "size-8" }: { who: Person; className?: string }) {
  return <UserAvatar seed={PEOPLE[who].seed} alt="" className={className} />;
}

/** The app window a fragment sits in; the panel cuts its bottom. */
function Window({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("h-full overflow-hidden rounded-t-3xl bg-background text-[15px] leading-snug text-foreground", className)}>
      {children}
    </div>
  );
}

const GUTTER = "px-6 @xl/panel:px-7";

function Pill({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-muted px-3 text-sm font-medium whitespace-nowrap", className)}>
      {children}
    </span>
  );
}

function Reference({ children }: { children: ReactNode }) {
  return <span className="shrink-0 text-sm text-muted-foreground tabular-nums">{children}</span>;
}

/** An issue as the app's lists show it. */
function IssueRow({ number, title, status, className }: { number: number; title: string; status: IssueStatus; className?: string }) {
  return (
    <div className={cn("flex items-center gap-2.5 py-3", className)}>
      <StatusIndicator status={status} />
      <Reference>AUR-{number}</Reference>
      <span className="truncate">{title}</span>
    </div>
  );
}

function PageChip({ label }: { label: string }) {
  return <MentionChip type="page" id="figure-page" label={label} />;
}

/** Someone's caret in a shared page, with their name above it. */
function NamedCaret({ name, className }: { name: string; className: string }) {
  return (
    <span className={cn("relative mx-px inline-block h-[1.15em] w-0.5 translate-y-[0.2em]", className)}>
      <span className={cn("absolute bottom-full left-0 rounded-md rounded-bl-none px-1.5 py-0.5 text-xs leading-4 font-medium whitespace-nowrap text-white", className)}>
        {name}
      </span>
    </span>
  );
}

function CategoryPill({ category }: { category: DefaultCategoryKey }) {
  const t = useTranslations("Categories");
  const color = DEFAULT_CATEGORIES.find(({ key }) => key === category)?.color;
  return <Pill><Dot color={color} />{t(`defaults.${category}`)}</Pill>;
}

function Invite() {
  const t = useTranslations("Members");
  const tPublish = useTranslations("PublishPage");
  return (
    <Window>
      <div className={cn("border-b border-border pt-6 pb-7", GUTTER)}>
        <p className="font-medium">{t("inviteLinkTitle")}</p>
        <p className="mt-3 flex flex-wrap items-center gap-2.5 text-muted-foreground">
          {t("inviteLinkJoinsAs")}
          <Pill className="text-foreground">{t("roleMember")}<HugeiconsIcon icon={ArrowDown01Icon} className="size-3.5" /></Pill>
        </p>
        <div className="mt-3.5 flex gap-2.5">
          <span className="flex h-10 min-w-0 flex-1 items-center rounded-full bg-muted px-4 text-sm">
            <span className="truncate">https://www.minddy.app/join/aurora</span>
          </span>
          <Button size="lg">
            <HugeiconsIcon icon={Copy01Icon} />
            <span className="hidden @xl/panel:inline">{tPublish("copyLink")}</span>
          </Button>
        </div>
      </div>
      <div className={cn("pt-6", GUTTER)}>
        <p className="mb-2 font-medium">{t("membersLabel")}</p>
        {(["camille", "alice", "noah"] as const).map((who, index) => (
          <div key={who} className="flex items-center gap-3 border-b border-border py-3">
            <Avatar who={who} />
            <span className="flex-1 truncate">{PEOPLE[who].name}</span>
            <Pill>{index === 0 ? t("owner") : t("roleMember")}</Pill>
          </div>
        ))}
      </div>
    </Window>
  );
}

function GuestComment() {
  const t = useTranslations("ChangelogFigures");
  const tCommon = useTranslations("Common");
  return (
    <Window className={cn("pt-8", GUTTER)}>
      <p className="text-3xl font-medium tracking-tight">{t("checkoutPage")}</p>
      <p className="mt-5 text-base leading-7">
        {t("guestIntro")}{" "}
        <mark className="bg-[#fbe3b0] box-decoration-clone py-0.5 text-inherit dark:bg-[#5b4a1e]">{t("guestMarked")}</mark>
      </p>
      <div className="mt-5 rounded-2xl border border-border p-4">
        <p className="flex items-center gap-2.5 font-medium">
          <Avatar who="noah" className="size-7" />
          {tCommon("guestName", { name: PEOPLE.noah.name })}
        </p>
        <p className="mt-2.5">{t("guestQuestion")}</p>
      </div>
      <p className="mt-8 text-xl font-medium">{t("guestNext")}</p>
    </Window>
  );
}

/** The usage page's budget by task type (`UsageTierBreakdown`). */
function ModelTiers() {
  const t = useTranslations("Billing");
  const format = useFormatter();
  const tiers = [
    { label: t("tierLight"), share: 0.04 },
    { label: t("tierStandard"), share: 0.13 },
    { label: t("tierComplex"), share: 0.21 },
  ];
  return (
    <Window className={cn("pt-7", GUTTER)}>
      <p className="font-medium">{t("tierTitle")}</p>
      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{t("tierHint")}</p>
      <ul className="mt-3 divide-y divide-border">
        {tiers.map(({ label, share }) => (
          <li key={label} className="flex items-center justify-between gap-4 py-4">
            <span className="min-w-0 truncate">{label}</span>
            <span className="shrink-0 tabular-nums">{format.number(share, { style: "percent" })}</span>
          </li>
        ))}
      </ul>
    </Window>
  );
}

function AgentConversation() {
  const t = useTranslations("ChangelogFigures");
  const tAgent = useTranslations("CodeAgent");
  const page = () => <PageChip label={t("checkoutPage")} />;
  return (
    <Window className="flex flex-col">
      <p className={cn("flex items-center gap-2.5 border-b border-border py-5 font-medium", GUTTER)}>
        <McpAgentLogo agent="claude" size={22} />
        Claude Code
      </p>
      <div className={cn("flex flex-col gap-4 pt-5", GUTTER)}>
        <p className="self-end rounded-2xl bg-[#e9e5f8] px-4 py-2.5 text-[#111111] dark:bg-[#383051] dark:text-[#ededee]">{t("agentAsk")}</p>
        <p className="flex items-center gap-2 text-muted-foreground">
          <HugeiconsIcon icon={ViewIcon} className="size-4.5 shrink-0" />
          <span>{t.rich("agentRead", { page })}</span>
        </p>
        <p>{t("agentReply")}</p>
        <p className="flex items-center gap-2 text-muted-foreground">
          <HugeiconsIcon icon={FileEditIcon} className="size-4.5 shrink-0" />
          <span>{t.rich("agentUpdated", { page })}</span>
        </p>
      </div>
      <p className="mx-4 mt-5 flex min-h-20 flex-1 gap-3 rounded-t-3xl bg-muted px-5 pt-4 text-muted-foreground">
        <HugeiconsIcon icon={Add01Icon} className="size-5" />
        {tAgent("composerPlaceholder", { cli: "Claude Code" })}
      </p>
    </Window>
  );
}

function Commits() {
  const t = useTranslations("ChangelogFigures");
  const tStatus = useTranslations("Status");
  const commits: { who: Person; message: string; sha: string }[] = [
    { who: "camille", message: t("commitShowError"), sha: "3f2a9c8" },
    { who: "camille", message: t("commitTestCard"), sha: "b71e04d" },
    { who: "noah", message: t("commitKeepCart"), sha: "9c40d1e" },
  ];
  return (
    <Window>
      <div className={cn("border-b border-border pt-6 pb-5", GUTTER)}>
        <Reference>AUR-42</Reference>
        <p className="mt-1.5 text-xl leading-snug font-medium">{t("issueExpiredCard")}</p>
        <Pill className="mt-4"><StatusIndicator status="done" className="size-4.5" />{tStatus("done")}</Pill>
      </div>
      <ul className={cn("flex flex-col gap-5 pt-5", GUTTER)}>
        {commits.map(({ who, message, sha }) => (
          <li key={sha} className="flex items-center gap-3.5">
            <Avatar who={who} />
            <span className="min-w-0">
              <span className="block truncate">{message}</span>
              <span className="block font-mono text-[13px] text-muted-foreground">{sha}</span>
            </span>
          </li>
        ))}
      </ul>
    </Window>
  );
}

function MentionMenu() {
  const t = useTranslations("ChangelogFigures");
  const pages = [
    { label: t("mentionAlerts"), project: "Aurora" },
    { label: t("mentionAlternatives"), project: "Boréal" },
    { label: t("mentionClients"), project: "Atelier" },
  ];
  const row = "flex h-15 items-center gap-3 rounded-2xl px-3.5";
  return (
    <div className="flex h-full flex-col gap-3 text-[15px] text-foreground">
      <p className="flex h-15 shrink-0 items-center gap-1.5 rounded-2xl bg-background px-5">
        {t("mentionDraft")}
        <span className="flex items-center text-primary">@al<span className="ml-px h-5 w-px bg-foreground" /></span>
      </p>
      <Window className="p-2">
        <p className={cn(row, "bg-muted")}>
          <Avatar who="alice" className="size-7.5" />
          <span className="flex-1 truncate">{PEOPLE.alice.name}</span>
          <span className="text-sm text-muted-foreground">Aurora</span>
        </p>
        {pages.map(({ label, project }) => (
          <p key={label} className={row}>
            <HugeiconsIcon icon={Note01Icon} className="mx-1.5 size-4.5 shrink-0 text-muted-foreground" />
            <span className="flex-1 truncate">{label}</span>
            <span className="text-sm text-muted-foreground">{project}</span>
          </p>
        ))}
      </Window>
    </div>
  );
}

function Library() {
  const t = useTranslations("ChangelogFigures");
  const format = useFormatter();
  const files = [
    { name: t("fileFlow"), in: "AUR-43", mime: "image/png" },
    { name: t("filePricing"), in: t("checkoutPage"), mime: "application/pdf" },
    { name: t("fileInterview"), in: "AUR-39", mime: "audio/mp4" },
    { name: "logo-aurora.svg", in: t("brandPage"), mime: "image/svg+xml" },
  ];
  return (
    <Window className={cn("pt-7", GUTTER)}>
      <p className="mb-3 text-2xl font-medium tracking-tight first-letter:uppercase">
        {format.dateTime(new Date("2026-12-01T12:00:00Z"), { month: "long", year: "numeric", timeZone: "UTC" })}
      </p>
      <ul className="divide-y divide-border">
        {files.map((file) => (
          <li key={file.name} className="flex items-center gap-4 py-3">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-muted">
              <ResourceTypeIcon mime={file.mime} name={file.name} className="size-5.5" />
            </span>
            <span className="min-w-0">
              <span className="block truncate">{file.name}</span>
              <span className="mt-1 inline-block rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">{file.in}</span>
            </span>
          </li>
        ))}
      </ul>
    </Window>
  );
}

function NumoHome() {
  const t = useTranslations("ChangelogFigures");
  const tHome = useTranslations("Home");
  const tNumo = useTranslations("Assistant");
  return (
    <Window className={cn("flex flex-col pt-7", GUTTER)}>
      <NumoFace className="w-11 shrink-0 self-start" />
      <p className="mt-4 text-2xl font-medium tracking-tight @xl/panel:text-3xl">{tHome("greeting", { name: "Camille" })}</p>
      <p className="mt-3 max-w-lg text-base leading-relaxed">{t("numoReport")}</p>
      <div className="mt-5 flex flex-wrap gap-2.5">
        <Pill className="h-9 px-4">{t("numoDecisions")}</Pill>
        <Pill className="hidden h-9 px-4 @xl/panel:inline-flex">{t("numoOpenPr")}</Pill>
      </div>
      <p className="mt-6 flex h-14 shrink-0 items-center gap-3 rounded-full bg-muted pr-2.5 pl-5 text-muted-foreground">
        <HugeiconsIcon icon={Add01Icon} className="size-5" />
        <span className="flex-1 truncate">{tNumo("inputPlaceholder")}</span>
        <span className="flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <HugeiconsIcon icon={ArrowUp02Icon} className="size-4.5" />
        </span>
      </p>
    </Window>
  );
}

function Phone() {
  const t = useTranslations("ChangelogFigures");
  const tAgent = useTranslations("Agent");
  return (
    <div className="mx-auto h-full w-full max-w-[310px] rounded-t-[46px] bg-[#111111] px-2 pt-2 dark:bg-[#050505]">
      <Window className="flex flex-col rounded-t-[38px]">
        <p className="flex items-center justify-between px-7 pt-3.5 text-sm font-medium">
          9:41
          <span className="h-6 w-20 rounded-full bg-[#111111] dark:bg-[#050505]" />
          <span className="w-7" />
        </p>
        <p className="mt-4 flex items-center justify-center gap-2 border-b border-border pb-3.5 font-medium">
          <NumoFace className="w-6" />
          Numo
        </p>
        <div className="flex flex-col gap-3.5 px-5 pt-4">
          <p className="self-end rounded-2xl bg-muted px-4 py-2.5">{t("phoneAsk")}</p>
          <p className="text-sm text-muted-foreground">{tAgent("workedForSeconds", { seconds: 6 })}</p>
          <p>{t("phoneReply")}</p>
          <div className="-mt-2">
            <IssueRow number={44} title={t("issuePromo")} status="todo" className="py-2" />
            <IssueRow number={45} title={t("issueEmails")} status="todo" className="py-2" />
            <IssueRow number={46} title={t("issueOrders")} status="todo" className="py-2" />
          </div>
        </div>
      </Window>
    </div>
  );
}

function OpenInAgent() {
  const t = useTranslations("PromptDelivery");
  const agents = [
    { id: "claude", name: "Claude Code" },
    { id: "codex", name: "Codex" },
    { id: "cursor", name: "Cursor" },
    { id: "opencode", name: "OpenCode" },
  ];
  return (
    <div className="flex h-full flex-col gap-3 text-foreground">
      <p className="flex h-13 shrink-0 self-start overflow-hidden rounded-full bg-primary text-[15px] font-medium whitespace-nowrap text-primary-foreground">
        <span className="flex items-center gap-2.5 pr-4 pl-5">
          <McpAgentLogo agent="claude" size={20} />
          {t("openIn", { agent: "Claude Code" })}
        </span>
        <span className="flex items-center border-l border-primary-foreground/25 pr-4 pl-3">
          <HugeiconsIcon icon={ArrowDown01Icon} className="size-4" />
        </span>
      </p>
      <Window className="p-2 text-base">
        {agents.map(({ id, name }, index) => (
          <p key={id} className={cn("flex h-14 items-center gap-3.5 rounded-2xl px-4", index === 0 && "bg-muted")}>
            <McpAgentLogo agent={id} size={22} />
            <span className="flex-1">{name}</span>
            {index === 0 && <HugeiconsIcon icon={Tick02Icon} className="size-5" />}
          </p>
        ))}
      </Window>
    </div>
  );
}

function Database() {
  const t = useTranslations("ChangelogFigures");
  const tField = useTranslations("Field");
  const tDatabase = useTranslations("PageDatabase");
  const format = useFormatter();
  const euros = (amount: number) => format.number(amount, { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
  const quotes: { name: string; amount: number; status: string; tone: string; due: string }[] = [
    { name: "Studio Marée", amount: 4200, status: t("quotePlanned"), tone: "bg-[#e0edff] text-[#1a4f9c] dark:bg-[#1d3150] dark:text-[#a9cbff]", due: "2027-01-08" },
    { name: "Atelier Nord", amount: 2850, status: t("quoteReviewed"), tone: "bg-[#def3e4] text-[#1c6034] dark:bg-[#1c3625] dark:text-[#a3dcb6]", due: "2027-01-12" },
    { name: "Coop des Halles", amount: 6100, status: t("quoteToReview"), tone: "bg-[#fcebc8] text-[#74510a] dark:bg-[#3b2f13] dark:text-[#ecd08f]", due: "2027-01-19" },
  ];
  const row = "grid grid-cols-[1.3fr_1fr] items-center gap-4 border-b border-border @xl/panel:grid-cols-[1.4fr_1fr_1fr_0.9fr]";
  const wide = "hidden @xl/panel:block";
  return (
    <Window className={cn("pt-7", GUTTER)}>
      <p className="mb-4 text-2xl font-medium tracking-tight">{t("quotes")}</p>
      <div className={cn(row, "pb-3 text-sm text-muted-foreground")}>
        <span>{t("quoteName")}</span>
        <span className="text-right">{t("quoteAmount")}</span>
        <span className={wide}>{tField("status")}</span>
        <span className={wide}>{tField("dueDate")}</span>
      </div>
      {quotes.map((quote) => (
        <div key={quote.name} className={cn(row, "h-15")}>
          <span className="truncate">{quote.name}</span>
          <span className="text-right tabular-nums">{euros(quote.amount)}</span>
          <span className={wide}><span className={cn("rounded-md px-2 py-1 text-sm", quote.tone)}>{quote.status}</span></span>
          <span className={cn(wide, "text-muted-foreground")}>
            {format.dateTime(new Date(`${quote.due}T12:00:00Z`), { day: "numeric", month: "short", timeZone: "UTC" })}
          </span>
        </div>
      ))}
      <div className={cn(row, "border-0 pt-4 font-medium")}>
        <span className="font-normal text-muted-foreground">{tDatabase("calculationSum")}</span>
        <span className="text-right tabular-nums">{euros(quotes.reduce((sum, { amount }) => sum + amount, 0))}</span>
      </div>
    </Window>
  );
}

function SmartFill() {
  const t = useTranslations("ChangelogFigures");
  const tIssue = useTranslations("IssueUI");
  const tPriority = useTranslations("Priority");
  return (
    <Window className={cn("pt-7", GUTTER)}>
      <p className="flex items-center gap-2 text-sm font-medium text-primary">
        <HugeiconsIcon icon={SMART_FILL_ICON} className="size-4.5" />
        {tIssue("smartFillChip")}
      </p>
      <p className="mt-3 text-xl leading-snug font-medium @xl/panel:text-2xl">{t("issueExpiredCard")}</p>
      <p className="mt-3 text-base leading-relaxed text-muted-foreground">{t("smartFillDraft")}</p>
      <div className="mt-6 flex flex-wrap gap-2">
        <Pill><PriorityIndicator priority="high" className="size-4" />{tPriority("high")}</Pill>
        <Pill><EffortIndicator effort="s" className="text-foreground" /></Pill>
        <CategoryPill category="bug" />
        <Pill><Avatar who="alice" className="size-5" />{PEOPLE.alice.name}</Pill>
        <Pill><HugeiconsIcon icon={Target01Icon} className="size-4 text-[#7059c4] dark:text-[#a797e6]" />{t("objectiveLaunch")}</Pill>
      </div>
    </Window>
  );
}

function PullRequestTitle({ title }: { title: string }) {
  return (
    <p className={cn("flex items-center gap-2.5 border-b border-border py-5 font-medium", GUTTER)}>
      <HugeiconsIcon icon={PULL_REQUEST_ICON} className="size-5 shrink-0 text-[#00853f] dark:text-[#4cc282]" />
      <span className="truncate">{title}</span>
      <span className="font-normal text-muted-foreground">#128</span>
    </p>
  );
}

function PullRequestComments() {
  const t = useTranslations("ChangelogFigures");
  const comments: { who: Person; text: string }[] = [
    { who: "alice", text: t("prComment") },
    { who: "camille", text: t("prReply") },
  ];
  return (
    <Window>
      <PullRequestTitle title={t("commitKeepCart")} />
      <div className="border-b border-border font-mono text-[13px] leading-7">
        <p className={cn("truncate bg-[#fdeceb] text-[#8c2a22] dark:bg-[#3a1f1d] dark:text-[#f0b3ad]", GUTTER)}>- cart.clear()</p>
        <p className={cn("truncate bg-[#e6f5ea] text-[#1c6034] dark:bg-[#1c3625] dark:text-[#a3dcb6]", GUTTER)}>+ if (paid) cart.clear()</p>
      </div>
      <ul className={cn("flex flex-col gap-5 pt-5", GUTTER)}>
        {comments.map(({ who, text }) => (
          <li key={who} className="flex gap-3">
            <Avatar who={who} />
            <span>
              <span className="block font-medium">{PEOPLE[who].name}</span>
              <span className="mt-0.5 block">{text}</span>
            </span>
          </li>
        ))}
      </ul>
    </Window>
  );
}

function MentionCard() {
  const t = useTranslations("ChangelogFigures");
  const tPriority = useTranslations("Priority");
  return (
    <Window className={cn("pt-8", GUTTER)}>
      <p className="text-3xl font-medium tracking-tight">{t("checkoutPage")}</p>
      <p className="mt-4 text-base leading-7">
        {t.rich("mentionWaiting", {
          issue: () => <MentionChip type="issue" id="figure-issue" label="AUR-42" status="in_progress" />,
        })}
      </p>
      <div className="mt-3 rounded-2xl border border-border p-4.5 shadow-lg">
        <p className="flex items-center gap-2"><StatusIndicator status="in_progress" /><Reference>AUR-42</Reference></p>
        <p className="mt-2 text-base font-medium">{t("issueExpiredCard")}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Pill><PriorityIndicator priority="high" className="size-4" />{tPriority("high")}</Pill>
          <CategoryPill category="bug" />
          <Avatar who="alice" className="ml-auto size-7" />
        </div>
      </div>
    </Window>
  );
}

function LivePage() {
  const t = useTranslations("ChangelogFigures");
  const items: { text: string; caret?: ReactNode }[] = [
    { text: t("liveNotify"), caret: <NamedCaret name={PEOPLE.alice.name} className="bg-[#1f7ae0]" /> },
    { text: t("liveCheck"), caret: <NamedCaret name={PEOPLE.tom.name} className="bg-[#c2410c]" /> },
    { text: t("issueEmails") },
  ];
  return (
    <Window className={cn("pt-6", GUTTER)}>
      <span className="flex justify-end">
        {(["camille", "alice", "tom"] as const).map((who) => (
          <Avatar key={who} who={who} className="-ml-2 size-8 ring-2 ring-background" />
        ))}
      </span>
      <p className="mt-1 text-3xl font-medium tracking-tight">{t("checkoutPage")}</p>
      <p className="mt-4 text-base leading-7">{t("guestIntro")}</p>
      <p className="mt-5 text-xl font-medium">{t("guestNext")}</p>
      <ul className="mt-4 list-disc space-y-4 pl-5 text-base">
        {items.map(({ text, caret }) => <li key={text}>{text}{caret}</li>)}
      </ul>
    </Window>
  );
}

function SearchByMeaning() {
  const t = useTranslations("ChangelogFigures");
  const tPicker = useTranslations("Picker");
  return (
    <Window>
      <p className={cn("flex items-center gap-3 border-b border-border py-5 text-base", GUTTER)}>
        <HugeiconsIcon icon={Search01Icon} className="size-5 shrink-0 text-muted-foreground" />
        <span className="truncate">{t("searchQuery")}</span>
        <span className="-ml-2 h-6 w-px bg-foreground" />
      </p>
      <div className={cn("pt-5", GUTTER)}>
        <p className="mb-1 text-sm text-muted-foreground">{tPicker("relatedByMeaning")}</p>
        <IssueRow number={42} title={t("issueExpiredCard")} status="in_progress" />
        <IssueRow number={37} title={t("issueDeclined")} status="in_review" />
        <IssueRow number={31} title={t("commitShowError")} status="todo" />
        <IssueRow number={18} title={t("liveCheck")} status="done" />
      </div>
    </Window>
  );
}

function Routine() {
  const t = useTranslations("ChangelogFigures");
  const tRoutines = useTranslations("Routines");
  const tStatus = useTranslations("Status");
  const tPriority = useTranslations("Priority");
  return (
    <Window className={cn("pt-7", GUTTER)}>
      <HugeiconsIcon icon={ROUTINE_ICON} className="size-6 text-muted-foreground" />
      <p className="mt-3 text-2xl font-medium tracking-tight">{tRoutines("example_triage_title")}</p>
      <p className="mt-6 text-sm text-muted-foreground">{tRoutines("triggerWhen")}</p>
      <div className="mt-2.5 flex flex-wrap gap-2">
        <Pill>{tRoutines("event_issue_status_changed")}</Pill>
        <Pill><StatusIndicator status="triage" className="size-4.5" />{tStatus("triage")}</Pill>
        <Pill><PriorityIndicator priority="high" className="size-4" />{tPriority("high")}</Pill>
      </div>
      <p className="mt-6 flex gap-3 rounded-2xl bg-muted p-4 text-base">
        <NumoFace className="mt-0.5 w-6 shrink-0" />
        {t("routineInstruction")}
      </p>
    </Window>
  );
}

function Review() {
  const t = useTranslations("ChangelogFigures");
  const tPr = useTranslations("PullRequests");
  const done = (label: string) => (
    <span className="flex items-center gap-1.5 text-sm font-medium text-[#00763a] dark:text-[#4cc282]">
      <HugeiconsIcon icon={CheckmarkCircle02Icon} className="size-4.5" />
      {label}
    </span>
  );
  const row = cn("flex h-15 items-center justify-between gap-4 border-b border-border", GUTTER);
  return (
    <Window>
      <PullRequestTitle title={t("commitKeepCart")} />
      <p className={row}>
        <span className="flex items-center gap-2.5"><Avatar who="alice" className="size-7" />{PEOPLE.alice.name}</span>
        {done(tPr("badgeApproved"))}
      </p>
      <p className={row}><span>{tPr("insightChecks")}</span>{done(tPr("checkStateSuccess"))}</p>
      <p className={row}><span>{tPr("insightBranch")}</span>{done(tPr("badgeUpToDate"))}</p>
      <div className={GUTTER}>
        <IssueRow number={42} title={t("issueExpiredCard")} status="in_review" className="h-15" />
      </div>
    </Window>
  );
}

function Usage() {
  const t = useTranslations("ChangelogFigures");
  const tBilling = useTranslations("Billing");
  const tNav = useTranslations("Nav");
  const format = useFormatter();
  const percent = (value: number) => format.number(value, { style: "percent" });
  const parts = [
    { label: "Numo", share: 0.21, color: "bg-[#7059c4]" },
    { label: tBilling("historyFeatureSmartFill"), share: 0.11, color: "bg-[#3b82f6]" },
    { label: tNav("routines"), share: 0.06, color: "bg-[#f59e0b]" },
  ];
  return (
    <Window className={cn("pt-7", GUTTER)}>
      <p className="font-medium">{tBilling("budgetTitle")}</p>
      <p className="mt-3 flex flex-wrap items-baseline gap-x-2">
        <span className="text-4xl font-medium tracking-tight tabular-nums">{percent(0.62)}</span>
        <span className="text-muted-foreground">{t("usageLeft")}</span>
      </p>
      <span className="mt-5 flex h-3 gap-0.5 overflow-hidden rounded-full bg-muted">
        {parts.map(({ label, share, color }) => <span key={label} className={color} style={{ width: `${share * 100}%` }} />)}
      </span>
      <ul className="mt-4 divide-y divide-border">
        {parts.map(({ label, share, color }) => (
          <li key={label} className="flex items-center gap-2.5 py-3.5">
            <span className={cn("size-2.5 rounded-full", color)} />
            <span className="flex-1 truncate">{label}</span>
            <span className="text-muted-foreground tabular-nums">{percent(share)}</span>
          </li>
        ))}
      </ul>
    </Window>
  );
}

const LAUNCH_COLOR = "#7059c4";

function Objective() {
  const t = useTranslations("ChangelogFigures");
  const tObjective = useTranslations("Objectives");
  return (
    <Window className={cn("pt-7", GUTTER)}>
      <p className="flex items-center gap-3 text-lg font-medium">
        <ObjectiveIconBadge color={LAUNCH_COLOR} className="size-9 shrink-0 rounded-xl" iconClassName="size-5" />
        <span className="truncate">{t("objectiveLaunch")}</span>
      </p>
      <p className="mt-6 flex items-center gap-2 font-medium text-[#00763a] dark:text-[#4cc282]">
        <HugeiconsIcon icon={CheckmarkCircle02Icon} className="size-5" />
        {tObjective("momentumTargetOnTrack")}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">{tObjective("momentumTargetProgress", { progress: 64, elapsed: 55 })}</p>
      <svg viewBox="0 0 300 150" fill="none" preserveAspectRatio="none" className="mt-5 h-40 w-full overflow-visible">
        <path d="M0 148 300 6" className="stroke-foreground/25" strokeWidth="1.5" strokeDasharray="5 5" vectorEffect="non-scaling-stroke" />
        <path d="M0 148C30 144 36 128 62 122C92 115 96 92 118 86C142 79 146 62 166 57L166 150H0Z" fill={LAUNCH_COLOR} fillOpacity="0.12" />
        <path d="M0 148C30 144 36 128 62 122C92 115 96 92 118 86C142 79 146 62 166 57" stroke={LAUNCH_COLOR} strokeWidth="2.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
    </Window>
  );
}

function Tabs() {
  const t = useTranslations("ChangelogFigures");
  const tStatus = useTranslations("Status");
  const columns: { status: IssueStatus; issues: { number: number; title: string; who: Person }[] }[] = [
    { status: "in_progress", issues: [{ number: 42, title: t("issueExpiredCard"), who: "alice" }, { number: 44, title: t("issuePromo"), who: "tom" }] },
    { status: "in_review", issues: [{ number: 37, title: t("issueDeclined"), who: "camille" }, { number: 45, title: t("issueEmails"), who: "noah" }] },
  ];
  const tab = "flex h-10 min-w-0 items-center gap-2 rounded-xl px-3 text-sm font-medium";
  return (
    <Window className="bg-muted">
      <div className="flex gap-1.5 p-2">
        <span className={cn(tab, "bg-background")}><ProjectOrb seed={AURORA_ORB} className="size-5 rounded-md" />Aurora</span>
        <span className={cn(tab, "text-muted-foreground")}><HugeiconsIcon icon={PULL_REQUEST_ICON} className="size-4.5 shrink-0" />#128</span>
        <span className={cn(tab, "text-muted-foreground")}><NumoFace className="w-5.5 shrink-0" outlineWidth={3} />Numo</span>
      </div>
      <div className="mx-2 grid h-full gap-4 rounded-t-2xl bg-background p-5 @xl/panel:grid-cols-2">
        {columns.map(({ status, issues }, index) => (
          <div key={status} className={cn("flex-col gap-2.5", index === 0 ? "flex" : "hidden @xl/panel:flex")}>
            <p className="mb-1 flex items-center gap-2 text-sm font-medium"><StatusIndicator status={status} />{tStatus(status)}</p>
            {issues.map(({ number, title, who }) => (
              <div key={number} className="rounded-2xl border border-border p-4">
                <p className="flex items-center justify-between"><Reference>AUR-{number}</Reference><Avatar who={who} className="size-6" /></p>
                <p className="mt-1.5 font-medium">{title}</p>
              </div>
            ))}
          </div>
        ))}
      </div>
    </Window>
  );
}

function Connections() {
  const t = useTranslations("ChangelogFigures");
  const services = [
    { id: "notion", name: "Notion", connected: true },
    { id: "figma", name: "Figma", connected: true },
    { id: "linear", name: "Linear" },
    { id: "sentry", name: "Sentry" },
    { id: "google-drive", name: "Google Drive" },
  ];
  return (
    <Window className={cn("pt-6", GUTTER)}>
      <p className="mb-2 flex h-11 items-center gap-2.5 rounded-full bg-muted px-4 text-muted-foreground">
        <HugeiconsIcon icon={Search01Icon} className="size-4.5" />
        {t("serviceSearch")}
      </p>
      {services.map(({ id, name, connected }) => (
        <p key={id} className="flex h-15 items-center gap-3.5 border-b border-border text-base">
          <McpServiceLogo service={id} className="size-6" />
          <span className="flex-1">{name}</span>
          <HugeiconsIcon
            icon={connected ? CheckmarkCircle02Icon : Add01Icon}
            className={cn("size-5", connected ? "text-[#00763a] dark:text-[#4cc282]" : "text-muted-foreground")}
          />
        </p>
      ))}
    </Window>
  );
}

function Relations() {
  const t = useTranslations("ChangelogFigures");
  const tRelations = useTranslations("Relations");
  const label = "mt-5 flex items-center gap-2 text-sm text-muted-foreground";
  return (
    <Window className={cn("pt-7", GUTTER)}>
      <p className="flex items-center gap-3 text-lg font-medium">
        <ObjectiveIconBadge color={LAUNCH_COLOR} className="size-9 shrink-0 rounded-xl" iconClassName="size-5" />
        <span className="truncate">{t("objectiveLaunch")}</span>
      </p>
      <p className={label}><RelationIcon relation="blocked_by" />{tRelations("blocked_by")}</p>
      <IssueRow number={42} title={t("issueExpiredCard")} status="in_progress" className="border-b border-border" />
      <p className={label}><RelationIcon relation="blocks" />{tRelations("blocks")}</p>
      <p className="flex items-center gap-2.5 border-b border-border py-3">
        <ObjectiveIconBadge color="#0f9d6b" className="size-6 shrink-0 rounded-md" iconClassName="size-3.5" />
        <span className="truncate">{t("objectiveAbroad")}</span>
      </p>
      <p className={label}><RelationIcon relation="related" />{tRelations("related")}</p>
      <IssueRow number={44} title={t("issuePromo")} status="todo" />
    </Window>
  );
}

/** A code agent's conversation on an issue, stopped on a permission to give. */
function CodeAgentRun() {
  const t = useTranslations("ChangelogFigures");
  const tAgent = useTranslations("CodeAgent");
  const file = "checkout/card-form.tsx";
  return (
    <Window className="flex flex-col">
      <p className={cn("flex items-center gap-2.5 border-b border-border py-5 font-medium", GUTTER)}>
        <McpAgentLogo agent="claude" size={22} />
        <Reference>AUR-42</Reference>
        <span className="truncate">{t("issueExpiredCard")}</span>
      </p>
      <div className={cn("flex flex-col gap-3.5 pt-5 text-muted-foreground", GUTTER)}>
        <p className="flex items-center gap-2">
          <HugeiconsIcon icon={ViewIcon} className="size-4.5 shrink-0" />
          <span className="truncate">{tAgent("toolReadDone", { path: file })}</span>
        </p>
        <p className="flex items-center gap-2">
          <HugeiconsIcon icon={FileEditIcon} className="size-4.5 shrink-0" />
          <span className="truncate">{tAgent("toolEditDone", { path: file })}</span>
        </p>
      </div>
      <div className="mx-4 mt-6 flex flex-col gap-3 rounded-2xl bg-control p-4">
        <p className="flex items-center gap-2 text-sm font-medium">
          <HugeiconsIcon icon={SecurityCheckIcon} className="size-4 shrink-0 text-muted-foreground" />
          {tAgent("approvalTitle", { tool: "Bash" })}
        </p>
        <p className="rounded-md bg-surface-sunken px-3 py-2 font-mono text-xs leading-relaxed">npm test checkout</p>
        <p className="flex justify-end gap-2">
          <Button variant="outline" size="sm">{tAgent("approvalDeny")}</Button>
          <Button size="sm">{tAgent("approvalAllow")}</Button>
        </p>
      </div>
    </Window>
  );
}

/** The computers a code agent can run on, as the account settings list them. */
function Computers() {
  const t = useTranslations("CodeMachines");
  const computers = [
    { name: "MacBook Air", kind: t("kindDesktop"), icon: LaptopIcon, online: true },
    { name: "Mac mini", kind: t("kindRunner"), icon: HddIcon, online: true },
    { name: "VPS", kind: t("kindRunner"), icon: ServerStack01Icon, online: false },
  ];
  return (
    <Window className={cn("pt-7", GUTTER)}>
      <p className="mb-3 flex items-center justify-between gap-3">
        <span className="text-lg font-medium">{t("title")}</span>
        <Button size="sm" className="hidden @xl/panel:inline-flex"><HugeiconsIcon icon={Add01Icon} />{t("addMachine")}</Button>
      </p>
      <ul className="divide-y divide-border">
        {computers.map(({ name, kind, icon, online }) => (
          <li key={name} className="flex items-center gap-4 py-3.5">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-muted">
              <HugeiconsIcon icon={icon} className="size-5.5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{name}</span>
              <span className="block truncate text-sm text-muted-foreground">{kind}</span>
            </span>
            <span className="flex shrink-0 items-center gap-2 text-sm text-muted-foreground">
              <span className={cn("size-2 rounded-full", online ? "bg-success" : "bg-muted-foreground/50")} />
              {online ? t("online") : t("offline")}
            </span>
          </li>
        ))}
      </ul>
    </Window>
  );
}

/** A side chat, open over its main conversation, with the note its agent sent there. */
function SideChat() {
  const t = useTranslations("ChangelogFigures");
  const tAgent = useTranslations("CodeAgent");
  return (
    <Window className="flex flex-col">
      <p className={cn("flex items-center gap-2.5 py-5 font-medium", GUTTER)}>
        <HugeiconsIcon icon={ArrowLeft01Icon} className="size-4.5 shrink-0" />
        <span className="truncate">{t("sideChatTitle")}</span>
        <HugeiconsIcon icon={MoreHorizontalIcon} className="ml-auto size-4.5 shrink-0 text-muted-foreground" />
      </p>
      <div className={cn("flex flex-col gap-4", GUTTER)}>
        <p className="max-w-[88%] self-end rounded-2xl bg-[#e9e5f8] px-4 py-2.5 text-[#111111] dark:bg-[#383051] dark:text-[#ededee]">{t("sideChatAsk")}</p>
        <p>{t("sideChatReply")}</p>
        <div className="flex flex-col gap-1 border-l-2 border-border pl-3">
          <span className="flex items-center gap-1.5 text-[0.93em] text-muted-foreground">
            <HugeiconsIcon icon={MailSend01Icon} className="size-4 shrink-0" />
            {tAgent("noteToMain")}
          </span>
          <p>{t("sideChatNote")}</p>
        </div>
      </div>
      <p className="mx-4 mt-6 flex min-h-20 flex-1 gap-3 rounded-t-3xl bg-muted px-5 pt-4 text-muted-foreground">
        <HugeiconsIcon icon={Add01Icon} className="size-5" />
        {tAgent("composerPlaceholder", { cli: "Claude Code" })}
      </p>
    </Window>
  );
}

/** What runs beside a code agent: its sub-agents and a command it left in the background. */
function SubAgents() {
  const t = useTranslations("ChangelogFigures");
  const tAgent = useTranslations("CodeAgent");
  const row = "flex items-center gap-3 rounded-2xl bg-control px-4 py-3 text-[0.93em]";
  const chevron = <HugeiconsIcon icon={ArrowRight01Icon} className="size-4 shrink-0 text-muted-foreground" />;
  return (
    <Window className="flex flex-col">
      <p className={cn("flex items-center gap-2.5 border-b border-border py-5 font-medium", GUTTER)}>
        <McpAgentLogo agent="claude" size={22} />
        <Reference>AUR-42</Reference>
        <span className="truncate">{t("issueExpiredCard")}</span>
      </p>
      <div className={cn("flex flex-col gap-3 pt-5", GUTTER)}>
        <p className="mb-1">{t("subagentIntro")}</p>
        <div className={row}>
          <McpAgentLogo agent="claude" size={16} />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate font-medium">{tAgent("subagentDone")}</span>
            <span className="truncate text-muted-foreground">{t("subagentFindTask")}</span>
          </span>
          {chevron}
        </div>
        <div className={row}>
          <AgentOrb state="background" />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate font-medium">{tAgent("subagentRunning")}</span>
            <span className="truncate text-muted-foreground">{t("subagentTestTask")}</span>
          </span>
          {chevron}
        </div>
        <div className={row}>
          <AgentOrb state="background" />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate font-medium">{tAgent("backgroundCommandRunning")}</span>
            <span className="truncate font-mono text-[0.86em] text-muted-foreground">npm run dev</span>
          </span>
          <Button variant="outline" size="sm">{tAgent("backgroundCommandStop")}</Button>
        </div>
      </div>
    </Window>
  );
}

/** What `deploy/self-hosted/install.sh` prints on a server, shortened. */
const SELF_HOST_OUTPUT = [
  "→ download the release bundle (latest).",
  "→ verify its signature.",
  "✓ signed by the minddy release workflow",
  "→ pull the images of the full profile.",
  "→ apply migrations and prepare Storage.",
  "✓ minddy is running at https://tickets.example.com",
];

function SelfHost() {
  return (
    <div className={cn("h-full overflow-hidden rounded-t-3xl bg-[#17171a] pt-7 font-[family-name:ui-monospace,SFMono-Regular,Menlo,monospace] text-[13px] leading-[2] text-[#e4e4e7] @xl/panel:text-sm @xl/panel:leading-[2.2]", GUTTER)}>
      <p className="wrap-break-word"><span className="text-[#8e8e96]">$ </span>curl -fsSL https://www.minddy.app/install.sh | sudo sh</p>
      <ul className="mt-3">
        {SELF_HOST_OUTPUT.map((line) => (
          <li key={line} className="flex gap-2.5">
            <span className={line.startsWith("✓") ? "text-[#7dd3a0]" : "text-[#8e8e96]"}>{line.slice(0, 1)}</span>
            <span className="min-w-0 wrap-break-word">{line.slice(2)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const FIGURES: Record<ChangelogFigureName, () => ReactNode> = {
  invite: Invite,
  "guest-comment": GuestComment,
  "model-tiers": ModelTiers,
  "agent-conversation": AgentConversation,
  commits: Commits,
  "mention-menu": MentionMenu,
  library: Library,
  "numo-home": NumoHome,
  phone: Phone,
  "open-in-agent": OpenInAgent,
  database: Database,
  "smart-fill": SmartFill,
  "pr-comments": PullRequestComments,
  "mention-card": MentionCard,
  "live-page": LivePage,
  search: SearchByMeaning,
  routine: Routine,
  review: Review,
  usage: Usage,
  objective: Objective,
  tabs: Tabs,
  connections: Connections,
  relations: Relations,
  "code-agent": CodeAgentRun,
  computers: Computers,
  "self-host": SelfHost,
  "side-chat": SideChat,
  "sub-agents": SubAgents,
};

/** Whether this build draws the fragment a highlight names. */
export function hasChangelogFigure(name: string): boolean {
  return Object.hasOwn(FIGURES, name);
}

/** The fragment a highlight names, or nothing when this build does not have it. */
export function ChangelogFigure({ name }: { name: string }) {
  if (!hasChangelogFigure(name)) return null;
  const Figure = FIGURES[name as ChangelogFigureName];
  return <Figure />;
}
