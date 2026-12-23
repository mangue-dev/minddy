import type { ReactNode } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon, ComputerIcon, Folder01Icon, LinkSquare02Icon, ServerStack01Icon } from "@hugeicons/core-free-icons";
import { cn } from "@/lib/utils";
import { CARD_TONES } from "../card-tones";
import { PEOPLE, PULL_REQUEST } from "./figure-data";

/** What the desktop app adds to a browser tab: notifications, a count on its icon, a choice of instance. */

function AppIconImage({ size, className }: { size: number; className?: string }) {
  return <img src="/web-app-manifest-192x192.png" alt="" width={size} height={size} className={className} />;
}

/** The notifications the app sends, worded as the server words them (`lib/server/push/payload.ts`). */
export function NotificationStack() {
  const t = useTranslations("Inbox");
  const tp = useTranslations("LandingPage");
  const format = useFormatter();
  const ago = (value: number, unit: "minute" | "hour") => format.number(value, { style: "unit", unit, unitDisplay: "short" });
  const rows: { who: string; title: string; context: string; when: string }[] = [
    { who: PEOPLE.alice.name, title: t("titleMention", { target: "AUR-43" }), context: tp("fig_issueCheckout"), when: ago(2, "minute") },
    { who: "Claude Code", title: t("titlePrOpened", { target: `#${PULL_REQUEST}` }), context: tp("fig_issueExpired"), when: ago(9, "minute") },
    { who: PEOPLE.noah.name, title: t("titleComment", { target: "AUR-44" }), context: tp("fig_issuePromo"), when: ago(14, "minute") },
    { who: "Numo", title: t("titleAgentQuestion", { target: "AUR-38" }), context: tp("fig_issueApplePay"), when: ago(1, "hour") },
  ];
  return (
    <div className="flex flex-col gap-2.5 px-5 pt-8 lg:px-7 lg:pt-10">
      {rows.map(({ who, title, context, when }) => (
        <div key={who} className="flex items-center gap-3 rounded-[20px] bg-background p-3 text-[13px] leading-snug text-foreground">
          <AppIconImage size={40} className="shrink-0" />
          <span className="min-w-0 flex-1">
            <span className="flex items-baseline justify-between gap-3">
              <span className="truncate font-semibold">{who}</span>
              <span className="shrink-0 text-xs text-muted-foreground">{when}</span>
            </span>
            <span className="block truncate">{title}</span>
            <span className="block truncate text-muted-foreground">{context}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

/** The app's icon in the Dock, with the number of unread notifications. */
export function DockBadge() {
  const slot = "size-[68px] shrink-0 rounded-[17px] bg-foreground/10";
  return (
    <div className="flex h-full items-center justify-center">
      <div className="flex shrink-0 items-center gap-3.5 rounded-[30px] bg-background/60 p-3.5">
        <span className={slot} />
        <span className={slot} />
        <span className="relative shrink-0">
          <AppIconImage size={112} />
          <span className="absolute -top-2.5 -right-2.5 flex size-10 items-center justify-center rounded-full bg-[#ff3b30] text-xl font-medium text-white">3</span>
        </span>
        <span className={slot} />
        <span className={slot} />
      </div>
    </div>
  );
}

/** The screen where the app asks which minddy it opens (`server-choice.tsx`), in its narrow layout. */
export function InstanceChoice() {
  const t = useTranslations("DesktopWelcome");
  const choices: { tone: keyof typeof CARD_TONES; icon: typeof ComputerIcon; title: string; body: string; external?: boolean }[] = [
    { tone: "mint", icon: ComputerIcon, title: t("installTitle"), body: t("installBody") },
    { tone: "peach", icon: ServerStack01Icon, title: t("serverInstallTitle"), body: t("serverInstallBody"), external: true },
    { tone: "lavender", icon: Folder01Icon, title: t("existingTitle"), body: t("existingBody") },
  ];
  return (
    <Sheet>
      <p className="font-display text-2xl font-semibold tracking-tight">{t("selfHostHeading")}</p>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t("selfHostLead")}</p>
      <div className="mt-6 grid gap-3">
        {choices.map(({ tone, icon, title, body, external }) => (
          <span key={title} className={cn("flex items-center gap-4 rounded-lg p-4", CARD_TONES[tone])}>
            <span className="flex size-11 shrink-0 items-center justify-center rounded-md bg-background/70">
              <HugeiconsIcon icon={icon} className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold tracking-tight">{title}</span>
              <span className="mt-1 block text-sm leading-relaxed opacity-70">{body}</span>
            </span>
            <HugeiconsIcon icon={external ? LinkSquare02Icon : ArrowRight01Icon} className="size-4 shrink-0 opacity-60" />
          </span>
        ))}
      </div>
    </Sheet>
  );
}

function Sheet({ children }: { children: ReactNode }) {
  return <div className="mx-5 mt-8 origin-top rounded-t-[24px] bg-background px-6 pt-7 text-foreground lg:mx-7 lg:mt-10">{children}</div>;
}
