"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { Alert01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { useTranslations } from "next-intl";
import Link from "@/components/app-link";
import { useIsAdmin } from "@/lib/use-is-admin";

const AI_SETTINGS_HREF = "/settings?tab=ai";

/**
 * Home without AI (MIN-851): where Numo's composer would stand, a way to
 * bring it back. AI is decided per person, so the link always leads to the
 * reader's own AI settings.
 *
 * A member sees one quiet line. An administrator sees a notice shaped like
 * the Smart Assign one: nobody on the instance has AI unless they add a key
 * themselves, which is worth more than a passing line.
 */
export function HomeAiSetupNotice() {
  const t = useTranslations("Home");
  const isAdmin = useIsAdmin();

  if (!isAdmin) {
    return (
      <p className="text-sm text-muted-foreground">
        {t("aiSetupInvite")}{" "}
        <Link
          href={AI_SETTINGS_HREF}
          className="font-medium text-foreground underline-offset-4 outline-none hover:underline focus-visible:underline"
        >
          {t("aiSetupCta")}
        </Link>
      </p>
    );
  }

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-amber-500/40 bg-card px-4 py-3.5 dark:border-amber-500/25">
      <div className="flex flex-col gap-0.5">
        <p className="flex items-center gap-1.5 text-sm font-medium">
          <HugeiconsIcon icon={Alert01Icon} className="size-4 shrink-0 text-amber-500" aria-hidden />
          {t("aiSetupWarningTitle")}
        </p>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {t("aiSetupWarningDesc")}
        </p>
      </div>
      <Link
        href={AI_SETTINGS_HREF}
        className="group flex w-fit items-center gap-2 rounded-full border border-border bg-background px-3 py-2 text-xs font-medium outline-none transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring/50"
      >
        {t("aiSetupCta")}
        <HugeiconsIcon icon={ArrowRight01Icon} className="size-3 shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5" />
      </Link>
    </section>
  );
}
