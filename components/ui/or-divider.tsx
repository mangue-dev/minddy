"use client";

import { useTranslations } from "next-intl";

/** The line between two ways to do the same thing: an email address or a sign-in service. */
export function OrDivider() {
  const t = useTranslations("Common");
  return (
    <div className="flex items-center gap-3 text-xs text-muted-foreground" aria-hidden>
      <span className="h-px flex-1 bg-border" />
      {t("or")}
      <span className="h-px flex-1 bg-border" />
    </div>
  );
}
