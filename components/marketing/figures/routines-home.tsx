import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight02Icon } from "@hugeicons/core-free-icons";
import { ROUTINE_EXAMPLES, TRIGGER_ICONS, type RoutineExampleId } from "@/components/routines/routine-examples";
import { cn } from "@/lib/utils";
import { Orb } from "./app-window";
import { MessageField } from "./conversation";
import { PROJECT_NAME } from "./figure-data";

/** The examples on show: jobs that differ, on a schedule or after an event. */
const SHOWN: RoutineExampleId[] = ["triage", "duplicates", "feedback", "weeklyWrap", "dueDates", "objectives"];

/** The Routines page (`routines-home.tsx`): the field that creates one, then the app's own examples. */
export function RoutinesHome({ className }: { className?: string }) {
  const t = useTranslations("Routines");
  return (
    <div className={cn("flex flex-col gap-3 rounded-[32px] bg-background p-2.5 text-left text-sm text-foreground", className)}>
      <MessageField
        placeholder={t("homePlaceholder")}
        chips={<span className="flex h-7 items-center gap-1.5 rounded-full bg-card pr-2.5 pl-1 text-xs font-medium text-foreground/80"><Orb className="size-5 rounded-full" />{PROJECT_NAME}</span>}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        {SHOWN.map((id, index) => {
          const example = ROUTINE_EXAMPLES.find((entry) => entry.id === id)!;
          return (
            <div key={id} className={cn("flex flex-col gap-3 rounded-[22px] border border-border bg-card p-4", index > 3 && "max-sm:hidden")}>
              <HugeiconsIcon icon={example.icon} className={cn("size-5", example.tone)} />
              <span className="flex flex-1 flex-col gap-1">
                <span className="font-medium">{t(`example_${id}_title`)}</span>
                <span className="text-muted-foreground">{t(`example_${id}_desc`)}</span>
              </span>
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5"><HugeiconsIcon icon={TRIGGER_ICONS[example.trigger]} className="size-3.5" />{t(`example_${id}_when`)}</span>
                <HugeiconsIcon icon={ArrowRight02Icon} className="size-3" />
                <span className="flex items-center gap-1.5"><HugeiconsIcon icon={example.actionIcon} className="size-3.5" />{t(`example_${id}_action`)}</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
