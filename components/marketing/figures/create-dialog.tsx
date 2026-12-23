"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon, ArrowDown01Icon, Cancel01Icon, Mic01Icon } from "@hugeicons/core-free-icons";
import { SMART_FILL_ICON } from "@/components/feature-icons";
import { StatusIndicator } from "@/components/issue-indicators";
import { cn } from "@/lib/utils";
import { Orb } from "./app-window";
import { PROJECT_KEY, PROJECT_NAME } from "./figure-data";

/** A switch as the app draws it (`components/ui/switch.tsx`), without its behavior. */
function SwitchMark({ on }: { on?: boolean }) {
  return (
    <span className={cn("flex h-5 w-[34px] shrink-0 items-center rounded-full p-0.5", on ? "justify-end bg-primary" : "bg-control")}>
      <span className={cn("size-4 rounded-full shadow-sm", on ? "bg-primary-foreground" : "bg-card dark:bg-foreground")} />
    </span>
  );
}

/**
 * The dialog that creates an issue from one sentence, with the classes of
 * `create-issue-dialog.tsx`. It leaves out the shortcuts the app shows beside
 * its controls. In a narrow place the switch has its own row, as the app does
 * on a phone.
 */
export function CreateDialog({ children, number = 42, pressed, className }: { children: ReactNode; number?: number; pressed?: boolean; className?: string }) {
  const t = useTranslations("IssueUI");
  const tCreation = useTranslations("Creation");
  const tStatus = useTranslations("Status");
  const round = "flex size-8 shrink-0 items-center justify-center text-muted-foreground";
  return (
    <div className={cn("@container", className)}>
    <div className="relative flex flex-col rounded-[2rem] bg-card px-[26px] pt-[60px] pb-4 text-left text-sm text-foreground ring-1 ring-border @max-lg:rounded-3xl @max-lg:px-4 @max-lg:pt-14">
      <span className="absolute top-4 left-4 flex h-7 items-center gap-1.5 rounded-full bg-control px-2.5 @max-lg:top-3 @max-lg:left-3">
        <span className="text-muted-foreground">{tCreation("createIn")}</span>
        <Orb className="rounded-[5px]" />
        {PROJECT_NAME}
        <HugeiconsIcon icon={ArrowDown01Icon} className="size-3.5 text-muted-foreground" />
      </span>
      <span className="absolute top-4 right-4 flex size-7 items-center justify-center rounded-full bg-control text-muted-foreground @max-lg:top-3 @max-lg:right-3">
        <HugeiconsIcon icon={Cancel01Icon} className="size-4" />
      </span>
      <p className="min-h-16 leading-normal">{children}</p>
      <div className="mt-4 -mx-2.5 flex items-center gap-4 @max-lg:mx-0 @max-lg:flex-col @max-lg:items-stretch @max-lg:gap-2">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 whitespace-nowrap">
          <span className="flex h-8 items-center gap-1.5 rounded-full bg-control pr-2.5 pl-1.5">
            <StatusIndicator status="backlog" className="size-[19px]" />
            {tStatus("backlog")}
          </span>
          <span className="flex h-8 items-center gap-1.5 rounded-full border border-dashed border-input pr-3 pl-2">
            <HugeiconsIcon icon={Add01Icon} className="size-4 text-muted-foreground" />
            {t("addProperty")}
          </span>
        </div>
        <span className="flex h-8 shrink-0 items-center gap-2 text-primary">
          <HugeiconsIcon icon={SMART_FILL_ICON} className="size-4 shrink-0" />
          <span className="@max-lg:flex-1">{t("smartFillRest")}</span>
          <SwitchMark on />
        </span>
      </div>
      <div className="mt-8 flex items-center gap-3 @max-lg:mt-4 @max-lg:gap-2">
        <span className={cn(round, "-ml-2")}><HugeiconsIcon icon={Mic01Icon} className="size-4" /></span>
        <span className={round}><HugeiconsIcon icon={Add01Icon} className="size-4" /></span>
        <span className="ml-auto flex items-center gap-4 @max-lg:hidden">
          {t("createMore")}
          <SwitchMark />
        </span>
        <span
          className={cn(
            "ml-1 -mr-2.5 flex gap-px font-medium whitespace-nowrap text-primary-foreground transition-transform duration-150 @max-lg:mr-0 @max-lg:ml-auto",
            pressed && "scale-95",
          )}
        >
          <span className="flex h-9 items-center rounded-l-full bg-primary px-3">{t("createIdentifier", { identifier: `${PROJECT_KEY}-${number}` })}</span>
          <span className="flex size-9 items-center justify-center rounded-r-full bg-primary">
            <HugeiconsIcon icon={ArrowDown01Icon} className="size-4 -translate-x-px" />
          </span>
        </span>
      </div>
    </div>
    </div>
  );
}
