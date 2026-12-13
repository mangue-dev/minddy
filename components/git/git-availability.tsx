"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { ADMIN_SECTION_PARAM, ADMIN_SECTIONS } from "@/lib/admin-sections";
import { documentationPath } from "@/lib/documentation-core.mjs";
import { useIsAdmin } from "@/lib/use-is-admin";
import { cn } from "@/lib/utils";

/**
 * What the Git connect screens say when no forge can be connected, and what
 * they say before a connection that goes through minddy's relay (MIN-854).
 */

/** Administration → Instance, scrolled to its Git section. */
export const ADMIN_GIT_HREF = `/admin?tab=instance&${ADMIN_SECTION_PARAM}=${ADMIN_SECTIONS.instanceGit}`;

/** The manual section on the relay, its privacy and how to turn it off. */
export function useGitRelayDocsHref(): string {
  return `${documentationPath("instance-configuration", useLocale())}#git-and-code`;
}

/**
 * The next step when GitHub and GitLab are unavailable: an administrator
 * gets the way to the setting, anyone else learns whom to ask.
 */
export function GitUnavailableAction({ className }: { className?: string }) {
  const t = useTranslations("Settings");
  const isAdmin = useIsAdmin();
  if (!isAdmin) {
    return <p className={cn("text-sm text-muted-foreground", className)}>{t("gitAskAdmin")}</p>;
  }
  return (
    <Button asChild variant="outline" size="sm" className={className}>
      <Link href={ADMIN_GIT_HREF}>{t("gitOpenAdmin")}</Link>
    </Button>
  );
}

/** Before a relayed connection: what goes through minddy, with the details a click away. */
export function GitRelayNote({ className }: { className?: string }) {
  const t = useTranslations("Settings");
  const docsHref = useGitRelayDocsHref();
  return (
    <p className={cn("text-xs text-muted-foreground", className)}>
      {t("gitRelayNote")}{" "}
      <a
        href={docsHref}
        target="_blank"
        rel="noopener noreferrer"
        className="underline underline-offset-2 hover:text-foreground"
      >
        {t("gitRelayNoteLink")}
      </a>
    </p>
  );
}
