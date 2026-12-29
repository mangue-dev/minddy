import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon, Home01Icon, InboxIcon, Menu09Icon, MoreHorizontalIcon, Search01Icon } from "@hugeicons/core-free-icons";
import { NumoFace } from "@/components/numo-face";
import { cn } from "@/lib/utils";
import { Phone } from "./app-window";
import { AgentPlace, MessageField, WorkingConversation } from "./conversation";
import { NumoChat } from "./numo-chat";

/** The mobile app's navigation bar, floating over the page (`mobile-nav`). */
function PhoneBar() {
  return (
    <div className="mx-auto mt-2 mb-6 grid h-12 w-[284px] shrink-0 grid-cols-5 place-items-center rounded-full border border-border bg-background shadow-lg">
      <HugeiconsIcon icon={Home01Icon} className="size-[22px]" />
      <HugeiconsIcon icon={Search01Icon} className="size-[22px]" />
      <HugeiconsIcon icon={InboxIcon} className="size-[22px]" />
      <NumoFace className="size-[22px] text-foreground" />
      <HugeiconsIcon icon={Add01Icon} className="size-[22px]" />
    </div>
  );
}

/** A conversation with a coding agent as the mobile app shows it, above its navigation bar. */
export function PhoneConversation({ className }: { className?: string }) {
  const t = useTranslations("LandingPage");
  const tCode = useTranslations("CodeAgent");
  return (
    <Phone className={className}>
      <p className="flex h-12 shrink-0 items-center gap-3 px-4 text-[15px] font-semibold">
        <HugeiconsIcon icon={Menu09Icon} className="size-5 shrink-0" />
        <span className="min-w-0 flex-1 truncate">{t("fig_issueExpired")}</span>
        <HugeiconsIcon icon={MoreHorizontalIcon} className="size-4 text-muted-foreground" />
      </p>
      <WorkingConversation reply className="flex-1 px-5 pt-2" />
      <MessageField running placeholder={tCode("composerPlaceholder", { cli: "Claude Code" })} className="mx-3.5" />
      <AgentPlace className="mx-3.5 shrink-0" />
      <PhoneBar />
    </Phone>
  );
}

/** Numo answering on the phone, in the sheet the app opens over the page. */
export function PhoneNumo({ className }: { className?: string }) {
  return (
    <Phone className={className}>
      <NumoChat className="min-h-0 flex-1 rounded-none" />
    </Phone>
  );
}

/** The top of an Android phone, for a figure that its card cuts. */
export function AndroidPhone({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("w-[270px] rounded-t-[40px] bg-black p-[7px] pb-0", className)}>
      <div className="relative flex h-full flex-col overflow-hidden rounded-t-[33px] bg-background text-foreground">
        <span className="absolute top-3 left-1/2 size-3 -translate-x-1/2 rounded-full bg-black" />
        <span className="flex h-9 shrink-0 items-center justify-between px-6 text-xs font-medium tabular-nums">
          9:41
          <span className="h-2.5 w-[18px] rounded-[3px] bg-current" />
        </span>
        {children}
      </div>
    </div>
  );
}
