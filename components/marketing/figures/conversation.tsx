import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import {
  Add01Icon,
  ArrowDown01Icon,
  ArrowRight01Icon,
  Cancel01Icon,
  ChevronsLeftRightIcon,
  Clock01Icon,
  Copy01Icon,
  FileCodeIcon,
  FileSearchIcon,
  LaptopIcon,
  Mic01Icon,
} from "@hugeicons/core-free-icons";
import { AgentOrb } from "@/components/agent-orb";
import { McpAgentLogo } from "@/components/mcp-agent-logo";
import { cn } from "@/lib/utils";
import { Orb } from "./app-window";

/**
 * A conversation as minddy draws it, with an agent or with Numo: the pieces
 * (message, work header, answer, actions, changed files, message field) carry
 * the classes of `components/assistant/` and `components/code-agent/`, and
 * their labels are the app's own. Server-rendered and static, but for the
 * orb of the action that runs.
 */

/** What the reader wrote (`components/ai-elements/message.tsx`). */
export function UserMessage({ children }: { children: ReactNode }) {
  return (
    <p className="ml-auto w-fit max-w-[85%] rounded-xl bg-[color-mix(in_oklab,var(--primary)_14%,var(--background))] px-4 py-2 text-sm leading-relaxed">
      {children}
    </p>
  );
}

/** How long the agent worked, or has been working, above its answer. */
export function WorkHeader({ children, done }: { children: ReactNode; done?: boolean }) {
  return (
    <p className="flex items-center gap-1.5 border-b border-border pb-2.5 text-sm text-muted-foreground">
      <span className={cn("min-w-0", !done && "text-shimmer motion-reduce:animate-none")}>{children}</span>
      {done && <HugeiconsIcon icon={ArrowDown01Icon} className="size-3.5 shrink-0" />}
    </p>
  );
}

export function Answer({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("text-sm leading-relaxed", className)}>{children}</p>;
}

export function CopyMark() {
  return <HugeiconsIcon icon={Copy01Icon} className="size-4 text-muted-foreground" />;
}

/** One line of what the agent did, or is doing (`tool-call-display.tsx`). */
export function ActionLine({ icon, children, chevron, running }: {
  /** The icon of a finished action; a running one shows its orb. */
  icon?: IconSvgElement; children: ReactNode; chevron?: boolean; running?: boolean;
}) {
  return (
    <p className="flex items-center gap-2 py-0.5 text-sm leading-relaxed text-muted-foreground">
      {running ? <AgentOrb state="working" /> : icon ? <HugeiconsIcon icon={icon} className="size-4 shrink-0" /> : null}
      <span className={cn("min-w-0 truncate", running && "text-shimmer motion-reduce:animate-none")}>{children}</span>
      {chevron && <HugeiconsIcon icon={ArrowRight01Icon} className="size-3.5 shrink-0" />}
    </p>
  );
}

const CHANGED_FILES = [
  { name: "payment-form.tsx", additions: 28, deletions: 6 },
  { name: "payment-form.test.tsx", additions: 41, deletions: 0 },
];

/** The files a turn changed (`code-file-changes.tsx`), with their line counts. */
export function ChangedFiles({ folder = "components/checkout/", className }: { folder?: string; className?: string }) {
  const t = useTranslations("CodeAgent");
  return (
    <div className={cn("rounded-2xl bg-control", className)}>
      <p className="flex items-center gap-1.5 px-4 py-2.5 text-sm text-muted-foreground">
        <HugeiconsIcon icon={ArrowDown01Icon} className="size-3.5 shrink-0" />
        {t("filesEdited", { count: CHANGED_FILES.length })}
      </p>
      <div className="flex flex-col gap-0.5 px-1.5 pb-1.5">
        {CHANGED_FILES.map((file) => (
          <p key={file.name} className="flex min-h-9 items-center gap-2 px-3 py-2 text-xs">
            <HugeiconsIcon icon={FileCodeIcon} className="size-4 shrink-0 text-sky-600 dark:text-sky-400" />
            <span className="min-w-0 flex-1 truncate font-mono">
              <span className="text-muted-foreground">{folder}</span>
              <span className="font-medium">{file.name}</span>
            </span>
            <LineCounts {...file} />
          </p>
        ))}
      </div>
    </div>
  );
}

export function LineCounts({ additions, deletions, className }: { additions: number; deletions: number; className?: string }) {
  return (
    <span className={cn("flex shrink-0 items-center gap-1 text-xs tabular-nums", className)}>
      <span className="text-success">+{additions}</span>
      {deletions > 0 && <span className="text-destructive">−{deletions}</span>}
    </span>
  );
}

/** The message field (`chat-input.tsx`). `running` adds the stop button. */
export function MessageField({
  placeholder,
  running,
  chips,
  className,
}: {
  placeholder: string;
  running?: boolean;
  chips?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("rounded-[26px] bg-control text-sm text-muted-foreground", className)}>
      {chips && <div className="flex flex-wrap gap-1.5 px-3 pt-3">{chips}</div>}
      <div className="flex h-[52px] items-center gap-1.5 px-2.5">
        <span className="flex size-8 shrink-0 items-center justify-center"><HugeiconsIcon icon={Add01Icon} className="size-4" /></span>
        <span className="min-w-0 flex-1 truncate">{placeholder}</span>
        <span className="flex size-8 shrink-0 items-center justify-center"><HugeiconsIcon icon={Mic01Icon} className="size-4" /></span>
        {running && (
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary">
            <span className="size-3 rounded-[4px] bg-primary-foreground" />
          </span>
        )}
      </div>
    </div>
  );
}

/** Where the agent runs, then its model and how hard it thinks (`code-model-picker.tsx`). */
export function AgentPlace({ className }: { className?: string }) {
  const t = useTranslations("Agent");
  return (
    <div className={cn("flex h-12 items-center justify-between gap-2 px-4 text-xs font-medium whitespace-nowrap text-foreground/80", className)}>
      <span className="flex min-w-0 items-center gap-1.5">
        <Orb />
        <HugeiconsIcon icon={LaptopIcon} className="size-3.5 shrink-0" />
        <span className="truncate">MacBook Pro</span>
      </span>
      <span className="flex shrink-0 items-center gap-1.5">
        <McpAgentLogo agent="claude" size={16} />
        Opus
        <span className="text-muted-foreground">{t("reasoningHigh")}</span>
        <HugeiconsIcon icon={ArrowDown01Icon} className="size-3.5 text-muted-foreground" />
      </span>
    </div>
  );
}

/** The assistant's header (`assistant-shell.tsx`): history and size, the Chat and Code tabs, a new conversation, close. */
export function PanelHeader({ mode, handle, className }: { mode: "chat" | "code"; handle?: boolean; className?: string }) {
  const t = useTranslations("CodeAgent");
  const button = "flex size-8 shrink-0 items-center justify-center";
  return (
    <div className={cn("relative flex shrink-0 items-center gap-1 px-4 py-4 text-sm", className)}>
      {handle && <span className="absolute top-1.5 left-1/2 h-1 w-11 -translate-x-1/2 rounded-full bg-foreground/20" />}
      <span className={button}><HugeiconsIcon icon={Clock01Icon} className="size-4" /></span>
      <span className={cn(button, handle && "invisible")}><HugeiconsIcon icon={ChevronsLeftRightIcon} className="size-4" /></span>
      <span className="mx-auto flex h-10 items-stretch gap-1">
        {(["chat", "code"] as const).map((key) => (
          <span
            key={key}
            className={cn(
              "relative flex items-center px-4 font-medium",
              key === mode ? "after:absolute after:inset-x-2 after:-bottom-1 after:h-0.5 after:rounded-full after:bg-foreground" : "text-foreground/60",
            )}
          >
            {t(key === "chat" ? "modeChat" : "tab")}
          </span>
        ))}
      </span>
      <span className={button}><HugeiconsIcon icon={Add01Icon} className="size-4" /></span>
      <span className={button}><HugeiconsIcon icon={Cancel01Icon} className="size-4" /></span>
    </div>
  );
}

/** AUR-42 being fixed: the request, the first findings, the test that runs. */
export function WorkingConversation({ reply, className }: { reply?: boolean; className?: string }) {
  const t = useTranslations("LandingPage");
  const tAgent = useTranslations("Agent");
  const tTools = useTranslations("ToolCall");
  const tCode = useTranslations("CodeAgent");
  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <UserMessage>{t("fig_ask")}</UserMessage>
      <span className="h-6" />
      <WorkHeader>{tAgent("workingSinceMinutes", { minutes: 1, seconds: 12 })}</WorkHeader>
      <Answer>{t("fig_working")}</Answer>
      <ActionLine icon={FileSearchIcon} chevron>
        {tTools("summaryLookup", { count: 2 })}, {tTools("summaryUpdate", { count: 1 })}
      </ActionLine>
      {reply ? <UserMessage>{t("fig_reply")}</UserMessage> : <Answer>{t("fig_addingTest")}</Answer>}
      <ActionLine running>{tCode("toolCommandRunning", { command: "pnpm vitest payment" })}</ActionLine>
    </div>
  );
}

/** The same conversation once the pull request is open. */
export function FinishedConversation({ folder, className }: { folder?: string; className?: string }) {
  const t = useTranslations("LandingPage");
  const tAgent = useTranslations("Agent");
  return (
    <div className={cn("flex flex-col", className)}>
      <UserMessage>{t("fig_ask")}</UserMessage>
      <div className="mt-12"><WorkHeader done>{tAgent("workedForMinutes", { minutes: 3, seconds: 8 })}</WorkHeader></div>
      <Answer className="mt-3">{t("fig_answer")}</Answer>
      <span className="mt-3"><CopyMark /></span>
      <ChangedFiles folder={folder} className="mt-7" />
    </div>
  );
}
